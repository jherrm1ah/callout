// A private Postgres for tests: it lives in a temporary folder, answers only on a socket there, and is gone afterwards.
// null where no Postgres is installed.
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, spawn } = require('child_process');
const base = '/usr/lib/postgresql', ver = fs.existsSync(base) ? fs.readdirSync(base).sort().pop() : null, bin = ver && path.join(base, ver, 'bin'), root = process.getuid && process.getuid() === 0;
function start() {
  if (!bin) return null; const id = root ? ['-u', '-g'].map((f) => +spawnSync('id', [f, 'postgres']).stdout) : null, who = id ? { uid: id[0], gid: id[1] } : {};
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riftdb-')); if (id) fs.chownSync(dir, id[0], id[1]); const data = path.join(dir, 'd'), run = (c, a, o = {}) => spawnSync(path.join(bin, c), a, { encoding: 'utf8', cwd: dir, ...who, ...o });
  if (run('initdb', ['-D', data, '-U', 'boss', '-A', 'trust', '--no-sync']).status) throw new Error('initdb failed');
  if (run('pg_ctl', ['-D', data, '-w', '-l', path.join(dir, 'log'), '-o', `-k ${dir} -c listen_addresses='' -c fsync=off`, 'start'], { stdio: 'ignore' }).status) throw new Error('Postgres did not start');
  const args = ['-h', dir, '-U', 'boss', '-d', 'postgres', '-XqAt', '-v', 'ON_ERROR_STOP=1'], bad = (s) => 'ERR ' + s.replace(/^.*?ERROR:\s*/s, '').split('\n')[0];
  const sql = (q) => { const r = run('psql', args, { input: q }); return r.status ? bad(r.stderr) : r.stdout.trim(); };
  /** The same without waiting, for many at once. */
  const later = (q) => new Promise((ok) => { let o = '', e = ''; const p = spawn(path.join(bin, 'psql'), args, { cwd: dir, ...who }); p.stdout.on('data', (d) => o += d); p.stderr.on('data', (d) => e += d); p.on('close', (c) => ok(c ? bad(e) : o.trim())); p.stdin.end(q); });
  const stop = () => { run('pg_ctl', ['-D', data, '-m', 'immediate', 'stop'], { stdio: 'ignore' }); fs.rmSync(dir, { recursive: true, force: true }); };
  /** What a Supabase project has before the first migration, then ours. Returns what went wrong, or ''. */
  function setup() {
    let e = sql(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth, public to anon, authenticated, service_role;`);
    const M = path.join(__dirname, '../supabase/migrations'); for (const f of fs.readdirSync(M).sort()) e = e || sql(fs.readFileSync(path.join(M, f), 'utf8')); return e;
  }
  /** Stands in for server/accounts.js Rest: the same calls, straight to this database, as the server's role. */
  const lit = (v) => v == null ? 'null' : typeof v === 'number' ? String(v) : `'${(typeof v === 'string' ? v : JSON.stringify(v)).replace(/'/g, "''")}'`;
  const db = { calls: 0, async rpc(name, a) { db.calls++; const q = Object.entries(a).map(([k, v]) => `${k} => ${k === 'marks' ? `array(select jsonb_array_elements_text(${lit(v)}))::text[]` : lit(v) + (typeof v === 'object' && v ? '::jsonb' : '')}`), r = await later(`set role service_role; select to_jsonb(public.${name}(${q.join(', ')}));`); if (r.startsWith('ERR')) throw new Error(r); return r ? JSON.parse(r) : null; } };
  return { sql, later, stop, setup, db, dir };
}
module.exports = { start, has: !!bin };
