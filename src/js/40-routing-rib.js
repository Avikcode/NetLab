/* ===== routing: unified RIB, static options, RIP, EIGRP, OSPF extras ===== */
const netOf = (ip, mask) => [24, 16, 8, 0].map(sh => (num(ip) & num(mask)) >>> sh & 255).join('.');
const maskBits = m => {
  let n = num(m) >>> 0,
    c = 0;
  while (n & 0x80000000) {
    c++;
    n = (n << 1) >>> 0
  }
  return c
};
const classW = ip => {
  const a = +ip.split('.')[0];
  return a < 128 ? num('0.255.255.255') : a < 192 ? num('0.0.255.255') : num('0.0.0.255')
};
const classMask = ip => {
  const a = +ip.split('.')[0];
  return a < 128 ? '255.0.0.0' : a < 192 ? '255.255.0.0' : '255.255.255.0'
};
const ifIdx = (d, t) => {
  const nm = t.toLowerCase().replace(/^(gigabitethernet|gi)/, 'g').replace(/^(fastethernet|fa)/, 'f');
  const q = [...Array(ports(d)).keys()].find(p => pname(d, p).toLowerCase() == nm);
  return q
};
const isSub = (d, f) => (d.sub || []).some(x => x.p === f.p && x.v === f.v && x.ip === f.ip);
const ifName = (d, f) => typeof f.p == 'string' ? ifLong(d, f.p) : ifLong(d, f.p) + (isSub(d, f) ? '.' + f.v : '');

function bestRoute(d, dst) {
  let best = null;
  for (const e of ribOf(d)) {
    if (!same(e.net, dst, e.mask)) continue;
    if (!best || num(e.mask) > num(best.mask) || num(e.mask) == num(best.mask) && (e.ad < best.ad || e.ad == best.ad && e.metric < best.metric)) best = e
  }
  return best
}

function ribOf(d) {
  const mine = ips(d),
    out = [];
  (d.routes || []).forEach(r => {
    const ok = r.exit === 'null0' || (r.exit != null ? mine.some(f => f.p === r.exit) : mine.some(f => same(f.ip, r.nh, f.mask)));
    if (ok) out.push({
      net: r.net,
      mask: r.mask,
      nh: r.nh || null,
      exit: r.exit ?? null,
      proto: 'S',
      ad: r.ad ?? 1,
      metric: 0,
      name: r.name
    })
  });
  if (d.ospf) learned(d).forEach(x => out.push({
    net: x.net,
    mask: x.mask,
    nh: x.nh,
    proto: x.ext ? 'O E2' : x.area != null && !ospfAreaSet(d).has(String(x.area)) ? 'O IA' : 'O',
    ad: d.odist ?? 110,
    metric: x.cost,
    def: x.def
  }));
  if (d.rip) igpLearn(d, 'rip').forEach(x => out.push({
    net: x.net,
    mask: x.mask,
    nh: x.nh,
    proto: 'R',
    ad: d.rip.dist ?? 120,
    metric: x.cost
  }));
  if (d.eigrp) igpLearn(d, 'eigrp').forEach(x => out.push({
    net: x.net,
    mask: x.mask,
    nh: x.nh,
    proto: x.ext ? 'D EX' : 'D',
    ad: x.ext ? 170 : (d.eigrp.dist ?? 90),
    metric: x.cost
  }));
  return out
}

function ospfExt(r, first, out, have, d) {
  const R = r.oredist;
  if (!R || !first) return;
  const add = (net, mask) => {
    if (have.some(x => same(x.ip, net, mask) && x.mask == mask)) return;
    if (out.some(o => o.net == net && o.mask == mask)) return;
    out.push({
      net,
      mask,
      nh: first,
      cost: 20,
      ext: 1
    })
  };
  if (R.static)(r.routes || []).forEach(x => {
    if (!(x.net == '0.0.0.0' && x.mask == '0.0.0.0')) add(x.net, x.mask)
  });
  if (R.connected) ips(r).filter(f => (typeof f.p == 'number' || isLo(f.p)) && area(r, f) == null).forEach(f => add(netOf(f.ip, f.mask), f.mask))
}
/* RIP / EIGRP engine */
const bwOf = (r, p) => r.bw?.[p] ?? (/^g/.test(pname(r, p)) ? 1000000 : 100000),
  dlOf = (r, p) => /^g/.test(pname(r, p)) ? 10 : 100;
const igpIfs = (r, k) => {
  const c = r[k];
  return c ? ips(r).filter(f => (typeof f.p == 'number' || isLo(f.p)) && c.nets.some(n => wild(f.ip, n))) : []
};

function igpNbrs(r, k) {
  const c = r[k],
    o = [];
  igpIfs(r, k).forEach(f => {
    if (c.passive?.includes(f.p)) return;
    peers(r, f.p, f.v).forEach(([x, p, t]) => {
      const g = ifc(x, p, t),
        cx = x[k];
      if (x.t == 'rt' && cx && g && same(g.ip, f.ip, f.mask) && cx.nets.some(n => wild(g.ip, n)) && !cx.passive?.includes(p) && (k != 'eigrp' || cx.as == c.as)) o.push({
        r: x,
        ip: g.ip,
        p: f.p,
        xp: p
      })
    })
  });
  return o
}
let igpDepth = 0;

