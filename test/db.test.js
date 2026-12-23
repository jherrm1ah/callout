// The database plan (supabase/migrations), run on a private Postgres that lives only as long as this test.
// Skipped where no Postgres is installed.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const base = '/usr/lib/postgresql', ver = fs.existsSync(base) ? fs.readdirSync(base).sort().pop() : null, bin = ver && path.join(base, ver, 'bin'), root = process.getuid && process.getuid() === 0;
const id = root ? ['-u', '-g'].map((f) => +spawnSync('id', [f, 'postgres']).stdout) : null, who = id ? { uid: id[0], gid: id[1] } : {};
test('accounts, wallet and saves', { skip: !bin && 'no Postgres here' }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riftdb-')); if (id) fs.chownSync(dir, id[0], id[1]); const data = path.join(dir, 'd'), run = (c, a, o = {}) => spawnSync(path.join(bin, c), a, { encoding: 'utf8', cwd: dir, ...who, ...o });
  assert.equal(run('initdb', ['-D', data, '-U', 'boss', '-A', 'trust', '--no-sync']).status, 0);
  assert.equal(run('pg_ctl', ['-D', data, '-w', '-l', path.join(dir, 'log'), '-o', `-k ${dir} -c listen_addresses='' -c fsync=off`, 'start'], { stdio: 'ignore' }).status, 0);
  t.after(() => { run('pg_ctl', ['-D', data, '-m', 'immediate', 'stop'], { stdio: 'ignore' }); fs.rmSync(dir, { recursive: true, force: true }); });
  const args = ['-h', dir, '-U', 'boss', '-d', 'postgres', '-XqAt', '-v', 'ON_ERROR_STOP=1'], sql = (q) => { const r = run('psql', args, { input: q }); return r.status ? 'ERR ' + r.stderr.replace(/^.*?ERROR:\s*/s, '').split('\n')[0] : r.stdout.trim(); };
  const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b';
  // What a Supabase project has before the first migration.
  assert.equal(sql(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth, public to anon, authenticated, service_role;`), '');
  const M = path.join(__dirname, '../supabase/migrations'); for (const f of fs.readdirSync(M).sort()) assert.equal(sql(fs.readFileSync(path.join(M, f), 'utf8')), '', f);
  sql(`insert into auth.users values ('${A}'), ('${B}'); insert into public.players (id, coins, gems) values ('${A}', 1000, 50), ('${B}', 7, 0);`);
  const srv = (q) => sql('set role service_role; ' + q), as = (u, q) => sql(`set role authenticated; set test.uid = '${u}'; ` + q);
  await t.test('the same event counts once', () => { assert.equal(srv(`select wallet_move('${A}','coins',500,'race','race:1')`), '1500'); assert.equal(srv(`select wallet_move('${A}','coins',500,'race','race:1')`), '1500'); });
  await t.test('nobody goes below zero, and a refused move leaves no trace', () => { assert.match(srv(`select wallet_move('${A}','gems',-51,'x','x:1')`), /^ERR short/); assert.equal(srv(`select gems from players where id='${A}'`), '50'); assert.equal(srv(`select count(*) from ledger where ref='x:1'`), '0'); });
  await t.test('things are bought once, and Mythic levels one by one', () => {
    assert.equal(srv(`select buy_item('${A}','skin','stealth',1,'coins',600)`), '900'); assert.equal(srv(`select buy_item('${A}','skin','stealth',1,'coins',600)`), '900');
    assert.match(srv(`select buy_item('${A}','mythic','m1',3,'gems',10)`), /one level/); assert.equal(srv(`select buy_item('${A}','mythic','m1',1,'gems',20)`), '30'); assert.equal(srv(`select buy_item('${A}','mythic','m1',2,'gems',20)`), '10'); assert.match(srv(`select buy_item('${A}','mythic','m1',3,'gems',20)`), /short/); assert.equal(srv(`select level from items where item='m1'`), '2');
  });
  await t.test('an old phone cannot overwrite a newer save', () => { assert.equal(srv(`select put_save('${A}',0,'{"a":1}')`), '1'); assert.equal(srv(`select put_save('${A}',1,'{"a":2}')`), '2'); assert.equal(srv(`select put_save('${A}',1,'{"a":9}')`), ''); assert.equal(srv(`select data->>'a' from saves`), '2'); });
  await t.test('a player sees only themselves and can change nothing', () => {
    assert.equal(as(A, 'select count(*) from players'), '1'); assert.equal(as(B, 'select coins from players'), '7'); assert.equal(as(B, 'select count(*) from ledger'), '0');
    for (const q of [`update players set gems = 9999`, `insert into items (player, kind, item) values ('${B}','skin','ink')`, `delete from ledger`, `select wallet_move('${B}','gems',999,'x','y')`, `select buy_item('${B}','skin','ink',1,'coins',0)`, `select put_save('${B}',0,'{}')`]) assert.match(as(B, q), /^ERR permission denied/, q);
    for (const n of ['players', 'ledger', 'items', 'saves', 'seasons', 'purchases']) assert.match(sql(`set role anon; select * from ${n}`), /^ERR permission denied/);
  });
  await t.test('twenty phones at once spend the same money only once', async () => {
    sql(`update players set coins = 1000 where id='${B}'`); await Promise.all([...Array(20)].map((_, i) => new Promise((ok) => { const p = spawn(path.join(bin, 'psql'), args.filter((a) => a !== '-v' && a !== 'ON_ERROR_STOP=1').concat('-c', `select public.wallet_move('${B}','coins',-300,'race','rush:${i}')`), { stdio: 'ignore', cwd: dir, ...who }); p.on('exit', ok); })));
    assert.equal(sql(`select coins from players where id='${B}'`), '100'); assert.equal(sql(`select count(*) from ledger where ref like 'rush:%'`), '3');
  });
  await t.test('one receipt is one purchase, whoever sends it', () => { assert.equal(srv(`insert into purchases (player, provider, receipt, product) values ('${A}','google','r1','g100')`), ''); assert.match(srv(`insert into purchases (player, provider, receipt, product) values ('${B}','google','r1','g100')`), /duplicate key/); });
});
