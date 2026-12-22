-- Job seekers rate employers (1 to 5 stars) and may write a review. One per job seeker and employer.
-- Only the job seeker who wrote it and the employer it's about can read it (not other employers or job seekers).
-- A job seeker can rate an employer once they've applied to one of the employer's jobs or have a conversation with them.
create table if not exists public.employer_reviews (
  id text primary key,
  seeker_id uuid not null references public.profiles on delete cascade,
  employer_id uuid not null references public.profiles on delete cascade,
  data jsonb not null
);
alter table public.employer_reviews enable row level security;

-- Whether this job seeker may rate this employer
create or replace function public.may_review(employer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'SEEKER' and (
    exists (
      select 1 from public.applications a join public.jobs j on j.id = a.job_id
      where a.seeker_id = auth.uid() and j.employer_id = employer
    )
    or exists (
      select 1 from public.conversations c where c.seeker_id = auth.uid() and c.employer_id = employer
    )
  )
$$;

drop policy if exists "reviews: the writer and the employer read" on public.employer_reviews;
create policy "reviews: the writer and the employer read" on public.employer_reviews for select to authenticated
  using (seeker_id = auth.uid() or employer_id = auth.uid());

drop policy if exists "reviews: job seekers add theirs" on public.employer_reviews;
create policy "reviews: job seekers add theirs" on public.employer_reviews for insert to authenticated
  with check (seeker_id = auth.uid() and public.may_review(employer_id));

drop policy if exists "reviews: job seekers change theirs" on public.employer_reviews;
create policy "reviews: job seekers change theirs" on public.employer_reviews for update to authenticated
  using (seeker_id = auth.uid()) with check (seeker_id = auth.uid() and public.may_review(employer_id));

drop policy if exists "reviews: job seekers remove theirs" on public.employer_reviews;
create policy "reviews: job seekers remove theirs" on public.employer_reviews for delete to authenticated
  using (seeker_id = auth.uid());

-- The row says who and whom in its columns; the data always matches them, the stars are 1 to 5,
-- the review is at most 2,000 characters, and the times are the database's
create or replace function public.employer_review_matches() returns trigger
language plpgsql set search_path = public as $$
declare
  stars int := coalesce((new.data->>'stars')::int, 0);
begin
  if stars < 1 or stars > 5 then raise exception 'A rating is 1 to 5 stars'; end if;
  if length(coalesce(new.data->>'text', '')) > 2000 then raise exception 'A review is at most 2,000 characters'; end if;
  new.data := new.data || jsonb_build_object(
    'id', new.id, 'seekerId', new.seeker_id, 'employerId', new.employer_id, 'stars', stars,
    'createdAt', case when tg_op = 'INSERT' then now() else old.data->'createdAt' end,
    'updatedAt', now()
  );
  return new;
end $$;

drop trigger if exists employer_review_matches on public.employer_reviews;
create trigger employer_review_matches before insert or update on public.employer_reviews
  for each row execute function public.employer_review_matches();