function igpAdv(r, k) {
  const c = r[k],
    o = [];
  const inIf = igpIfs(r, k);
  inIf.forEach(f => o.push({
    net: netOf(f.ip, f.mask),
    mask: f.mask,
    p: f.p
  }));
  const R = c.redist || {};
  if (R.static)(r.routes || []).forEach(x => {
    if (x.net == '0.0.0.0' && x.mask == '0.0.0.0' && k == 'rip') return;
    o.push({
      net: x.net,
      mask: x.mask,
      ext: 1
    })
  });
  if (R.connected) ips(r).filter(f => (typeof f.p == 'number' || isLo(f.p)) && !inIf.includes(f)).forEach(f => o.push({
    net: netOf(f.ip, f.mask),
    mask: f.mask,
    ext: 1,
    p: f.p
  }));
  if (k == 'rip' && c.defOrig && (r.routes || []).some(x => x.net == '0.0.0.0' && x.mask == '0.0.0.0')) o.push({
    net: '0.0.0.0',
    mask: '0.0.0.0',
    ext: 1
  });
  if (igpDepth == 0) {
    igpDepth++;
    try {
      if (R.ospf && r.ospf) learned(r).forEach(x => o.push({
        net: x.net,
        mask: x.mask,
        ext: 1
      }));
      if (R.rip && r.rip && k != 'rip') igpLearn(r, 'rip').forEach(x => o.push({
        net: x.net,
        mask: x.mask,
        ext: 1
      }));
      if (R.eigrp && r.eigrp && k != 'eigrp') igpLearn(r, 'eigrp').forEach(x => o.push({
        net: x.net,
        mask: x.mask,
        ext: 1
      }))
    } finally {
      igpDepth--
    }
  }
  return o
}
const eigrpM = (bw, dl) => 256 * (Math.floor(1e7 / bw) + Math.floor(dl / 10));

function igpLearn(d, k) {
  if (!d[k]) return [];
  const have = ips(d),
    best = new Map([
      [d.id, {
        r: d,
        first: null,
        h: 0,
        bw: Infinity,
        dl: 0,
        m: 0
      }]
    ]),
    Q = [d],
    res = [];
  while (Q.length) {
    const u = Q.shift(),
      us = best.get(u.id);
    for (const n of igpNbrs(u, k)) {
      const x = n.r;
      if (x === d) continue;
      let ns;
      if (k == 'rip') {
        ns = {
          h: us.h + 1,
          m: us.h + 1,
          first: us.first || n.ip,
          r: x
        }
      } else {
        const bw = Math.min(us.bw, bwOf(u, n.p)),
          dl = us.dl + dlOf(u, n.p);
        ns = {
          bw,
          dl,
          m: eigrpM(bw, dl),
          first: us.first || n.ip,
          r: x
        }
      }
      const o = best.get(x.id);
      if (!o || ns.m < o.m || ns.m == o.m && x.id < o.r.id && false) {
        best.set(x.id, ns);
        Q.push(x)
      }
    }
  }
  best.forEach((st, id) => {
    if (st.r === d) return;
    const r = st.r;
    igpAdv(r, k).forEach(a => {
      if (have.some(f => same(f.ip, a.net, a.mask) && f.mask == a.mask)) return;
      let cost;
      if (k == 'rip') {
        cost = st.h;
        if (cost > 15) return
      } else {
        const bw = Math.min(st.bw, a.p != null ? bwOf(r, a.p) : 1000000),
          dl = st.dl + (a.p != null ? dlOf(r, a.p) : 10);
        cost = eigrpM(bw, dl)
      }
      const e = res.find(o => o.net == a.net && o.mask == a.mask);
      if (!e) res.push({
        net: a.net,
        mask: a.mask,
        nh: st.first,
        cost,
        ext: a.ext,
        src: r.id
      });
      else if (cost < e.cost) {
        e.cost = cost;
        e.nh = st.first;
        e.ext = a.ext;
        e.src = r.id
      }
    })
  });
  return res
}
/* show ip route */
const LEG = 'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP\n       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area \n       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2\n       E1 - OSPF external type 1, E2 - OSPF external type 2\n       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2\n       ia - IS-IS inter area, * - candidate default, U - per-user static route\n       o - ODR, P - periodic downloaded static route, H - NHRP, l - LISP\n       + - replicated route, % - next hop override';

