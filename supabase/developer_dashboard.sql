-- Shelf private developer dashboard analytics
-- Admin identity: the existing Shelf username "prathamatic".

create table if not exists public.shelf_login_events (
  id bigint generated always as identity primary key,
  username text not null,
  logged_in_at timestamptz not null default now()
);
create index if not exists shelf_login_events_time_idx on public.shelf_login_events (logged_in_at desc);
create index if not exists shelf_login_events_user_idx on public.shelf_login_events (username);

create table if not exists public.shelf_page_views (
  id bigint generated always as identity primary key,
  username text not null,
  page_path text not null default '/',
  viewed_at timestamptz not null default now()
);
create index if not exists shelf_page_views_time_idx on public.shelf_page_views (viewed_at desc);

alter table public.shelf_login_events enable row level security;
alter table public.shelf_page_views enable row level security;

create or replace function public.shelf_log_login()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $
begin
  insert into public.shelf_login_events(username) values (new.name);
  return new;
end;
$$;
drop trigger if exists shelf_sessions_log_login on public.shelf_sessions;
create trigger shelf_sessions_log_login after insert on public.shelf_sessions
for each row execute function public.shelf_log_login();

create or replace function public.shelf_track_page(t uuid, page text default '/')
returns void language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select s.name into n from public.shelf_sessions s where s.token = t;
  if n is null then raise exception 'signed out'; end if;
  insert into public.shelf_page_views(username, page_path)
  values (n, left(coalesce(nullif(page, ''), '/'), 120));
end;
$$;

create or replace function public.shelf_admin_overview(t uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select name into n from public.shelf_sessions where token = t;
  if n is distinct from 'prathamatic' then raise exception 'not authorized'; end if;
  return jsonb_build_object(
    'registered_users', (select count(*) from public.shelf_users),
    'total_logins', (select count(*) from public.shelf_login_events),
    'logins_today', (select count(*) from public.shelf_login_events where logged_in_at >= date_trunc('day', now())),
    'active_users_today', (select count(distinct username) from public.shelf_page_views where viewed_at >= date_trunc('day', now())),
    'visits_today', (select count(*) from public.shelf_page_views where viewed_at >= date_trunc('day', now())),
    'total_page_views', (select count(*) from public.shelf_page_views),
    'users', coalesce((select jsonb_agg(jsonb_build_object(
      'username', u.name,
      'last_login', (select max(e.logged_in_at) from public.shelf_login_events e where e.username = u.name),
      'login_count', (select count(*) from public.shelf_login_events e where e.username = u.name)
    ) order by u.name) from public.shelf_users u), '[]'::jsonb),
    'recent_logins', coalesce((select jsonb_agg(jsonb_build_object('username', username, 'logged_in_at', logged_in_at) order by logged_in_at desc)
      from (select username, logged_in_at from public.shelf_login_events order by logged_in_at desc limit 25) recent), '[]'::jsonb),
    'daily_visits', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'views', views) order by day desc)
      from (select date_trunc('day', viewed_at)::date as day, count(*) as views
        from public.shelf_page_views where viewed_at >= now() - interval '30 days'
        group by 1 order by 1 desc) daily), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.shelf_log_login() from public, anon, authenticated;
revoke all on function public.shelf_track_page(uuid, text) from public, anon, authenticated;
revoke all on function public.shelf_admin_overview(uuid) from public, anon, authenticated;
grant execute on function public.shelf_track_page(uuid, text) to anon, authenticated;
grant execute on function public.shelf_admin_overview(uuid) to anon, authenticated;
