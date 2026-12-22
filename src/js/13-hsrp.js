/* HSRP (OSPF is in 49-ospf.js) */
WORDS.push('standby', 'priority', 'preempt', 'area', 'router-id', 'passive-interface', 'neighbor');

function vip(x, p, a) {
  const h = x.hsrp?.[p];
  return !!h && h.ip == a && !x.down?.[p] && active(a, h.g) == x
}

function active(ip, g) {
  const c = S.d.filter(r => Object.entries(r.hsrp || {}).some(([p, h]) => h.ip == ip && h.g == g && !r.down?.[p] && linked(r, +p)));
  const h = r => Object.values(r.hsrp).find(h => h.ip == ip && h.g == g),
    pri = r => h(r).pri ?? 100,
    addr = r => num(r.if[+Object.keys(r.hsrp).find(p => r.hsrp[p] == h(r))]?.ip) || 0;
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
    const h = d.hsrp[p];
    o.push('interface ' + pname(d, +p), ...[h.ip && ' standby ' + h.g + ' ip ' + h.ip, h.pri != null && ' standby ' + h.g + ' priority ' + h.pri, h.pre && ' standby ' + h.g + ' preempt'].filter(Boolean))
  }
  return o.join('\n')
}
