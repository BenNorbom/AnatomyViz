-- AnatomyViz accounts: one row of progress per user.
-- Run once in your Supabase project: Dashboard → SQL Editor → New query → paste this file → Run.
-- Safe to run again (it only creates what is missing and replaces the policies and functions).
--
-- Sign-up, sign-in and password reset use Supabase Auth (email + password); nothing here stores passwords.
-- Row Level Security limits every user to their own row, so the public "anon" key in the apps reads nothing else.

create table if not exists public.progress (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb       not null,
  -- Revision counter: a device writes only if the row is still at the revision it read (optimistic locking),
  -- so two devices saving at the same moment cannot overwrite each other; the loser re-reads and merges.
  rev        bigint      not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

drop policy if exists "read own progress" on public.progress;
drop policy if exists "insert own progress" on public.progress;
drop policy if exists "update own progress" on public.progress;

create policy "read own progress"   on public.progress for select to authenticated using (user_id = (select auth.uid()));
create policy "insert own progress" on public.progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy "update own progress" on public.progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;

create or replace function public.progress_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before update on public.progress for each row execute function public.progress_touch();

-- "Delete account" in the app: removes the signed-in user and (through the cascade) their progress.
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
