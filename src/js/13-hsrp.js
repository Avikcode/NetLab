/* HSRP (OSPF is in 49-ospf.js) */
WORDS.push('standby', 'priority', 'preempt', 'area', 'router-id', 'passive-interface', 'neighbor');


/* d.hsrp = {key: group}: key = interface key (0, '0.10', 'v10'), and 'key:N' for more groups on the same interface.
   h = {g, ip, pri, pre, act, tr:[[what, decrement]], x:[other lines], k:'vrrp'|'glbp' (none = HSRP)} */
const hBase = k => k.split(':')[0];
function hsrpIf(r, k) {
  k = hBase(k);
  if (k[0] == 'v') { const s = r.svi?.[k.slice(1)]; return s && !s.off ? s : null }
  const [p, v] = k.split('.');
  if (r.down?.[p] || r.sw?.[p]?.off || !linked(r, +p)) return null;
  return v ? (r.sub || []).find(s => s.p == p && s.v == v && !s.off) : r.if[p] || {}
}
function vip(x, p, a, t) {
  const k = String(subK(x, p, t));
  return Object.entries(x.hsrp || {}).some(([q, h]) => (hBase(q) == k || hBase(q) == String(p)) && h.ip == a && hsrpIf(x, q) && active(a, h.g) == x)
}
/* priority after "track": every tracked interface/object that is down takes its decrement off */
const hsrpPri = (r, h) => (h.pri ?? 100) - (h.tr || []).reduce((n, [w, dec]) => n + (trackUp(r, w) ? 0 : dec), 0);
function active(ip, g) {
  const c = S.d.filter(r => Object.entries(r.hsrp || {}).some(([k, h]) => h.ip == ip && h.g == g && hsrpIf(r, k)));
  const e = r => Object.entries(r.hsrp).find(([, h]) => h.ip == ip && h.g == g),
    h = r => e(r)[1],
    pri = r => hsrpPri(r, h(r)),
    addr = r => num(hsrpIf(r, e(r)[0])?.ip) || 0;
  const best = c.slice().sort((a, b) => pri(b) - pri(a) || addr(b) - addr(a))[0];
  let cur = c.find(r => h(r).act);
  if (!cur || best && h(best).pre && pri(best) > pri(cur)) cur = best;
  S.d.forEach(r => {
    for (const k in r.hsrp || {})
      if (r.hsrp[k].ip == ip && r.hsrp[k].g == g) r.hsrp[k].act = r == cur
  });
  return cur
}
const wild = (a, n) => ((num(a) | n.w) >>> 0) == ((num(n.ip) | n.w) >>> 0);
/* layer of extra() - priority order: 90-layers.js */
function cmdHsrp(d, c, m, say, next) {
  if (d.t != 'rt' || m.ask) return next(d, c, m, say);
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  if (m.m == 'i' && (r = c.match(/^standby\s+(\d+)\s+(ip|priority|preempt)(?:\s+(\S+))?$/i))) {
    const k = r[2].toLowerCase();
    if (k == 'ip' && num(r[3]) == null || k == 'priority' && !(+r[3] >= 0 && +r[3] < 256)) {
      say('% Invalid input');
      return true
    }
    snap();
    d.hsrp = d.hsrp || {};
    const h = d.hsrp[m.p] = d.hsrp[m.p] || {
      g: +r[1]
    };
    h.g = +r[1];
    if (k == 'ip') h.ip = r[3];
    else if (k == 'priority') h.pri = +r[3];
    else h.pre = true;
    return done()
  }
  if (/^sh\w*\s+standby/i.test(c)) {
    say(Object.entries(d.hsrp || {}).filter(([, h]) => h.ip).map(([p, h]) => pname(d, +p) + '  grp ' + h.g + '  pri ' + (h.pri ?? 100) + (h.pre ? ' P' : '') + '  ' + (vip(d, +p, h.ip) ? 'Active' : d.down?.[p] ? 'Init' : 'Standby') + '  VIP ' + h.ip).join('\n') || '(ריק)');
    return true
  }
  if (/^(help|\?)$/.test(c)) say('standby 1 ip VIP, standby 1 priority N, standby 1 preempt, sh standby');
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgHsrp(d, next) {
  const o = [next(d)];
  for (const p in d.hsrp || {}) {
    const h = d.hsrp[p], w = (h.k || 'standby') + ' ' + h.g;
    o.push('interface ' + keyNm(d, hBase(p)), ...[h.ip && ' ' + w + ' ip ' + h.ip, h.pri != null && ' ' + w + ' priority ' + h.pri, h.pre && h.k != 'vrrp' && ' ' + w + ' preempt' + (h.del ? ' delay minimum ' + h.del : ''),
      ...(h.tr || []).map(([t, n]) => ' ' + w + ' track ' + t + (h.k || /^\d/.test(t) ? ' decrement ' + n : n == 10 ? '' : ' ' + n)), ...(h.x || []).map(x => ' ' + w + ' ' + x)].filter(Boolean))
  }
  return o.join('\n')
}
