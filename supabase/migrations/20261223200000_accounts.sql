-- Accounts, wallet, items, saves, seasons and purchases for RIFT3.
-- A player may read their own rows and nothing else. Nobody writes from the game: only the server (service_role) does,
-- through the functions below, so a changed game file can never make a coin or a gem.

create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Driver' check (char_length(name) between 1 and 24),
  coins bigint not null default 0 check (coins >= 0),
  gems bigint not null default 0 check (gems >= 0),
  xp bigint not null default 0 check (xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Every coin and gem that ever moved. `ref` names the event it belongs to, so a repeated request changes nothing.
create table public.ledger (
  id bigint generated always as identity primary key,
  player uuid not null references public.players (id) on delete cascade,
  currency text not null check (currency in ('coins', 'gems')),
  amount bigint not null check (amount <> 0),
  reason text not null check (char_length(reason) between 1 and 60),
  ref text not null check (char_length(ref) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (player, ref)
);
create index ledger_player_time on public.ledger (player, created_at desc);

create table public.items (
  player uuid not null references public.players (id) on delete cascade,
  kind text not null check (kind in ('skin', 'gun', 'skill', 'racer', 'mythic', 'bundle', 'pass')),
  item text not null check (char_length(item) between 1 and 40),
  level smallint not null default 1 check (level between 1 and 5),
  got_at timestamptz not null default now(),
  primary key (player, kind, item)
);

-- Settings, set-ups and progress that are worth nothing in the shop. `rev` stops an old phone overwriting a newer save.
create table public.saves (
  player uuid primary key references public.players (id) on delete cascade,
  rev bigint not null default 1,
  data jsonb not null default '{}' check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);

create table public.seasons (
  player uuid not null references public.players (id) on delete cascade,
  season int not null check (season > 0),
  points bigint not null default 0 check (points >= 0),
  primary key (player, season)
);

-- One row per payment, named by the shop that took the money: the same receipt can never be used twice, by anybody.
create table public.purchases (
  id bigint generated always as identity primary key,
  player uuid references public.players (id) on delete set null,
  provider text not null check (provider in ('google', 'stripe')),
  receipt text not null,
  product text not null,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at timestamptz not null default now(),
  unique (provider, receipt)
);
create index purchases_player on public.purchases (player);

alter table public.players enable row level security;
alter table public.ledger enable row level security;
alter table public.items enable row level security;
alter table public.saves enable row level security;
alter table public.seasons enable row level security;
alter table public.purchases enable row level security;

revoke all on public.players, public.ledger, public.items, public.saves, public.seasons, public.purchases from anon, authenticated;
grant select on public.players, public.ledger, public.items, public.saves, public.seasons, public.purchases to authenticated;
grant all on public.players, public.ledger, public.items, public.saves, public.seasons, public.purchases to service_role;

create policy own_player on public.players for select to authenticated using (id = (select auth.uid()));
create policy own_ledger on public.ledger for select to authenticated using (player = (select auth.uid()));
create policy own_items on public.items for select to authenticated using (player = (select auth.uid()));
create policy own_save on public.saves for select to authenticated using (player = (select auth.uid()));
create policy own_season on public.seasons for select to authenticated using (player = (select auth.uid()));
create policy own_purchases on public.purchases for select to authenticated using (player = (select auth.uid()));

-- Moves coins or gems. Returns the new balance. The same ref twice is one move; too little money is an error ('short').
create function public.wallet_move(p uuid, cur text, n bigint, why text, r text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare bal bigint; fresh boolean;
begin
  select case cur when 'coins' then coins when 'gems' then gems end into bal from public.players where id = p for update;
  if not found then raise exception 'no player' using errcode = 'P0002'; end if;
  insert into public.ledger (player, currency, amount, reason, ref) values (p, cur, n, why, r) on conflict (player, ref) do nothing;
  fresh := found; if not fresh then return bal; end if;
  if bal + n < 0 then raise exception 'short' using errcode = 'P0001'; end if;
  if cur = 'coins' then update public.players set coins = coins + n, updated_at = now() where id = p; else update public.players set gems = gems + n, updated_at = now() where id = p; end if;
  return bal + n;
end $$;

-- Buys one thing, or raises a Mythic skin by one level: money and item move together or not at all.
create function public.buy_item(p uuid, k text, i text, lvl int, cur text, price bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare bal bigint; has int;
begin
  if price < 0 then raise exception 'bad price' using errcode = '22023'; end if;
  select case cur when 'coins' then coins when 'gems' then gems end into bal from public.players where id = p for update;
  if not found then raise exception 'no player' using errcode = 'P0002'; end if;
  select level into has from public.items where player = p and kind = k and item = i;
  if coalesce(has, 0) >= lvl then return bal; end if;
  if lvl <> coalesce(has, 0) + 1 then raise exception 'one level at a time' using errcode = '22023'; end if;
  if price > 0 then bal := public.wallet_move(p, cur, -price, k || ' ' || i, 'buy:' || k || ':' || i || ':' || lvl); end if;
  insert into public.items (player, kind, item, level) values (p, k, i, lvl) on conflict (player, kind, item) do update set level = excluded.level;
  return bal;
end $$;

-- Stores a save if it was made from the newest one. Returns the new revision, or null when another phone was first.
create function public.put_save(p uuid, base bigint, d jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  if base = 0 then insert into public.saves (player, data) values (p, d) on conflict (player) do nothing returning rev into v; return v; end if;
  update public.saves set data = d, rev = rev + 1, updated_at = now() where player = p and rev = base returning rev into v; return v;
end $$;

revoke execute on function public.wallet_move(uuid, text, bigint, text, text), public.buy_item(uuid, text, text, int, text, bigint), public.put_save(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.wallet_move(uuid, text, bigint, text, text), public.buy_item(uuid, text, text, int, text, bigint), public.put_save(uuid, bigint, jsonb) to service_role;
