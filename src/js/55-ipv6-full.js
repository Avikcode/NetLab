/* ===== IPv6 in IOS format =====
 * show ipv6 interface brief / show ipv6 route / show ipv6 ospf neighbor like real IOS,
 * static routes: ::/0, next hop, exit interface, link-local next hop, AD (floating),
 * ipv6 address X/64 eui-64, link-local addresses (EUI-64 from the MAC),
 * OSPFv3: router-id (a router with no IPv4 address has no router-id = no neighbors, %OSPFv3-4-NORTRID),
 * PC: SLAAC (ipconfig /renew6: prefix from the router + EUI-64, gateway = the router's link-local), Windows-style ping. */
CMDS.push(['ipv6', 'route', '*', '*', '*'], ['ipv6', 'route', '*', '*', '*', '*'], ['no', 'ipv6', 'route', '*', '*'], ['no', 'ipv6', 'route', '*', '*', '*'],
  ['no', 'ipv6', 'route', '*', '*', '*', '*'], ['ipv6', 'address', '*', 'eui-64'], ['no', 'ipv6', 'address'], ['no', 'ipv6', 'address', '*'],
  ['show', 'ipv6', 'route'], ['show', 'ipv6', 'route', 'static'], ['show', 'ipv6', 'route', 'ospf'], ['show', 'ipv6', 'interface', 'brief'],
  ['show', 'ipv6', 'ospf', 'neighbor'], ['show', 'ipv6', 'ospf'], ['show', 'ipv6', 'protocols'], ['clear', 'ipv6', 'ospf', 'process'], ['no', 'ipv6', 'unicast-routing'],
  ['no', 'ipv6', 'ospf', '*', 'area', '*'], ['ipv6', 'router', 'ospf', '*'], ['no', 'ipv6', 'router', 'ospf', '*']);
WORDS.push('eui-64', 'link-local', 'unicast-routing');

/* BigInt -> IOS text: uppercase, longest run of zero groups as :: */
function big6(n) {
  const g = [];
  for (let i = 7; i >= 0; i--) g.push(Number((n >> BigInt(i * 16)) & 0xffffn).toString(16).toUpperCase());
  let bs = -1, bl = 1;
  for (let i = 0; i < 8;) {
    if (g[i] != '0') { i++; continue }
    let j = i;
    while (j < 8 && g[j] == '0') j++;
    if (j - i > bl) { bs = i; bl = j - i }
    i = j
  }
  return bs < 0 ? g.join(':') : g.slice(0, bs).join(':') + '::' + g.slice(bs + bl).join(':')
}
const up6 = a => n6(a) == null ? String(a || '').toUpperCase() : big6(n6(a));
const net6 = (a, len) => len <= 0 ? '::' : big6((n6(a) >> BigInt(128 - len)) << BigInt(128 - len));
/* EUI-64: the MAC split in two, FFFE in the middle, the 7th bit flipped */
function eui64(prefix, d, p) {
  const b = mac(d, p).replace(/\./g, '').match(/../g).map(x => parseInt(x, 16));
  b[0] ^= 2;
  const id = [b[0] << 8 | b[1], b[2] << 8 | 0xff, 0xfe << 8 | b[3], b[4] << 8 | b[5]].reduce((n, x) => (n << 16n) + BigInt(x), 0n);
  return big6(((n6(prefix) ?? 0n) >> 64n << 64n) | id)
}
const isLL6 = a => /^fe[89ab]/i.test(String(a || ''));
/* the link-local address of a port (configured, or automatic EUI-64) */
const ll6 = (d, p) => isRtr(d) ? d.v6x?.[p]?.ll || eui64('FE80::', d, typeof p == 'string' ? parseInt(p) || 0 : p) : eui64('FE80::', d, 0);
/* OSPFv3 router-id: configured, else the highest IPv4 loopback, else the highest IPv4 interface address */
function rid6(d) {
  if (d.o3rid) return d.o3rid;
  const lo = Object.values(d.lo || {}).filter(o => !o.off && num(o.ip) != null).map(o => o.ip);
  const all = lo.length ? lo : ips(d).map(f => f.ip).filter(ip => num(ip) != null);
  return all.sort((a, b) => num(b) - num(a))[0] || null
}

/* no router-id = OSPFv3 does not start = no neighbors */
const nbr6Rid = nbr6;
nbr6 = function (r) { return r.ospf3 && rid6(r) ? nbr6Rid(r).filter(n => rid6(n.r)) : [] };

