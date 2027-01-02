create table shelf_push(endpoint text primary key, name text not null references shelf_users on delete cascade, sub jsonb not null, reminders jsonb not null, tz text not null);
alter table shelf_push enable row level security;

create function shelf_push_save(t uuid, s jsonb, r jsonb, z text) returns void language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select name into n from shelf_sessions where token = t;
  if n is null then raise exception 'signed out'; end if;
  if s->>'endpoint' !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)/' or jsonb_array_length(r) > 80 then raise exception 'bad request'; end if;
  insert into shelf_push values (s->>'endpoint', n, s, r, z)
  on conflict (endpoint) do update set name = n, sub = s, reminders = r, tz = z;
end $$;

create function shelf_push_remove(t uuid, e text) returns void language sql security definer set search_path = public as $$
  delete from shelf_push where endpoint = e and name = (select name from shelf_sessions where token = t);
$$;
