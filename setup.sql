create extension if not exists pgcrypto with schema extensions;
create table shelf_users(name text primary key, hash text not null);
create table shelf_sessions(token uuid primary key default gen_random_uuid(), name text not null references shelf_users on delete cascade);
create table shelf_docs(name text references shelf_users on delete cascade, doc text check (doc in ('state','quotes')), data jsonb not null, updated bigint not null, primary key(name,doc));
alter table shelf_users enable row level security;
alter table shelf_sessions enable row level security;
alter table shelf_docs enable row level security;

create function shelf_auth(u text, p text, is_new boolean) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare t uuid;
begin
  if is_new then
    if u !~ '^[a-z0-9_-]{3,20}$' or length(p) < 8 then return null; end if;
    insert into shelf_users values (u, crypt(p, gen_salt('bf', 10))) on conflict do nothing;
    if not found then return null; end if;
  elsif not exists (select 1 from shelf_users where name = u and hash = crypt(p, hash)) then
    perform pg_sleep(1); return null;
  end if;
  insert into shelf_sessions(name) values (u) returning token into t;
  return t;
end $$;

create function shelf_pull(t uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select name into n from shelf_sessions where token = t;
  if n is null then raise exception 'signed out'; end if;
  return coalesce((select jsonb_object_agg(doc, jsonb_build_object('data', data, 'updated', updated)) from shelf_docs where name = n), '{}'::jsonb);
end $$;

create function shelf_push(t uuid, d text, body jsonb, at bigint) returns void language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select name into n from shelf_sessions where token = t;
  if n is null then raise exception 'signed out'; end if;
  insert into shelf_docs values (n, d, body, at)
  on conflict (name, doc) do update set data = excluded.data, updated = excluded.updated where excluded.updated >= shelf_docs.updated;
end $$;

create function shelf_logout(t uuid) returns void language sql security definer set search_path = public as $$ delete from shelf_sessions where token = t $$;