function ribSel(d) {
  const mine = ips(d),
    L = [],
    seen = new Set();
  mine.forEach(f => {
    const n = netOf(f.ip, f.mask),
      nm = ifName(d, f);
    if (!seen.has(n + f.mask)) {
      seen.add(n + f.mask);
      L.push({
        code: 'C',
        net: n,
        mask: f.mask,
        ad: 0,
        metric: 0,
        txt: 'is directly connected, ' + nm,
        proto: 'connected'
      })
    }
    if (f.mask != '255.255.255.255') L.push({
      code: 'L',
      net: f.ip,
      mask: '255.255.255.255',
      ad: 0,
      metric: 0,
      txt: 'is directly connected, ' + nm,
      proto: 'local'
    })
  });
  const pick = new Map();
  ribOf(d).forEach(e => {
    const k = e.net + '/' + e.mask;
    if (seen.has(e.net + e.mask)) return;
    const o = pick.get(k);
    if (!o || e.ad < o.ad || e.ad == o.ad && e.metric < o.metric) pick.set(k, e)
  });
  pick.forEach(e => {
    const def = e.net == '0.0.0.0' && e.mask == '0.0.0.0',
      code = (e.proto == 'S' ? 'S' : e.proto) + (def ? '*' : '');
    const c2 = e.proto == 'O E2' ? (def ? 'O*E2' : 'O E2') : code;
    let txt;
    const via = e.nh ? mine.find(f => same(f.ip, e.nh, f.mask)) : mine.find(f => f.p === e.exit);
    if (e.proto == 'S') {
      txt = e.nh ? '[' + e.ad + '/0] via ' + e.nh : 'is directly connected, ' + (e.exit === 'null0' ? 'Null0' : via ? ifName(d, via) : '')
    } else txt = '[' + e.ad + '/' + e.metric + '] via ' + e.nh + ', 00:00:' + String(10 + ((e.net.length * 7 + e.metric) % 49)).padStart(2, '0') + (via ? ', ' + ifName(d, via) : '');
    L.push({
      code: c2,
      net: e.net,
      mask: e.mask,
      ad: e.ad,
      metric: e.metric,
      txt,
      proto: e.proto,
      def,
      nh: e.nh
    })
  });
  return L.sort((a, b) => (num(a.net) >>> 0) - (num(b.net) >>> 0) || (num(a.mask) >>> 0) - (num(b.mask) >>> 0))
}

function showRoute(d, flt) {
  let L = ribSel(d);
  const map = {
    ospf: ['O', 'O IA', 'O E2'],
    static: ['S'],
    connected: ['C'],
    rip: ['R'],
    eigrp: ['D', 'D EX'],
    local: ['L']
  };
  if (flt) L = L.filter(e => map[flt].includes(e.proto == 'local' ? 'L' : e.proto == 'connected' ? 'C' : e.proto));
  const dr = ribSel(d).find(e => e.def),
    o = [LEG, '', 'Gateway of last resort is ' + (dr ? dr.nh + ' to network 0.0.0.0' : 'not set'), ''];
  const groups = new Map();
  L.forEach(e => {
    const cm = classMask(e.net),
      cn = netOf(e.net, cm),
      g = groups.get(cn) || {
        cn,
        cl: maskBits(cm),
        items: []
      };
    g.items.push(e);
    groups.set(cn, g)
  });
  groups.forEach(g => {
    const masks = new Set(g.items.map(e => e.mask));
    if (g.items.length == 1 && g.items[0].mask == classMask(g.items[0].net) || g.items[0].net == '0.0.0.0' && g.items.length == 1) {
      const e = g.items[0];
      o.push(e.code.padEnd(9) + e.net + '/' + maskBits(e.mask) + ' ' + e.txt)
    } else {
      o.push('      ' + g.cn + '/' + (masks.size > 1 ? g.cl : maskBits([...masks][0])) + ' is ' + (masks.size > 1 ? 'variably ' : '') + 'subnetted, ' + g.items.length + ' subnets' + (masks.size > 1 ? ', ' + masks.size + ' masks' : ''));
      g.items.forEach(e => o.push(e.code.padEnd(9) + e.net + '/' + maskBits(e.mask) + ' ' + e.txt))
    }
  });
  return o.join('\n')
}

function showRouteEntry(d, ip, mask) {
  const sel = ribSel(d);
  let e;
  if (mask) e = sel.find(x => x.net == ip && x.mask == mask);
  else {
    e = null;
    for (const x of sel) {
      if (!same(x.net, ip, x.mask)) continue;
      if (!e || num(x.mask) >>> 0 > (num(e.mask) >>> 0)) e = x
    }
  }
  if (!e) return '% Network not in table';
  const kn = {
    C: 'connected',
    L: 'local',
    S: 'static',
    R: 'rip',
    O: 'ospf 1',
    'O E2': 'ospf 1',
    'O IA': 'ospf 1',
    'D': 'eigrp ' + (d.eigrp?.as || 1),
    'D EX': 'eigrp ' + (d.eigrp?.as || 1)
  } [e.proto == 'connected' ? 'C' : e.proto == 'local' ? 'L' : e.proto];
  const o = ['Routing entry for ' + e.net + '/' + maskBits(e.mask), '  Known via "' + kn + '", distance ' + e.ad + ', metric ' + e.metric + (e.proto == 'connected' || e.proto == 'local' ? ' (connected, via interface)' : ''), '  Routing Descriptor Blocks:'];
  if (e.nh) o.push('  * ' + e.nh, '      Route metric is ' + e.metric + ', traffic share count is 1');
  else o.push('  * directly connected, via ' + e.txt.replace(/^.*, /, ''), '      Route metric is 0, traffic share count is 1');
  return o.join('\n')
}

