-- Co-admins: accounts an admin has given some of the admin page's permissions to. The owners (the emails in
-- the ADMIN_EMAILS setting) always have every permission and aren't listed here.
-- Permissions: view (see every account), recruiters (create recruiter accounts), roles (change roles), approve (approve employers),
-- premium (give Premium), admins (give and take away co-admin permissions).
-- Only the server (the service role, via /api/admin/users) reads or writes it: no policies.
create table if not exists public.admin_permissions (
  user_id uuid primary key references auth.users on delete cascade,
  permissions text[] not null default '{}',
  granted_by uuid references auth.users on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.admin_permissions enable row level security;
