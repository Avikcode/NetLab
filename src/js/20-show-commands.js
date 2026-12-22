/* DHCP exclusions and more show commands */
CMDS.push(['ip', 'dhcp', 'excluded-address', '*'], ['show', 'ip', 'dhcp', 'binding'], ['show', 'ip', 'dhcp', 'pool'], ['show', 'mac', 'address-table'], ['show', 'interfaces'], ['show', 'interfaces', 'status'], ['show', 'interfaces', 'trunk'], ['show', 'interfaces', '*'], ['show', 'version'], ['show', 'ip', 'protocols'], ['show', 'cdp', 'neighbors'], ['show', 'history'], ['show', 'ip', 'ssh']);
const mac = (x, p) => {
  const h = (x.id * 16 + p).toString(16).padStart(6, '0');
  return '00a0.c9' + h.slice(0, 2) + '.' + h.slice(2)
};
const status = (d, p) => !linked(d, p) ? 'notconnect' : d.t == 'sw' ? (d.sw?.[p]?.off ? (d.sw[p].err ? 'err-disabled' : 'disabled') : peerDown(d, p) ? 'notconnect' : 'connected') : (d.down?.[p] ? 'administratively down' : peerDown(d, p) ? 'down' : 'up');
/* layer of extra() - priority order: 90-layers.js */
function cmdShowCommands(d, c, m, say, next) {
  if (m.ask || d.t != 'rt' && d.t != 'sw') return next(d, c, m, say);
  let r;
  const cfg = m.m != '>' && m.m != '#',
    all = Object.keys;
  if (d.t == 'rt' && (r = c.match(/^ip\s+dhcp\s+excluded-address\s+(\S+)(?:\s+(\S+))?$/i)) && cfg) {
    if (num(r[1]) == null || r[2] && num(r[2]) == null) {
      say('% Invalid address');
      return true
    }
    snap();
    (d.excl = d.excl || []).push({
      a: r[1],
      b: r[2] || r[1]
    });
    save();
    return true
  }
  if (!/^sh/i.test(c)) return next(d, c, m, say);
  if ((d.t == 'rt' || d.l3) && /^sh\w*\s+ip\s+dhcp\s+bind/i.test(c)) {
    say('IP address      Client        \n' + (d.binds || []).map(b => b.ip.padEnd(16) + b.name).join('\n'));
    return true
  }
  if ((d.t == 'rt' || d.l3) && /^sh\w*\s+ip\s+dhcp\s+pool/i.test(c)) {
    say((d.pools || []).map(q => 'Pool ' + q.name + ': network ' + (q.net || '-') + ' ' + (q.mask || '') + ', default-router ' + (q.gw || '-') + ', dns ' + (q.dns || '-')).join('\n') + (d.excl?.length ? '\nExcluded: ' + d.excl.map(x => x.a + (x.a == x.b ? '' : ' - ' + x.b)).join(', ') : '') || '(ריק)');
    return true
  }
  if (d.t == 'sw' && /^sh\w*\s+mac/i.test(c)) {
    const o = [];
    for (let p = 0; p < 24; p++)
      if (linked(d, p) && !d.sw?.[p]?.off) peers(d, p).forEach(([x, q, tag]) => {
        if (x != d && x.t != 'sw') o.push(String(d.sw?.[p]?.mode == 'trunk' ? tag : d.sw?.[p]?.vlan || 1).padEnd(6) + mac(x, q) + '  DYNAMIC  f0/' + (p + 1))
      });
    say('Vlan  Mac Address     Type     Port\n' + (o.join('\n') || '(ריק)'));
    return true
  }
  if (/^sh\w*\s+int\w*\s+(stat|trunk)/i.test(c)) {
    const trunk = /trunk/i.test(c);
    if (trunk && d.t != 'sw') {
      say('(ריק)');
      return true
    }
    say((trunk ? 'Port   Mode' : 'Port   Status          Vlan') + '\n' + [...Array(ports(d)).keys()].filter(p => !trunk || d.sw?.[p]?.mode == 'trunk').map(p => pname(d, p).padEnd(7) + (trunk ? 'on' : status(d, p).padEnd(16) + (d.t == 'sw' ? (d.sw?.[p]?.mode == 'trunk' ? 'trunk' : d.sw?.[p]?.vlan || 1) : 'routed'))).join('\n'));
    return true
  }
  if (/^sh\w*\s+int\w*(\s+\S+)?$/i.test(c)) {
    say([...Array(ports(d)).keys()].map(p => pname(d, p) + ' is ' + status(d, p) + (d.t == 'rt' && d.if[p]?.ip ? ', address ' + d.if[p].ip + ' ' + d.if[p].mask : '')).join('\n'));
    return true
  }
  if (/^sh\w*\s+ver/i.test(c)) {
    say('NetLab simulated ' + (d.t == 'rt' ? 'router' : 'switch') + ' ' + (d.model || (d.t == 'rt' ? 2911 : 2960)) + '\nHostname: ' + d.name + '\nInterfaces: ' + ports(d));
    return true
  }
  if (d.t == 'rt' && /^sh\w*\s+ip\s+proto/i.test(c)) {
    say(d.ospf ? 'Routing Protocol is "ospf 1"\nRouter ID ' + (d.rid || '-') + '\nRouting for Networks:\n' + (d.onets || []).map(n => '  ' + n.ip + ' ' + [24, 16, 8, 0].map(s => n.w >>> s & 255).join('.') + ' area ' + n.area).join('\n') + (d.passive?.length ? '\nPassive: ' + d.passive.map(p => pname(d, p)).join(', ') : '') : '(אין פרוטוקולי ניתוב פעיל)');
    return true
  }
  if (/^sh\w*\s+cdp\s+nei/i.test(c)) {
    say('Device ID   Local Intf   Remote Intf\n' + S.l.filter(l => l.a == d.id || l.b == d.id).map(l => {
      const a = l.a == d.id,
        x = dev(a ? l.b : l.a);
      return x.name.padEnd(12) + pname(d, a ? l.ap : l.bp).padEnd(13) + pname(x, a ? l.bp : l.ap)
    }).join('\n'));
    return true
  }
  if (/^sh\w*\s+hist/i.test(c)) {
    say((d.hist || []).slice(-20).join('\n') || '(ריק)');
    return true
  }
  if (/^sh\w*\s+ip\s+ssh/i.test(c)) {
    say(d.rsa && d.domain ? 'SSH Enabled - version 2.0' : 'SSH Disabled');
    return true
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgShowCommands(d, next) {
  const o = [next(d)];
  (d.excl || []).forEach(x => o.push('ip dhcp excluded-address ' + x.a + (x.a == x.b ? '' : ' ' + x.b)));
  return o.join('\n')
}
