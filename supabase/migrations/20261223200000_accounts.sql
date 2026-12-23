-- Accounts, wallet, saves and purchases for RIFT3.
-- An account is opened with one tap and belongs to whoever holds its save code; only a hash of the code is kept here.
-- `login` stays empty until a player adds a sign-in (email, Google) later; with one, they may read their own rows and
-- nothing else. Nobody writes from the game: only the server (service_role) does, through the functions below, so a
-- changed game file can never make a coin or a gem.

create table public.players (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9a-f]{64}$'),
  login uuid unique references auth.users (id) on delete set null,
  coins bigint not null default 0 check (coins >= 0),
  gems bigint not null default 0 check (gems >= 0),
  room bigint not null default 20000,              -- how many more coins may come in right now; fills up again with time
  created_at timestamptz not null default now(),
  synced_at timestamptz not null default now()
);

-- Every coin and gem that ever moved. `ref` names the event it belongs to, so a repeated request changes nothing.
-- An amount of 0 marks a gift that was already taken before the account was opened.
create table public.ledger (
  id bigint generated always as identity primary key,
  player uuid not null references public.players (id) on delete cascade,
  currency text not null check (currency in ('coins', 'gems')),
  amount bigint not null,
  reason text not null check (char_length(reason) between 1 and 60),
  ref text not null check (char_length(ref) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (player, ref)
);
create index ledger_player_time on public.ledger (player, created_at desc);

-- The rest of the game's progress, as the phone keeps it. `rev` stops an old phone overwriting a newer save.
create table public.saves (
  player uuid primary key references public.players (id) on delete cascade,
  rev bigint not null default 1,
  data jsonb not null default '{}' check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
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
alter table public.saves enable row level security;
alter table public.purchases enable row level security;

revoke all on public.players, public.ledger, public.saves, public.purchases from anon, authenticated;
grant select (id, login, coins, gems, created_at, synced_at) on public.players to authenticated;
grant select on public.ledger, public.saves, public.purchases to authenticated;
grant all on public.players, public.ledger, public.saves, public.purchases to service_role;

create policy own_player on public.players for select to authenticated using (login = (select auth.uid()));
create policy own_ledger on public.ledger for select to authenticated using (player in (select id from public.players where login = (select auth.uid())));
create policy own_save on public.saves for select to authenticated using (player in (select id from public.players where login = (select auth.uid())));
create policy own_purchases on public.purchases for select to authenticated using (player in (select id from public.players where login = (select auth.uid())));

-- Opens an account with what the phone has. `marks`: names of gifts already taken, so they are not given a second time.
create function public.account_open(c text, c0 bigint, g0 bigint, marks text[], d jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me uuid;
begin
  insert into public.players (code, coins, gems) values (c, c0, g0) returning id into me;
  insert into public.ledger (player, currency, amount, reason, ref) values (me, 'coins', c0, 'from the phone', 'open:coins'), (me, 'gems', g0, 'from the phone', 'open:gems');
  insert into public.ledger (player, currency, amount, reason, ref) select me, 'gems', 0, 'before the account', m from unnest(marks) m on conflict (player, ref) do nothing;
  insert into public.saves (player, data) values (me, d);
  return jsonb_build_object('coins', c0, 'gems', g0, 'rev', 1);
end $$;

-- One visit of the game: takes over the coins and gems that moved, stores the save if it was made from the newest one,
-- and answers with what the account holds now. Null: no such account. A save that lost to a newer one gets that one back.
-- moves: [[ref, 'coins' or 'gems', amount, reason], ...], oldest first. The server has checked where gems come from.
create function public.account_sync(c text, moves jsonb, base bigint, d jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me public.players; m jsonb; n bigint; bal bigint; no text[] := '{}'; now_rev bigint; old jsonb; hours numeric;
begin
  select * into me from public.players where code = c for update;
  if not found then return null; end if;
  hours := greatest(0, extract(epoch from now() - me.synced_at)) / 3600;
  me.room := least(400000, me.room + floor(hours * 50000));
  for m in select value from jsonb_array_elements(moves) loop
    n := (m ->> 2)::bigint; bal := case m ->> 1 when 'coins' then me.coins when 'gems' then me.gems end;
    if exists (select 1 from public.ledger where player = me.id and ref = m ->> 0) then continue; end if;
    if bal + n < 0 or (m ->> 1 = 'coins' and n > me.room) then no := no || (m ->> 0); continue; end if;
    insert into public.ledger (player, currency, amount, reason, ref) values (me.id, m ->> 1, n, m ->> 3, m ->> 0);
    if m ->> 1 = 'coins' then me.coins := me.coins + n; me.room := me.room - greatest(n, 0); else me.gems := me.gems + n; end if;
  end loop;
  update public.players set coins = me.coins, gems = me.gems, room = me.room, synced_at = now() where id = me.id;
  select rev, data into now_rev, old from public.saves where player = me.id;
  if base = now_rev then
    if d is not null then update public.saves set data = d, rev = rev + 1, updated_at = now() where player = me.id returning rev into now_rev; end if;
    old := null;
  end if;
  return jsonb_build_object('coins', me.coins, 'gems', me.gems, 'rev', now_rev, 'refused', to_jsonb(no), 'save', old);
end $$;

-- A new save code in place of the old one, which stops working at once.
create function public.account_code(c text, fresh text) returns boolean
language plpgsql security invoker set search_path = '' as $$ begin update public.players set code = fresh where code = c; return found; end $$;

-- Deletes the account and everything in it. Payments stay on record without a name.
create function public.account_close(c text) returns boolean
language plpgsql security invoker set search_path = '' as $$ begin delete from public.players where code = c; return found; end $$;

-- Gems for a payment that the server has checked with the shop. The same receipt twice gives nothing the second time.
create function public.account_paid(c text, shop text, slip text, what text, g bigint) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare me public.players; made bigint;
begin
  select * into me from public.players where code = c for update;
  if not found or g <= 0 then return null; end if;
  insert into public.purchases (player, provider, receipt, product) values (me.id, shop, slip, what) on conflict (provider, receipt) do nothing returning id into made;
  if made is null then return me.gems; end if;
  insert into public.ledger (player, currency, amount, reason, ref) values (me.id, 'gems', g, 'bought ' || what, 'paid:' || made);
  update public.players set gems = gems + g where id = me.id; return me.gems + g;
end $$;

revoke execute on function public.account_open(text, bigint, bigint, text[], jsonb), public.account_sync(text, jsonb, bigint, jsonb), public.account_code(text, text), public.account_close(text), public.account_paid(text, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.account_open(text, bigint, bigint, text[], jsonb), public.account_sync(text, jsonb, bigint, jsonb), public.account_code(text, text), public.account_close(text), public.account_paid(text, text, text, text, bigint) to service_role;
