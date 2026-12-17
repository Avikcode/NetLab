/* CCNA extras: Cisco-format show commands, loopback interfaces, more security,
   OSPF, switch and IPv6 commands.
   Loopbacks live in d.lo = {N: {ip, mask, off, desc, area, v6}} and appear in ips(d) with p 'loN'. */
CMDS.push(
  ['show', 'ip', 'interface'], ['show', 'ip', 'interface', '*'], ['show', 'ip', 'interface', 'brief'],
  ['show', 'interfaces', '*', 'switchport'], ['show', 'running-config', 'interface', '*'],
  ['show', 'ip', 'ospf'], ['show', 'ip', 'ospf', 'database'], ['show', 'flash'], ['show', 'line'],
  ['show', 'protocols'], ['show', 'processes'], ['show', 'license'], ['show', 'controllers', '*'],
  ['show', 'crypto', 'key', 'mypubkey', 'rsa'], ['show', 'debugging'], ['debug', '*'], ['undebug', 'all'],
  ['no', 'debug', 'all'], ['terminal', 'monitor'], ['terminal', 'no', 'monitor'],
  ['interface', 'loopback', '*'], ['no', 'interface', '*'], ['no', 'interface', 'loopback', '*'],
  ['username', '*', 'privilege', '*', 'secret', '*'], ['username', '*', 'privilege', '*', 'password', '*'],
  ['ip', 'ssh', 'version', '*'], ['ip', 'ssh', 'time-out', '*'], ['ip', 'ssh', 'authentication-retries', '*'],
  ['login', 'block-for', '*', 'attempts', '*', 'within', '*'], ['security', 'passwords', 'min-length', '*'],
  ['access-class', '*', 'in'], ['privilege', 'level', '*'], ['clock', 'timezone', '*', '*'], ['clock', 'timezone', '*', '*', '*'],
  ['passive-interface', 'default'], ['no', 'passive-interface', '*'], ['no', 'passive-interface', 'default'],
  ['ip', 'address', 'dhcp'], ['mtu', '*'], ['ip', 'mtu', '*'], ['ipv6', 'enable'], ['ipv6', 'address', 'autoconfig'],
  ['ipv6', 'address', '*', 'link-local'], ['switchport', 'voice', 'vlan', '*'], ['switchport', 'mode', 'dynamic', 'desirable'],
  ['switchport', 'mode', 'dynamic', 'auto'], ['spanning-tree', 'cost', '*'], ['spanning-tree', 'port-priority', '*'],
  ['switchport', 'port-security', 'mac-address', 'sticky'], ['storm-control', 'broadcast', 'level', '*'],
  ['storm-control', 'multicast', 'level', '*'], ['storm-control', 'unicast', 'level', '*'], ['storm-control', 'action', '*'],
  ['udld', 'enable'], ['udld', 'port'], ['no', 'ip', 'address'], ['no', 'shutdown'], ['no', 'description']);

function isLo(p) { return typeof p == 'string' && p.startsWith('lo') }
const BOOT = Date.now();
const loName = n => 'Loopback' + n;
const v6ll = (d, p) => {
  const h = mac(d, typeof p == 'number' ? p : 0).replace(/\./g, ''),
    b = (parseInt(h.slice(0, 2), 16) ^ 2).toString(16).padStart(2, '0');
  return ('fe80::' + b + h.slice(2, 4) + ':' + h.slice(4, 6) + 'ff:fe' + h.slice(6, 8) + ':' + h.slice(8, 12)).replace(/:0+(?=[0-9a-f])/g, ':').toUpperCase()
};

/* telnet / ssh: who may connect (access-class) and which mode they land in (privilege 15) */
function loginMode(t, V, user) {
  if (V?.priv == 15) return '#';
  if (user && t.user?.name == user && t.user.priv == 15) return '#';
  return '>'
}
function vtyAllowed(t, src) {
  const V = t.lines?.['vty 0 4'] || t.lines?.['vty 0 15'];
  if (!V?.acl) return true;
  const rules = t.acl?.[V.acl];
  if (!rules?.length) return true;
  const ip = ips(src).find(f => !isLo(f.p))?.ip;
  const r = rules.find(r => r.s ? hit(r.s, ip) : hit(r, ip));
  return !!r && r.ok
}

/* DTP: dynamic desirable / auto become a trunk when the other side agrees */
function dtpSync() {
  S.l.forEach(l => {
    const A = dev(l.a), B = dev(l.b);
    if (!A || !B) return;
    [[A, l.ap, B, l.bp], [B, l.bp, A, l.ap]].forEach(([d, p, x, q]) => {
      const c = d.t == 'sw' ? d.sw?.[p] : null;
      if (!c?.dtp) return;
      const o = x.t == 'sw' ? x.sw?.[q] : null,
        other = o?.dtp || (o?.mode == 'trunk' ? 'on' : 'access'),
        trunk = c.dtp == 'desirable' ? /desirable|auto|on/.test(other) : /desirable|on/.test(other);
      if (trunk) c.mode = 'trunk';
      else delete c.mode
    })
  })
}
const drawDtp = draw;
draw = function() {
  dtpSync();
  return drawDtp.apply(this, arguments)
};

/* interface helpers */
function ifArg(d, s) {
  s = String(s || '').toLowerCase().replace(/\s+/g, '');
  let r;
  if ((r = s.match(/^(?:lo|loopback)(\d+)$/))) return d.lo?.[r[1]] ? { p: 'lo' + r[1] } : null;
  if ((r = s.match(/^(?:vl|vlan)(\d+)$/))) return d.t == 'sw' ? { p: 'v' + r[1] } : null;
  const [base, sub] = s.split('.'), p = ifIdx(d, base);
  if (p == null) return null;
  return sub != null ? (d.sub || []).some(x => x.p == p && x.v == +sub) ? { p, sub: +sub } : null : { p }
}
function stOf(d, p) {
  if (isLo(p)) return d.lo?.[p.slice(2)]?.off ? ['administratively down', 'down'] : ['up', 'up'];
  if (typeof p == 'string') {
    const s = d.svi?.[p.slice(1)];
    return s && !s.off && !s.shut && num(s.ip) != null ? ['up', 'up'] : ['administratively down', 'down']
  }
  const st = status(d, p);
  if (st == 'connected' || st == 'up') return ['up', 'up'];
  if (st == 'disabled' || st == 'administratively down') return ['administratively down', 'down'];
  return ['down', 'down']
}
function addrOf(d, p, sub) {
  if (isLo(p)) return d.lo?.[p.slice(2)];
  if (typeof p == 'string') return d.svi?.[p.slice(1)];
  if (sub != null) return (d.sub || []).find(x => x.p == p && x.v == sub);
  return d.t == 'rt' ? d.if[p] : null
}
const ifLabel = (d, p, sub) => ifLong(d, p) + (sub != null ? '.' + sub : '');
function allIfs(d) {
  const o = [];
  for (let p = 0; p < ports(d); p++) {
    o.push({ p });
    (d.sub || []).filter(x => x.p == p).forEach(x => o.push({ p, sub: x.v }))
  }
  Object.keys(d.lo || {}).sort((a, b) => a - b).forEach(n => o.push({ p: 'lo' + n }));
  if (d.t == 'sw') {
    const v = Object.keys(d.svi || {});
    if (!v.includes('1')) v.push('1');
    v.sort((a, b) => a - b).forEach(n => o.push({ p: 'v' + n }))
  }
  return o
}

