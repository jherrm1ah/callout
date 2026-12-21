// Per-instance counters in Prometheus text format. Scrape every instance; sum in your dashboards.
class Metrics {
  constructor() { this.c = new Map(); this.h = new Map(); }
  inc(name, labels = {}, n = 1) { const k = key(name, labels); this.c.set(k, (this.c.get(k) || 0) + n); }
  /** Record a duration in milliseconds (summary: count, sum, max). */
  observe(name, ms) {
    const s = this.h.get(name) || { count: 0, sum: 0, max: 0 };
    s.count++; s.sum += ms; s.max = Math.max(s.max, ms); this.h.set(name, s);
  }
  text() {
    const out = [];
    for (const [k, v] of [...this.c].sort()) out.push(`${k} ${v}`);
    for (const [n, s] of [...this.h].sort()) out.push(`${n}_ms_count ${s.count}`, `${n}_ms_sum ${Math.round(s.sum)}`, `${n}_ms_max ${Math.round(s.max)}`);
    return out.join('\n') + '\n';
  }
}
function key(name, labels) {
  const l = Object.entries(labels).map(([k, v]) => `${k}="${String(v).replace(/["\\\n]/g, '_')}"`).join(',');
  return 'callout_' + name + (l ? `{${l}}` : '');
}
module.exports = { Metrics };
