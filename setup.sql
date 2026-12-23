-- The Good, the Bad and the Ballot: run in the Supabase SQL Editor.
-- The last line prints your private HOST KEY. Safe to re-run; it keeps existing votes.

create table if not exists public.ballot_settings (
  id int primary key default 1 check (id = 1),
  host_key text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  revealed boolean not null default false,
  deadline date
);
insert into public.ballot_settings (id) values (1) on conflict do nothing;

create table if not exists public.ballot_voters (
  token text primary key default replace(gen_random_uuid()::text, '-', ''),
  name text not null check (length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

-- One row per voter: the primary key is what enforces one ballot each.
create table if not exists public.ballot_votes (
  token text primary key references public.ballot_voters(token) on delete cascade,
  acting text not null check (acting ~ '^[a-z0-9-]{1,40}$'),
  directing text not null check (directing ~ '^[a-z0-9-]{1,40}$'),
  moment text not null default '' check (length(moment) <= 240),
  cast_at timestamptz not null default now()
);

-- No policies: nobody can read or write the tables directly, only via the functions below.
alter table public.ballot_settings enable row level security;
alter table public.ballot_voters enable row level security;
alter table public.ballot_votes enable row level security;
revoke all on public.ballot_settings, public.ballot_voters, public.ballot_votes from anon, authenticated;

-- Earlier versions used a guest list; this replaces that way of voting.
drop function if exists public.ballot_cast(text, text, text, text);

-- What anyone with the link can see: no picks and no names until the premiere.
create or replace function public.ballot_town() returns json
language plpgsql security definer set search_path = '' as $$
declare s public.ballot_settings;
begin
  select * into s from public.ballot_settings where id = 1;
  return json_build_object('revealed', s.revealed, 'deadline', s.deadline,
    'ballots', case when s.revealed then
      (select coalesce(json_agg(json_build_object('name', r.name, 'acting', b.acting, 'directing', b.directing, 'moment', b.moment) order by b.cast_at), '[]'::json)
       from public.ballot_votes b join public.ballot_voters r on r.token = b.token) end);
end $$;

-- What someone who has voted can see: also their own ballot and who else has voted.
create or replace function public.ballot_state(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v public.ballot_voters;
begin
  select r.* into v from public.ballot_voters r join public.ballot_votes b on b.token = r.token where r.token = p_token;
  if not found then raise exception 'unknown_voter'; end if;
  return (public.ballot_town()::jsonb || jsonb_build_object(
    'name', v.name,
    'mine', (select jsonb_build_object('acting', b.acting, 'directing', b.directing, 'moment', b.moment)
             from public.ballot_votes b where b.token = p_token),
    'roster', (select jsonb_agg(r.name order by b.cast_at)
               from public.ballot_votes b join public.ballot_voters r on r.token = b.token)))::json;
end $$;

-- The voter's own browser makes up the token, so each browser gets one ballot.
create or replace function public.ballot_cast(p_token text, p_name text, p_acting text, p_directing text, p_moment text) returns void
language plpgsql security definer set search_path = '' as $$
declare n text := regexp_replace(trim(p_name), '\s+', ' ', 'g');
begin
  if p_token !~ '^[0-9a-f]{32}$' then raise exception 'bad_token'; end if;
  perform pg_advisory_xact_lock(1964);
  if (select revealed from public.ballot_settings where id = 1) then raise exception 'closed'; end if;
  if exists (select 1 from public.ballot_votes where token = p_token) then raise exception 'already_voted'; end if;
  if exists (select 1 from public.ballot_votes b join public.ballot_voters r on r.token = b.token where lower(r.name) = lower(n)) then
    raise exception 'name_taken'; end if;
  if (select count(*) from public.ballot_votes) >= 500 then raise exception 'full'; end if;
  insert into public.ballot_voters (token, name) values (p_token, n);
  insert into public.ballot_votes (token, acting, directing, moment)
  values (p_token, p_acting, p_directing, coalesce(trim(p_moment), ''));
end $$;

create or replace function public.ballot_host(p_key text, p_action text default 'state', p_value text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare s public.ballot_settings;
begin
  if not exists (select 1 from public.ballot_settings where host_key = p_key) then raise exception 'unknown_host'; end if;
  if p_action = 'remove' then
    delete from public.ballot_voters where token = p_value;
  elsif p_action = 'deadline' then
    update public.ballot_settings set deadline = nullif(p_value, '')::date where id = 1;
  elsif p_action = 'reveal' then
    update public.ballot_settings set revealed = (p_value = 'true') where id = 1;
  elsif p_action <> 'state' then raise exception 'bad_action';
  end if;
  select * into s from public.ballot_settings where id = 1;
  -- Only the host key gets the picks before the premiere.
  return json_build_object('revealed', s.revealed, 'deadline', s.deadline,
    'voters', (select coalesce(json_agg(json_build_object('token', r.token, 'name', r.name,
                 'acting', b.acting, 'directing', b.directing, 'moment', b.moment) order by b.cast_at), '[]'::json)
               from public.ballot_votes b join public.ballot_voters r on r.token = b.token));
end $$;

revoke all on function public.ballot_town(), public.ballot_state(text), public.ballot_cast(text, text, text, text, text), public.ballot_host(text, text, text) from public;
grant execute on function public.ballot_town(), public.ballot_state(text), public.ballot_cast(text, text, text, text, text), public.ballot_host(text, text, text) to anon;

select host_key as "YOUR PRIVATE HOST KEY" from public.ballot_settings;
