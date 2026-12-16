/* A computer/server that gets an IP of a network that already exists in the lab:
   recognize the network, fill in the empty mask / default gateway / DNS, and say if the
   switch port it is plugged into is in a different VLAN than that network. */
function netOfIp(d, ip) {
  /* a router (or L3 switch) interface in that network: it is the gateway */
  for (const x of S.d) {
    if (x === d || !(x.t == 'rt' || x.l3)) continue;
    const f = ips(x).find(f => !isLo(f.p) && same(f.ip, ip, f.mask));
    if (f) return { mask: f.mask, gw: f.ip, vlan: subVlan(x, f), by: x.name + ' ' + ifName(x, f) };
  }
  /* another host in that network */
  for (const x of S.d) {
    if (x === d || (x.t != 'pc' && x.t != 'sv')) continue;
    const f = x.if[0];
    if (f?.ip && f.mask && same(f.ip, ip, f.mask)) return { mask: f.mask, gw: x.gw || '', dns: x.dns || '', vlan: hostVlan(x), by: x.name };
  }
  return null
}
function hostJoin(d) {
  const f = iface(d, 0), ip = f.ip;
  if (!ip || num(ip) == null || d.dhcpOn) return null;
  const n = netOfIp(d, ip);
  if (!n) return null;
  if (!n.dns) n.dns = S.d.find(x => x !== d && (x.t == 'pc' || x.t == 'sv') && x.dns && x.if[0]?.ip && same(x.if[0].ip, ip, n.mask))?.dns;
  const done = [];
  if (!f.mask) { f.mask = n.mask; done.push('מסכה ' + n.mask) }
  if (!d.gw && n.gw) { d.gw = n.gw; done.push('שער ' + n.gw) }
  if (!d.dns && n.dns) { d.dns = n.dns; done.push('DNS ' + n.dns) }
  const lines = [];
  if (done.length) lines.push(d.name + ' שייך לרשת ' + netOf(ip, f.mask) + '/' + maskLen(f.mask) + ' (כמו ' + n.by + '). הושלם אוטומטית: ' + done.join(', ') + '.');
  /* VLAN check: the port on the switch must be in the VLAN of that network */
  const mine = hostVlan(d), l = S.l.find(l => l.a == d.id || l.b == d.id);
  if (n.vlan != null && mine != null && mine != n.vlan && l) {
    const [s, p] = l.a == d.id ? [dev(l.b), l.bp] : [dev(l.a), l.ap];
    lines.push('שימו לב: הכתובת שייכת ל-VLAN ' + n.vlan + ', אבל הפורט ' + pname(s, p) + ' ב-' + s.name + ' נמצא ב-VLAN ' + mine + '. כדי ש-' + d.name + ' יעבוד, בסוויץ\':\n  interface ' + pname(s, p) + '\n   switchport mode access\n   switchport access vlan ' + n.vlan)
  }
  return lines.length ? lines.join('\n') : null
}
$('#side').addEventListener('change', e => {
  const k = e.target.dataset?.k, d = cur();
  if (k != 'ip' || !d || (d.t != 'pc' && d.t != 'sv')) return;
  const msg = hostJoin(d);
  if (!msg) return;
  save();
  draw();
  panel();
  out(d, msg + '\n')
});
