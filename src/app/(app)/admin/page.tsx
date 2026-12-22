"use client"

import { PageHeader, PAGE_TOOLBAR } from "@/components/page-header"
import { useEffect, useState } from "react"
import { ShieldCheckIcon, ShieldIcon } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ADMIN_PERMISSIONS, PERMISSION_LABELS, type AdminPermission } from "@/lib/admin-permissions"
import { IS_DEMO } from "@/lib/mode"

// Real version, the admin page: every account and its role. Giving someone the recruiter role, approving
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

export default function AdminPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState<Account | null>(null)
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

  const post = async (account: Account, update: object) => {
    const res = await fetch(`${base}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: account.id, ...update }),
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
    if (!data) return
    patch(account.id, "premium" in update ? { premiumUntil: data.premiumUntil ?? null } : { ...update, ...("role" in update && { approved: true }) })
    toast.success(`${account.name || account.email} ${done}`)
  }
  const savePermissions = async (account: Account, admin: AdminPermission[]) => {
    const data = await post(account, { admin })
    if (!data) return false
    patch(account.id, { adminPermissions: data.adminPermissions })
    toast.success(data.adminPermissions.length ? `${account.name || account.email} is a co-admin` : `${account.name || account.email} is no longer an admin`)
    return true
  }
  const setRole = (account: Account, role: string) => change(account, { role }, `is now ${role.toLowerCase()}`)
  const approve = (account: Account, approved: boolean) => change(account, { approved }, approved ? "is approved" : "is no longer approved")
  const givePremium = (account: Account, premium: boolean) => change(account, { premium }, premium ? "has Premium for a year" : "no longer has Premium")
  const hasPremium = (a: Account) => !!a.premiumUntil && new Date(a.premiumUntil) > new Date()
  const can = (p: AdminPermission) => !!me?.permissions.includes(p)
  const waiting = accounts?.filter((a) => a.role === "EMPLOYER" && !a.approved).length ?? 0

  if (IS_DEMO) return <p className="text-sm text-muted-foreground">The demo has no admin page.</p>
  if (error) return <p className="text-sm text-muted-foreground">{error}</p>
  if (!accounts || !me) return <p className="text-sm text-muted-foreground">Loading…</p>

  const q = query.trim().toLowerCase()
  // Employers waiting for approval first
  const shown = accounts
    .filter((a) => !q || `${a.name} ${a.email} ${a.company}`.toLowerCase().includes(q))
    .sort((a, b) => Number(b.role === "EMPLOYER" && !b.approved) - Number(a.role === "EMPLOYER" && !a.approved))
  const admins = accounts.filter((a) => a.owner || a.adminPermissions.length).length

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader
        toolbar
        title="Accounts"
        subtitle={
          <>
            {accounts.length} accounts · {admins} admins{waiting > 0 && ` · ${waiting} waiting for approval`} · you are {me.owner ? "an owner (every permission)" : "a co-admin"}
          </>
        }
      />
      <div className={PAGE_TOOLBAR}>
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or company" className="h-9 w-full sm:w-72" />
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
            {can("roles") ? (
              <select
                value={a.role}
                onChange={(e) => setRole(a, e.target.value)}
                className="h-9 rounded-lg border bg-background px-2 text-sm"
                aria-label={`Role of ${a.name || a.email}`}
              >
                <option value="SEEKER">Job seeker</option>
                <option value="EMPLOYER">Employer</option>
                <option value="RECRUITER">Recruiter</option>
              </select>
            ) : (
              <span className="text-sm text-muted-foreground">{{ SEEKER: "Job seeker", EMPLOYER: "Employer", RECRUITER: "Recruiter" }[a.role] ?? a.role}</span>
            )}
            {/* Co-admin permissions: not for owners, and not for yourself */}
            {can("admins") && !a.owner && a.id !== me.id && (
              <Button variant="outline" size="sm" onClick={() => setEditing(a)} aria-label={`Admin permissions of ${a.name || a.email}`}>
                {a.adminPermissions.length ? <ShieldCheckIcon className="text-primary" /> : <ShieldIcon />} Admin
              </Button>
            )}
          </li>
        ))}
      </ul>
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
      if (!on && p === "view") next.clear()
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
