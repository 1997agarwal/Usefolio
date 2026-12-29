-- Checks the access rules in schema.sql on an empty Postgres. Run by .github/workflows/check-database.yml.
-- Never run this on the real project.
\set ON_ERROR_STOP on

-- The parts of Supabase that schema.sql relies on, including its generous default grants.
create role anon; create role authenticated;
create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'a@example.com'), ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

\ir schema.sql

create function public.must_fail(statement text, expected text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected then return; end if;
    raise exception 'wrong error % for: %', sqlstate, statement;
  end;
  raise exception 'should have failed: %', statement;
end $$;

-- 42501: not allowed. 23514: breaks a check. 23505: already exists.
set role anon;
select must_fail('select * from saved_picks', '42501');
select must_fail($$insert into saved_picks (user_id, adult_confirmed) values ('00000000-0000-0000-0000-00000000000a', true)$$, '42501');
select must_fail('select delete_my_account()', '42501');

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000b';
insert into saved_picks (name, selections, adult_confirmed) values ('B', '{toothpaste}', true);

set test.uid = '00000000-0000-0000-0000-00000000000a';
select must_fail('insert into saved_picks (adult_confirmed) values (false)', '23514');
select must_fail($$insert into saved_picks (user_id, adult_confirmed) values ('00000000-0000-0000-0000-00000000000b', true)$$, '42501');
select must_fail($$insert into saved_picks (adult_confirmed, selections) select true, array(select 'x' from generate_series(1, 201))$$, '23514');
insert into saved_picks (name, selections, adult_confirmed, product_emails, created_at) values ('A', '{tea}', true, true, '2000-01-01');
select must_fail('delete from saved_picks', '42501');
select must_fail($$update saved_picks set user_id = '00000000-0000-0000-0000-00000000000b'$$, '42501');
update saved_picks set name = 'changed'; -- without a filter: must only touch the person's own row

do $$ begin
  assert (select count(*) from saved_picks) = 1, 'can see someone else';
  assert (select created_at > now() - interval '1 hour' and product_emails_changed_at is not null from saved_picks), 'dates can be faked';
end $$;

select delete_my_account();
reset role;
do $$ begin
  assert (select array_agg(email) from auth.users) = '{b@example.com}', 'wrong person deleted';
  assert (select array_agg(name) from saved_picks) = '{B}', 'row left behind, or someone else changed';
end $$;
\echo All access rules hold.
