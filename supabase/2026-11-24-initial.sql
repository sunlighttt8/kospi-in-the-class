-- Classroom game uses per-browser cryptographic capability tokens, not Supabase Auth.
-- Secrets are hashed and kept outside the exposed public schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon;
create function private.token_hash() returns text language sql stable set search_path='' as $$
 select case when coalesce(current_setting('request.headers',true)::jsonb->>'x-game-token','') ~ '^[a-f0-9]{64}$'
 then encode(sha256(convert_to(current_setting('request.headers',true)::jsonb->>'x-game-token','UTF8')),'hex') end
$$;
create table public.invest_rooms (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check(code ~ '^[A-Z2-9]{5,6}$'),
 stage text not null default 'lobby' check(stage in ('lobby','round','reveal','final')),
 round integer not null default 0 check(round between 0 and 4),
 created_at timestamptz not null default now()
);
create table public.invest_players (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.invest_rooms(id) on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 14),
 balance bigint not null default 2000000 check(balance>=0),
 created_at timestamptz not null default now(),
 unique(id,room_id)
);
create index invest_players_room_idx on public.invest_players(room_id);
create table public.invest_submissions (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.invest_rooms(id) on delete cascade,
 player_id uuid not null,
 round integer not null check(round between 1 and 4),
 alloc jsonb not null default '{}' check(jsonb_typeof(alloc)='object'),
 invested bigint not null default 0 check(invested>=0),
 gain bigint not null default 0,
 end_balance bigint not null default 0 check(end_balance>=0),
 created_at timestamptz not null default now(),
 foreign key(player_id,room_id) references public.invest_players(id,room_id) on delete cascade,
 unique(player_id,round)
);
create index invest_submissions_room_idx on public.invest_submissions(room_id,round);
create table private.room_owners(room_id uuid primary key references public.invest_rooms(id) on delete cascade, token_hash text not null);
create table private.player_owners(player_id uuid primary key references public.invest_players(id) on delete cascade, token_hash text not null);
alter table private.room_owners enable row level security;
alter table private.player_owners enable row level security;
revoke all on all tables in schema private from public,anon,authenticated;
create function private.is_host(r uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.room_owners where room_id=r and token_hash=private.token_hash())
$$;
create function private.is_player(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.player_owners where player_id=p and token_hash=private.token_hash())
$$;
create function private.capture_owner() returns trigger language plpgsql security definer set search_path='' as $$
declare t text := private.token_hash();
begin
 if t is null then raise exception 'A valid game session is required'; end if;
 if TG_TABLE_NAME='invest_rooms' then insert into private.room_owners values(new.id,t);
 else insert into private.player_owners values(new.id,t); end if;
 return new;
end $$;
create trigger capture_room_owner after insert on public.invest_rooms for each row execute function private.capture_owner();
create trigger capture_player_owner after insert on public.invest_players for each row execute function private.capture_owner();
alter table public.invest_rooms enable row level security;
alter table public.invest_players enable row level security;
alter table public.invest_submissions enable row level security;
revoke all on public.invest_rooms,public.invest_players,public.invest_submissions from public,anon,authenticated;
grant select on public.invest_rooms,public.invest_players,public.invest_submissions to anon;
grant insert(code,stage,round) on public.invest_rooms to anon;
grant update(stage,round) on public.invest_rooms to anon;
grant insert(room_id,name,balance) on public.invest_players to anon;
grant update(balance) on public.invest_players to anon;
grant insert(room_id,player_id,round,alloc,invested,gain,end_balance) on public.invest_submissions to anon;
-- PostgREST upserts require UPDATE privilege on every payload column; the trigger below protects identity.
grant update(room_id,player_id,round,alloc,invested,gain,end_balance) on public.invest_submissions to anon;
grant delete on public.invest_submissions to anon;
create policy rooms_read on public.invest_rooms for select to anon using (
 private.is_host(id) or (private.token_hash() is not null and code=coalesce(current_setting('request.headers',true)::jsonb->>'x-room-code',''))
);
create policy rooms_create on public.invest_rooms for insert to anon with check(private.token_hash() is not null and stage='lobby' and round=0);
create policy rooms_update on public.invest_rooms for update to anon using(private.is_host(id)) with check(private.is_host(id));
create policy players_read on public.invest_players for select to anon using(exists(select 1 from public.invest_rooms r where r.id=room_id));
create policy players_join on public.invest_players for insert to anon with check(
 private.token_hash() is not null and balance=2000000 and exists(select 1 from public.invest_rooms r where r.id=room_id and r.stage='lobby')
);
create policy players_host_update on public.invest_players for update to anon using(private.is_host(room_id)) with check(private.is_host(room_id));
create policy submissions_read on public.invest_submissions for select to anon using(private.is_host(room_id) or private.is_player(player_id));
create policy submissions_insert on public.invest_submissions for insert to anon with check(
 private.is_host(room_id) or (private.is_player(player_id) and gain=0 and end_balance=0 and
 exists(select 1 from public.invest_rooms r where r.id=room_id and r.stage='round' and r.round=invest_submissions.round))
);
create policy submissions_update on public.invest_submissions for update to anon using(
 private.is_host(room_id) or (private.is_player(player_id) and exists(select 1 from public.invest_rooms r where r.id=room_id and r.stage='round' and r.round=invest_submissions.round))
) with check(
 private.is_host(room_id) or (private.is_player(player_id) and gain=0 and end_balance=0 and
 exists(select 1 from public.invest_rooms r where r.id=room_id and r.stage='round' and r.round=invest_submissions.round))
);
create policy submissions_delete on public.invest_submissions for delete to anon using(private.is_host(room_id));
create function private.guard_submission() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP='UPDATE' and (new.room_id,new.player_id,new.round) is distinct from (old.room_id,old.player_id,old.round) then
 raise exception 'Submission identity cannot be changed'; end if;
 if not private.is_host(new.room_id) then
  if exists(select 1 from jsonb_each(new.alloc) e where e.key not in ('hwa','life','bank','car','pharm','steel','elec','net','tech','telecom') or e.value::text !~ '^[0-9]{1,9}$') then
   raise exception 'Invalid allocation'; end if;
 end if;
 return new;
end $$;
create trigger guard_submission before insert or update on public.invest_submissions for each row execute function private.guard_submission();
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.token_hash(), private.is_host(uuid), private.is_player(uuid) to anon;
notify pgrst,'reload schema';