/* learned routes with cost (110/cost) and the exit port */
learned6 = function (d) {
  const o = [], q = [[d, null, 0, null]], seen = new Set([d.id]);
  while (q.length) {
    const [r, first, h, fp] = q.shift();
    if (first)
      for (const f of ifs6(r))
        if (f.area != null && !ifs6(d).some(g => in6(f.a, g.a, g.len)) && !o.some(x => in6(f.a, x.net, x.len))) o.push({ net: f.a, len: f.len, nh: first, p: fp, cost: h + 1, area: f.area });
    for (const n of nbr6(r))
      if (!seen.has(n.r.id)) { seen.add(n.r.id); q.push([n.r, first || n.a, h + 1, fp ?? n.p]) }
  }
  return o
};

/* static route usable? (exit interface up, or the next hop is in a connected network / a neighbor's link-local) */
function r6ok(d, r) {
  const mine = ifs6(d);
  if (r.exit != null) return mine.some(f => f.p == r.exit) || (d.v6x?.[r.exit] && up6If(d, r.exit));
  return mine.some(f => in6(r.nh, f.a, f.len))
}
/* the best route toward dst: longest prefix, then lowest AD */
function best6(d, dst) {
  const c = (d.r6 || []).filter(r => in6(dst, r.net, r.len) && r6ok(d, r)).map(r => ({ ...r, ad: r.ad || 1, k: 'S' }))
    .concat(learned6(d).filter(r => in6(dst, r.net, r.len)).map(r => ({ ...r, ad: 110, k: 'O' })));
  return c.sort((a, b) => b.len - a.len || a.ad - b.ad)[0] || null
}
/* the neighbor on port p that owns address a (global or link-local) */
function peerOn6(d, p, a) {
  for (const [x, q] of peers6(d, p)) {
    if (isLL6(a) ? eq6(ll6(x, q), a) : ifs6(x).some(f => f.p == q && eq6(f.a, a))) return x
  }
  return null
}
route6 = function (d, dst, ttl = 16, inK) {
  if (ttl < 1 || n6(dst) == null) return null;
  if (inK != null && !allow6(d, inK, 'in', dst)) return null;
  const mine = ifs6(d);
  if (mine.some(f => eq6(f.a, dst))) return d;
  const c = mine.find(f => in6(dst, f.a, f.len));
  if (c) return inK != null && !allow6(d, c.p, 'out', dst) ? null : peer6(d, c.p, dst)?.[0] || null;
  let hop;
  if (d.t == 'rt') {
    if (!d.uni) return null;
    hop = best6(d, dst);
    if (!hop) return null
  } else {
    if (!d.gw6) return null;
    hop = { nh: d.gw6, exit: isLL6(d.gw6) ? 0 : null }
  }
  let x = null, op = hop.exit;
  if (hop.nh && isLL6(hop.nh)) x = hop.exit != null ? peerOn6(d, hop.exit, hop.nh) : null;
  else if (hop.nh) { const o = mine.find(f => in6(hop.nh, f.a, f.len)); op = o?.p; x = o ? peerOn6(d, o.p, hop.nh) : null }
  else if (hop.exit != null) x = peers6(d, hop.exit).map(([y]) => y).find(y => isRtr(y)) || null;
  if (!x || !isRtr(x) || inK != null && !allow6(d, op, 'out', dst)) return null;
  return route6(x, dst, ttl - 1, peers6(d, op).find(([y]) => y == x)?.[1])
};

