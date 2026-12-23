// The admin page's permissions. Owners (ADMIN_EMAILS) have them all; co-admins have the ones an admin ticked.

export const ADMIN_PERMISSIONS = ["view", "recruiters", "roles", "approve", "premium", "admins"] as const
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]

export const PERMISSION_LABELS: Record<AdminPermission, { label: string; hint: string }> = {
  view: { label: "View accounts", hint: "See every account, its email and role. Needed for everything else." },
  recruiters: { label: "Create recruiters", hint: "Create recruiter accounts, or make an account a recruiter (or stop it being one)." },
  roles: { label: "Change roles", hint: "Switch an account between job seeker and employer." },
  approve: { label: "Approve employers", hint: "Let employers see the Candidate Pool and post jobs." },
  premium: { label: "Give Premium", hint: "Give job seekers Premium for a year, or take it away." },
  admins: { label: "Manage admins", hint: "Give other accounts admin permissions (only ones they have themselves)." },
}

export const isPermission = (p: unknown): p is AdminPermission => ADMIN_PERMISSIONS.includes(p as AdminPermission)