function showProtocols(d) {
  const o = [];
  if (d.rip) {
    const c = d.rip,
      ifs = igpIfs(d, 'rip'),
      sources = igpNbrs(d, 'rip');
    o.push('Routing Protocol is "rip"', '  Outgoing update filter list for all interfaces is not set', '  Incoming update filter list for all interfaces is not set', '  Sending updates every 30 seconds, next due in 12 seconds', '  Invalid after 180 seconds, hold down 180, flushed after 240', '  Redistributing: rip' + (c.redist?.static ? ', static' : ''), '  Default version control: send version ' + (c.ver || 1) + ', receive ' + (c.ver == 2 ? 'version 2' : 'any version'), '    Interface             Send  Recv  Triggered RIP  Key-chain', ...ifs.map(f => '    ' + ifLong(d, f.p).padEnd(22) + (c.ver || 1) + '     ' + (c.ver || 1)), '  Automatic network summarization is ' + (c.auto === false ? 'not ' : '') + 'in effect', '  Maximum path: 4', '  Routing for Networks:', ...[...new Set(c.nets.map(n => n.ip))].map(n => '    ' + n), '  Passive Interface(s):', ...(c.passive || []).map(p => '    ' + ifLong(d, p)), '  Routing Information Sources:', '    Gateway         Distance      Last Update', ...sources.map(n => '    ' + n.ip.padEnd(16) + String(c.dist ?? 120).padStart(8) + '      00:00:0' + (1 + d.id % 9)), '  Distance: (default is 120)', '')
  }
  if (d.eigrp) {
    const c = d.eigrp,
      sources = igpNbrs(d, 'eigrp'),
      rid = c.rid || ridOf(d);
    o.push('Routing Protocol is "eigrp ' + c.as + '"', '  Outgoing update filter list for all interfaces is not set', '  Incoming update filter list for all interfaces is not set', '  Default networks flagged in outgoing updates', '  Default networks accepted from incoming updates', '  EIGRP-IPv4 Protocol for AS(' + c.as + ')', '    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0', '    NSF-aware route hold timer is 240', '    Router-ID: ' + rid, '    Topology : 0 (base)', '      Active Timer: 3 min', '      Distance: internal ' + (c.dist ?? 90) + ' external 170', '      Maximum path: 4', '      Maximum hopcount 100', '      Maximum metric variance ' + (c.var || 1), '', '  Automatic Summarization: ' + (c.auto === false ? 'disabled' : 'enabled'), '  Maximum path: 4', '  Routing for Networks:', ...c.nets.map(n => '    ' + n.ip + (n.explicit ? ' ' + [24, 16, 8, 0].map(sh => n.w >>> sh & 255).join('.') : '')), '  Passive Interface(s):', ...(c.passive || []).map(p => '    ' + ifLong(d, p)), '  Routing Information Sources:', '    Gateway         Distance      Last Update', ...sources.map(n => '    ' + n.ip.padEnd(16) + String(c.dist ?? 90).padStart(8) + '      00:00:0' + (1 + d.id % 9)), '  Distance: internal ' + (c.dist ?? 90) + ' external 170', '')
  }
  if (d.ospf) {
    const nb = nbrs(d),
      areas = new Set((d.onets || []).map(n => n.area));
    o.push('Routing Protocol is "ospf 1"', '  Outgoing update filter list for all interfaces is not set', '  Incoming update filter list for all interfaces is not set', '  Router ID ' + ridOf(d), '  Number of areas in this router is ' + (areas.size || 1) + '. ' + (areas.size || 1) + ' normal 0 stub 0 nssa', '  Maximum path: 4', '  Routing for Networks:', ...(d.onets || []).map(n => '    ' + n.ip + ' ' + [24, 16, 8, 0].map(sh => n.w >>> sh & 255).join('.') + ' area ' + n.area), ...(d.passive?.length ? ['  Passive Interface(s):', ...d.passive.map(p => '    ' + ifLong(d, p))] : []), '  Routing Information Sources:', '    Gateway         Distance      Last Update', ...nb.map(n => '    ' + ridOf(n.r).padEnd(16) + String(d.odist ?? 110).padStart(8) + '      00:00:0' + (1 + n.r.id % 9)), '  Distance: (default is ' + (d.odist ?? 110) + ')', '')
  }
  return o.length ? o.join('\n').replace(/\n+$/, '') : '*** IP Routing is NSF aware ***'
}

function showRipDb(d) {
  const c = d.rip;
  if (!c) return '';
  const o = [],
    ifs = igpIfs(d, 'rip');
  ifs.forEach(f => {
    const n = netOf(f.ip, f.mask);
    o.push(n + '/' + maskBits(f.mask) + '    directly connected, ' + ifLong(d, f.p))
  });
  igpLearn(d, 'rip').forEach(x => {
    const via = ips(d).find(f => same(f.ip, x.nh, f.mask));
    o.push(x.net + '/' + maskBits(x.mask), '    [' + x.cost + '] via ' + x.nh + ', 00:00:' + String(10 + x.cost * 3).padStart(2, '0') + (via ? ', ' + ifLong(d, via.p) : ''))
  });
  return o.join('\n')
}

function showEigrpNbr(d) {
  const c = d.eigrp;
  if (!c) return '';
  const L = igpNbrs(d, 'eigrp');
  return 'EIGRP-IPv4 Neighbors for AS(' + c.as + ')\nH   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq\n                                                   (sec)         (ms)       Cnt Num\n' + L.map((n, i) => String(i).padEnd(4) + n.ip.padEnd(24) + shP(d, n.p).padEnd(23) + '13 00:01:' + String(10 + i * 7).padStart(2, '0') + '    1   100  0  ' + (3 + i)).join('\n')
}