/* ---------- show commands ---------- */
function v6Brief(d) {
  const o = [], rows = [...Array(ports(d)).keys()].filter(p => d.t == 'rt' || d.sw?.[p]?.routed).concat(Object.keys(d.v6 || {}).filter(k => !/^\d+$/.test(k)));
  for (const p of rows) {
    const [s, pr] = stOf(d, /^\d+\./.test(p) ? parseInt(p) : p), f = d.v6?.[p], x = d.v6x?.[p] || {}, on = f || x.en || x.ll || x.auto;
    o.push((ifLong(d, p)).padEnd(23) + '[' + s + '/' + pr + ']');
    if (on) o.push('    ' + ll6(d, p));
    if (f) o.push('    ' + up6(f.a));
    if (!on) o.push('    unassigned')
  }
  return o.join('\n')
}
function v6Routes(d, only) {
  const R = [], add = (k, net, len, ad, met, via) => R.push((k.padEnd(4)) + net + '/' + len + ' [' + ad + '/' + met + ']\n     ' + via);
  if (!only) for (const f of ifs6(d)) {
    add('C', net6(f.a, f.len), f.len, 0, 0, 'via ' + ifLong(d, f.p) + ', directly connected');
    add('L', up6(f.a), 128, 0, 0, 'via ' + ifLong(d, f.p) + ', receive')
  }
  const st = (d.r6 || []).filter(r => r6ok(d, r)), lrn = learned6(d);
  const better = (net, len, ad) => st.concat(lrn.map(r => ({ ...r, ad: 110 }))).some(r => r.len == len && net6(r.net, r.len) == net6(net, len) && (r.ad || 1) < ad);
  if (!only || only == 'static') for (const r of st) {
    if (better(r.net, r.len, r.ad || 1)) continue;
    const via = r.nh && r.exit != null ? 'via ' + up6(r.nh) + ', ' + ifLong(d, r.exit) : r.nh ? 'via ' + up6(r.nh) : 'via ' + ifLong(d, r.exit) + ', directly connected';
    add('S', net6(r.net, r.len), r.len, r.ad || 1, 0, via)
  }
  if (!only || only == 'ospf') for (const r of lrn) {
    if (better(r.net, r.len, 110)) continue;
    const x = peerOn6(d, r.p, r.nh), q = x ? peers6(d, r.p).find(([y]) => y == x)?.[1] : null;
    add('O', net6(r.net, r.len), r.len, 110, r.cost, 'via ' + (x != null && q != null ? ll6(x, q) : up6(r.nh)) + ', ' + ifLong(d, r.p))
  }
  if (!only) add('L', 'FF00::', 8, 0, 0, 'via Null0, receive');
  return ['IPv6 Routing Table - default - ' + R.length + ' entries',
    'Codes: C - Connected, L - Local, S - Static, U - Per-user Static route',
    '       B - BGP, R - RIP, H - NHRP, I1 - ISIS L1',
    '       I2 - ISIS L2, IA - ISIS interarea, IS - ISIS summary, D - EIGRP',
    '       EX - EIGRP external, ND - ND Default, NDp - ND Prefix, DCE - Destination',
    '       NDr - Redirect, O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1',
    '       OE2 - OSPF ext 2, ON1 - OSPF NSSA ext 1, ON2 - OSPF NSSA ext 2',
    '       a - Application'].concat(R).join('\n')
}
function v6Nbrs(d) {
  if (!d.ospf3 || !rid6(d)) return '';
  const me = rid6(d), o = ['', '            OSPFv3 Router with ID (' + me + ') (Process ID ' + (d.o3pid || 1) + ')', '',
    'Neighbor ID     Pri   State           Dead Time   Interface ID    Interface'];
  for (const n of nbr6(d)) {
    const id = rid6(n.r), q = peers6(d, n.p).find(([y]) => y == n.r)?.[1] ?? 0;
    o.push(id.padEnd(16) + '1'.padStart(3) + '   ' + ('FULL/' + (num(id) > num(me) ? 'DR' : 'BDR')).padEnd(16) + '00:00:3' + (5 + n.p % 5) + '    ' + String(q + 1).padEnd(16) + ifLong(d, n.p))
  }
  return o.join('\n')
}

