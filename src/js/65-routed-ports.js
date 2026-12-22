/* ---------- L3 switch (3650): routed ports ----------
   no switchport -> the port gets its own IP address, like a router port (d.sw[p].routed, address in d.if[p]).
   The frames stop at the port (peers in 02-network.js), it is in no VLAN and spanning tree skips it. */
CMDS.push(['no', 'switchport'], ['switchport'], ['no', 'ip', 'address'], ['no', 'ip', 'address', '*', '*'], ['no', 'ip', 'routing']);
for (let i = NOOP.length - 1; i >= 0; i--) if (NOOP[i].join(' ') == 'no ip address') NOOP.splice(i, 1);
/* no ip address: routers, sub-interfaces and interface vlan (loopbacks: 42-ccna-extras.js) */
function noIpAddress(d, m) {
  snap();
  const drop = x => { if (x) { x.ip = ''; x.mask = ''; delete x.dhcp } };
  if (m.svi) drop(d.svi?.[m.svi]);
  else if (m.s) drop((d.sub || []).find(s => s.p == m.p && s.v == m.s));
  else if (d.t == 'rt') (m.range || [m.p]).forEach(p => drop(d.if[p]));
  save();
  draw();
  return true
}
function cmdRoutedPort(d, c, m, say, next) {
  if (!m.ask && m.m == 'i' && m.lo == null && (d.t == 'rt' || m.svi) && /^no ip address( \S+ \S+)?$/.test(check(c).t || '')) return noIpAddress(d, m);
  if (d.t != 'sw' || m.ask) return next(d, c, m, say);
  const t = check(c).t || c.trim(), ok = () => { save(); draw(); return true }, bad = h => { say("% Invalid input detected at '^' marker." + (h ? '\n' + h : '')); return true };
  let r;
  if (m.m == 'c' && t == 'no ip routing' && d.model == '3650' && !d.l3) return ok();
  if (m.m == 'c' && t == 'no ip routing' && d.l3) { snap(); delete d.l3; oDrop(d); return ok() }
  if (m.m != 'i' || m.svi || m.lo != null) return next(d, c, m, say);
  const ps = m.range || [m.p], all = f => { snap(); d.sw = d.sw || {}; ps.forEach(p => { d.sw[p] = d.sw[p] || {}; f(p, d.sw[p]) }); return ok() };
  if (t == 'no switchport') {
    if (d.model != '3650') return bad('רמז: פורט מנותב (no switchport) קיים רק בסוויץ\' L3, למשל 3650.');
    return all((p, x) => { x.routed = true; ['mode', 'vlan', 'dtp', 'allowed', 'native', 'ps', 'voice'].forEach(k => delete x[k]) })
  }
  if (t == 'switchport') return all((p, x) => { delete x.routed; if (d.if[p]) d.if[p] = null });
  const routed = ps.every(p => d.sw?.[p]?.routed);
  if ((r = t.match(/^ip address (\S+) (\S+)$/))) {
    if (!routed) return bad('רמז: לפורט רגיל בסוויץ\' אין כתובת IP. בסוויץ\' 3650 כותבים קודם no switchport, או שמים את הכתובת ב-interface vlan.');
    if (ps.length > 1 || num(r[1]) == null || num(r[2]) == null) return bad();
    const clash = ips(d).find(f => f.p !== ps[0] && (same(f.ip, r[1], f.mask) || same(f.ip, r[1], r[2])));
    if (clash) return say('% ' + netOf(r[1], r[2]) + ' overlaps with ' + ifName(d, clash)), true;
    snap();
    d.if[ps[0]] = { ip: r[1], mask: r[2] };
    return ok()
  }
  if (/^no ip address/.test(t)) return routed ? all(p => d.if[p] = null) : true;
  if (routed && /^switchport /.test(t)) { say('% Command rejected: ' + ifLong(d, ps[0]) + ' not a switching port.'); return true }
  return next(d, c, m, say)
}
function cfgRoutedPort(d, next) {
  if (d.t != 'sw') return next(d);
  const L = next(d).split('\n');
  Object.keys(d.sw || {}).filter(p => d.sw[p].routed).forEach(p => {
    const f = d.if[p], h = 'interface ' + pname(d, +p), add = [' no switchport', f?.ip ? ' ip address ' + f.ip + ' ' + f.mask : ' no ip address'];
    if (L.includes(h)) blockEdit(L, h, b => add.concat(b));
    else blockAdd(L, h, add, /^(interface Vlan|router |ip )/)
  });
  return L.join('\n')
}
EXPL.unshift(
  ['i', /^no switchport$/, 'הופך את הפורט לפורט מנותב, כמו בנתב: אפשר לתת לו כתובת IP'],
  ['i', /^switchport$/, 'מחזיר את הפורט להיות פורט סוויץ\' רגיל']
);