/* show ip interface brief */
function briefRows(d) {
  const o = ['Interface              IP-Address      OK? Method Status                Protocol'];
  allIfs(d).forEach(({ p, sub }) => {
    const a = addrOf(d, p, sub), ip = a && num(a.ip) != null ? a.ip : 'unassigned',
      meth = typeof p == 'number' && sub == null && d.if[p]?.dhcp ? 'DHCP' : ip == 'unassigned' ? 'unset' : 'manual',
      [s, pr] = sub != null ? stOf(d, p) : stOf(d, p);
    o.push(ifLabel(d, p, sub).padEnd(23) + ip.padEnd(16) + 'YES ' + meth.padEnd(7) + s.padEnd(22) + pr)
  });
  return o.join('\n')
}

/* show interfaces X */
function ifBlock(d, p, sub) {
  const [s, pr] = stOf(d, p), a = addrOf(d, p, sub), o = [],
    sw = d.t == 'sw' && typeof p == 'number', st = sw ? status(d, p) : '';
  o.push(ifLabel(d, p, sub) + ' is ' + s + ', line protocol is ' + pr + (sw ? ' (' + st + ')' : ''));
  if (isLo(p)) o.push('  Hardware is Loopback');
  else if (typeof p == 'string') o.push('  Hardware is CPU Interface, address is ' + mac(d, 0) + ' (bia ' + mac(d, 0) + ')');
  else o.push('  Hardware is ' + (/^g/.test(pname(d, p)) ? 'CN Gigabit Ethernet' : 'Lance') + ', address is ' + mac(d, p) + ' (bia ' + mac(d, p) + ')');
  const ds = isLo(p) ? d.lo?.[p.slice(2)]?.desc : sub == null && typeof p == 'number' ? d.desc?.[p] : null;
  if (ds) o.push('  Description: ' + ds);
  if (a && num(a.ip) != null) o.push('  Internet address is ' + a.ip + '/' + maskLen(a.mask));
  if (isLo(p)) o.push('  MTU 1514 bytes, BW 8000000 Kbit/sec, DLY 5000 usec,');
  else {
    const gi = typeof p == 'number' && /^g/.test(pname(d, p)),
      bw = typeof p == 'number' ? d.bw?.[p] ?? (gi ? 1000000 : 100000) : 1000000;
    o.push('  MTU ' + (typeof p == 'number' ? d.mtu?.[p] ?? 1500 : 1500) + ' bytes, BW ' + bw + ' Kbit/sec, DLY ' + (gi ? 10 : 100) + ' usec,')
  }
  o.push('     reliability 255/255, txload 1/255, rxload 1/255');
  if (isLo(p)) o.push('  Encapsulation LOOPBACK, loopback not set');
  else if (sub != null) o.push('  Encapsulation 802.1Q Virtual LAN, Vlan ID  ' + sub);
  else o.push('  Encapsulation ARPA, loopback not set', '  Keepalive set (10 sec)');
  if (typeof p == 'number' && sub == null) {
    const gi = /^g/.test(pname(d, p)), du = d.dup?.[p], sp = d.spd?.[p];
    o.push('  ' + (s == 'up' ? (du ? du[0].toUpperCase() + du.slice(1) : 'Full') + '-duplex, ' + (sp || (gi ? 1000 : 100)) + 'Mb/s, media type is RJ45' : 'Auto-duplex, Auto-speed, media type is RJ45'));
    o.push('  ARP type: ARPA, ARP Timeout 04:00:00')
  }
  o.push('  Last input never, output never, output hang never', '  Last clearing of "show interface" counters never',
    '  Input queue: 0/75/0/0 (size/max/drops/flushes); Total output drops: 0', '  Queueing strategy: fifo', '  Output queue: 0/40 (size/max)',
    '  5 minute input rate 0 bits/sec, 0 packets/sec', '  5 minute output rate 0 bits/sec, 0 packets/sec',
    '     0 packets input, 0 bytes, 0 no buffer', '     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored',
    '     0 packets output, 0 bytes, 0 underruns', '     0 output errors, 0 collisions, 0 interface resets');
  return o.join('\n')
}

/* show interfaces f0/1 switchport */
function swportBlock(d, p) {
  const c = d.sw?.[p] || {}, adm = c.dtp ? 'dynamic ' + c.dtp : c.mode == 'trunk' ? 'trunk' : 'static access',
    op = c.mode == 'trunk' ? 'trunk' : c.off ? 'down' : 'static access', v = c.vlan || 1, nv = c.native || 1;
  return ['Name: ' + shP(d, p), 'Switchport: Enabled', 'Administrative Mode: ' + adm, 'Operational Mode: ' + op,
    'Administrative Trunking Encapsulation: dot1q', 'Operational Trunking Encapsulation: ' + (op == 'trunk' ? 'dot1q' : 'native'),
    'Negotiation of Trunking: ' + (c.dtp ? 'On' : c.mode == 'trunk' && !c.nonego ? 'On' : 'Off'),
    'Access Mode VLAN: ' + v + (v == 1 ? ' (default)' : ''), 'Trunking Native Mode VLAN: ' + nv + (nv == 1 ? ' (default)' : ''),
    'Voice VLAN: ' + (c.voice || 'none'), 'Administrative private-vlan host-association: none', 'Operational private-vlan: none',
    'Trunking VLANs Enabled: ' + (c.allowed || 'ALL'), 'Pruning VLANs Enabled: 2-1001', 'Capture Mode Disabled', 'Capture VLANs Allowed: ALL',
    'Protected: false', 'Unknown unicast blocked: disabled', 'Unknown multicast blocked: disabled', 'Appliance trust: none'].join('\n')
}