/* ---------- commands (layer of extra(): 90-layers.js) ---------- */
function cmdIpv6Full(d, c, m, say, next) {
  if (m.ask) return next(d, c, m, say);
  let r;
  const t = c.trim().replace(/\s+/g, ' '), done = () => { save(); draw(); return true },
    cfg = m.m != '>' && m.m != '#', priv = m.m != '>';
  /* PCs and servers */
  if (d.t == 'pc' || d.t == 'sv') {
    if ((r = t.match(/^ping (?:-6 )?(\S*:\S*)$/i)) && n6(r[1]) != null) {
      const ok = ping6(d, r[1]);
      say('Pinging ' + r[1] + ' with 32 bytes of data:');
      say('');
      for (let i = 0; i < 4; i++) say(ok ? 'Reply from ' + r[1] + ': time<1ms' : 'Request timed out.');
      return true
    }
    if (/^ipconfig \/renew6$/i.test(t)) {
      for (const [x, q] of peers6(d, 0)) {
        const f = isRtr(x) && x.uni && ifs6(x).find(f => f.p == q && f.len == 64);
        if (f) {
          snap();
          d.ip6 = eui64(f.a, d, 0).toLowerCase();
          d.gw6 = ll6(x, q).toLowerCase();
          say('');
          say('   IPv6 Address. . . . . . . . . . . : ' + d.ip6 + '   (SLAAC: ' + net6(f.a, 64).toLowerCase() + '/64 + EUI-64)');
          say('   Link-local IPv6 Address . . . . . : ' + ll6(d, 0).toLowerCase());
          say('   Default Gateway . . . . . . . . . : ' + d.gw6);
          return done()
        }
      }
      say('No IPv6 router advertisement received (is ipv6 unicast-routing on the router?)');
      return true
    }
    if (/^ipconfig( \/all)?$/i.test(t) && (d.ip6 || d.gw6)) {
      const f = iface(d, 0);
      say(`IPv4: ${f.ip || '-'}\nMask: ${f.mask}\nGateway: ${d.gw || '-'}\nIPv6: ${d.ip6 || '-'}\nLink-local IPv6: ${ll6(d, 0).toLowerCase()}\nIPv6 Gateway: ${d.gw6 || '-'}`);
      return true
    }
    return next(d, c, m, say)
  }
  if (!isRtr(d) && !(d.t == 'sw' && d.model == '3650')) return next(d, c, m, say);
  /* router mode of OSPFv3 */
  if (m.m == 'r' && m.proto == 'ospf3') {
    if ((r = t.match(/^router-id (\S+)$/i))) {
      if (num(r[1]) == null) return say("% Invalid input detected at '^' marker."), true;
      snap(); d.o3rid = r[1]; return done()
    }
    if (/^no router-id$/i.test(t)) { snap(); delete d.o3rid; return done() }
    if (/^(exit|end)$/i.test(t)) { delete m.proto; return next(d, c, m, say) }
    if (/^(network|passive-interface|default-information|redistribute)\b/i.test(t)) return say("% Invalid input detected at '^' marker."), true;
  }
  if ((r = t.match(/^ipv6 router ospf (\d+)$/i)) && cfg) {
    snap();
    d.ospf3 = true; d.o3pid = +r[1];
    m.m = 'r'; m.proto = 'ospf3';
    if (!rid6(d)) say('%OSPFv3-4-NORTRID: OSPFv3 process ' + r[1] + ' could not pick a router-id,\nplease configure manually');
    return done()
  }
  if ((r = t.match(/^no ipv6 router ospf (\d+)$/i)) && cfg) {
    snap(); delete d.ospf3; delete d.o3rid; for (const p in d.v6 || {}) delete d.v6[p].area; return done()
  }
  if ((r = t.match(/^ipv6 ospf (\d+) area (\d+)$/i)) && m.m == 'i') {
    if (!d.v6?.[m.p] && !d.v6x?.[m.p]) return next(d, c, m, say);
    const first = !d.ospf3;
    const res = next(d, c, m, say);
    d.o3pid = d.o3pid || +r[1];
    if (first && !rid6(d)) say('%OSPFv3-4-NORTRID: OSPFv3 process ' + r[1] + ' could not pick a router-id,\nplease configure manually');
    return res
  }
  if ((r = t.match(/^no ipv6 ospf \d+ area \d+$/i)) && m.m == 'i') {
    if (d.v6?.[m.p]) { snap(); delete d.v6[m.p].area }
    return done()
  }
  if ((r = t.match(/^ipv6 add\w* (\S+)\/(\d+) eui-64$/i)) && m.m == 'i') {
    if (n6(r[1]) == null || +r[2] > 64) return say('% Invalid address'), true;
    snap();
    (d.v6 = d.v6 || {})[m.p] = { ...d.v6[m.p], a: eui64(r[1], d, m.p), len: +r[2], eui: net6(r[1], +r[2]) };
    return done()
  }
  if ((r = t.match(/^ipv6 add\w* (\S+)\/(\d+)$/i)) && m.m == 'i' && d.v6?.[m.p]?.eui) delete d.v6[m.p].eui;
  if (/^no ipv6 add\w*( .*)?$/i.test(t) && m.m == 'i') { snap(); if (d.v6) delete d.v6[m.p]; return done() }
  if (/^no ipv6 unicast-routing$/i.test(t) && cfg) { snap(); delete d.uni; return done() }
  /* static routes: X/len NEXTHOP | X/len INTERFACE [NEXTHOP] [AD] */
  if ((r = t.match(/^(no )?ipv6 route (\S+)\/(\d+) (\S+)(?: (\S+))?(?: (\d+))?$/i)) && cfg) {
    let [, no, net, len, a1, a2, ad] = r;
    if (a2 && /^\d+$/.test(a2) && !ad) { ad = a2; a2 = null }
    const ia = ifArg(d, a1);
    let nh = null, exit = null;
    if (ia && typeof ia.p == 'number') { exit = ia.p; nh = a2 || null } else { nh = a1; if (a2) return say("% Invalid input detected at '^' marker."), true }
    if (n6(net) == null || +len > 128 || (nh && n6(nh) == null)) return say('% Invalid address'), true;
    if (nh && isLL6(nh) && exit == null) return say('% Interface has to be specified for a link-local nexthop'), true;
    const same = x => net6(x.net, x.len) == net6(net, +len) && x.len == +len && (no || ((x.nh ? up6(x.nh) : '') == (nh ? up6(nh) : '') && x.exit == exit));
    snap();
    d.r6 = (d.r6 || []).filter(x => !same(x));
    if (!no) d.r6.push({ net: net6(net, +len).toLowerCase(), len: +len, nh: nh ? nh.toLowerCase() : null, exit, ...(ad ? { ad: +ad } : {}) });
    return done()
  }
  if (priv) {
    if (/^sh\w* ipv6 int\w* br\w*$/i.test(t)) return say(v6Brief(d)), true;
    if ((r = t.match(/^sh\w* ipv6 ro\w*(?: (static|ospf))?$/i))) return say(v6Routes(d, r[1]?.toLowerCase())), true;
    if (/^sh\w* ipv6 ospf nei\w*$/i.test(t)) { const s = v6Nbrs(d); if (s) say(s); return true }
    if (/^sh\w* ipv6 ospf$/i.test(t)) {
      if (d.ospf3 && rid6(d)) say(' Routing Process "ospfv3 ' + (d.o3pid || 1) + '" with ID ' + rid6(d) + '\n Number of areas in this router is 1. 1 normal 0 stub 0 nssa\n    Area BACKBONE(0)\n        Number of interfaces in this area is ' + ifs6(d).filter(f => f.area != null).length);
      return true
    }
    if (/^sh\w* ipv6 proto\w*$/i.test(t)) {
      say('IPv6 Routing Protocol is "connected"\nIPv6 Routing Protocol is "ND"' + ((d.r6 || []).length ? '\nIPv6 Routing Protocol is "static"' : '') +
        (d.ospf3 ? '\nIPv6 Routing Protocol is "ospf ' + (d.o3pid || 1) + '"\n  Router ID ' + (rid6(d) || '0.0.0.0') + '\n  Number of areas: 1 normal, 0 stub, 0 nssa\n  Interfaces (Area 0):\n' + ifs6(d).filter(f => f.area != null).map(f => '    ' + ifLong(d, f.p)).join('\n') : ''));
      return true
    }
    if (/^clear ipv6 ospf( \d+)? process$/i.test(t)) { say('Reset ALL OSPF processes? [no]: y'); return true }
  }
  return next(d, c, m, say)
}

