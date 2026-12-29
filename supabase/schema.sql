-- Usefolio email accounts. Paste this into the Supabase SQL editor once, on a new project.
-- It holds a first name, the picks and one email choice. The email address itself is in auth.users.
-- Never add tags, notes, holdings, city or age here: the privacy page says they stay on the device.

create table public.saved_picks (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text check (char_length(name) <= 40),
  selections text[] not null default '{}' check (cardinality(selections) <= 200 and pg_column_size(selections) <= 8000),
  assumed_defaults boolean not null default false,
  adult_confirmed boolean not null check (adult_confirmed), -- "I am 18 or older and agree to the privacy page"
  product_emails boolean not null default false,
  product_emails_changed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The dates are set here, so a browser cannot invent them.
create function public.stamp_saved_picks() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.product_emails_changed_at := case when new.product_emails then now() end;
  else
    new.created_at := old.created_at;
    new.product_emails_changed_at := case
      when new.product_emails is distinct from old.product_emails then now()
      else old.product_emails_changed_at end;
  end if;
  return new;
end $$;

create trigger stamp_saved_picks before insert or update on public.saved_picks
  for each row execute function public.stamp_saved_picks();

-- Each signed-in person can read and change only their own row. Nobody else can read anything.
alter table public.saved_picks enable row level security;
revoke all on public.saved_picks from public, anon, authenticated;
grant select, insert, update on public.saved_picks to authenticated;

create policy "read own row" on public.saved_picks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "add own row" on public.saved_picks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "change own row" on public.saved_picks for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- "Delete my account" in the app. Removing the user also removes the row above.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