/* show ip interface (detail) */
function ipIfBlock(d, p, sub) {
  const [s, pr] = stOf(d, p), a = addrOf(d, p, sub), o = [ifLabel(d, p, sub) + ' is ' + s + ', line protocol is ' + pr];
  if (!a || num(a.ip) == null) return o.concat('  Internet protocol processing disabled').join('\n');
  const acl = dir => typeof p == 'number' && sub == null ? d.acg?.[p + dir] : null;
  o.push('  Internet address is ' + a.ip + '/' + maskLen(a.mask), '  Broadcast address is 255.255.255.255',
    '  Address determined by ' + (typeof p == 'number' && d.if[p]?.dhcp ? 'DHCP' : 'setup command'),
    '  MTU is ' + (typeof p == 'number' ? d.ipmtu?.[p] ?? d.mtu?.[p] ?? 1500 : isLo(p) ? 1514 : 1500) + ' bytes',
    '  Helper address is ' + (typeof p == 'number' && d.helper?.[p] ? d.helper[p] : 'not set'), '  Directed broadcast forwarding is disabled',
    '  Outgoing access list is ' + (acl('out') || 'not set'), '  Inbound  access list is ' + (acl('in') || 'not set'),
    '  Proxy ARP is enabled', '  Local Proxy ARP is disabled', '  Security level is default', '  Split horizon is enabled',
    '  ICMP redirects are always sent', '  ICMP unreachables are always sent', '  ICMP mask replies are never sent',
    '  IP fast switching is disabled', '  IP CEF switching is enabled',
    '  Network address translation is ' + (typeof p == 'number' && d.nat?.[p] ? 'enabled, interface in domain ' + d.nat[p] : 'disabled'));
  return o.join('\n')
}

/* show version */
function versionText(d) {
  const mins = Math.floor((Date.now() - BOOT) / 60000), up = (mins >= 60 ? Math.floor(mins / 60) + ' hours, ' : '') + mins % 60 + ' minutes',
    sn = 'FTX' + String(1500 + d.id * 37).padStart(4, '0') + 'A' + String(d.id).padStart(3, '0'), cp = 'Copyright (c) 1986-2016 by Cisco Systems, Inc.';
  if (d.t == 'sw') {
    const l3 = d.model == '3650', model = l3 ? 'WS-C3650-24PS' : 'WS-C2960-24TT-L', ver = l3 ? '16.3.2' : '15.0(2)SE4',
      img = l3 ? 'CAT3K_CAA-UNIVERSALK9-M' : 'C2960-LANBASEK9-M';
    return [(l3 ? 'Cisco IOS Software [Denali], Catalyst L3 Switch Software' : 'Cisco IOS Software, C2960 Software') + ' (' + img + '), Version ' + ver + ', RELEASE SOFTWARE (fc1)',
      'Technical Support: http://www.cisco.com/techsupport', cp, '', 'ROM: Bootstrap program is ' + (l3 ? 'CAT3K_CAA' : 'C2960') + ' boot loader', '',
      d.name + ' uptime is ' + up, 'System returned to ROM by power-on', 'System image file is "flash:' + img.toLowerCase().replace(/-m$/, '-mz') + '.bin"', '',
      'cisco ' + model + ' (' + (l3 ? 'MIPS' : 'PowerPC405') + ') processor (revision B0) with ' + (l3 ? '4194304K' : '65536K') + ' bytes of memory.',
      'Processor board ID ' + sn, 'Last reset from power-on', '1 Virtual Ethernet interface', ports(d) + ' FastEthernet interfaces', '2 Gigabit Ethernet interfaces',
      '', '64K bytes of flash-simulated non-volatile configuration memory.', 'Base ethernet MAC Address       : ' + mac(d, 0).replace(/\./g, '').replace(/(..)(?!$)/g, '$1:').toUpperCase(),
      'Model number                    : ' + model, 'System serial number            : ' + sn, '',
      'Switch Ports Model              SW Version            SW Image', '------ ----- -----              ----------            ----------',
      '*    1 ' + String(ports(d) + 2).padEnd(5) + ' ' + model.padEnd(18) + ' ' + ver.padEnd(21) + ' ' + img, '', 'Configuration register is 0xF'].join('\n')
  }
  const mdl = d.model || '2911', xe = mdl == '4321', fam = mdl == '1941' ? 'C1900' : 'C2900';
  const head = xe ? ['Cisco IOS XE Software, Version 16.09.04', 'Cisco IOS Software [Fuji], ISR Software (X86_64_LINUX_IOSD-UNIVERSALK9-M), Version 16.9.4, RELEASE SOFTWARE (fc2)']
    : ['Cisco IOS Software, ' + fam + ' Software (' + fam + '-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)'];
  return [...head, 'Technical Support: http://www.cisco.com/techsupport', cp, '',
    'ROM: System Bootstrap, Version ' + (xe ? '16.9(4r)' : '15.1(4)M4') + ', RELEASE SOFTWARE (fc1)', '', d.name + ' uptime is ' + up,
    'System returned to ROM by power-on', 'System image file is "' + (xe ? 'bootflash:isr4300-universalk9.16.09.04.SPA.bin' : 'flash0:' + fam.toLowerCase() + '-universalk9-mz.SPA.151-4.M4.bin') + '"', '',
    'cisco ' + (xe ? 'ISR4321/K9 (1RU) processor with 1687137K/6147K' : 'CISCO' + mdl + '/K9 (revision 1.0) with 491520K/32768K') + ' bytes of memory.',
    'Processor board ID ' + sn, ports(d) + ' Gigabit Ethernet interfaces', 'DRAM configuration is 64 bits wide with parity disabled.',
    '255K bytes of non-volatile configuration memory.', '249856K bytes of ATA System CompactFlash 0 (Read/Write)', '',
    'License Info:', '', 'License UDI:', '', '-------------------------------------------------',
    'Device#   PID                   SN', '-------------------------------------------------',
    '*0        ' + (xe ? 'ISR4321/K9' : 'CISCO' + mdl + '/K9').padEnd(22) + sn, '', 'Configuration register is 0x2102'].join('\n')
}