/* running-config (layer of config(): 90-layers.js): IOS-style IPv6 lines */
function cfgIpv6Full(d, next) {
  const L = next(d).split('\n');
  if (!isRtr(d)) return L.join('\n');
  for (let i = 0; i < L.length; i++) {
    let r;
    if ((r = L[i].match(/^ ipv6 address (\S+)\/(\d+)$/))) {
      const hd = L.slice(0, i).reverse().find(l => /^interface /.test(l)), p = hd ? keyOfNm(d, hd.slice(10)) : null, f = p != null ? d.v6?.[p] : null;
      L[i] = f?.eui ? ' ipv6 address ' + f.eui + '/' + r[2] + ' eui-64' : ' ipv6 address ' + up6(r[1]) + '/' + r[2]
    }
  }
  const out = L.filter(l => !/^ipv6 route /.test(l));
  (d.r6 || []).forEach(x => out.push('ipv6 route ' + up6(x.net) + '/' + x.len + (x.exit != null ? ' ' + pname(d, x.exit) : '') + (x.nh ? ' ' + up6(x.nh) : '') + (x.ad ? ' ' + x.ad : '')));
  if (d.ospf3) out.push('ipv6 router ospf ' + (d.o3pid || 1), ...(d.o3rid ? [' router-id ' + d.o3rid] : []));
  return out.join('\n')
}
