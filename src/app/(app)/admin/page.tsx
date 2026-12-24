"use client"

import { PageHeader, PAGE_TOOLBAR } from "@/components/page-header"
import { useEffect, useState } from "react"
import { PlusIcon, ShieldCheckIcon, ShieldIcon } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ADMIN_PERMISSIONS, PERMISSION_LABELS, type AdminPermission } from "@/lib/admin-permissions"
import { IS_DEMO } from "@/lib/mode"
import { reloadRealData } from "@/lib/real-sync"

// Real version, the admin page: every account and its role. Creating recruiter accounts (nobody can sign up as one), approving
// employers (before that they can't see the Pool or post jobs), giving job seekers Premium and giving co-admins
// their permissions happen here. Owners (ADMIN_EMAILS) may do everything; co-admins what they were given.
// (Not translated: it's for HireMe's own staff.)

type Account = {
  id: string
  role: string
  name: string
  email: string
  company: string
  approved: boolean
  premiumUntil: string | null
  createdAt: string
  owner: boolean
  adminPermissions: AdminPermission[]
}
type Me = { id: string; owner: boolean; permissions: AdminPermission[] }

const ROLE_LABELS: Record<string, string> = { SEEKER: "Job seeker", EMPLOYER: "Employer", RECRUITER: "Recruiter" }
const GROUPS = { all: "All", seekers: "Job seekers", employers: "Employers", recruiters: "Recruiters", admins: "Admins" }
type Group = keyof typeof GROUPS
const inGroup = (a: Account, g: Group) =>
  g === "all" || (g === "admins" ? a.owner || a.adminPermissions.length > 0 : a.role === { seekers: "SEEKER", employers: "EMPLOYER", recruiters: "RECRUITER" }[g])