/* show ip ospf database */
function ospfDomain(d) {
  const seen = new Map([[d.id, d]]), q = [d];
  while (q.length) nbrs(q.shift()).forEach(n => { if (!seen.has(n.r.id)) { seen.set(n.r.id, n.r); q.push(n.r) } });
  return [...seen.values()]
}
function ospfAreas(r) { return [...new Set(ips(r).map(f => area(r, f)).filter(a => a != null).map(String))].sort((a, b) => a - b) }
function ospfDb(d) {
  const o = ['            OSPF Router with ID (' + ridOf(d) + ') (Process ID 1)'];
  ospfAreas(d).forEach(a => {
    o.push('', '                Router Link States (Area ' + a + ')', '', 'Link ID         ADV Router      Age         Seq#       Checksum Link count');
    ospfDomain(d).filter(r => ospfAreas(r).includes(a)).sort((x, y) => num(ridOf(x)) - num(ridOf(y))).forEach(r => {
      const id = ridOf(r), ck = '0x00' + ((num(id) * 7 + 0x3a1) & 0xffff).toString(16).padStart(4, '0');
      o.push(id.padEnd(16) + id.padEnd(16) + '120         0x80000003 ' + ck.padEnd(9) + ips(r).filter(f => String(area(r, f)) == a).length)
    });
    /* type 2: one per broadcast segment, from its DR */
    if (typeof ospfSync == 'function') ospfSync();
    const ck = x => '0x00' + ((num(x) * 13 + 0x1f7) & 0xffff).toString(16).padStart(4, '0'), dom = ospfDomain(d);
    const net2 = [];
    dom.forEach(r => ips(r).forEach(f => {
      if (typeof f.p != 'number' || String(area(r, f)) != a || r.onet?.[f.p] == 'point-to-point' || r.passive?.includes(f.p)) return;
      if (S.odr?.[r.id + ':' + f.p]?.dr == r.id && nbrs(r).some(n => n.p == f.p)) net2.push([f.ip, ridOf(r)])
    }));
    if (net2.length) {
      o.push('', '                Net Link States (Area ' + a + ')', '', 'Link ID         ADV Router      Age         Seq#       Checksum');
      net2.sort((x, y) => num(x[0]) - num(y[0])).forEach(([ip, id]) => o.push(ip.padEnd(16) + id.padEnd(16) + '120         0x80000002 ' + ck(ip)))
    }
    /* type 3: networks of the other areas, sent into this area by its ABRs */
    const sum = [], seenS = new Set();
    dom.filter(r => ospfAreas(r).includes(a) && ospfAreas(r).length > 1).forEach(abr => dom.forEach(r => ips(r).forEach(f => {
      const fa = area(r, f);
      if (fa == null || String(fa) == a) return;
      const m = isLo(f.p) ? '255.255.255.255' : f.mask, nw = [24, 16, 8, 0].map(s => (num(f.ip) & num(m)) >>> s & 255).join('.'), k = nw + '|' + ridOf(abr);
      if (!seenS.has(k)) { seenS.add(k); sum.push([nw, ridOf(abr)]) }
    })));
    if (sum.length) {
      o.push('', '                Summary Net Link States (Area ' + a + ')', '', 'Link ID         ADV Router      Age         Seq#       Checksum');
      sum.sort((x, y) => num(x[0]) - num(y[0])).forEach(([nw, id]) => o.push(nw.padEnd(16) + id.padEnd(16) + '120         0x80000001 ' + ck(nw)))
    }
  });
  return o.join('\n')
}

/* running-config helpers */
function blockAdd(L, head, lines, before) {
  if (!lines.length) return;
  let i = L.indexOf(head);
  if (i < 0) {
    const at = before ? L.findIndex(l => before.test(l)) : -1;
    if (at < 0) L.push(head, ...lines);
    else L.splice(at, 0, head, ...lines);
    return
  }
  let j = i + 1;
  while (j < L.length && L[j].startsWith(' ')) j++;
  L.splice(j, 0, ...lines)
}
function blockEdit(L, head, fn) {
  const i = L.indexOf(head);
  if (i < 0) return;
  let j = i + 1;
  while (j < L.length && L[j].startsWith(' ')) j++;
  L.splice(i + 1, j - i - 1, ...fn(L.slice(i + 1, j)))
}

