import type { SupabaseClient } from "@supabase/supabase-js"
import { ADMIN_PERMISSIONS, isPermission, type AdminPermission } from "@/lib/admin-permissions"
import { adminSupabase, isAdminEmail, serverSupabase } from "@/lib/supabase/server"

// Real version, the admin page: every account with its role, changing a role (e.g. giving someone the recruiter
// role), creating recruiter accounts (nobody can sign up as one), approving employers, giving HireMe Premium (for a year) and giving co-admins their permissions.
// Owners (ADMIN_EMAILS) may do everything; co-admins only what they've been given (admin_permissions).
// Uses the service role key, which never reaches the browser.

const ROLES = ["SEEKER", "EMPLOYER", "RECRUITER"]
const fail = (status: number, error: string) => Response.json({ error }, { status })

type Access = { db: SupabaseClient; meId: string; owner: boolean; permissions: Set<AdminPermission> }

/** Co-admins' permissions by account. Empty (not an error) until the co_admins migration is applied. */
async function coAdmins(db: SupabaseClient) {
  const { data, error } = await db.from("admin_permissions").select("user_id, permissions")
  if (error) return new Map<string, AdminPermission[]>()
  return new Map(data.map((r) => [r.user_id as string, ((r.permissions as string[]) ?? []).filter(isPermission)]))
}

/**
 * The owners' account ids, by the email they sign in with. Not the contact email in profile_private: people
 * can edit that themselves, so anyone could pass for an owner. Null if the accounts couldn't be read.
 */
async function ownerIds(db: SupabaseClient) {
  const ids = new Set<string>()
  const perPage = 1000
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage })
    if (error) return null
    for (const u of data.users) if (isAdminEmail(u.email)) ids.add(u.id)
    if (data.users.length < perPage) return ids
  }
}

/** Who's asking, and what they may do on the admin page. Null for everyone else. */
async function access(): Promise<Access | null> {
  const me = (await (await serverSupabase())?.auth.getUser())?.data.user
  const db = adminSupabase()
  if (!me || !db) return null
  if (isAdminEmail(me.email)) return { db, meId: me.id, owner: true, permissions: new Set(ADMIN_PERMISSIONS) }
  const mine = (await coAdmins(db)).get(me.id) ?? []
  return mine.length ? { db, meId: me.id, owner: false, permissions: new Set(mine) } : null
}

export async function GET(request: Request) {
  const me = await access()
  // ?me: only whether they can open the admin page (for its tab)
  if (new URL(request.url).searchParams.has("me")) return Response.json({ admin: !!me?.permissions.has("view") })
  if (!me || !me.permissions.has("view")) return fail(403, "Only HireMe admins can open this page.")
  const { db } = me
  const [profiles, privates, admins, owners] = await Promise.all([
    db.from("profiles").select("id, role, display_name, company, approved, premium_until, created_at").order("created_at", { ascending: false }),
    db.from("profile_private").select("id, full_name, email"),
    coAdmins(db),
    ownerIds(db),
  ])
  if (profiles.error || privates.error || !owners) return fail(500, "Couldn't load the accounts.")
  const priv = new Map(privates.data.map((p) => [p.id, p]))
  return Response.json({
    me: { id: me.meId, owner: me.owner, permissions: [...me.permissions] },
    users: profiles.data.map((p) => {
      const email = priv.get(p.id)?.email ?? ""
      return {
        id: p.id,
        role: p.role,
        name: priv.get(p.id)?.full_name || p.display_name,
        email,
        company: p.company,
        approved: p.approved,
        premiumUntil: p.premium_until,
        createdAt: p.created_at,
        owner: owners.has(p.id),
        adminPermissions: admins.get(p.id) ?? [],
      }
    }),
  })
}

/**
 * A new recruiter account, made by an admin: recruiters can't sign up themselves. They sign in on the normal
 * sign-in page with this email and password (no confirmation email), and can change the password in Settings.
 */
