-- HireMe's recruiters post jobs too, for employers without the time to do it themselves: they post, get the
-- applicants and message job seekers just like an employer. Their jobs are published by HireMe, alone or with
-- the company's name (data.viaHireMe, and data.company).
drop policy if exists "jobs: employer adds" on public.jobs;
create policy "jobs: employer adds" on public.jobs for insert to authenticated
  with check (employer_id = auth.uid() and public.my_role() in ('EMPLOYER', 'RECRUITER') and public.can_see_cvs());

drop policy if exists "conversations: employer starts" on public.conversations;
create policy "conversations: employer starts" on public.conversations for insert to authenticated
  with check (employer_id = auth.uid() and public.my_role() in ('EMPLOYER', 'RECRUITER') and public.can_see_cvs());

-- Only a recruiter's job says "published by HireMe": set here when it's posted, whatever was sent, and kept after
create or replace function public.mark_via_hireme() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  via boolean;
begin
  if tg_op = 'UPDATE' then
    via := coalesce((old.data->>'viaHireMe')::boolean, false);
  else
    via := exists (select 1 from public.profiles p where p.id = new.employer_id and p.role = 'RECRUITER');
  end if;
  new.data := (new.data - 'viaHireMe') || case when via then '{"viaHireMe": true}'::jsonb else '{}'::jsonb end;
  return new;
end $$;
drop trigger if exists mark_via_hireme on public.jobs;
create trigger mark_via_hireme before insert or update on public.jobs
  for each row execute function public.mark_via_hireme();