function showEigrpTopo(d) {
  const c = d.eigrp;
  if (!c) return '';
  const o = ['EIGRP-IPv4 Topology Table for AS(' + c.as + ')/ID(' + (c.rid || ridOf(d)) + ')', 'Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,', '       r - reply Status, s - sia Status', ''];
  igpIfs(d, 'eigrp').forEach(f => {
    o.push('P ' + netOf(f.ip, f.mask) + '/' + maskBits(f.mask) + ', 1 successors, FD is ' + eigrpM(bwOf(d, f.p), dlOf(d, f.p)), '        via Connected, ' + ifLong(d, f.p))
  });
  igpLearn(d, 'eigrp').forEach(x => {
    const via = ips(d).find(f => same(f.ip, x.nh, f.mask));
    o.push('P ' + x.net + '/' + maskBits(x.mask) + ', 1 successors, FD is ' + x.cost, '        via ' + x.nh + ' (' + x.cost + '/' + Math.max(0, x.cost - 256) + ')' + (via ? ', ' + ifLong(d, via.p) : ''))
  });
  return o.join('\n')
}

function showOspfGen(d) {
  if (!d.ospf) return '';
  const a = new Set((d.onets || []).map(n => n.area));
  return ' Routing Process "ospf 1" with ID ' + ridOf(d) + '\n Start time: 00:00:10.000, Time elapsed: 00:10:00.000\n Supports only single TOS(TOS0) routes\n Supports opaque LSA\n Supports Link-local Signaling (LLS)\n Supports area transit capability\n Router is not originating router-LSAs with maximum metric\n Initial SPF schedule delay 5000 msecs\n Minimum hold time between two consecutive SPFs 10000 msecs\n Maximum wait time between two consecutive SPFs 10000 msecs\n Incremental-SPF disabled\n Minimum LSA interval 5 secs\n Minimum LSA arrival 1000 msecs\n LSA group pacing timer 240 secs\n Interface flood pacing timer 33 msecs\n Retransmission pacing timer 66 msecs\n Number of external LSA 0. Checksum Sum 0x000000\n Number of areas in this router is ' + (a.size || 1) + '. ' + (a.size || 1) + ' normal 0 stub 0 nssa\n Reference bandwidth unit is ' + (d.refbw ?? 100) + ' mbps'
}
const parseStatic = (d, txt) => {
  const w = txt.trim().split(/\s+/);
  if (w.length < 3) return {
    err: '% Incomplete command.'
  };
  const net = w[0],
    mask = w[1];
  if (num(net) == null || num(mask) == null) return {
    err: '% Invalid input detected at \'^\' marker.'
  };
  let i = 2,
    nh = null,
    exit = null;
  if (num(w[i]) != null) {
    nh = w[i];
    i++
  } else if (/^null0?$/i.test(w[i])) {
    exit = 'null0';
    i++
  } else {
    const q = ifIdx(d, w[i]);
    if (q == null) return {
      err: '% Invalid input detected at \'^\' marker.'
    };
    exit = q;
    i++;
    if (w[i] && num(w[i]) != null) {
      nh = w[i];
      i++
    }
  }
  const r = {
    net: netOf(net, mask),
    mask,
    nh,
    exit
  };
  if (w[i] && /^\d+$/.test(w[i])) {
    const ad = +w[i];
    if (ad < 1 || ad > 255) return {
      err: '% Invalid input detected at \'^\' marker.'
    };
    r.ad = ad;
    i++
  }
  for (; i < w.length; i++) {
    if (w[i] == 'name') {
      r.name = w[++i]
    } else if (w[i] == 'permanent') r.perm = true;
    else if (w[i] == 'tag') {
      r.tag = +w[++i]
    } else return {
      err: '% Invalid input detected at \'^\' marker.'
    }
  }
  return {
    r
  }
};
CMDS.push(['ip', 'route', '*', '*', '*', '*'], ['ip', 'route', '*', '*', '*', '*', '*'], ['ip', 'route', '*', '*', '*', '*', '*', '*'], ['ip', 'route', '*', '*', '*', '*', '*', '*', '*'], ['no', 'ip', 'route', '*', '*'], ['no', 'ip', 'route', '*', '*', '*'], ['no', 'ip', 'route', '*', '*', '*', '*'], ['ip', 'default-network', '*'], ['router', 'rip'], ['router', 'eigrp', '*'], ['no', 'router', 'rip'], ['no', 'router', 'eigrp', '*'], ['version', '*'], ['auto-summary'], ['no', 'auto-summary'], ['redistribute', '*'], ['redistribute', '*', '*'], ['redistribute', '*', 'subnets'], ['redistribute', '*', '*', 'subnets'], ['maximum-paths', '*'], ['distance', '*'], ['variance', '*'], ['eigrp', 'router-id', '*'], ['summary-address', '*', '*'], ['area', '*', 'range', '*', '*'], ['area', '*', 'stub'], ['area', '*', 'stub', 'no-summary'], ['log-adjacency-changes'], ['log-adjacency-changes', 'detail'], ['default-information', 'originate', 'always'], ['ip', 'ospf', '*', 'area', '*'], ['show', 'ip', 'route', '*'], ['show', 'ip', 'route', '*', '*'], ['show', 'ip', 'route', 'summary'], ['show', 'ip', 'route', 'rip'], ['show', 'ip', 'route', 'eigrp'], ['show', 'ip', 'route', 'local'], ['show', 'ip', 'protocols'], ['show', 'ip', 'rip', 'database'], ['show', 'ip', 'eigrp', 'neighbors'], ['show', 'ip', 'eigrp', 'topology'], ['show', 'ip', 'ospf'], ['show', 'ip', 'ospf', 'database'], ['timers', 'basic', '*', '*', '*', '*'], ['neighbor', '*'], ['network', '*'], ['passive-interface', '*']);
/* layer of extra() - priority order: 90-layers.js */
function cmdRoutingRib(d, c, m, say, next) {
  if (!(d.t == 'rt' || d.l3) || m.ask) return next(d, c, m, say);
  let r;
  const cfg = m.m == 'c',
    ok = () => {
      save();
      draw();
      return true
    };
  /* static routes */
  if (cfg && (r = c.match(/^ip\s+route\s+(.+)$/i))) {
    const x = parseStatic(d, r[1]);
    if (x.err) {
      say(x.err);
      return true
    }
    /* like IOS: a next hop that is one of this router's own addresses is refused */
    if (x.r.nh && ips(d).some(f => f.ip == x.r.nh)) {
      say('%Invalid next hop address (it\'s this router)');
      say('רמז: ה-next hop הוא הכתובת של הנתב הבא בדרך (השכן), לא של הנתב הזה.');
      return true
    }
    snap();
    d.routes = d.routes || [];
    const e = x.r;
    d.routes = d.routes.filter(y => !(y.net == e.net && y.mask == e.mask && (y.nh || '') == (e.nh || '') && y.exit == e.exit));
    d.routes.push(e);
    return ok()
  }
  if (cfg && (r = c.match(/^no\s+ip\s+route\s+(\S+)\s+(\S+)(?:\s+(\S+))?/i))) {
    const net = num(r[1]) != null && num(r[2]) != null ? netOf(r[1], r[2]) : null;
    if (!net) {
      say('% Invalid input detected at \'^\' marker.');
      return true
    }
    snap();
    const q = r[3] && num(r[3]) == null ? (/^null/i.test(r[3]) ? 'null0' : ifIdx(d, r[3])) : null;
    const before = d.routes.length;
    d.routes = d.routes.filter(y => !(y.net == net && y.mask == r[2] && (!r[3] || (num(r[3]) != null ? y.nh == r[3] : y.exit === q))));
    if (d.routes.length == before) say('%No matching route to delete');
    return ok()
  }
  if (cfg && /^ip\s+default-network\s+\S+$/i.test(c)) return true;
  if (cfg && /^ip\s+routing$/i.test(c) && d.t == 'rt') return true;
  /* show */
  if (m.m == '#' || m.m == '>') {
    if ((r = c.match(/^sh\w*\s+ip\s+route(?:\s+(.*))?$/i))) {
      const a = (r[1] || '').trim();
      if (!a) {
        say(showRoute(d));
        return true
      }
      if (/^(ospf|static|connected|rip|eigrp|local)$/i.test(a)) {
        say(showRoute(d, a.toLowerCase()));
        return true
      }
      if (/^summary$/i.test(a)) {
        const L = ribSel(d),
          by = {};
        L.forEach(e => by[e.proto] = (by[e.proto] || 0) + 1);
        say('IP routing table name is default (0x0)\nRoute Source    Networks    Subnets     Replicates  Overhead    Memory (bytes)\n' + ['connected', 'static', 'ospf', 'rip', 'eigrp'].map(k => k.padEnd(16) + String(by[k == 'ospf' ? 'O' : k == 'rip' ? 'R' : k == 'eigrp' ? 'D' : k == 'static' ? 'S' : k] || by[k] || 0).padEnd(12) + '0'.padEnd(12) + '0'.padEnd(12) + '0'.padEnd(12) + '0').join('\n') + '\nTotal           ' + L.length);
        return true
      }
      const w = a.split(/\s+/);
      if (num(w[0]) != null) {
        say(showRouteEntry(d, w[0], w[1] && num(w[1]) != null ? w[1] : null));
        return true
      }
      say('% Invalid input detected at \'^\' marker.');
      return true
    }
    if (/^sh\w*\s+ip\s+proto\w*$/i.test(c)) {
      say(showProtocols(d));
      return true
    }
    if (/^sh\w*\s+ip\s+rip\s+data\w*$/i.test(c)) {
      say(showRipDb(d) || '');
      return true
    }
    if (/^sh\w*\s+ip\s+eigrp\s+nei\w*$/i.test(c)) {
      say(d.eigrp ? showEigrpNbr(d) : '% EIGRP not running');
      return true
    }
    if (/^sh\w*\s+ip\s+eigrp\s+top\w*$/i.test(c)) {
      say(d.eigrp ? showEigrpTopo(d) : '% EIGRP not running');
      return true
    }
    if (/^sh\w*\s+ip\s+ospf$/i.test(c)) {
      say(d.ospf ? showOspfGen(d) : '');
      return true
    }
  }
  /* router modes */
  if (cfg && (r = c.match(/^router\s+(rip|eigrp)(?:\s+(\d+))?$/i))) {
    const k = r[1].toLowerCase();
    if (k == 'eigrp' && !r[2]) {
      say('% Incomplete command.');
      return true
    }
    snap();
    if (!d[k]) d[k] = {
      nets: [],
      passive: [],
      redist: {},
      as: k == 'eigrp' ? +r[2] : undefined,
      ver: k == 'rip' ? 1 : undefined
    };
    if (k == 'eigrp' && d.eigrp.as != +r[2]) d.eigrp.as = +r[2];
    m.m = 'r';
    m.proto = k;
    return ok()
  }
  if (cfg && (r = c.match(/^no\s+router\s+(rip|eigrp)/i))) {
    snap();
    delete d[r[1].toLowerCase()];
    return ok()
  }
  if (cfg && /^router\s+ospf\s+\d+$/i.test(c)) {
    const x = next(d, c, m, say);
    m.proto = 'ospf';
    return x
  }
  if (m.m == 'r' && (m.proto == 'rip' || m.proto == 'eigrp')) {
    const k = m.proto,
      cf = d[k];
    if (!cf) {
      m.m = 'c';
      return true
    }
    if ((r = c.match(/^network\s+(\S+)(?:\s+(\S+))?$/i))) {
      if (num(r[1]) == null || r[2] && num(r[2]) == null) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      const w = r[2] ? num(r[2]) : classW(r[1]);
      if (k == 'rip' && r[2]) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      const ip = k == 'rip' || !r[2] ? netOf(r[1], classMask(r[1])) : r[1];
      if (!cf.nets.some(n => n.ip == ip && n.w == w)) cf.nets.push({
        ip,
        w,
        explicit: !!r[2]
      });
      return ok()
    }
    if ((r = c.match(/^no\s+network\s+(\S+)/i))) {
      snap();
      cf.nets = cf.nets.filter(n => n.ip != r[1] && n.ip != netOf(r[1], classMask(r[1])));
      return ok()
    }
    if ((r = c.match(/^(no\s+)?passive-interface\s+(\S+)$/i))) {
      const q = ifIdx(d, r[2]);
      if (q == null) {
        say('% Invalid interface');
        return true
      }
      snap();
      const a = new Set(cf.passive || []);
      r[1] ? a.delete(q) : a.add(q);
      cf.passive = [...a];
      return ok()
    }
    if (k == 'rip' && (r = c.match(/^version\s+([12])$/i))) {
      snap();
      cf.ver = +r[1];
      return ok()
    }
    if (/^(no\s+)?auto-summary$/i.test(c)) {
      snap();
      cf.auto = !/^no/i.test(c);
      return ok()
    }
    if (k == 'rip' && /^default-information\s+originate$/i.test(c)) {
      snap();
      cf.defOrig = true;
      return ok()
    }
    if (k == 'rip' && /^no\s+default-information\s+originate$/i.test(c)) {
      snap();
      cf.defOrig = false;
      return ok()
    }
    if ((r = c.match(/^(no\s+)?redistribute\s+(static|connected|ospf|rip|eigrp)(?:\s+\d+)?(?:\s+.*)?$/i))) {
      snap();
      cf.redist = cf.redist || {};
      if (r[1]) delete cf.redist[r[2].toLowerCase()];
      else cf.redist[r[2].toLowerCase()] = true;
      return ok()
    }
    if (k == 'eigrp' && (r = c.match(/^eigrp\s+router-id\s+(\S+)$/i))) {
      if (num(r[1]) == null) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      cf.rid = r[1];
      return ok()
    }
    if (k == 'eigrp' && (r = c.match(/^variance\s+(\d+)$/i))) {
      snap();
      cf.var = +r[1];
      return ok()
    }
    if ((r = c.match(/^distance\s+(?:eigrp\s+)?(\d+)(?:\s+\d+)?$/i))) {
      if (+r[1] < 1 || +r[1] > 255) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      cf.dist = +r[1];
      return ok()
    }
    if (/^(maximum-paths\s+\d+|timers\s+basic.*|log-adjacency-changes.*|neighbor\s+\S+|metric\s+.*|eigrp\s+(stub|log).*)$/i.test(c)) return true;
    if (/^(exit|end)$/i.test(c)) return next(d, c, m, say);
    say('% Invalid input detected at \'^\' marker.');
    return true
  }
  /* OSPF extras */
  if (m.m == 'r' && (!m.proto || m.proto == 'ospf')) {
    if ((r = c.match(/^(no\s+)?redistribute\s+(static|connected)(?:\s+.*)?$/i))) {
      snap();
      d.oredist = d.oredist || {};
      if (r[1]) delete d.oredist[r[2].toLowerCase()];
      else d.oredist[r[2].toLowerCase()] = true;
      return ok()
    }
    if (/^default-information\s+originate\s+always$/i.test(c)) {
      snap();
      d.defOrig = true;
      d.defAlways = true;
      return ok()
    }
    if (/^default-information\s+originate$/i.test(c)) {
      snap();
      d.defAlways = false;
      return next(d, c, m, say)
    }
    if ((r = c.match(/^distance\s+(\d+)$/i))) {
      snap();
      d.odist = +r[1];
      return ok()
    }
    if (r = c.match(/^(maximum-paths\s+\d+|log-adjacency-changes(?:\s+detail)?|summary-address\s+\S+\s+\S+|area\s+\d+\s+(?:range\s+\S+\s+\S+|stub(?:\s+no-summary)?))$/i)) {
      snap();
      d.oxl = d.oxl || [];
      if (!d.oxl.includes(r[1])) d.oxl.push(r[1]);
      return ok()
    }
    if ((r = c.match(/^no\s+(maximum-paths|log-adjacency-changes|summary-address|area\s+\d+\s+(?:range|stub))(.*)$/i)) && d.oxl) {
      snap();
      d.oxl = d.oxl.filter(x => !x.startsWith(r[1]));
      return ok()
    }
  }
  if (m.m == 'i' && !m.s && (r = c.match(/^ip\s+ospf\s+(\d+)\s+area\s+(\d+)$/i))) {
    snap();
    d.ospf = true;
    d.onets = d.onets || [];
    d.oifa = d.oifa || {};
    (m.range || [m.p]).forEach(p => d.oifa[p] = r[2]);
    return ok()
  }
  if (m.m == 'i' && /^no\s+ip\s+ospf\s+\d+\s+area/i.test(c)) {
    snap();
    if (d.oifa)(m.range || [m.p]).forEach(p => delete d.oifa[p]);
    return ok()
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgRoutingRib(d, next) {
  let t = next(d);
  if (d.t != 'rt' && !d.l3) return t;
  let L = t.split('\n');
  /* regenerate static routes */
  const i0 = L.findIndex(l => /^ip route /.test(l));
  L = L.filter(l => !/^ip route /.test(l));
  const rl = (d.routes || []).map(r => 'ip route ' + r.net + ' ' + r.mask + ' ' + (r.exit != null ? (r.exit === 'null0' ? 'Null0' : pname(d, r.exit)) + (r.nh ? ' ' + r.nh : '') : r.nh) + (r.ad ? ' ' + r.ad : '') + (r.name ? ' name ' + r.name : '') + (r.perm ? ' permanent' : '') + (r.tag != null ? ' tag ' + r.tag : ''));
  const ins = (arr, at) => {
    if (at < 0 || at > L.length) at = L.length;
    L.splice(at, 0, ...arr)
  };
  if (rl.length) ins(rl, i0 >= 0 ? i0 : L.length);
  /* ospf extras */
  const oi = L.findIndex(l => /^router ospf/.test(l));
  if (oi >= 0) {
    let e = oi + 1;
    while (e < L.length && /^ /.test(L[e])) e++;
    const x = [];
    if (d.oredist?.static) x.push(' redistribute static subnets');
    if (d.oredist?.connected) x.push(' redistribute connected subnets');
    if (d.defAlways) {
      const k = L.findIndex((l, ii) => ii > oi && ii < e && /default-information originate/.test(l));
      if (k >= 0) L[k] = ' default-information originate always'
    }(d.oxl || []).forEach(l => x.push(' ' + l));
    if (d.odist) x.push(' distance ' + d.odist);
    L.splice(e, 0, ...x)
  }
  const g = [];
  if (d.rip) {
    const c = d.rip;
    g.push('router rip');
    if (c.ver == 2) g.push(' version 2');
    (c.passive || []).forEach(p => g.push(' passive-interface ' + pname(d, p)));
    if (c.redist) Object.keys(c.redist).forEach(k => g.push(' redistribute ' + k));
    if (c.defOrig) g.push(' default-information originate');
    if (c.dist) g.push(' distance ' + c.dist);
    c.nets.forEach(n => g.push(' network ' + n.ip));
    if (c.auto === false) g.push(' no auto-summary')
  }
  if (d.eigrp) {
    const c = d.eigrp;
    g.push('router eigrp ' + c.as);
    c.nets.forEach(n => g.push(' network ' + n.ip + (n.explicit ? ' ' + [24, 16, 8, 0].map(sh => n.w >>> sh & 255).join('.') : '')));
    (c.passive || []).forEach(p => g.push(' passive-interface ' + pname(d, p)));
    if (c.redist) Object.keys(c.redist).forEach(k => g.push(' redistribute ' + k));
    if (c.rid) g.push(' eigrp router-id ' + c.rid);
    if (c.var > 1) g.push(' variance ' + c.var);
    if (c.dist) g.push(' distance ' + c.dist);
    if (c.auto === false) g.push(' no auto-summary')
  }
  if (g.length) {
    let at = L.findIndex(l => /^router ospf/.test(l));
    if (at < 0) at = L.findIndex(l => /^(ip route|access-list|ip nat|line )/.test(l));
    ins(g, at)
  }
  /* interface ospf area */
  if (d.oifa) {
    const per = [];
    Object.keys(d.oifa).forEach(q => {
      const h = 'interface ' + pname(d, +q),
        i = L.indexOf(h);
      if (i >= 0) L.splice(i + 1, 0, ' ip ospf 1 area ' + d.oifa[q]);
      else per.push(h, ' ip ospf 1 area ' + d.oifa[q])
    });
    if (per.length) ins(per, L.findIndex(l => /^(router|ip route)/.test(l)))
  }
  return L.join('\n')
}
/* layer of helpModes() - priority order: 90-layers.js */
function helpModesRoutingRib(j, next) {
  const t = j.replace(/^no /, '');
  if (/^(version|auto-summary|redistribute|maximum-paths|distance|variance|eigrp router-id|summary-address|area|log-adjacency-changes|timers basic|neighbor)/.test(t)) return ['r'];
  if (/^ip ospf \* area/.test(t)) return ['i'];
  if (/^router (rip|eigrp)/.test(t)) return ['c'];
  return next(j)
}
/* layer of helpOK() - priority order: 90-layers.js */
function helpOKRoutingRib(j, d, next) {
  if (/^(no )?(router (rip|eigrp)|version|auto-summary|redistribute|variance|eigrp|distance|summary-address|area|maximum-paths|log-adjacency|timers basic|neighbor)/.test(j) || /^show ip (rip|eigrp)/.test(j)) return d.t == 'rt';
  return next(j, d)
}