async function createRecruiter({ db, permissions }: Access, input: { name?: unknown; email?: unknown; password?: unknown }) {
  if (!permissions.has("recruiters")) return fail(403, "You can't create recruiter accounts.")
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "")
  const name = text(input.name)
  const email = text(input.email).toLowerCase()
  const password = typeof input.password === "string" ? input.password : ""
  if (!name) return fail(400, "Enter their name.")
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(400, "Enter a valid email.")
  if (password.length < 8) return fail(400, "The password needs at least 8 characters.")

  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } })
  if (error || !data.user)
    return error?.code === "email_exists" ? fail(400, "There's already an account with this email.") : fail(error?.code === "weak_password" || error?.code === "validation_failed" ? 400 : 500, error?.message || "Couldn't create the account.")
  // The database makes every new account a job seeker; this one becomes a recruiter
  const { data: profile, error: failed } = await db
    .from("profiles")
    .update({ role: "RECRUITER", display_name: name, company: "HireMe", onboarded: true, approved: true })
    .eq("id", data.user.id)
    .select("created_at")
    .single()
  if (failed) {
    // Don't leave a half-made account behind
    await db.auth.admin.deleteUser(data.user.id)
    return fail(500, "Couldn't create the account.")
  }
  return Response.json({
    user: { id: data.user.id, role: "RECRUITER", name, email, company: "HireMe", approved: true, premiumUntil: null, createdAt: profile.created_at, owner: isAdminEmail(email), adminPermissions: [] },
  })
}

export async function POST(request: Request) {
  const me = await access()
  if (!me) return fail(403, "Only HireMe admins can change accounts.")
  const { db } = me
  const body = await request.json().catch(() => null)
  if (body?.recruiter) return createRecruiter(me, body.recruiter)
  if (typeof body?.userId !== "string") return fail(400, "Choose an account.")

  // Co-admin permissions: only someone who may manage admins, only permissions they have themselves,
  // never for an owner and never for themselves
  if (Array.isArray(body.admin)) {
    if (!me.permissions.has("admins")) return fail(403, "You can't manage admins.")
    if (body.userId === me.meId) return fail(400, "You can't change your own permissions.")
    const wanted = [...new Set((body.admin as unknown[]).filter(isPermission))]
    const current = (await coAdmins(db)).get(body.userId) ?? []
    // Permissions you don't have yourself can't be given or taken away (they stay as they are)
    const outOfReach = (p: AdminPermission) => !me.permissions.has(p)
    if (wanted.some((p) => outOfReach(p) && !current.includes(p)) || current.some((p) => outOfReach(p) && !wanted.includes(p)))
      return fail(403, "You can only give or take away permissions you have yourself.")
    // The email they sign in with, not the contact email they can edit
    const { data: target, error: missing } = await db.auth.admin.getUserById(body.userId)
    if (missing || !target.user) return fail(400, "That account doesn't exist.")
    if (isAdminEmail(target.user.email)) return fail(400, "Owners always have every permission.")
    // Anything else needs viewing the accounts, so it comes with it
    const permissions = wanted.length && !wanted.includes("view") ? ["view", ...wanted] : wanted
    const { error } = permissions.length
      ? await db.from("admin_permissions").upsert({ user_id: body.userId, permissions, granted_by: me.meId, updated_at: new Date().toISOString() })
      : await db.from("admin_permissions").delete().eq("user_id", body.userId)
    if (error) return fail(500, "Couldn't save the permissions. Has the co_admins migration been applied?")
    return Response.json({ ok: true, adminPermissions: permissions })
  }

  // A new role, approving (or un-approving) an employer, or Premium for a year (or ending it). Giving a role
  // approves the account too, except making someone an employer without the permission to approve employers.
  const yearFromNow = () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
  const [change, needs]: [Record<string, unknown> | null, AdminPermission | null] =
    ROLES.includes(body?.role) ? [{ role: body.role, onboarded: true, approved: body.role !== "EMPLOYER" || me.permissions.has("approve") }, "roles"]
    : typeof body?.approved === "boolean" ? [{ approved: body.approved }, "approve"]
    : typeof body?.premium === "boolean" ? [{ premium_until: body.premium ? yearFromNow() : null }, "premium"]
    : [null, null]
  if (!change || !needs) return fail(400, "Choose a role, approve the account or change Premium.")
  if (needs === "roles") {
    // Making someone a recruiter, or stopping them being one, is its own permission
    const { data: now, error: missing } = await db.from("profiles").select("role").eq("id", body.userId).single()
    if (missing) return fail(400, "That account doesn't exist.")
    const recruiter = body.role === "RECRUITER" || now.role === "RECRUITER"
    if (!me.permissions.has(recruiter ? "recruiters" : "roles")) return fail(403, "You don't have permission to do that.")
  } else if (!me.permissions.has(needs)) return fail(403, "You don't have permission to do that.")
  const { error } = await db.from("profiles").update(change).eq("id", body.userId)
  if (error) return fail(500, "Couldn't change that.")
  return Response.json({ ok: true, ...("premium_until" in change && { premiumUntil: change.premium_until }), ...("approved" in change && { approved: change.approved }) })
}