/* DHCP client on a router interface (ip address dhcp) */
function dhcpOnPort(d, p) {
  for (const [x, q, t] of peers(d, p)) {
    const f = ifc(x, q, t);
    let o = null, srv = x;
    if (x.t == 'rt' && f) o = x.pools?.find(z => z.net && same(z.net, f.ip, z.mask));
    else if (x.t == 'sv' && x.start && f) o = { net: f.ip, mask: f.mask, start: x.start };
    if (!o) continue;
    const used = S.d.filter(y => y != d).flatMap(y => y.if.concat(y.sub || []).map(g => g && g.ip));
    let k = 0, n = o.start ? num(o.start) : ((num(o.net) & num(o.mask)) >>> 0) + 2, ip;
    do {
      ip = [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
      n++
    } while ((used.includes(ip) || (srv.excl || []).some(r => num(ip) >= num(r.a) && num(ip) <= num(r.b))) && k++ < 512);
    (srv.binds = (srv.binds || []).filter(b => !(b.id == d.id && b.p == p))).push({ id: d.id, ip, name: d.name, p });
    return { ip, mask: o.mask }
  }
  return null
}

const DEBUGS = { 'ip ospf adj': 'OSPF adjacency events', 'ip ospf events': 'OSPF events', 'ip ospf packet': 'OSPF packet', 'ip rip': 'RIP protocol',
  'ip rip events': 'RIP event', 'eigrp packets': 'EIGRP Packets', 'ip eigrp': 'IP-EIGRP Route Events', 'ip icmp': 'ICMP packet', 'ip packet': 'IP packet',
  'ip nat': 'IP NAT', 'ip dhcp server events': 'DHCP server event', 'ip dhcp server packet': 'DHCP server packet', 'spanning-tree events': 'Spanning Tree event',
  'standby': 'HSRP Errors, Events and Packets', 'ip routing': 'IP routing', 'arp': 'ARP packet', 'ppp authentication': 'PPP authentication' };

/* layer of extra() - priority order: 90-layers.js */
function cmdCcnaExtras(d, c, m, say, next) {
  if (d.t != 'rt' && d.t != 'sw') return next(d, c, m, say);
  const v = check(c), t = v.t || c, ex = m.m == '>' || m.m == '#', cfg = m.m == 'c' || m.m == 'i' && /^interface /i.test(t),
    done = () => { save(); return true }, bad = () => { say("% Invalid input detected at '^' marker."); return true };
  let r;
  if (m.m == 'c' || m.m == '>') delete m.lo;

  /* ----- show commands ----- */
  if (ex) {
    if (t == 'show ip interface brief') return say(briefRows(d)), true;
    if ((r = t.match(/^show ip interface(?: (\S+))?$/))) {
      if (r[1]) {
        const a = ifArg(d, r[1]);
        if (!a) return bad();
        return say(ipIfBlock(d, a.p, a.sub)), true
      }
      return say(allIfs(d).map(x => ipIfBlock(d, x.p, x.sub)).join('\n')), true
    }
    if (t == 'show interfaces') return say(allIfs(d).map(x => ifBlock(d, x.p, x.sub)).join('\n')), true;
    if ((r = t.match(/^show interfaces (\S+)( switchport)?$/))) {
      const a = ifArg(d, r[1]);
      if (a && r[2]) return typeof a.p == 'number' && d.t == 'sw' ? (say(swportBlock(d, a.p)), true) : bad();
      if (a) return say(ifBlock(d, a.p, a.sub)), true
    }
    if (t == 'show version') return say(versionText(d)), true;
    if (t == 'show ip route' && d.t == 'sw' && !d.l3) return say('Default gateway is ' + (d.gw || 'not set') + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty'), true;
    if ((r = t.match(/^show running-config interface (\S+)$/))) {
      const a = ifArg(d, r[1]);
      if (!a) return bad();
      const short = isLo(a.p) ? 'interface ' + loName(a.p.slice(2)) : 'interface ' + pname(d, a.p) + (a.sub != null ? '.' + a.sub : ''),
        L = config(d).split('\n'), body = [];
      L.forEach((l, i) => {
        if (l.toLowerCase() != short.toLowerCase()) return;
        for (let j = i + 1; j < L.length && L[j].startsWith(' '); j++) body.push(L[j])
      });
      const txt = ['interface ' + ifLabel(d, a.p, a.sub), ...body];
      return say('Building configuration...\n\nCurrent configuration : ' + (txt.join('\n').length + 1) + ' bytes\n!\n' + txt.join('\n') + '\nend'), true
    }
    if (t == 'show ip ospf database' && d.t == 'rt') return say(d.ospf ? ospfDb(d) : ''), true;
    if (t == 'show flash') return say(d.t == 'sw' ? 'Directory of flash:/\n\n    1  -rw-     4414921          <no date>  c2960-lanbase-mz.122-25.FX.bin\n    2  -rw-        1048          <no date>  config.text\n\n64016384 bytes total (59601463 bytes free)'
      : '\nSystem flash directory:\nFile  Length   Name/status\n  3   33591768 ' + (d.model == '1941' ? 'c1900' : 'c2900') + '-universalk9-mz.SPA.151-4.M4.bin\n  2   28282    sigdef-category.xml\n  1   227537   sigdef-default.xml\n[33847587 bytes used, 221896413 available, 255744000 total]\n249856K bytes of processor board System flash (Read/Write)'), true;
    if (t == 'show line') {
      const vt = d.lines?.['vty 0 15'] ? 16 : 5, V = d.lines?.['vty 0 4'] || d.lines?.['vty 0 15'] || {}, o = ['   Tty Typ     Tx/Rx    A Modem  Roty AccO AccI   Uses   Noise  Overruns   Int', '*    0 CTY              -    -      -    -    -      0       0     0/0       -'];
      let n = 1;
      if (d.t == 'rt') o.push('     1 AUX   9600/9600  -    -      -    -    -      0       0     0/0       -'), n = 2;
      for (let i = 0; i < vt; i++, n++) o.push(String(n).padStart(6) + ' VTY              -    -      -    -  ' + String(V.acl || '-').padStart(3) + '      0       0     0/0       -');
      return say(o.join('\n')), true
    }
    if (t == 'show protocols') {
      const o = ['Global values:', '  Internet Protocol routing is ' + (d.t == 'rt' || d.l3 ? 'enabled' : 'disabled')];
      allIfs(d).forEach(({ p, sub }) => {
        const [s, pr] = stOf(d, p), a = addrOf(d, p, sub);
        o.push(ifLabel(d, p, sub) + ' is ' + s + ', line protocol is ' + pr);
        if (a && num(a.ip) != null) o.push('  Internet address is ' + a.ip + '/' + maskLen(a.mask))
      });
      return say(o.join('\n')), true
    }
    if (t == 'show processes') return say('CPU utilization for five seconds: 0%/0%; one minute: 0%; five minutes: 0%\n PID QTy       PC Runtime (ms)    Invoked   uSecs    Stacks TTY Process\n   1 Csp 602F3AF0            0       1627       0 2600/3000   0 Load Meter\n   2 Lwe 60C5BE00            4        136      29 5572/6000   0 CEF Scanner\n   3 Lst 602D90F8         1676        837    2002 5740/6000   0 Check heaps\n   4 Cwe 602D08F8            0          1       0 5568/6000   0 Chunk Manager\n   5 Cwe 602DF0E8            0          1       0 5592/6000   0 Pool Manager\n   6 Mst 60251E38            0          2       0 5560/6000   0 Timers\n   7 Mwe 600D4940            0          2       0 5568/6000   0 Serial Backgroun\n   8 Mwe 6034B718            0          1       0 2584/3000   0 OIR Handler\n   9 Mwe 603FA3C8            0          1       0 5612/6000   0 IPC Zone Manager\n  10 Mwe 603FA1A0            0       8124       0 5488/6000   0 IPC Periodic Tim'), true;
    if (t == 'show license' && d.t == 'rt') return say(['ipbasek9', 'securityk9', 'datak9'].map((f, i) => 'Index ' + (i + 1) + ' Feature: ' + f + '\n        Period left: ' + (i ? 'Not Activated' : 'Life time') + '\n        License Type: ' + (i ? 'EvalRightToUse' : 'Permanent') + '\n        License State: ' + (i ? 'Not in Use, EULA not accepted' : 'Active, In Use') + '\n        License Count: Non-Counted\n        License Priority: ' + (i ? 'None' : 'Medium')).join('\n')), true;
    if ((r = t.match(/^show controllers (\S+)/))) {
      if (/^s/i.test(r[1])) return say('% Invalid input detected at \'^\' marker. (אין בנתב הזה כרטיס Serial בסימולטור; משתמשים בחיבורי GigabitEthernet)'), true;
      const a = ifArg(d, r[1]);
      if (!a || typeof a.p != 'number') return bad();
      return say('Interface ' + ifLong(d, a.p) + '\nHardware is ' + (/^g/.test(pname(d, a.p)) ? 'CN Gigabit Ethernet' : 'Lance') + '\nHWIDB: 0x' + (0x6a3f1200 + a.p * 0x40).toString(16).toUpperCase() + '\nMAC address: ' + mac(d, a.p) + '\nLink status: ' + (stOf(d, a.p)[0] == 'up' ? 'up' : 'down')), true
    }
    if (t == 'show crypto key mypubkey rsa') {
      if (!d.rsa) return true;
      let h = '';
      for (let i = 0, x = d.id * 2654435761 >>> 0; i < 160; i++) x = (x * 1103515245 + 12345) >>> 0, h += (x >>> 16 & 15).toString(16).toUpperCase();
      return say('% Key pair was generated at: 0:0:0 UTC Mar 1 1993\nKey name: ' + d.name + '.' + (d.domain || '') + '\n Storage Device: not specified\n Usage: General Purpose Key\n Key is not exportable.\n Key Data:\n' + h.match(/.{1,40}/g).map(l => '  ' + l.match(/.{1,8}/g).join(' ')).join('\n')), true
    }
    if (t == 'show debugging') return say((d.dbg || []).length ? d.dbg.map(k => (DEBUGS[k] || k.toUpperCase()) + ' debugging is on').join('\n') : ''), true;
    if (t == 'terminal monitor' || t == 'terminal no monitor') return true
  }
  if (m.m == '#') {
    if ((r = t.match(/^debug (.+)$/))) {
      const k = r[1].trim().toLowerCase();
      if (k == 'all') { d.dbg = ['all']; return say('This may severely impact network performance. Continue? (yes/[no]): yes\nAll possible debugging has been turned on'), true }
      (d.dbg = (d.dbg || []).filter(x => x != k)).push(k);
      return say((DEBUGS[k] || k.toUpperCase()) + ' debugging is on'), true
    }
    if (t == 'undebug all' || t == 'no debug all') { d.dbg = []; return say('All possible debugging has been turned off'), true }
  }

  /* ----- loopback interfaces ----- */
  if (cfg && (r = t.match(/^interface (?:loopback\s*|lo)(\d+)$/i))) {
    const n = +r[1];
    if (n > 2147483647) return bad();
    if (!d.lo?.[n]) { snap(); (d.lo = d.lo || {})[n] = {}; save() }
    delete m.range; delete m.s; delete m.svi;
    m.m = 'i'; m.lo = n;
    return true
  }
  if (cfg && /^interface s/i.test(t) && d.t == 'rt') return say("% Invalid input detected at '^' marker. (אין בנתב הזה כרטיס Serial בסימולטור; משתמשים בחיבורי GigabitEthernet)"), true;
  if (cfg && /^interface /i.test(t)) delete m.lo;
  if (m.m == 'c' && /^no interface /.test(t) && !/^no interface (loopback|lo\d)/i.test(t) && !/\.\d+$/.test(t)) return bad();
  if (m.m == 'c' && (r = t.match(/^no interface (?:loopback\s*|lo)(\d+)$/i))) {
    if (!d.lo?.[r[1]]) return bad();
    snap(); delete d.lo[r[1]];
    if (!Object.keys(d.lo).length) delete d.lo;
    return done()
  }
  if (m.m == 'i' && m.lo != null && d.lo?.[m.lo]) {
    const L = d.lo[m.lo];
    if (/^(exit|end)$/.test(t)) return next(d, c, m, say);
    if ((r = t.match(/^ip address (\S+) (\S+)$/))) {
      if (num(r[1]) == null || num(r[2]) == null) return bad();
      const clash = ips(d).find(f => f.p != 'lo' + m.lo && same(f.ip, r[1], f.mask) && same(f.ip, r[1], r[2]));
      if (clash) return say('% ' + netOf(r[1], r[2]) + ' overlaps with ' + ifName(d, clash)), true;
      snap(); L.ip = r[1]; L.mask = r[2];
      return done()
    }
    if (t == 'no ip address') { snap(); delete L.ip; delete L.mask; return done() }
    if (t == 'shutdown') { snap(); L.off = true; say('%LINK-5-CHANGED: Interface ' + loName(m.lo) + ', changed state to administratively down'); return done() }
    if (t == 'no shutdown') { if (L.off) { snap(); delete L.off; say('%LINK-3-UPDOWN: Interface ' + loName(m.lo) + ', changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + loName(m.lo) + ', changed state to up') } return done() }
    if ((r = c.match(/^desc\w*\s+(.+)$/i))) { snap(); L.desc = r[1].slice(0, 200); return done() }
    if (t == 'no description') { snap(); delete L.desc; return done() }
    if ((r = t.match(/^ip ospf \d+ area (\S+)$/))) { snap(); L.area = r[1]; d.ospf = d.ospf || true; return done() }
    if ((r = t.match(/^ipv6 address (\S+)\/(\d+)$/))) { snap(); L.v6 = r[1] + '/' + r[2]; return done() }
    if (t == 'ip ospf network point-to-point') { snap(); L.p2p = true; return done() }
    if (/^(ip address|ipv6|ip ospf|description|no )/.test(t)) return bad();
    if (/^(switchport|spanning-tree|duplex|speed|channel-group|encapsulation|clock rate|standby|mtu|ip access-group|ip nat|ip helper-address)/.test(t)) return bad();
    return next(d, c, m, say)
  }

  /* ----- passwords, users, SSH, line ----- */
  if (m.m == 'c') {
    const pw = (r = c.match(/^(?:enable\s+(?:secret|password)|username\s+\S+(?:\s+privilege\s+\d+)?\s+(?:secret|password))\s+(?:[057]\s+)?(\S+)$/i)) && r[1];
    if (pw && d.pwMin && pw.length < d.pwMin) return say('% Password too short - must be at least ' + d.pwMin + ' characters. Password configuration failed'), true;
    if ((r = c.match(/^username\s+(\S+)\s+privilege\s+(\d+)\s+(?:secret|password)\s+(\S+)$/i))) {
      if (+r[2] > 15) return bad();
      snap(); d.user = { name: r[1], pass: r[3], priv: +r[2] };
      return done()
    }
    if ((r = t.match(/^ip ssh version ([12])$/))) { snap(); d.sshv = +r[1]; return done() }
    if ((r = t.match(/^ip ssh time-out (\d+)$/))) { if (+r[1] < 1 || +r[1] > 120) return bad(); snap(); d.sshTo = +r[1]; return done() }
    if ((r = t.match(/^ip ssh authentication-retries (\d+)$/))) { if (+r[1] > 5) return bad(); snap(); d.sshTry = +r[1]; return done() }
    if ((r = t.match(/^login block-for (\d+) attempts (\d+) within (\d+)$/))) { snap(); d.lblock = { f: +r[1], a: +r[2], w: +r[3] }; return done() }
    if ((r = t.match(/^security passwords min-length (\d+)$/))) { if (+r[1] < 1 || +r[1] > 16) return bad(); snap(); d.pwMin = +r[1]; return done() }
    if ((r = c.match(/^clock\s+timezone\s+(\S+)\s+(-?\d+)(?:\s+(\d+))?$/i))) { snap(); d.tz = { n: r[1], h: +r[2], m: +(r[3] || 0) }; return done() }
    if (t == 'udld enable' && d.t == 'sw') { snap(); d.udld = true; return done() }
  }
  if (m.m == 'l' && m.line) {
    const ln = (d.lines = d.lines || {})[m.line] || (d.lines[m.line] = {});
    if ((r = t.match(/^access-class (\S+) in$/))) { snap(); ln.acl = r[1]; return done() }
    if ((r = t.match(/^privilege level (\d+)$/))) { if (+r[1] > 15) return bad(); snap(); ln.priv = +r[1]; return done() }
  }

  /* ----- OSPF / RIP / EIGRP: passive-interface default ----- */
  if (m.m == 'r') {
    const tgt = m.proto == 'rip' || m.proto == 'eigrp' ? d[m.proto] : d.ospf ? d : null;
    if (tgt) {
      const phys = [...Array(ports(d)).keys()];
      if (t == 'passive-interface default') { snap(); tgt.pasDef = true; tgt.passive = phys.concat(Object.keys(d.lo || {}).map(n => 'lo' + n)); return done() }
      if (t == 'no passive-interface default') { snap(); delete tgt.pasDef; tgt.passive = []; return done() }
      if (tgt == d && (r = t.match(/^(no )?passive-interface (\S+)$/))) {
        const a = ifArg(d, r[2]);
        if (!a || a.sub != null) return say('% Invalid interface'), true;
        snap();
        const s = new Set(d.passive || []);
        r[1] ? s.delete(a.p) : s.add(a.p);
        d.passive = [...s];
        return done()
      }
    }
  }

  /* ----- switch interface commands ----- */
  if (m.m == 'i' && d.t == 'sw' && !m.svi) {
    const list = m.range || [m.p], each = fn => { snap(); d.sw = d.sw || {}; list.forEach(p => fn(d.sw[p] = d.sw[p] || {})); dtpSync(); return done() };
    if ((r = t.match(/^switchport voice vlan (\d+)$/))) return each(x => x.voice = +r[1]);
    if (t == 'no switchport voice vlan') return each(x => delete x.voice);
    if ((r = t.match(/^switchport mode dynamic (desirable|auto)$/))) return each(x => x.dtp = r[1]);
    if (/^switchport mode (access|trunk)$/.test(t)) { list.forEach(p => { if (d.sw?.[p]) delete d.sw[p].dtp }) }
    if ((r = t.match(/^spanning-tree cost (\d+)$/))) { if (+r[1] < 1 || +r[1] > 200000000) return bad(); return each(x => x.stpCost = +r[1]) }
    if (t == 'no spanning-tree cost') return each(x => delete x.stpCost);
    if ((r = t.match(/^spanning-tree port-priority (\d+)$/))) {
      if (+r[1] % 16 || +r[1] > 240) return say('% Port Priority in increments of 16 is required\nAllowed values are:\n  0   16  32  48  64  80  96  112 128 144 160 176 192 208 224 240'), true;
      return each(x => x.stpPrio = +r[1])
    }
    if (t == 'no spanning-tree port-priority') return each(x => delete x.stpPrio);
    if (t == 'switchport port-security mac-address sticky') return each(x => x.sticky = true);
    if (t == 'no switchport port-security mac-address sticky') return each(x => delete x.sticky);
    if ((r = t.match(/^storm-control (broadcast|multicast|unicast) level ([\d.]+)$/))) { if (+r[2] > 100) return bad(); return each(x => (x.storm = x.storm || {})[r[1]] = r[2]) }
    if ((r = t.match(/^storm-control action (shutdown|trap)$/))) return each(x => (x.storm = x.storm || {}).action = r[1]);
    if (t == 'udld port') return each(x => x.udld = true)
  }

  /* ----- router interface commands ----- */
  if (m.m == 'i' && d.t == 'rt' && m.lo == null && !m.range && !m.s && typeof m.p == 'number') {
    const p = m.p;
    if (t == 'ip address dhcp') {
      snap();
      const f = iface(d, p), got = dhcpOnPort(d, p);
      f.dhcp = true;
      if (got) {
        f.ip = got.ip; f.mask = got.mask;
        say('%DHCP-6-ADDRESS_ASSIGN: Interface ' + ifLong(d, p) + ' assigned DHCP address ' + got.ip + ', mask ' + got.mask + ', hostname ' + d.name)
      } else { delete f.ip; delete f.mask }
      return done()
    }
    if (/^(no ip address|ip address \S+ \S+)$/.test(t) && d.if[p]?.dhcp) delete d.if[p].dhcp;
    if ((r = t.match(/^mtu (\d+)$/))) { if (+r[1] < 64 || +r[1] > 1600) return bad(); snap(); (d.mtu = d.mtu || {})[p] = +r[1]; return done() }
    if ((r = t.match(/^ip mtu (\d+)$/))) { if (+r[1] < 68 || +r[1] > (d.mtu?.[p] ?? 1500)) return bad(); snap(); (d.ipmtu = d.ipmtu || {})[p] = +r[1]; return done() }
    if (t == 'no mtu') { snap(); if (d.mtu) delete d.mtu[p]; return done() }
    if (t == 'no ip mtu') { snap(); if (d.ipmtu) delete d.ipmtu[p]; return done() }
    const x6 = () => (d.v6x = d.v6x || {})[p] || (d.v6x[p] = {});
    if ((r = t.match(/^ipv6 address (\S+) link-local$/))) {
      if (!/^fe80:/i.test(r[1]) || n6(r[1]) == null) return say('% Invalid link-local address'), true;
      snap(); x6().ll = r[1].toUpperCase(); return done()
    }
    if (t == 'ipv6 enable') { snap(); x6().en = true; return done() }
    if (t == 'ipv6 address autoconfig') { snap(); x6().auto = true; return done() }
  }
  return next(d, c, m, say)
}

/* layer of config() - priority order: 90-layers.js */
function cfgCcnaExtras(d, next) {
  const L = next(d).split('\n');
  if (d.t != 'rt' && d.t != 'sw') return L.join('\n');
  if (d.tz) L.splice(1, 0, 'clock timezone ' + d.tz.n + ' ' + d.tz.h + ' ' + d.tz.m);
  if (d.pwMin) L.splice(1, 0, 'security passwords min-length ' + d.pwMin);
  if (d.user?.priv != null) {
    const i = L.findIndex(l => l.startsWith('username ' + d.user.name + ' '));
    if (i >= 0) L[i] = L[i].replace(/^username (\S+) /, 'username $1 privilege ' + d.user.priv + ' ')
  }
  if (d.lblock) L.push('login block-for ' + d.lblock.f + ' attempts ' + d.lblock.a + ' within ' + d.lblock.w);
  if (d.sshv) L.push('ip ssh version ' + d.sshv);
  if (d.sshTo) L.push('ip ssh time-out ' + d.sshTo);
  if (d.sshTry != null) L.push('ip ssh authentication-retries ' + d.sshTry);
  if (d.udld) L.push('udld enable');
  for (const k in d.lines || {}) {
    const ln = d.lines[k];
    blockAdd(L, 'line ' + k, [ln.acl && ' access-class ' + ln.acl + ' in', ln.priv != null && ' privilege level ' + ln.priv].filter(Boolean), null)
  }
  /* loopbacks go before the physical interfaces, like real IOS */
  Object.keys(d.lo || {}).sort((a, b) => b - a).forEach(n => {
    const o = d.lo[n];
    blockAdd(L, 'interface ' + loName(n), [o.desc && ' description ' + o.desc, ' ' + (o.ip ? 'ip address ' + o.ip + ' ' + o.mask : 'no ip address'),
      o.p2p && ' ip ospf network point-to-point', o.area != null && ' ip ospf 1 area ' + o.area, o.v6 && ' ipv6 address ' + o.v6, o.off && ' shutdown'].filter(Boolean), /^interface /)
  });
  if (d.t == 'rt') for (let p = 0; p < ports(d); p++) {
    const h = 'interface ' + pname(d, p), x = d.v6x?.[p] || {};
    if (d.if[p]?.dhcp) {
      if (L.includes(h)) blockEdit(L, h, b => b.filter(l => !/^ ip address /.test(l)).concat(' ip address dhcp'));
      else blockAdd(L, h, [' ip address dhcp'], null)
    }
    blockAdd(L, h, [d.mtu?.[p] && ' mtu ' + d.mtu[p], d.ipmtu?.[p] && ' ip mtu ' + d.ipmtu[p], x.ll && ' ipv6 address ' + x.ll + ' link-local',
      x.en && ' ipv6 enable', x.auto && ' ipv6 address autoconfig'].filter(Boolean), null)
  }
  if (d.t == 'sw') for (const p in d.sw || {}) {
    const c = d.sw[p], h = 'interface f0/' + (+p + 1);
    if (c.dtp) {
      if (L.includes(h)) blockEdit(L, h, b => b.filter(l => !/^ switchport mode /.test(l)));
      blockAdd(L, h, [' switchport mode dynamic ' + c.dtp], null)
    }
    blockAdd(L, h, [c.voice && ' switchport voice vlan ' + c.voice, c.sticky && ' switchport port-security mac-address sticky',
      c.stpCost && ' spanning-tree cost ' + c.stpCost, c.stpPrio != null && ' spanning-tree port-priority ' + c.stpPrio,
      ...Object.entries(c.storm || {}).filter(([k]) => k != 'action').map(([k, v]) => ' storm-control ' + k + ' level ' + v),
      c.storm?.action && ' storm-control action ' + c.storm.action, c.udld && ' udld port'].filter(Boolean), null)
  }
  /* passive-interface default */
  [['router ospf', d.ospf ? d : null], ['router rip', d.rip], ['router eigrp', d.eigrp]].forEach(([k, o]) => {
    if (!o?.pasDef) return;
    const h = L.find(l => l.startsWith(k));
    if (!h) return;
    const on = new Set(o.passive || []),
      all = [...Array(ports(d)).keys()].concat(Object.keys(d.lo || {}).map(n => 'lo' + n));
    blockEdit(L, h, b => b.filter(l => !/^ (no )?passive-interface /.test(l)).concat(' passive-interface default',
      ...all.filter(p => !on.has(p)).map(p => ' no passive-interface ' + (isLo(p) ? loName(p.slice(2)) : pname(d, p)))))
  });
  if (d.ospf && !d.pasDef) {
    const h = L.find(l => l.startsWith('router ospf'));
    if (h) (d.passive || []).filter(isLo).forEach(p => blockAdd(L, h, [' passive-interface ' + loName(p.slice(2))], null))
  }
  return L.join('\n')
}

/* layer of helpModes() - priority order: 90-layers.js */
function helpModesCcnaExtras(j, next) {
  const t = j.replace(/^no /, '');
  if (/^(login block-for|security passwords|clock timezone|udld enable|ip ssh)/.test(t)) return ['c'];
  if (/^(access-class|privilege level)/.test(t)) return ['l'];
  if (/^(mtu|ip mtu|ipv6 enable|storm-control|udld port|spanning-tree (cost|port-priority)|switchport (voice|port-security))/.test(t)) return ['i'];
  if (/^(undebug|debug)/.test(j)) return ['#'];
  return next(j)
}
/* layer of helpOK() - priority order: 90-layers.js */
function helpOKCcnaExtras(j, d, next) {
  const t = j.replace(/^no /, '');
  if (/^(storm-control|udld|switchport voice)/.test(t)) return d.t == 'sw';
  if (/^(ip address dhcp|mtu|ip mtu|ipv6 enable|ipv6 address autoconfig|show (license|controllers|ip ospf database))/.test(t)) return d.t == 'rt';
  return next(j, d)
}
/* layer of promptText() - priority order: 90-layers.js */
function promptCcnaExtras(d, next) {
  const m = modes[d.id];
  if (m && m.m == 'i' && m.lo != null && (d.t == 'rt' || d.t == 'sw') && !m.rem) return d.name + '(config-if ' + 'lo' + m.lo + ')#';
  return next(d)
}