export default function AdminPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [group, setGroup] = useState<Group>("all")
  const [editing, setEditing] = useState<Account | null>(null)
  const [creating, setCreating] = useState(false)
  // Roles picked but not saved yet, by account
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [savingRole, setSavingRole] = useState<string | null>(null)
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""

  useEffect(() => {
    if (IS_DEMO) return
    fetch(`${base}/api/admin/users`)
      .then(async (res) => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setAccounts(data.users)
        setMe(data.me)
      })
      .catch((e) => setError(e.message || "Couldn't load the accounts."))
  }, [base])

  const post = (account: Account, update: object) => send({ userId: account.id, ...update })
  const send = async (body: object) => {
    const res = await fetch(`${base}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error ?? "Couldn't change that.")
      return null
    }
    return data
  }
  const patch = (id: string, p: Partial<Account>) => setAccounts((list) => list?.map((a) => (a.id === id ? { ...a, ...p } : a)) ?? null)
  const change = async (account: Account, update: { role: string } | { approved: boolean } | { premium: boolean }, done: string) => {
    const data = await post(account, update)
    if (!data) return false
    patch(account.id, "premium" in update ? { premiumUntil: data.premiumUntil ?? null } : { ...update, ...("role" in update && { approved: data.approved }) })
    toast.success(`${account.name || account.email} ${done}`)
    return true
  }
  const savePermissions = async (account: Account, admin: AdminPermission[]) => {
    const data = await post(account, { admin })
    if (!data) return false
    patch(account.id, { adminPermissions: data.adminPermissions })
    toast.success(data.adminPermissions.length ? `${account.name || account.email} is a co-admin` : `${account.name || account.email} is no longer an admin`)
    return true
  }
  const createRecruiter = async (recruiter: { name: string; email: string; password: string }) => {
    const data = await send({ recruiter })
    if (!data) return
    setAccounts((list) => [data.user, ...(list ?? [])])
    setCreating(false)
    toast.success(`${recruiter.name} can now sign in as a recruiter`)
  }
  const unpick = (id: string) => setPicked((p) => Object.fromEntries(Object.entries(p).filter(([key]) => key !== id)))
  const saveRole = async (account: Account, role: string) => {
    setSavingRole(account.id)
    try {
      // If it couldn't be saved, the pick stays so they can try again
      if (await change(account, { role }, `is now ${role === "EMPLOYER" ? "an employer" : `a ${ROLE_LABELS[role].toLowerCase()}`}`)) {
        unpick(account.id)
        // Your own role: the app was loaded with the old one, so load it again to get the new tabs and pages
        if (account.id === me?.id) await reloadRealData()
      }
    } catch {
      toast.error("Couldn't save the role. Check your connection and try again.")
    } finally {
      setSavingRole(null)
    }
  }
  const approve = (account: Account, approved: boolean) => change(account, { approved }, approved ? "is approved" : "is no longer approved")
  const givePremium = (account: Account, premium: boolean) => change(account, { premium }, premium ? "has Premium for a year" : "no longer has Premium")
  const hasPremium = (a: Account) => !!a.premiumUntil && new Date(a.premiumUntil) > new Date()
  const can = (p: AdminPermission) => !!me?.permissions.includes(p)

  if (IS_DEMO) return <p className="text-sm text-muted-foreground">The demo has no admin page.</p>
  if (error) return <p className="text-sm text-muted-foreground">{error}</p>
  if (!accounts || !me) return <p className="text-sm text-muted-foreground">Loading…</p>

  const q = query.trim().toLowerCase()
  // Employers waiting for approval first
  const shown = accounts
    .filter((a) => inGroup(a, group) && (!q || `${a.name} ${a.email} ${a.company}`.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.role === "EMPLOYER" && !b.approved) - Number(a.role === "EMPLOYER" && !a.approved))

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader toolbar title="Accounts" />
      <div className={PAGE_TOOLBAR}>
        <div className="flex flex-wrap items-center gap-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or company" className="h-9 w-full sm:w-72" />
          {can("recruiters") && (
            <Button className="h-9 sm:ms-auto" onClick={() => setCreating(true)}>
              <PlusIcon /> Create recruiter
            </Button>
          )}
          <div className="flex w-full flex-wrap gap-1.5" role="group" aria-label="Show">
            {(Object.keys(GROUPS) as Group[]).map((g) => (
              <Button key={g} size="sm" variant={group === g ? "default" : "outline"} aria-pressed={group === g} onClick={() => setGroup(g)}>
                {GROUPS[g]} · {accounts.filter((a) => inGroup(a, g)).length}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {shown.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 truncate font-medium">
                {a.name || "—"}
                {a.owner ? (
                  <Badge>Owner</Badge>
                ) : (
                  a.adminPermissions.length > 0 && (
                    <Badge variant="secondary" title={a.adminPermissions.map((p) => PERMISSION_LABELS[p].label).join(", ")}>
                      Co-admin · {a.adminPermissions.length}
                    </Badge>
                  )
                )}
              </p>
              <p className="truncate text-sm text-muted-foreground">{[a.email, a.company].filter(Boolean).join(" · ")}</p>
            </div>
            {/* Premium: a year from when it's given (people contact HireMe for it) */}
            {a.role === "SEEKER" && can("premium") && (
              <Button variant={hasPremium(a) ? "outline" : "secondary"} size="sm" onClick={() => givePremium(a, !hasPremium(a))}>
                {hasPremium(a)
                  ? `Premium until ${new Date(a.premiumUntil!).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · remove`
                  : "Give Premium"}
              </Button>
            )}
            {a.role === "EMPLOYER" && can("approve") && (
              <Button variant={a.approved ? "outline" : "default"} size="sm" onClick={() => approve(a, !a.approved)}>
                {a.approved ? "Approved · undo" : "Approve"}
              </Button>
            )}
            {/* Recruiter is its own permission: without it, recruiters stay recruiters and nobody becomes one */}
            {(a.role === "RECRUITER" ? can("recruiters") : can("roles") || can("recruiters")) ? (
              <select
                value={picked[a.id] ?? a.role}
                disabled={savingRole === a.id}
                onChange={(e) => (e.target.value === a.role ? unpick(a.id) : setPicked((p) => ({ ...p, [a.id]: e.target.value })))}
                className={`h-9 rounded-lg border bg-background px-2 text-sm ${picked[a.id] ? "border-primary" : ""}`}
                aria-label={`Role of ${a.name || a.email}`}
              >
                {(a.role === "RECRUITER" || can("roles") || a.role === "SEEKER") && <option value="SEEKER">Job seeker</option>}
                {(a.role === "RECRUITER" || can("roles") || a.role === "EMPLOYER") && <option value="EMPLOYER">Employer</option>}
                {can("recruiters") && <option value="RECRUITER">Recruiter</option>}
              </select>
            ) : (
              <span className="text-sm text-muted-foreground">{ROLE_LABELS[a.role] ?? a.role}</span>
            )}
            {/* Co-admin permissions: not for owners, and not for yourself */}
            {can("admins") && !a.owner && a.id !== me.id && (
              <Button variant="outline" size="sm" onClick={() => setEditing(a)} aria-label={`Admin permissions of ${a.name || a.email}`}>
                {a.adminPermissions.length ? <ShieldCheckIcon className="text-primary" /> : <ShieldIcon />} Admin
              </Button>
            )}
            {/* A new role is only given once it's saved */}
            {picked[a.id] && (
              <div className="flex w-full flex-wrap items-center justify-end gap-2 rounded-lg bg-brand-soft px-3 py-2">
                <p className="me-auto text-sm">
                  Change role from {ROLE_LABELS[a.role] ?? a.role} to <strong className="font-semibold">{ROLE_LABELS[picked[a.id]]}</strong>
                </p>
                <Button variant="outline" size="sm" disabled={savingRole === a.id} onClick={() => unpick(a.id)}>
                  Cancel
                </Button>
                <Button size="sm" disabled={savingRole === a.id} onClick={() => saveRole(a, picked[a.id])}>
                  Save changes
                </Button>
              </div>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">No accounts here.</li>}
      </ul>
      {creating && <RecruiterDialog onClose={() => setCreating(false)} onCreate={createRecruiter} />}
      {editing && (
        <PermissionsDialog
          account={editing}
          mine={me.permissions}
          onClose={() => setEditing(null)}
          onSave={async (p) => (await savePermissions(editing, p)) && setEditing(null)}
        />
      )}
    </div>
  )
}

/** A new recruiter account: the admin sets its email and first password, and passes them on. */
function RecruiterDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (recruiter: { name: string; email: string; password: string }) => Promise<void>
}) {
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [saving, setSaving] = useState(false)
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          className="contents"
          onSubmit={async (e) => {
            e.preventDefault()
            setSaving(true)
            await onCreate({ ...form, name: form.name.trim(), email: form.email.trim() }).finally(() => setSaving(false))
          }}
        >
          <DialogHeader>
            <DialogTitle>Create a recruiter account</DialogTitle>
            <DialogDescription>
              They sign in on the normal sign-in page with this email and password. Give them the password yourself: no email is sent. They can change it in Settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="recruiter-name">Full name</Label>
            <Input id="recruiter-name" required autoComplete="off" value={form.name} onChange={set("name")} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="recruiter-email">Email</Label>
            <Input id="recruiter-email" required type="email" autoComplete="off" value={form.email} onChange={set("email")} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="recruiter-password">Password (at least 8 characters)</Label>
            <Input id="recruiter-password" required minLength={8} autoComplete="off" value={form.password} onChange={set("password")} className="h-10" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              Create recruiter
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Tick which admin permissions an account has; only the ones you have yourself can be ticked. */
function PermissionsDialog({
  account,
  mine,
  onClose,
  onSave,
}: {
  account: Account
  mine: AdminPermission[]
  onClose: () => void
  onSave: (permissions: AdminPermission[]) => Promise<unknown>
}) {
  const [picked, setPicked] = useState(new Set(account.adminPermissions))
  const [saving, setSaving] = useState(false)
  const givable = ADMIN_PERMISSIONS.filter((p) => mine.includes(p))
  const all = givable.every((p) => picked.has(p))
  const toggle = (p: AdminPermission, on: boolean) =>
    setPicked((s) => {
      const next = new Set(s)
      if (on) next.add(p)
      else next.delete(p)
      // Everything else needs viewing the accounts
      if (on && p !== "view") next.add("view")
      // (the ones you can't change stay as they are)
      if (!on && p === "view") return new Set(account.adminPermissions.filter((x) => !mine.includes(x)))
      return next
    })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Admin permissions</DialogTitle>
          <DialogDescription>
            What {account.name || account.email} can do on this page. Untick everything to remove them as an admin.
          </DialogDescription>
        </DialogHeader>
        <label className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm font-medium">
          <Checkbox checked={all} onCheckedChange={(on) => setPicked(new Set([...(on ? givable : []), ...account.adminPermissions.filter((p) => !mine.includes(p))]))} />
          All permissions
        </label>
        <ul className="space-y-1">
          {ADMIN_PERMISSIONS.map((p) => {
            const allowed = mine.includes(p)
            return (
              <li key={p}>
                <label className={`flex items-start gap-3 rounded-lg px-3 py-2 ${allowed ? "cursor-pointer hover:bg-muted/50" : "opacity-50"}`}>
                  <Checkbox className="mt-0.5" checked={picked.has(p)} disabled={!allowed} onCheckedChange={(on) => toggle(p, on)} />
                  <span>
                    <span className="block text-sm font-medium">{PERMISSION_LABELS[p].label}</span>
                    <span className="block text-xs text-muted-foreground">{allowed ? PERMISSION_LABELS[p].hint : "You don't have this one, so you can't give it."}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              await onSave(ADMIN_PERMISSIONS.filter((p) => picked.has(p)))
              setSaving(false)
            }}
          >
            {picked.size ? "Save" : "Remove admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
