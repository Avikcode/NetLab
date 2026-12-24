/* ===== OSPFv2: everything in one file (routers and L3 switches after "ip routing") =====
   Engine:  area / nbrs (who is a neighbor) -> oDij (SPF inside one area) -> oIntra, oSum, oInter (ABRs)
            -> oExt (ASBRs) -> learned(d) = the routes for the routing table.
   Then:    DR/BDR election (S.odr), show commands, LSDB, configuration commands, running-config, ? help.
   Fields:  d.ospf, d.opid, d.rid/ridAct, d.onets [{ip,w,area}], d.passive/pasDef/opasNo, d.refbw, d.odist/odistx,
            d.oredist {kind:{sub,metric,type,tag,as}}, d.defOrig/defAlways/defMet/defType, d.osum, d.onbr, d.oshut, d.omax,
            d.oar {area:{kind,nosum,cost,dio,ranges,vl}}, d.oareaAuth, d.oraw (accepted, shown, no effect here).
   Interface fields are dictionaries by interface key (ifKeys): 0 = g0/0, '0.10' = g0/0.10, 'v10' = Vlan10, 'lo0' = Loopback0. */
WORDS.push('area', 'router-id', 'passive-interface', 'neighbor', 'authentication', 'authentication-key', 'message-digest', 'message-digest-key', 'md5', 'detail');

/* devices that route: routers, and L3 switches after "ip routing" */
function isRtr(d) { return d.t == 'rt' || d.t == 'sw' && !!d.l3 }
/* the interfaces the CLI is configuring now, as keys */
function ifKeys(m) { return m.lo != null ? ['lo' + m.lo] : m.svi ? ['v' + m.svi] : m.s ? [m.p + '.' + (m.v ?? m.s)] : m.range || [m.p] }
function oKey(r, f) { return typeof f.p == 'number' && isSub(r, f) ? f.p + '.' + f.v : f.p }
const oArg = a => a.sub != null ? a.p + '.' + a.sub : a.p;
function oKeyName(d, k) {
  k = String(k);
  if (isLo(k)) return loName(k.slice(2));
  if (k[0] == 'v') return 'Vlan' + k.slice(1);
  const [p, s] = k.split('.');
  return pname(d, +p) + (s ? '.' + subNo(d, p, s) : '')
}
const oKeyLong = (d, k) => { k = String(k); const [p, s] = k.split('.'); return ifLong(d, /^\d/.test(k) ? +p : k) + (s ? '.' + subNo(d, p, s) : '') };
const oKeyShort = (d, k) => oKeyLong(d, k).replace(/^GigabitEthernet/, 'Gi').replace(/^FastEthernet/, 'Fa').replace(/^Vlan/, 'Vl').replace(/^Loopback/, 'Lo');
const oWild = w => [24, 16, 8, 0].map(s => w >>> s & 255).join('.');
/* "0.0.0.1" and "1" are the same area; null = not an area */
function oArea(a) {
  a = String(a);
  if (/^\d+$/.test(a)) return +a <= 4294967295 ? String(+a) : null;
  return /^\d+\.\d+\.\d+\.\d+$/.test(a) && num(a) != null ? String(num(a) >>> 0) : null
}

/* values computed during one calculation are kept until it ends */
let OC = null;
function oMemo(key, fn) {
  if (!OC) {
    OC = new Map();
    try { return oMemo(key, fn) } finally { OC = null }
  }
  if (!OC.has(key)) OC.set(key, fn());
  return OC.get(key)
}
const oIps = r => oMemo('ip' + r.id, () => ips(r).filter(f => !f.s2).map(f => ({ ...f, k: oKey(r, f) })).filter(f => !(typeof f.p == 'string' && f.p[0] == 'v' && (f.off || f.shut))));

/* ---------- interface settings ---------- */
const otype = (r, k) => r.onet?.[k] || 'broadcast';
const oHasDr = (r, k) => /broadcast/.test(otype(r, k));
function ohello(r, k) { return r.odead?.[k] == 'min' ? 0 : r.ohello?.[k] ?? (/non|multi/.test(otype(r, k)) ? 30 : 10) }
function odead(r, k) { return r.odead?.[k] == 'min' ? 1 : r.odead?.[k] ?? 4 * ohello(r, k) }
function ocostOf(r, k) {
  if (r.ocost?.[k] != null) return r.ocost[k];
  const phys = String(k).split('.')[0], bw = r.bw?.[k] ?? r.bw?.[phys] ?? (isLo(k) ? 8000000 : r.t == 'sw' && /^\d/.test(phys) ? 100000 : 1000000);
  return Math.min(65535, Math.max(1, Math.floor((r.refbw ?? 100) * 1000 / bw)))
}
const oprioOf = (r, k) => r.oprio?.[k] ?? 1;
const oMtu = (r, k) => { const p = String(k).split('.')[0]; return r.ipmtu?.[p] ?? r.mtu?.[p] ?? 1500 };
const opassive = (r, k) => r.pasDef && r.opasNo ? !r.opasNo.includes(k) : !!r.passive?.includes(k);

function ridOf(r) {
  if (r.ridAct || r.rid) return r.ridAct || r.rid;
  let b = null;
  const all = oIps(r), lo = all.filter(f => isLo(f.p));
  (lo.length ? lo : all).forEach(f => { if (b == null || num(f.ip) > num(b)) b = f.ip });
  return b || '0.0.0.0'
}
/* the area of an interface: "ip ospf N area A" wins over the network commands; undefined = no OSPF there */
function area(r, f) {
  const own = isLo(f.p) ? r.lo?.[f.p.slice(2)]?.area : r.oifa?.[f.k ?? oKey(r, f)];
  if (own != null) return oArea(own);
  if (!r.onets) return '0';
  return r.onets.find(n => wild(f.ip, n))?.area
}
function oUp(r) { return isRtr(r) && !!r.ospf && !r.oshut && ridOf(r) != '0.0.0.0' }
/* the interfaces OSPF runs on */
function oIfs(r) {
  return oMemo('if' + r.id, () => !oUp(r) ? [] : oIps(r).map(f => ({ ...f, a: area(r, f) })).filter(f => f.a != null && !r.oifsh?.[f.k]))
}
const oKind = (r, a) => r.oar?.[a]?.kind || '';
/* the areas this router has OSPF interfaces in */
function ospfAreas(r) { return [...new Set(oIfs(r).map(f => String(f.a)))].sort((a, b) => a - b) }

/* which authentication an interface uses: the interface setting wins over the area setting */
function oauthOf(r, k, a) {
  const i = r.oauth?.[k] || {};
  return { type: i.type || r.oareaAuth?.[a] || 'null', key: i.key || '', md5: i.md5 || null }
}
function ospfAuthOK(r, f, x, g) {
  const a = oauthOf(r, f.k, f.a), b = oauthOf(x, g.k, g.a);
  if (a.type != b.type) return false;
  if (a.type == 'plain') return a.key == b.key;
  if (a.type == 'md5') return (a.md5?.n ?? 0) == (b.md5?.n ?? 0) && (a.md5?.k ?? '') == (b.md5?.k ?? '');
  return true
}

/* ---------- neighbors ---------- */
function oAdj(r) {
  return oMemo('n' + r.id, () => {
    const out = [], seen = new Set();
    oIfs(r).forEach(f => {
      if (isLo(f.p) || opassive(r, f.k)) return;
      peers(r, f.p, f.v).forEach(([x, p, t]) => {
        if (x === r || !oUp(x)) return;
        const raw = ifc(x, p, t), g = raw && oIfs(x).find(g => g.p === p && g.ip == raw.ip);
        if (!g || seen.has(x.id + ':' + g.k + ':' + f.k) || opassive(x, g.k) || g.a !== f.a || !same(g.ip, f.ip, f.mask)) return;
        const tr = otype(r, f.k), tx = otype(x, g.k);
        if (tr != 'point-to-point' && tx != 'point-to-point' && g.mask != f.mask) return;
        if (ohello(r, f.k) != ohello(x, g.k) || odead(r, f.k) != odead(x, g.k)) return;
        if (oKind(r, f.a) != oKind(x, g.a) || !ospfAuthOK(r, f, x, g) || ridOf(r) == ridOf(x)) return;
        /* NBMA: hello is unicast, so one side must know the other (neighbor X) */
        if ((tr == 'non-broadcast' || tx == 'non-broadcast') && !(r.onbr || []).some(n => n.ip == g.ip) && !(x.onbr || []).some(n => n.ip == f.ip)) return;
        /* the side with the smaller MTU refuses the database packets, unless it ignores the MTU */
        const mr = oMtu(r, f.k), mx = oMtu(x, g.k), bad = mr < mx ? !r.omtu?.[f.k] : mx < mr ? !x.omtu?.[g.k] : false;
        seen.add(x.id + ':' + g.k + ':' + f.k);
        out.push({ r: x, ip: g.ip, p: f.p, xp: p, k: f.k, xk: g.k, a: String(f.a), f, g, stuck: bad })
      })
    });
    return out
  })
}
function nbrs(r) { return oAdj(r).filter(n => !n.stuck) }

/* ---------- SPF ---------- */
/* usable links to neighbors: the network types must match and a broadcast network needs a DR */
function oEdges(r) {
  return oMemo('e' + r.id, () => nbrs(r).filter(n => {
    if (oHasDr(r, n.k) != oHasDr(n.r, n.xk)) return false;
    return !oHasDr(r, n.k) || oprioOf(r, n.k) > 0 || nbrs(r).some(o => o.k == n.k && oprioOf(o.r, o.xk) > 0)
  }).map(n => ({ x: n.r, a: n.a, nh: n.ip, c: r.omax ? 65535 : (/multi/.test(otype(r, n.k)) && r.onbr?.find(o => o.ip == n.ip)?.cost) || ocostOf(r, n.k) })))
}
/* virtual links that are up: both sides point at each other's router-id through the same normal area */
function oVl(r) {
  return oMemo('v' + r.id, () => Object.entries(r.oar || {}).flatMap(([t, o]) => t == '0' || o.kind ? [] : (o.vl || []).flatMap(rid => {
    const e = [...oDij(r, t).values()].find(e => e.x !== r && ridOf(e.x) == rid);
    return e && e.x.oar?.[t]?.vl?.includes(ridOf(r)) ? [{ x: e.x, a: '0', nh: e.nh, c: e.c, t }] : []
  })))
}
/* shortest paths inside one area: router id -> {x, c, nh} */
function oDij(r, a) {
  return oMemo('d' + r.id + '|' + a, () => {
    const done = new Map(), q = [{ x: r, c: 0, nh: null }];
    while (q.length) {
      q.sort((u, v) => u.c - v.c);
      const u = q.shift();
      if (done.has(u.x.id)) continue;
      done.set(u.x.id, u);
      oEdges(u.x).concat(a == '0' ? oVl(u.x) : []).forEach(e => { if (e.a == a && !done.has(e.x.id)) q.push({ x: e.x, c: u.c + e.c, nh: u.nh || e.nh }) })
    }
    return done
  })
}
const oActive = r => oMemo('a' + r.id, () => { const s = ospfAreas(r); return oVl(r).length && !s.includes('0') ? ['0', ...s] : s });
const isAbr = r => { const a = oActive(r); return a.length > 1 && a.includes('0') };
const lsHost = '255.255.255.255';
/* the networks a router announces in an area */
function oPrefs(r, a) {
  return oIfs(r).filter(f => String(f.a) == a).map(f => isLo(f.p) && !r.lo?.[f.p.slice(2)]?.p2p ? { net: f.ip, mask: lsHost, cost: ocostOf(r, f.k), f }
    : /multi/.test(otype(r, f.k)) ? { net: f.ip, mask: lsHost, cost: 0, f } : { net: netOf(f.ip, f.mask), mask: f.mask, cost: ocostOf(r, f.k), f })
}
const oPut = (m, k, e) => { const o = m.get(k); if (!o || e.cost < o.cost) m.set(k, e) };
/* routes inside an area; 'r:ID' entries are the ASBRs */
function oIntra(d, a) {
  return oMemo('i' + d.id + '|' + a, () => {
    const m = new Map();
    oDij(d, a).forEach(({ x, c, nh }) => {
      oPrefs(x, a).forEach(p => oPut(m, p.net + '/' + p.mask, { net: p.net, mask: p.mask, cost: c + p.cost, nh, area: a }));
      if (isAsbr(x)) oPut(m, 'r:' + x.id, { rtr: x, cost: c, nh, area: a })
    });
    return m
  })
}
/* what an ABR announces into area a about the other areas (LSA types 3 and 4) */
function oSum(y, a) {
  return oMemo('s' + y.id + '|' + a, () => {
    const m = new Map(), o = y.oar?.[a] || {}, mine = oIntra(y, a), dflt = '0.0.0.0/0.0.0.0';
    const add = (k, e) => { if (!mine.has(k)) oPut(m, k, e) };
    if (!isAbr(y)) return m;
    oActive(y).filter(b => b != a).forEach(b => {
      const rs = y.oar?.[b]?.ranges || [], agg = new Map();
      oIntra(y, b).forEach((e, k) => {
        const g = e.rtr ? null : rs.filter(g => same(e.net, g.net, g.mask) && num(e.mask) >= num(g.mask)).sort((u, v) => num(v.mask) - num(u.mask))[0];
        if (!g) return add(k, e);
        if (g.noadv) return;
        const old = agg.get(g);
        agg.set(g, g.cost ?? (old == null ? e.cost : y.no1583 ? Math.max(old, e.cost) : Math.min(old, e.cost)))
      });
      agg.forEach((cost, g) => add(g.net + '/' + g.mask, { net: g.net, mask: g.mask, cost }))
    });
    if (a != '0') oInter(y).forEach((e, k) => { if (!oActive(y).some(b => oIntra(y, b).has(k))) add(k, e) });
    if (o.kind) {
      m.forEach((e, k) => { if (e.rtr || o.nosum) m.delete(k) });
      if (o.kind == 'stub' || o.nosum) m.set(dflt, { net: '0.0.0.0', mask: '0.0.0.0', cost: o.cost ?? 1 })
    }
    return m
  })
}
/* routes to other areas; an ABR listens only to the backbone */
function oInter(d) {
  return oMemo('x' + d.id, () => {
    const m = new Map();
    (isAbr(d) ? ['0'] : oActive(d)).forEach(a => oDij(d, a).forEach(({ x, c, nh }) => {
      if (x !== d && isAbr(x)) oSum(x, a).forEach((e, k) => { if (e.rtr !== d) oPut(m, k, { ...e, cost: c + e.cost, nh, area: a }) })
    }));
    return m
  })
}

/* ---------- external routes ---------- */
const oHasDef = r => r.defOrig && (r.defAlways || (r.routes || []).some(x => x.net == '0.0.0.0' && x.mask == '0.0.0.0'));
function isAsbr(r) {
  return oUp(r) && (Object.keys(r.oredist || {}).length > 0 || !!oHasDef(r) || ospfAreas(r).some(a => oKind(r, a) == 'nssa') && isAbr(r))
}
const oRed = v => v === true ? { sub: true } : v; /* labs saved by older versions kept only "true" */
/* what this router itself brings into OSPF */
function oExtOwn(r) {
  const out = new Map(), mine = oIps(r), put = (net, mask, o) => {
    if (!o.sub && classMask(net) != mask && net != '0.0.0.0') return;
    if (net == '0.0.0.0' && mask == '0.0.0.0') return;
    if (oIfs(r).some(f => netOf(f.ip, f.mask) == net && f.mask == mask)) return;
    const k = net + '/' + mask;
    if (!out.has(k)) out.set(k, { net, mask, metric: o.metric ?? r.odefmet ?? 20, type: o.type ?? 2, tag: o.tag || 0 })
  };
  Object.entries(r.oredist || {}).forEach(([k, v]) => {
    const o = oRed(v);
    if (k == 'static') (r.routes || []).forEach(x => { if (x.exit != null || mine.some(f => same(f.ip, x.nh, f.mask))) put(x.net, x.mask, o) });
    else if (k == 'connected') mine.filter(f => area(r, f) == null).forEach(f => put(netOf(f.ip, f.mask), f.mask, o));
    else if (r[k] && (k != 'eigrp' || o.as == null || o.as == r.eigrp.as)) {
      igpIfs(r, k).forEach(f => put(netOf(f.ip, f.mask), f.mask, o));
      igpLearn(r, k).forEach(x => put(x.net, x.mask, o))
    }
  });
  (r.osum || []).forEach(s => {
    const hit = [...out].filter(([, e]) => same(e.net, s.net, s.mask) && num(e.mask) >= num(s.mask));
    if (!hit.length) return;
    hit.forEach(([k]) => out.delete(k));
    if (!s.noadv) out.set(s.net + '/' + s.mask, { ...hit.map(h => h[1]).sort((a, b) => a.metric - b.metric)[0], net: s.net, mask: s.mask, tag: s.tag || 0 })
  });
  const L = [...out.values()];
  if (oHasDef(r)) L.push({ net: '0.0.0.0', mask: '0.0.0.0', metric: r.defMet ?? 1, type: r.defType ?? 2, tag: +r.opid || 1, def: 1 });
  return L
}
/* type 7: inside an NSSA area */
function oExt7(r, a) {
  const L = oExtOwn(r).filter(e => !e.def), o = r.oar?.[a] || {};
  if (o.dio && (isAbr(r) || oHasDef(r))) L.push({ net: '0.0.0.0', mask: '0.0.0.0', metric: o.cost ?? 1, type: 2, tag: 0, def: 1 });
  return L
}
/* type 5: the router's own routes, and an ABR translates the type 7 routes of its NSSA areas */
function oExt5(r) {
  const L = oActive(r).some(a => !oKind(r, a)) ? oExtOwn(r) : [];
  if (isAbr(r)) oActive(r).filter(a => oKind(r, a) == 'nssa').forEach(a => oDij(r, a).forEach(({ x, c }) => {
    if (x !== r && isAsbr(x) && !isAbr(x)) oExt7(x, a).forEach(e => { if (!e.def && !L.some(o => o.net == e.net && o.mask == e.mask)) L.push({ ...e, metric: e.metric + (e.type == 1 ? c : 0) }) })
  }));
  return L
}

/* ---------- the result: routes for the routing table ---------- */
function learned(d) {
  if (!d.ospf || !oUp(d)) return [];
  return oMemo('L' + d.id + '|' + igpDepth, () => {
    const out = new Map(), have = oIps(d), add = (e, proto, x) => {
      const k = e.net + '/' + e.mask;
      if (!e.nh || out.has(k) || have.some(f => f.mask == e.mask && netOf(f.ip, f.mask) == e.net)) return;
      out.set(k, { net: e.net, mask: e.mask, nh: e.nh, cost: e.cost, area: e.area, proto, ...x })
    };
    const best = new Map();
    oActive(d).forEach(a => oIntra(d, a).forEach((e, k) => { if (!e.rtr) oPut(best, k, e) }));
    best.forEach(e => add(e, 'O'));
    const inter = oInter(d);
    inter.forEach((e, k) => { if (!e.rtr && !best.has(k)) add(e, 'O IA') });
    /* external: E1/N1 before E2/N2, then the metric, then the distance to the ASBR */
    const ext = [], reach = (e, c, nh, a, pre) => ext.push({ ...e, cost: e.type == 1 ? e.metric + c : e.metric, fwd: c, nh, area: a, proto: 'O ' + pre + e.type });
    const asbr = new Map();
    inter.forEach(e => { if (e.rtr) asbr.set(e.rtr.id, e) });
    oActive(d).filter(a => !oKind(d, a)).forEach(a => oIntra(d, a).forEach(e => { if (e.rtr) { const o = asbr.get(e.rtr.id); if (!o || !o.in || e.cost < o.cost) asbr.set(e.rtr.id, { ...e, in: 1 }) } }));
    asbr.forEach(e => { if (e.rtr !== d && e.nh) oExt5(e.rtr).forEach(x => reach(x, e.cost, e.nh, null, 'E')) });
    oActive(d).filter(a => oKind(d, a) == 'nssa').forEach(a => oIntra(d, a).forEach(e => { if (e.rtr && e.rtr !== d && e.nh) oExt7(e.rtr, a).forEach(x => reach(x, e.cost, e.nh, a, 'N')) }));
    ext.sort((a, b) => a.type - b.type || a.cost - b.cost || a.fwd - b.fwd).forEach(e => add(e, e.proto, { ext: 1, def: e.def }));
    let L = [...out.values()];
    if (d.odin != null) {
      const rules = d.acl?.[d.an?.[d.odin] ?? d.odin];
      if (rules?.length) L = L.filter(x => rules.find(q => q.any || ((num(x.net) | q.w) >>> 0) == ((num(q.ip) | q.w) >>> 0))?.ok)
    }
    return L
  })
}
function ospfAd(d, proto) {
  const x = d.odistx || {};
  return (proto == 'O' ? x['intra-area'] : proto == 'O IA' ? x['inter-area'] : x.external) ?? d.odist ?? 110
}

/* ---------- DR / BDR ---------- */
function ospfElect(mem, cur) {
  const el = mem.filter(m => m.prio > 0).sort((a, b) => b.prio - a.prio || num(b.rid) - num(a.rid));
  let dr = cur.dr, bdr = cur.bdr;
  if (dr != null && !el.some(m => m.r.id == dr)) dr = null;
  if (bdr != null && !el.some(m => m.r.id == bdr)) bdr = null;
  if (dr == null) {
    if (bdr != null) { dr = bdr; bdr = null }
    else if (el.length) dr = el[0].r.id
  }
  if (bdr == null || bdr == dr) bdr = el.find(m => m.r.id != dr)?.r.id ?? null;
  return { dr, bdr }
}
function ospfSync() {
  if (!S.d.some(r => isRtr(r) && r.ospf)) {
    if (S.odr) S.odr = null;
    return
  }
  const odr = S.odr = S.odr || {}, live = new Set(), none = { dr: null, bdr: null };
  oMemo('sync', () => S.d.filter(oUp).forEach(r => oIfs(r).forEach(f => {
    const id = r.id + ':' + f.k;
    if (isLo(f.p) || opassive(r, f.k) || live.has(id)) return;
    const mem = [{ r, k: f.k }];
    if (oHasDr(r, f.k)) nbrs(r).forEach(n => { if (n.k == f.k && oHasDr(n.r, n.xk)) mem.push({ r: n.r, k: n.xk }) });
    mem.forEach(m => { m.id = m.r.id + ':' + m.k; m.prio = oprioOf(m.r, m.k); m.rid = ridOf(m.r); live.add(m.id) });
    if (mem.length < 2) return void (odr[id] = { ...none });
    const has = new Set(mem.map(m => m.r.id)), st = mem.map(m => odr[m.id]).find(x => x && (x.dr != null || x.bdr != null)) || none,
      nv = ospfElect(mem, { dr: has.has(st.dr) ? st.dr : null, bdr: has.has(st.bdr) ? st.bdr : null });
    mem.forEach(m => odr[m.id] = { ...nv })
  })));
  Object.keys(odr).forEach(k => { if (!live.has(k)) delete odr[k] })
}
const drawOspf0 = draw;
draw = function() {
  try { ospfSync() } catch (e) {}
  drawOspf0.apply(this, arguments)
};
function ospfNbrRows(d) {
  ospfSync();
  return oAdj(d).map(n => {
    const x = n.r, st = S.odr?.[d.id + ':' + n.k] || {}, dr = oHasDr(d, n.k), role = x.id == st.dr ? 'DR' : x.id == st.bdr ? 'BDR' : 'DROTHER';
    const full = !dr || d.id == st.dr || d.id == st.bdr || x.id == st.dr || x.id == st.bdr;
    return { rid: ridOf(x), pri: dr ? oprioOf(x, n.xk) : 0, state: (n.stuck ? 'EXSTART' : full ? 'FULL' : '2WAY') + '/' + (dr ? role : '  -'), ip: n.ip, p: n.p, k: n.k, a: n.a, x, full: full && !n.stuck }
  })
}

/* ---------- show commands ---------- */
const oDeadT = (d, r) => '00:00:' + String(Math.max(0, Math.min(59, odead(d, r.k)) - 1 - r.x.id % 9)).padStart(2, '0');
function showOspfNbr(d, rows) {
  if (!rows.length) return '';
  return ['Neighbor ID     Pri   State           Dead Time   Address         Interface', ...rows.map(r => r.rid.padEnd(16) + String(r.pri).padStart(3) + '   ' + r.state.padEnd(16) + oDeadT(d, r).padEnd(12) + r.ip.padEnd(16) + oKeyLong(d, r.k))].join('\n')
}
function showOspfNbrDetail(d, rows) {
  const at = (id, k) => { const x = id != null && dev(id), f = oIfs(d).find(f => f.k == k); return x && f ? oIfs(x).find(g => same(g.ip, f.ip, f.mask))?.ip || '0.0.0.0' : '0.0.0.0' };
  return rows.map(r => {
    const st = S.odr?.[d.id + ':' + r.k] || {};
    return [' Neighbor ' + r.rid + ', interface address ' + r.ip, '    In the area ' + r.a + ' via interface ' + oKeyLong(d, r.k), '    Neighbor priority is ' + r.pri + ', State is ' + r.state.split('/')[0] + ', 6 state changes',
      '    DR is ' + at(st.dr, r.k) + ' BDR is ' + at(st.bdr, r.k), '    Options is 0x12 in Hello (E-bit, L-bit)', '    Options is 0x52 in DBD (E-bit, L-bit, O-bit)', '    LLS Options is 0x1 (LR)',
      '    Dead timer due in ' + oDeadT(d, r), '    Neighbor is up for 00:09:4' + (r.x.id % 10), '    Index 1/1/1, retransmission queue length 0, number of retransmission 0',
      '    First 0x0(0)/0x0(0)/0x0(0) Next 0x0(0)/0x0(0)/0x0(0)', '    Last retransmission scan length is 0, maximum is 0', '    Last retransmission scan time is 0 msec, maximum is 0 msec'].join('\n')
  }).join('\n')
}
function ospfIfRows(d) {
  const rows = ospfNbrRows(d);
  return oIfs(d).map(f => {
    const st = S.odr?.[d.id + ':' + f.k] || {}, nb = rows.filter(r => r.k == f.k), lo = isLo(f.p);
    return { f, st, rows: nb, lo, cost: ocostOf(d, f.k), state: lo ? 'LOOP' : /multi/.test(otype(d, f.k)) ? 'P2MP' : !oHasDr(d, f.k) ? 'P2P' : st.bdr == d.id ? 'BDR' : st.dr != null && st.dr != d.id || oprioOf(d, f.k) == 0 ? 'DROTH' : 'DR' }
  })
}
const oPid = d => d.opid || 1;
function showOspfIfBrief(d) {
  return ['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C', ...ospfIfRows(d).map(r => oKeyShort(d, r.f.k).padEnd(13) + String(oPid(d)).padEnd(6) + String(r.f.a).padEnd(16) + (r.f.ip + '/' + maskLen(r.f.mask)).padEnd(19) + String(r.cost).padEnd(6) + r.state.padEnd(6) + r.rows.filter(x => x.full).length + '/' + r.rows.length)].join('\n')
}
function showOspfIf(d, only) {
  const o = [];
  ospfIfRows(d).filter(r => only == null || r.f.k == only).forEach(r => {
    const k = r.f.k, who = id => { const x = dev(id); return 'ID) ' + ridOf(x) + ', Interface address ' + (x === d ? r.f.ip : r.rows.find(q => q.x === x)?.ip || '') }, hi = ohello(d, k), dd = odead(d, k), au = oauthOf(d, k, r.f.a);
    o.push(oKeyLong(d, k) + ' is up, line protocol is up', '  Internet Address ' + r.f.ip + '/' + maskLen(r.f.mask) + ', Area ' + r.f.a, '  Process ID ' + oPid(d) + ', Router ID ' + ridOf(d) + ', Network Type ' + (r.lo ? (d.lo?.[k.slice(2)]?.p2p ? 'POINT_TO_POINT' : 'LOOPBACK') : otype(d, k).toUpperCase().replace(/-/g, '_')) + ', Cost: ' + r.cost);
    if (r.lo) return void o.push('  Loopback interface is treated as a stub Host');
    o.push('  Transmit Delay is ' + (d.odelay?.[k] ?? 1) + ' sec, State ' + ({ DROTH: 'DROTHER', P2P: 'POINT_TO_POINT', P2MP: 'POINT_TO_MULTIPOINT' }[r.state] || r.state) + (oHasDr(d, k) ? ', Priority ' + oprioOf(d, k) : ''));
    if (oHasDr(d, k)) o.push(r.st.dr != null ? '  Designated Router (' + who(r.st.dr) : r.state == 'DR' ? '  Designated Router (' + who(d.id) : '  No designated router on this network', r.st.bdr != null ? '  Backup Designated router (' + who(r.st.bdr) : '  No backup designated router on this network');
    o.push('  Timer intervals configured, Hello ' + (hi ? hi : Math.floor(1000 / (d.ohm?.[k] || 3)) + ' msec') + ', Dead ' + dd + ', Wait ' + dd + ', Retransmit ' + (d.oretr?.[k] ?? 5));
    if (opassive(d, k)) o.push('    No Hellos (Passive interface)');
    o.push('  Neighbor Count is ' + r.rows.length + ', Adjacent neighbor count is ' + r.rows.filter(x => x.full).length);
    r.rows.filter(x => x.full).forEach(x => o.push('    Adjacent with neighbor ' + x.rid + (x.x.id == r.st.dr ? '  (Designated Router)' : x.x.id == r.st.bdr ? '  (Backup Designated Router)' : '')));
    if (au.type == 'plain') o.push('  Simple password authentication enabled');
    if (au.type == 'md5') o.push('  Cryptographic authentication enabled', au.md5 ? '    Youngest key id is ' + au.md5.n : '      No key configured, using default key id 0')
  });
  return o.join('\n')
}
function oKinds(d) {
  const A = oActive(d), n = k => A.filter(a => oKind(d, a) == k).length;
  return 'Number of areas in this router is ' + A.length + '. ' + n('') + ' normal ' + n('stub') + ' stub ' + n('nssa') + ' nssa'
}
const oRedLines = d => Object.entries(d.oredist || {}).map(([k, v]) => { const o = oRed(v); return '    ' + k + (k == 'eigrp' ? ' ' + (o.as ?? d.eigrp?.as ?? 1) : '') + (o.metric != null ? ' with metric mapped to ' + o.metric : '') + (o.sub ? ', includes subnets in redistribution' : '') });
function showOspfGen(d) {
  const db = oLsdb(d), ex = db.filter(l => l.type == 5).length, o = [' Routing Process "ospf ' + oPid(d) + '" with ID ' + ridOf(d), ' Start time: 00:00:10.000, Time elapsed: 00:10:00.000', ' Supports only single TOS(TOS0) routes', ' Supports opaque LSA', ' Supports Link-local Signaling (LLS)', ' Supports area transit capability'];
  if (d.oshut) o.push(' Routing Process is shut down');
  const b = isAbr(d), s = isAsbr(d);
  if (b || s) o.push(' It is an ' + [b && 'area border', s && 'autonomous system boundary'].filter(Boolean).join(' and ') + ' router');
  if (Object.keys(d.oredist || {}).length) o.push(' Redistributing External Routes from,', ...oRedLines(d));
  const t = (d.oraw || []).map(l => l.match(/^timers throttle spf (\d+) (\d+) (\d+)/)).find(Boolean) || [0, 5000, 10000, 10000];
  o.push(d.omax ? ' Originating router-LSAs with maximum metric' : ' Router is not originating router-LSAs with maximum metric', ' Initial SPF schedule delay ' + t[1] + ' msecs', ' Minimum hold time between two consecutive SPFs ' + t[2] + ' msecs', ' Maximum wait time between two consecutive SPFs ' + t[3] + ' msecs',
    ' Incremental-SPF disabled', ' Minimum LSA interval 5 secs', ' Minimum LSA arrival 1000 msecs', ' LSA group pacing timer 240 secs', ' Interface flood pacing timer 33 msecs', ' Retransmission pacing timer 66 msecs',
    ' Number of external LSA ' + ex + '. Checksum Sum 0x' + (ex * 0x7a31).toString(16).toUpperCase().padStart(6, '0'), ' ' + oKinds(d), ' Reference bandwidth unit is ' + (d.refbw ?? 100) + ' mbps');
  oActive(d).forEach(a => {
    const k = d.oar?.[a] || {}, au = d.oareaAuth?.[a], n = db.filter(l => l.area == a).length;
    o.push('    Area ' + (a == '0' ? 'BACKBONE(0)' : a), '        Number of interfaces in this area is ' + oIfs(d).filter(f => String(f.a) == a).length);
    if (k.kind) o.push('        It is a ' + (k.kind == 'nssa' ? 'NSSA' : 'stub') + ' area' + (k.nosum ? ', no summary LSA in this area' : ''));
    if (k.kind && isAbr(d)) o.push('          Generates stub default route with cost ' + (k.cost ?? 1));
    o.push('        Area has ' + (au == 'md5' ? 'message digest authentication' : au ? 'simple password authentication' : 'no authentication'), '        SPF algorithm executed 4 times');
    o.push('        Area ranges are', ...(k.ranges || []).map(g => '           ' + g.net + '/' + maskLen(g.mask) + ' ' + (oIntra(d, a).size && [...oIntra(d, a).values()].some(e => !e.rtr && same(e.net, g.net, g.mask)) ? 'Active' : 'Passive') + (g.noadv ? ' DoNotAdvertise' : ' Advertise')));
    o.push('        Number of LSA ' + n + '. Checksum Sum 0x' + (n * 0x9c2f).toString(16).toUpperCase().padStart(6, '0'))
  });
  return o.join('\n')
}
/* the OSPF part of show ip protocols */
function ospfProtoLines(d) {
  const pas = oIfs(d).filter(f => opassive(d, f.k)), own = {}, x = d.odistx;
  oIfs(d).forEach(f => { const a = isLo(f.p) ? d.lo?.[f.p.slice(2)]?.area : d.oifa?.[f.k]; if (a != null) (own[f.a] = own[f.a] || []).push(f.k) });
  const o = ['Routing Protocol is "ospf ' + oPid(d) + '"', '  Outgoing update filter list for all interfaces is not set', '  Incoming update filter list for all interfaces is ' + (d.odin ?? 'not set'), '  Router ID ' + ridOf(d)];
  if (isAbr(d)) o.push('  It is an area border router');
  if (isAsbr(d)) o.push('  It is an autonomous system boundary router');
  if (Object.keys(d.oredist || {}).length) o.push('  Redistributing External Routes from,', ...oRedLines(d));
  o.push('  ' + oKinds(d), '  Maximum path: ' + (d.omp ?? 4), '  Routing for Networks:', ...(d.onets || []).map(n => '    ' + n.ip + ' ' + oWild(n.w) + ' area ' + (n.dot || n.area)));
  Object.entries(own).forEach(([a, ks]) => o.push('  Routing on Interfaces Configured Explicitly (Area ' + a + '):', ...ks.map(k => '    ' + oKeyLong(d, k))));
  if (pas.length) o.push('  Passive Interface(s):', ...pas.map(f => '    ' + oKeyLong(d, f.k)));
  o.push('  Routing Information Sources:', '    Gateway         Distance      Last Update');
  const src = new Map();
  oActive(d).forEach(a => oDij(d, a).forEach(e => { if (e.x !== d) src.set(e.x.id, e.x) }));
  src.forEach(r => o.push('    ' + ridOf(r).padEnd(16) + String(d.odist ?? 110).padStart(8) + '      00:00:0' + (1 + r.id % 9)));
  o.push('  Distance: (default is ' + (d.odist ?? 110) + ')');
  if (x) o.push('    External ' + ospfAd(d, 'E') + '  Intra-area ' + ospfAd(d, 'O') + '  Inter-area ' + ospfAd(d, 'O IA'));
  o.push('');
  return o
}

/* ---------- link state database ---------- */
function oLsdb(d) {
  if (!oUp(d)) return [];
  ospfSync();
  return oMemo('db' + d.id, () => {
    const L = [], dom = new Map(), byId = (x, y) => num(x.id) - num(y.id) || num(x.adv) - num(y.adv);
    oActive(d).forEach(a => {
      const rs = [...oDij(d, a).values()].map(e => e.x), part = [];
      rs.forEach(r => {
        dom.set(r.id, r);
        const links = [];
        oIfs(r).filter(f => String(f.a) == a).forEach(f => {
          const ns = nbrs(r).filter(n => n.k == f.k), pr = oPrefs(r, a).find(p => p.f.k == f.k), st = S.odr?.[r.id + ':' + f.k];
          if (ns.length && oHasDr(r, f.k) && st?.dr != null) {
            const dr = dev(st.dr) === r ? f.ip : ns.find(n => n.r.id == st.dr)?.ip || f.ip;
            links.push({ t: 'a Transit Network', a: ['Designated Router address', dr], b: ['Router Interface address', f.ip], c: r.omax ? 65535 : ocostOf(r, f.k) });
            if (st.dr == r.id) part.push({ type: 2, area: a, id: f.ip, adv: ridOf(r), mask: f.mask, att: [ridOf(r), ...ns.map(n => ridOf(n.r))] })
          } else {
            if (!oHasDr(r, f.k)) ns.forEach(n => links.push({ t: 'another Router (point-to-point)', a: ['Neighboring Router ID', ridOf(n.r)], b: ['Router Interface address', f.ip], c: r.omax ? 65535 : ocostOf(r, f.k) }));
            links.push({ t: 'a Stub Network', a: ['Network/subnet number', pr.net], b: ['Network Mask', pr.mask], c: pr.cost })
          }
        });
        if (a == '0') oVl(r).forEach(v => links.push({ t: 'a Virtual Link', a: ['Neighboring Router ID', ridOf(v.x)], b: ['Router Interface address', oIfs(r)[0]?.ip || '0.0.0.0'], c: v.c }));
        part.push({ type: 1, area: a, id: ridOf(r), adv: ridOf(r), links, abr: isAbr(r), asbr: isAsbr(r) });
        oSum(r, a).forEach(e => part.push(e.rtr ? { type: 4, area: a, id: ridOf(e.rtr), adv: ridOf(r), mask: '0.0.0.0', c: e.cost } : { type: 3, area: a, id: e.net, adv: ridOf(r), mask: e.mask, c: e.cost }));
        if (oKind(d, a) == 'nssa' && isAsbr(r)) oExt7(r, a).forEach(e => part.push({ type: 7, area: a, id: e.net, adv: ridOf(r), mask: e.mask, c: e.metric, mt: e.type, tag: e.tag }))
      });
      L.push(...part.sort((x, y) => x.type - y.type || byId(x, y)))
    });
    /* type 5 crosses the whole OSPF network, except stub and NSSA areas */
    if (oActive(d).some(a => !oKind(d, a))) {
      const q = [...dom.values()];
      while (q.length) { const r = q.pop(); oActive(r).filter(a => !oKind(r, a)).forEach(a => oDij(r, a).forEach(e => { if (!dom.has(e.x.id)) { dom.set(e.x.id, e.x); q.push(e.x) } })) }
      const E = [];
      dom.forEach(r => { if (isAsbr(r)) oExt5(r).forEach(e => E.push({ type: 5, id: e.net, adv: ridOf(r), mask: e.mask, c: e.metric, mt: e.type, tag: e.tag })) });
      L.push(...E.sort(byId))
    }
    return L
  })
}
const OLSA = {
  1: ['Router', 'Router Links', 'router'], 2: ['Net', 'Network Links', 'network'], 3: ['Summary Net', 'Summary Links(Network)', 'summary'], 4: ['Summary ASB', 'Summary Links(AS Boundary Router)', 'asbr-summary'],
  7: ['Type-7 AS External', 'AS External Link', 'nssa-external'], 5: ['Type-5 AS External', 'AS External Link', 'external']
};
const oCk = l => ((num(l.id) * 13 + num(l.adv) * 7 + l.type * 0x3a1) >>> 0 & 0xffff).toString(16).toUpperCase().padStart(4, '0');
const oHead = d => '            OSPF Router with ID (' + ridOf(d) + ') (Process ID ' + oPid(d) + ')';
function showOspfDb(d, type, flt) {
  let L = oLsdb(d);
  if (flt?.self) L = L.filter(l => l.adv == ridOf(d));
  if (flt?.adv) L = L.filter(l => l.adv == flt.adv);
  if (flt?.id) L = L.filter(l => l.id == flt.id);
  if (type) L = L.filter(l => l.type == type);
  const o = [oHead(d)];
  let last = '';
  L.forEach(l => {
    const seq = l.type == 1 ? 3 : l.type == 2 ? 2 : 1, h = l.type + '|' + (l.area ?? '');
    if (h != last) {
      last = h;
      o.push('', '                ' + OLSA[l.type][0] + ' Link States' + (l.area != null ? ' (Area ' + l.area + ')' : ''), '');
      if (!type) o.push('Link ID         ADV Router      Age         Seq#       Checksum' + (l.type == 1 ? ' Link count' : l.type == 5 || l.type == 7 ? ' Tag' : ''))
    }
    if (!type) return void o.push(l.id.padEnd(16) + l.adv.padEnd(16) + '120         0x8000000' + seq + ' 0x' + oCk(l).padStart(6, '0') + (l.type == 1 ? ' ' + l.links.length : l.type == 5 || l.type == 7 ? ' ' + (l.tag || 0) : ''));
    const note = { 2: ' (address of Designated Router)', 3: ' (summary Network Number)', 4: ' (AS Boundary Router address)', 5: ' (External Network Number )', 7: ' (External Network Number )' }[l.type] || '';
    o.push('  LS age: 120', '  Options: (No TOS-capability, DC)', '  LS Type: ' + OLSA[l.type][1], '  Link State ID: ' + l.id + note, '  Advertising Router: ' + l.adv, '  LS Seq Number: 8000000' + seq, '  Checksum: 0x' + oCk(l), '  Length: ' + (l.type == 1 ? 24 + 12 * l.links.length : l.type == 2 ? 24 + 4 * l.att.length : l.type > 4 ? 36 : 28));
    if (l.type == 1) {
      if (l.abr) o.push('  Area Border Router');
      if (l.asbr) o.push('  AS Boundary Router');
      o.push('  Number of Links: ' + l.links.length, '');
      l.links.forEach(k => o.push('    Link connected to: ' + k.t, '     (Link ID) ' + k.a.join(': '), '     (Link Data) ' + k.b.join(': '), '      Number of MTID metrics: 0', '       TOS 0 Metrics: ' + k.c, ''))
    } else if (l.type == 2) o.push('  Network Mask: /' + maskLen(l.mask), ...l.att.map(a => '        Attached Router: ' + a), '');
    else if (l.type < 5) o.push('  Network Mask: /' + maskLen(l.mask), '        MTID: 0         Metric: ' + l.c, '');
    else o.push('  Network Mask: /' + maskLen(l.mask), '        Metric Type: ' + l.mt + (l.mt == 2 ? ' (Larger than any link state path)' : ' (Comparable directly to link state metric)'), '        MTID: 0', '        Metric: ' + l.c, '        Forward Address: 0.0.0.0', '        External Route Tag: ' + (l.tag || 0), '')
  });
  return o.join('\n').trimEnd()
}
function showOspfDbSummary(d) {
  const L = oLsdb(d), n = (t, a) => L.filter(l => l.type == t && (a == null || l.area == a)).length, row = (a, b) => '  ' + a.padEnd(14) + String(b).padEnd(9) + '0        0', o = [oHead(d)];
  oActive(d).forEach(a => o.push('', 'Area ' + a + ' database summary', '  LSA Type      Count    Delete   Maxage', row('Router', n(1, a)), row('Network', n(2, a)), row('Summary Net', n(3, a)), row('Summary ASBR', n(4, a)), row('Type-7 Ext', n(7, a)), row('Subtotal', L.filter(l => l.area == a).length)));
  o.push('', 'Process ' + oPid(d) + ' database summary', '  LSA Type      Count    Delete   Maxage', ...[['Router', 1], ['Network', 2], ['Summary Net', 3], ['Summary ASBR', 4], ['Type-7 Ext', 7], ['Type-5 Ext', 5]].map(([x, t]) => row(x, n(t))), row('Total', L.length));
  return o.join('\n')
}
function showOspfBr(d) {
  const o = [oHead(d), '', '                Base Topology (MTID 0)', '', 'Internal Router Routing Table', 'Codes: i - Intra-area route, I - Inter-area route', ''], seen = new Set();
  const row = (c, e, x) => { const f = oIfs(d).find(f => same(f.ip, e.nh, f.mask)); o.push(c + ' ' + ridOf(x) + ' [' + e.cost + '] via ' + e.nh + (f ? ', ' + oKeyLong(d, f.k) : '') + ', ' + [isAbr(x) && 'ABR', isAsbr(x) && 'ASBR'].filter(Boolean).join('/') + ', Area ' + e.area + ', SPF 4') };
  oActive(d).forEach(a => oDij(d, a).forEach(e => { if (e.x !== d && (isAbr(e.x) || isAsbr(e.x))) { seen.add(e.x.id); row('i', { cost: e.c, nh: e.nh, area: a }, e.x) } }));
  oInter(d).forEach(e => { if (e.rtr && !seen.has(e.rtr.id)) row('I', e, e.rtr) });
  return o.join('\n')
}
function showOspfVl(d) {
  const up = oVl(d), o = [];
  let i = 0;
  Object.entries(d.oar || {}).forEach(([t, x]) => (x.vl || []).forEach(rid => {
    const e = up.find(v => v.t == t && ridOf(v.x) == rid), f = e && oIfs(d).find(f => same(f.ip, e.nh, f.mask));
    o.push('Virtual Link OSPF_VL' + i++ + ' to router ' + rid + ' is ' + (e ? 'up' : 'down'), '  Run as demand circuit', '  DoNotAge LSA allowed.', '  Transit area ' + t + (f ? ', via interface ' + oKeyLong(d, f.k) : ''), ' Topology-MTID    Cost    Disabled     Shutdown      Topology Name', '        0           ' + String(e ? e.c : 65535).padEnd(6) + 'no          no            Base',
      '  Transmit Delay is 1 sec, State ' + (e ? 'POINT_TO_POINT' : 'DOWN') + ',', '  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5', ...(e ? ['    Adjacency State FULL (Hello suppressed)'] : []))
  }));
  return o.join('\n')
}
const showOspfStat = d => [oHead(d), '', ...oActive(d).map(a => '  Area ' + a + ': SPF algorithm executed 4 times'), '', '  Summary OSPF SPF statistic', '', '  SPF calculation time', 'Delta T   Intra   D-Intra Summ    D-Summ  Ext     D-Ext   Total   Reason', '00:09:52  0       0       0       0       0       0       0       R', '00:09:42  0       0       0       0       0       0       0       R, N'].join('\n');
function showOspfRib(d) {
  const o = [oHead(d), '', '                Base Topology (MTID 0)', '', 'OSPF local RIB', 'Codes: * - Best, > - Installed in global RIB', ''];
  oActive(d).forEach(a => oPrefs(d, a).forEach(p => o.push('*   ' + p.net + '/' + maskLen(p.mask) + ', Intra, cost ' + p.cost + ', area ' + a + ', Connected', '      via ' + p.f.ip + ', ' + oKeyLong(d, p.f.k))));
  learned(d).forEach(x => { const f = oIfs(d).find(f => same(f.ip, x.nh, f.mask)); o.push('*>  ' + x.net + '/' + maskLen(x.mask) + ', ' + ({ O: 'Intra', 'O IA': 'Inter', 'O E1': 'Ext1', 'O E2': 'Ext2', 'O N1': 'NSSA1', 'O N2': 'NSSA2' }[x.proto]) + ', cost ' + x.cost + (x.area != null ? ', area ' + x.area : ''), '      via ' + x.nh + (f ? ', ' + oKeyLong(d, f.k) : '')) });
  return o.join('\n')
}

/* ---------- commands: patterns ---------- */
/* accepted and kept in the running-config; nothing to simulate behind them */
const ORAW = /^(timers (throttle (spf|lsa( all)?) \d+ \d+ \d+|lsa arrival \d+|pacing (flood|lsa-group|retransmission) \d+)|nsf( cisco| ietf)?( helper( disable)?)?|ispf|max-lsa \d+|bfd all-interfaces|prefix-suppression|ttl-security all-interfaces|capability (lls|opaque|transit|vrf-lite)|ignore lsa mospf|traffic-share min across-interfaces)$/;
const OIRAW = /^(bfd|demand-circuit|flood-reduction|database-filter all out|prefix-suppression|lls|ttl-security( hops \d+)?|resync-timeout \d+)$/;
const ORC = ['router-id *', 'network * * area *', 'passive-interface *', 'passive-interface default', 'default-information originate', 'default-information originate *', 'default-information originate always', 'default-information originate always *',
  'auto-cost reference-bandwidth *', 'log-adjacency-changes', 'log-adjacency-changes detail', 'redistribute *', 'redistribute static', 'redistribute connected', 'redistribute rip', 'redistribute static *', 'redistribute connected *', 'redistribute rip *', 'redistribute eigrp *', 'default-metric *',
  'distance *', 'distance ospf *', 'maximum-paths *', 'summary-address * *', 'summary-address * * *', 'area * stub', 'area * stub no-summary', 'area * nssa', 'area * nssa *', 'area * default-cost *', 'area * range * *', 'area * range * * *',
  'area * virtual-link *', 'area * authentication', 'area * authentication message-digest', 'neighbor *', 'neighbor * priority *', 'neighbor * cost *', 'shutdown', 'max-metric router-lsa', 'max-metric router-lsa *', 'compatible rfc1583',
  'distribute-list * in', 'timers throttle spf * * *', 'timers throttle lsa * * *', 'timers lsa arrival *', 'timers pacing flood *', 'timers pacing lsa-group *', 'timers pacing retransmission *', 'nsf', 'nsf *', 'ispf', 'max-lsa *', 'bfd all-interfaces', 'prefix-suppression', 'ttl-security all-interfaces',
  'capability *', 'ignore lsa mospf'];
const ORNO = ['router-id', 'router-id *', 'network * * area *', 'passive-interface *', 'passive-interface default', 'default-information originate', 'default-information originate *', 'auto-cost reference-bandwidth', 'log-adjacency-changes', 'redistribute *', 'default-metric', 'distance', 'distance *', 'maximum-paths',
  'summary-address * *', 'area *', 'area * stub', 'area * stub no-summary', 'area * nssa', 'area * nssa *', 'area * default-cost', 'area * range * *', 'area * virtual-link *', 'area * authentication', 'neighbor *', 'shutdown', 'max-metric router-lsa', 'compatible rfc1583', 'distribute-list * in',
  'timers throttle spf', 'timers throttle lsa', 'timers lsa arrival', 'timers pacing *', 'nsf', 'ispf', 'max-lsa', 'bfd all-interfaces', 'prefix-suppression', 'ttl-security all-interfaces', 'capability *', 'ignore lsa mospf'];
const OIC = ['* area *', 'cost *', 'priority *', 'hello-interval *', 'dead-interval *', 'dead-interval minimal hello-multiplier *', 'network broadcast', 'network point-to-point', 'network non-broadcast', 'network point-to-multipoint', 'network point-to-multipoint non-broadcast', 'authentication', 'authentication message-digest', 'authentication null',
  'authentication-key *', 'message-digest-key * md5 *', 'mtu-ignore', 'retransmit-interval *', 'transmit-delay *', 'shutdown', 'bfd', 'demand-circuit', 'flood-reduction', 'database-filter all out', 'prefix-suppression', 'lls', 'ttl-security', 'resync-timeout *'];
const OINO = ['* area *', 'cost', 'priority', 'hello-interval', 'dead-interval', 'network', 'authentication', 'authentication-key', 'message-digest-key *', 'mtu-ignore', 'retransmit-interval', 'transmit-delay', 'shutdown', 'bfd', 'demand-circuit', 'flood-reduction', 'database-filter all out', 'prefix-suppression', 'lls', 'ttl-security', 'resync-timeout'];
const OSH = ['', 'neighbor', 'neighbor detail', 'neighbor *', 'neighbor * detail', 'interface', 'interface brief', 'interface *', 'database', ...Object.values(OLSA).flatMap(x => ['database ' + x[2], 'database ' + x[2] + ' *', 'database ' + x[2] + ' self-originate', 'database ' + x[2] + ' adv-router *']),
  'database self-originate', 'database adv-router *', 'database database-summary', 'border-routers', 'virtual-links', 'statistics', 'rib', 'summary-address'];
const oTok = s => s.split(' ').filter(Boolean);
CMDS.push(...['router ospf *', 'no router ospf *', 'no debug *', 'no debug all', 'show ip route ospf *', 'clear ip ospf process', 'clear ip ospf * process', 'clear ip ospf counters', 'clear ip ospf force-spf', 'clear ip ospf redistribution'].map(oTok),
  ...ORC.map(oTok), ...ORNO.map(s => ['no', ...oTok(s)]), ...OIC.map(s => ['ip', 'ospf', ...oTok(s)]), ...OINO.map(s => ['no', 'ip', 'ospf', ...oTok(s)]),
  ...OSH.flatMap(s => [['show', 'ip', 'ospf', ...oTok(s)], ['show', 'ip', 'ospf', '*', ...oTok(s)]]));
for (let i = NOOP.length - 1; i >= 0; i--)
  if (/^(no )?(ip ospf|show ip ospf|router ospf)/.test(NOOP[i].join(' '))) NOOP.splice(i, 1);

/* ---------- commands: router ospf mode. Returns false = not an OSPF command, a string = message, true = done ---------- */
const OBAD = "% Invalid input detected at '^' marker.", OINC = '% Incomplete command.';
function oDrop(d) {
  ['ospf', 'opid', 'onets', 'oifa', 'rid', 'ridAct', 'passive', 'pasDef', 'opasNo', 'refbw', 'odist', 'odistx', 'oredist', 'defOrig', 'defAlways', 'defMet', 'defType', 'osum', 'onbr', 'oshut', 'omax', 'oar', 'oareaAuth', 'oraw', 'oxl', 'no1583', 'odefmet', 'olog', 'omp', 'odin'].forEach(k => delete d[k]);
  Object.values(d.lo || {}).forEach(l => delete l.area)
}
/* metric N, metric-type 1|2, subnets, tag N, always (any order) */
function oOpts(txt, allow) {
  const w = oTok(txt || ''), o = {};
  for (let i = 0; i < w.length; i++) {
    const k = allow.find(a => a == w[i]) || (allow.filter(a => a.startsWith(w[i])).length == 1 ? allow.find(a => a.startsWith(w[i])) : null);
    if (!k) return OBAD;
    if (k == 'subnets') o.sub = true;
    else if (k == 'always') o.always = true;
    else {
      const v = w[++i];
      if (v == null) return OINC;
      if (!/^\d+$/.test(v) || k == 'metric' && +v > 16777214 || k == 'metric-type' && v != '1' && v != '2') return OBAD;
      o[k == 'metric-type' ? 'type' : k] = +v
    }
  }
  return o
}
function oRouterCmd(d, line) {
  const no = /^no /.test(line), t = no ? line.slice(3) : line, ip4 = x => /^\d+\.\d+\.\d+\.\d+$/.test(x || '') && num(x) != null;
  let r;
  if (t == 'network' && !no || /^network \S+( \S+( area)?)?$/.test(t)) return OINC;
  if ((r = t.match(/^network (\S+) (\S+) area (\S+)$/))) {
    const a = oArea(r[3]);
    if (!ip4(r[1]) || !ip4(r[2]) || a == null) return OBAD;
    let w = num(r[2]) >>> 0;
    const inv = ~w >>> 0;
    /* a subnet mask instead of a wildcard: IOS turns it over */
    if (w >>> 31 && w != 0xffffffff && ((inv + 1 & inv) >>> 0) == 0) w = inv;
    const ip = oWild((num(r[1]) & ~w) >>> 0), i = (d.onets || []).findIndex(n => n.w >>> 0 == w && oWild((num(n.ip) & ~w) >>> 0) == ip);
    if (no) { if (i < 0 || String(d.onets[i].area) != a) return "% Network not found in OSPF configuration"; d.onets.splice(i, 1); return true }
    const n = { ip, w, area: a, ...(r[3] != a ? { dot: r[3] } : {}) };
    d.onets = d.onets || [];
    if (i >= 0) d.onets[i] = n;
    else d.onets.push(n);
    return true
  }
  if (/^router-id\b/.test(t)) {
    const x = t.split(' ')[1];
    if (!no && !x) return OINC;
    if (!no && (!ip4(x) || x == '0.0.0.0')) return OBAD;
    const cur = ridOf(d), busy = nbrs(d).length > 0;
    if (no) delete d.rid;
    else d.rid = x;
    delete d.ridAct;
    if (busy && ridOf(d) != cur) { d.ridAct = cur; return '% OSPF: Reload or use "clear ip ospf process" command, for this to take effect' }
    return true
  }
  if ((r = t.match(/^passive-interface(?: (.+))?$/))) {
    if (!r[1]) return OINC;
    if (r[1] == 'default') {
      if (no) { delete d.pasDef; delete d.opasNo; d.passive = [] }
      else { d.pasDef = true; d.opasNo = []; d.passive = allIfs(d).map(oArg) }
      return true
    }
    const a = ifArg(d, r[1]);
    if (!a) return OBAD;
    const k = oArg(a), s = new Set(d.passive || []);
    if (d.pasDef && !d.opasNo) d.opasNo = allIfs(d).map(oArg).filter(k => !s.has(k));
    if (no) s.delete(k);
    else s.add(k);
    if (d.pasDef) d.opasNo = no ? [...new Set([...d.opasNo, k])] : d.opasNo.filter(x => x !== k);
    d.passive = [...s];
    return true
  }
  if (t == 'default-information') return OINC;
  if ((r = t.match(/^default-information originate(?: (.+))?$/))) {
    const o = oOpts(r[1], ['always', 'metric', 'metric-type']);
    if (typeof o == 'string') return o;
    d.defOrig = !no; d.defAlways = !no && !!o.always; d.defMet = no ? null : o.metric; d.defType = no ? null : o.type;
    return true
  }
  if ((r = t.match(/^auto-cost(?: reference-bandwidth(?: (\S+))?)?$/))) {
    if (no) { delete d.refbw; return true }
    if (!r[1]) return OINC;
    if (!/^\d+$/.test(r[1]) || +r[1] < 1 || +r[1] > 4294967) return OBAD;
    d.refbw = +r[1];
    return '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.'
  }
  if ((r = t.match(/^log-adjacency-changes( detail)?$/))) {
    if (no) d.olog = false;
    else if (r[1]) d.olog = 'detail';
    else delete d.olog;
    return true
  }
  if ((r = t.match(/^redistribute(?: (\S+)(?: (.+))?)?$/))) {
    if (!r[1]) return OINC;
    const k = r[1];
    let rest = r[2] || '', as;
    if (!/^(static|connected|rip|eigrp)$/.test(k)) return OBAD;
    if (k == 'eigrp') {
      const q = rest.match(/^(\d+)(?: (.+))?$/);
      if (!q) return rest ? OBAD : OINC;
      as = +q[1]; rest = q[2] || ''
    }
    const o = oOpts(rest, ['subnets', 'metric', 'metric-type', 'tag']);
    if (typeof o == 'string') return o;
    d.oredist = d.oredist || {};
    if (no) {
      const e = d.oredist[k] && oRed({ ...oRed(d.oredist[k]) });
      if (!rest || !e) delete d.oredist[k];
      else { Object.keys(o).forEach(x => delete e[x]); d.oredist[k] = e }
      return true
    }
    d.oredist[k] = { ...(as != null ? { as } : {}), ...o };
    return o.sub ? true : '% Only classful networks will be redistributed'
  }
  if ((r = t.match(/^default-metric(?: (\d+))?$/))) { if (no) delete d.odefmet; else if (!r[1]) return OINC; else d.odefmet = +r[1]; return true }
  if ((r = t.match(/^distance(?: (.+))?$/))) {
    if (no) { delete d.odist; delete d.odistx; return true }
    if (!r[1]) return OINC;
    if (/^\d+$/.test(r[1])) { if (+r[1] < 1 || +r[1] > 255) return OBAD; d.odist = +r[1]; return true }
    const w = oTok(r[1]);
    if (w[0] != 'ospf') return OBAD;
    if (w.length < 3 || w.length % 2 == 0) return OINC;
    const x = { ...(d.odistx || {}) };
    for (let i = 1; i < w.length; i += 2) {
      const k = ['external', 'inter-area', 'intra-area'].filter(k => k.startsWith(w[i]));
      if (k.length != 1 || !/^\d+$/.test(w[i + 1]) || +w[i + 1] < 1 || +w[i + 1] > 255) return OBAD;
      x[k[0]] = +w[i + 1]
    }
    d.odistx = x;
    return true
  }
  if ((r = t.match(/^maximum-paths(?: (\d+))?$/))) { if (no) delete d.omp; else if (!r[1]) return OINC; else if (+r[1] < 1 || +r[1] > 32) return OBAD; else d.omp = +r[1]; return true }
  if ((r = t.match(/^summary-address (\S+) (\S+)(?: (not-advertise|tag \d+))?$/))) {
    if (!ip4(r[1]) || !ip4(r[2])) return OBAD;
    const net = netOf(r[1], r[2]);
    d.osum = (d.osum || []).filter(s => !(s.net == net && s.mask == r[2]));
    if (!no) d.osum.push({ net, mask: r[2], ...(r[3] == 'not-advertise' ? { noadv: true } : r[3] ? { tag: +r[3].slice(4) } : {}) });
    return true
  }
  if (/^summary-address/.test(t)) return OINC;
  if ((r = t.match(/^area(?: (\S+)(?: (.+))?)?$/))) {
    if (!r[1]) return OINC;
    const a = oArea(r[1]), w = r[2] || '';
    if (a == null) return OBAD;
    if (!w) {
      if (!no) return OINC;
      if (d.oar) delete d.oar[a];
      if (d.oareaAuth) delete d.oareaAuth[a];
      return true
    }
    d.oar = d.oar || {};
    const o = d.oar[a] = d.oar[a] || {}, end = x => { if (!Object.keys(o).length) delete d.oar[a]; return x };
    let q;
    if ((q = w.match(/^authentication( message-digest)?$/))) {
      d.oareaAuth = d.oareaAuth || {};
      if (no) delete d.oareaAuth[a];
      else d.oareaAuth[a] = q[1] ? 'md5' : 'plain';
      return end(true)
    }
    if ((q = w.match(/^(stub|nssa)((?: (?:no-summary|default-information-originate|no-redistribution|metric \d+|metric-type [12]))*)$/))) {
      if (q[1] == 'stub' && /default|redis|metric/.test(q[2])) return end(OBAD);
      const ns = /no-summary/.test(q[2]), di = /default-information/.test(q[2]);
      if (no) {
        if (ns || di) { if (ns) delete o.nosum; if (di) delete o.dio }
        else { delete o.kind; delete o.nosum; delete o.dio; delete o.cost }
        return end(true)
      }
      if (a == '0') return end('% OSPF: Backbone can not be configured as ' + (q[1] == 'nssa' ? 'NSSA' : 'stub') + ' area');
      if (o.vl?.length) return end('% OSPF: Area can not be a ' + q[1] + ' as it contains a virtual link');
      if (o.kind && o.kind != q[1]) return end('% OSPF: Area is configured as ' + (o.kind == 'nssa' ? 'NSSA' : 'stub') + ' area already');
      o.kind = q[1];
      if (ns) o.nosum = true;
      if (di) o.dio = true;
      return true
    }
    if ((q = w.match(/^default-cost(?: (\d+))?$/))) {
      if (no) { delete o.cost; return end(true) }
      if (!q[1]) return end(OINC);
      if (!o.kind) return end('% OSPF: The area is neither stub, nor NSSA');
      if (+q[1] > 16777215) return OBAD;
      o.cost = +q[1];
      return true
    }
    if ((q = w.match(/^range (\S+) (\S+)(?: (advertise|not-advertise|cost \d+|advertise cost \d+))?$/))) {
      if (!ip4(q[1]) || !ip4(q[2])) return end(OBAD);
      const net = netOf(q[1], q[2]), c = q[3]?.match(/cost (\d+)/);
      o.ranges = (o.ranges || []).filter(g => !(g.net == net && g.mask == q[2]));
      if (!no) o.ranges.push({ net, mask: q[2], ...(q[3] == 'not-advertise' ? { noadv: true } : {}), ...(c ? { cost: +c[1] } : {}) });
      if (!o.ranges.length) delete o.ranges;
      return end(true)
    }
    if ((q = w.match(/^virtual-link (\S+)$/))) {
      if (!ip4(q[1])) return end(OBAD);
      if (no) { o.vl = (o.vl || []).filter(x => x != q[1]); if (!o.vl.length) delete o.vl; return end(true) }
      if (a == '0') return end(OBAD + '\nרמז: virtual-link עובר דרך אזור רגיל (לא area 0) שמחבר בין שני נתבי ABR.');
      if (o.kind) return end('% OSPF: Area ' + a + ' is a stub or nssa area so virtual links are not allowed');
      o.vl = [...new Set([...(o.vl || []), q[1]])];
      return true
    }
    return end(/^(range|virtual-link)/.test(w) && w.split(' ').length < 3 ? OINC : OBAD)
  }
  if ((r = t.match(/^neighbor(?: (\S+)(?: (.+))?)?$/))) {
    if (!r[1]) return OINC;
    if (!ip4(r[1])) return OBAD;
    const o = { ip: r[1] }, w = oTok(r[2] || '');
    for (let i = 0; i < w.length; i += 2) {
      if (!/^(priority|cost|poll-interval|database-filter)$/.test(w[i])) return OBAD;
      if (w[i + 1] == null) return OINC;
      o[w[i]] = +w[i + 1]
    }
    d.onbr = (d.onbr || []).filter(n => n.ip != r[1]);
    if (no) return true;
    const f = oIps(d).find(f => same(f.ip, r[1], f.mask));
    if (f && !/non|multi/.test(otype(d, f.k))) return '%OSPF-4-CFG_NBR_INVALID_NET_TYPE: Can not use configured neighbor: neighbor command is allowed only on NBMA and point-to-multipoint networks\nרמז: ברשת Ethernet רגילה השכנים נמצאים לבד, ואין צורך בפקודה. היא מיועדת לממשק עם ip ospf network non-broadcast.';
    d.onbr.push(o);
    return true
  }
  if (t == 'shutdown') { if (no) delete d.oshut; else d.oshut = true; return true }
  if ((r = t.match(/^max-metric router-lsa(?: (.+))?$/))) { if (no) delete d.omax; else d.omax = r[1] || true; return true }
  if (t == 'compatible rfc1583') { if (no) d.no1583 = true; else delete d.no1583; return true }
  if ((r = t.match(/^distribute-list (\S+) in$/))) { if (no) delete d.odin; else d.odin = r[1]; return true }
  if (ORAW.test(t) || no && /^(timers (throttle (spf|lsa)|lsa arrival|pacing \S+)|max-lsa)( [\d ]+)?$/.test(t)) {
    const key = t.replace(/( all)?( \d+)+$/, '');
    d.oraw = (d.oraw || []).filter(x => x.replace(/( all)?( \d+)+$/, '') != key);
    if (!no) d.oraw.push(t);
    return true
  }
  return false
}
/* labs saved by older versions kept some lines as text */
function oMigrate(d) {
  if (!d.oxl) return;
  const L = d.oxl;
  delete d.oxl;
  L.forEach(l => oRouterCmd(d, l))
}

/* ---------- commands: interface mode ---------- */
function oIfCmd(d, line, ks) {
  const no = /^no /.test(line), t = line.replace(/^(no )?ip ospf ?/, '');
  let r;
  const set = (f, v) => { d[f] = d[f] || {}; ks.forEach(k => { if (no || v == null) delete d[f][k]; else d[f][k] = v }); return true };
  const nums = [['cost', 'ocost', 1, 65535], ['priority', 'oprio', 0, 255], ['hello-interval', 'ohello', 1, 65535], ['dead-interval', 'odead', 1, 65535], ['retransmit-interval', 'oretr', 1, 65535], ['transmit-delay', 'odelay', 1, 65535]];
  if (!t) return OINC;
  if ((r = t.match(/^(\d+) area (\S+)$/))) {
    const a = oArea(r[2]);
    if (a == null || +r[1] < 1 || +r[1] > 65535) return OBAD;
    if (no) { ks.forEach(k => { if (isLo(k)) delete d.lo[k.slice(2)].area; else if (d.oifa) delete d.oifa[k] }); return true }
    if (d.ospf && oPid(d) != +r[1]) return oOnePid(d);
    if (!d.ospf) { d.ospf = true; d.opid = +r[1]; d.onets = [] }
    ks.forEach(k => { if (isLo(k)) d.lo[k.slice(2)].area = a; else (d.oifa = d.oifa || {})[k] = a });
    return true
  }
  if (/^\d+( area)?$/.test(t)) return OINC;
  if ((r = t.match(/^dead-interval minimal hello-multiplier (\d+)$/)) && !no) { if (+r[1] < 3 || +r[1] > 20) return OBAD; set('ohm', +r[1]); return set('odead', 'min') }
  for (const [n, f, lo, hi] of nums) {
    if (!(r = t.match(new RegExp('^' + n + '(?: (\\S+))?$')))) continue;
    if (no) return set(f);
    if (!r[1]) return OINC;
    if (!/^\d+$/.test(r[1]) || +r[1] < lo || +r[1] > hi) return OBAD;
    return set(f, +r[1])
  }
  if ((r = t.match(/^network(?: (.+))?$/))) {
    if (no) { ks.filter(isLo).forEach(k => delete d.lo[k.slice(2)].p2p); return set('onet') }
    if (!r[1]) return OINC;
    if (!/^(broadcast|non-broadcast|point-to-point|point-to-multipoint( non-broadcast)?)$/.test(r[1])) return OBAD;
    if (ks.some(isLo)) {
      if (r[1] != 'point-to-point') return '% OSPF: Invalid type for interface ' + oKeyName(d, ks[0]);
      ks.forEach(k => d.lo[k.slice(2)].p2p = true);
      return true
    }
    return set('onet', r[1] == 'broadcast' ? null : r[1])
  }
  const au = f => { d.oauth = d.oauth || {}; ks.forEach(k => { const o = d.oauth[k] = d.oauth[k] || {}; f(o); if (!Object.keys(o).length) delete d.oauth[k] }); return true };
  if ((r = t.match(/^authentication(?: (message-digest|null))?$/))) return au(o => { if (no) delete o.type; else o.type = !r[1] ? 'plain' : r[1] == 'null' ? 'null' : 'md5' });
  if ((r = t.match(/^authentication-key(?: [07])?(?: (\S+))?$/))) {
    if (!no && !r[1]) return OINC;
    au(o => { if (no) delete o.key; else o.key = r[1].slice(0, 8) });
    return !no && r[1].length > 8 ? '% OSPF: Warning: The password/key will be truncated to 8 characters' : true
  }
  if ((r = t.match(/^message-digest-key(?: (\d+)(?: md5(?: [07])?(?: (\S+))?)?)?$/))) {
    if (!r[1] || !no && !r[2]) return OINC;
    if (+r[1] < 1 || +r[1] > 255) return OBAD;
    return au(o => { if (no) delete o.md5; else o.md5 = { n: +r[1], k: r[2].slice(0, 16) } })
  }
  if (t == 'mtu-ignore') return set('omtu', true);
  if (t == 'shutdown') return set('oifsh', true);
  if (OIRAW.test(t) || no && t == 'resync-timeout') {
    d.oiraw = d.oiraw || {};
    const w = t.split(' ')[0];
    ks.forEach(k => { d.oiraw[k] = (d.oiraw[k] || []).filter(x => x.split(' ')[0] != w); if (!no) d.oiraw[k].push(t); if (!d.oiraw[k].length) delete d.oiraw[k] });
    return true
  }
  return OBAD
}
const oOnePid = d => OBAD + '\nרמז: הסימולטור מריץ תהליך OSPF אחד בכל נתב, וכבר פועל כאן router ospf ' + oPid(d) + '.';

/* ---------- commands: the CLI layer (extra(), order: 90-layers.js) ---------- */
function cmdOspf(d, c, m, say, next) {
  if (d.t != 'rt' && d.t != 'sw' || m.ask) return next(d, c, m, say);
  const t = check(c).t || c.trim().replace(/\s+/g, ' '), ex = m.m == '>' || m.m == '#', cfg = !ex, msg = x => { say(x); return true };
  let r;
  if (ex) {
    if ((r = t.match(/^show ip route ospf \d+$/)) && isRtr(d)) return msg(showRoute(d, 'ospf'));
    if ((r = t.match(/^no debug (.+)$/)) && m.m == '#' && r[1] != 'all') {
      const k = r[1].toLowerCase();
      d.dbg = (d.dbg || []).filter(x => x != k);
      return msg((DEBUGS[k] || k.toUpperCase()) + ' debugging is off')
    }
    if (/^(show|clear) ip ospf\b/.test(t)) return oExec(d, t, m, msg);
    return next(d, c, m, say)
  }
  if ((r = t.match(/^(no )?router ospf(?: (\S+)(?: (.+))?)?$/))) {
    if (!r[2]) return msg(OINC);
    if (d.t == 'sw' && !isL3m(d)) return msg(OBAD + '\nרמז: ל-2960 אין ניתוב (Layer 2 בלבד). OSPF עובד בנתב או בסוויץ\' 3650.');
    if (!isRtr(d)) return msg('IP routing not enabled\nרמז: קודם מפעילים ניתוב בסוויץ\' עם הפקודה ip routing, ואז router ospf ' + r[2] + '.');
    if (!/^\d+$/.test(r[2]) || +r[2] < 1 || +r[2] > 65535) return msg(OBAD);
    if (r[3]) return msg(/^vrf \S+$/.test(r[3]) ? '% VRF ' + r[3].slice(4) + ' does not exist or does not have a RD.' : r[3] == 'vrf' ? OINC : OBAD);
    if (d.ospf && oPid(d) != +r[2]) return r[1] ? true : msg(oOnePid(d));
    if (r[1]) {
      if (!d.ospf) return true;
      return oApply(d, say, () => { oDrop(d); m.m = 'c'; delete m.proto; return true })
    }
    if (!d.ospf) { snap(); d.ospf = true; d.opid = +r[2]; d.onets = d.onets || []; save(); draw() }
    oMigrate(d);
    m.m = 'r'; m.proto = 'ospf';
    ['range', 's', 'svi', 'lo'].forEach(k => delete m[k]);
    if (ridOf(d) == '0.0.0.0') say('%OSPF-4-NORTRID: OSPF process ' + r[2] + ' failed to allocate unique router-id and cannot start\nרמז: הפקודה נקלטה ואתם כבר בתוך הגדרות OSPF. לנתב עוד אין כתובת IP, ולכן OSPF יתחיל לפעול רק אחרי שתגדירו כתובת בממשק ו-no shutdown (או router-id).');
    return true
  }
  if (m.m == 'r' && (!m.proto || m.proto == 'ospf') && d.ospf) {
    const probe = oRouterCmd(JSON.parse(JSON.stringify({ ...d, x: 0 })), t);
    if (probe === false) return next(d, c, m, say);
    return oApply(d, say, () => oRouterCmd(d, t), probe)
  }
  if (m.m == 'i' && /^(no )?ip ospf\b/.test(t)) {
    const ks = ifKeys(m);
    if (!isRtr(d) || d.t == 'sw' && ks.some(k => /^\d/.test(k) && !d.sw?.[k]?.routed)) return msg(OBAD + (d.t == 'sw' ? '\nרמז: בסוויץ\' L3 פקודות ip ospf כותבים ב-interface vlan או בפורט עם no switchport (אחרי ip routing).' : ''));
    const probe = oIfCmd(JSON.parse(JSON.stringify(d)), t, ks);
    return oApply(d, say, () => oIfCmd(d, t, ks), probe)
  }
  return next(d, c, m, say)
}
/* run a change; then the neighbor messages IOS prints (log-adjacency-changes) */
function oApply(d, say, fn, probe) {
  if (typeof probe == 'string' && /^% (Invalid|Incomplete)/.test(probe)) { say(probe); return true }
  const full = () => { try { return new Map(ospfNbrRows(d).filter(r => r.full).map(r => [r.rid + '|' + r.k, r])) } catch (e) { return new Map() } }, a = full(), pid = oPid(d);
  snap();
  const res = fn(), b = full(), log = d.olog !== false;
  save();
  draw();
  if (typeof res == 'string') say(res);
  if (log) {
    a.forEach((r, k) => { if (!b.has(k)) say(oAdjMsg(d, pid, r, 0)) });
    b.forEach((r, k) => { if (!a.has(k)) say(oAdjMsg(d, pid, r, 1)) })
  }
  return true
}
const oAdjMsg = (d, pid, r, up) => '%OSPF-5-ADJCHG: Process ' + pid + ', Nbr ' + r.rid + ' on ' + oKeyLong(d, r.k) + (up ? ' from LOADING to FULL, Loading Done' : ' from FULL to DOWN, Neighbor Down: Interface down or detached');

function oExec(d, t, m, msg) {
  let r;
  if (d.t == 'sw' && !isL3m(d)) return msg(OBAD);
  if (/^clear/.test(t)) {
    if (m.m != '#') return msg(OBAD);
    if (!(r = t.match(/^clear ip ospf(?: (\d+))? (process|counters|force-spf|redistribution)$/))) return msg(/^clear ip ospf( \d+)?$/.test(t) ? OINC : OBAD);
    if (r[2] != 'process' || !d.ospf || r[1] && +r[1] != oPid(d)) return true;
    const rows = ospfNbrRows(d).filter(x => x.full);
    delete d.ridAct;
    /* the router leaves for a moment: another one takes over as DR/BDR */
    Object.values(S.odr || {}).forEach(v => { if (v.dr == d.id) v.dr = null; if (v.bdr == d.id) v.bdr = null });
    ospfSync();
    save();
    draw();
    if (d.olog !== false) {
      rows.forEach(x => msg(oAdjMsg(d, oPid(d), x, 0)));
      ospfNbrRows(d).filter(x => x.full).forEach(x => msg(oAdjMsg(d, oPid(d), x, 1)))
    }
    return true
  }
  let w = t.replace(/^show ip ospf ?/, '');
  if ((r = w.match(/^(\d+)(?: (.*))?$/))) {
    w = r[2] || '';
    if (!d.ospf || +r[1] != oPid(d)) return msg('%OSPF: Router process ' + r[1] + ' is not running')
  }
  if (!w) return d.ospf ? msg(showOspfGen(d)) : true;
  if ((r = w.match(/^neighbor(?: (?!detail$)(\S+))?( detail)?$/))) {
    let rows = ospfNbrRows(d);
    if (r[1]) {
      const id = num(r[1]) != null && /\./.test(r[1]) && !/[a-z]/i.test(r[1]), a = id ? null : ifArg(d, r[1]);
      if (!id && !a) return msg(OBAD);
      rows = rows.filter(x => id ? x.rid == r[1] : x.k == oArg(a));
      if (id) return rows.length ? msg(showOspfNbrDetail(d, rows)) : true
    }
    return rows.length ? msg(r[2] ? showOspfNbrDetail(d, rows) : showOspfNbr(d, rows)) : true
  }
  if (w == 'interface brief') return msg(showOspfIfBrief(d));
  if ((r = w.match(/^interface(?: (.+))?$/))) {
    if (!r[1]) return msg(showOspfIf(d));
    const a = ifArg(d, r[1]);
    if (!a) return msg(OBAD);
    return msg(showOspfIf(d, oArg(a)) || '%OSPF: OSPF not enabled on ' + oKeyLong(d, oArg(a)))
  }
  if (!d.ospf) return true;
  if (w == 'database') return msg(showOspfDb(d));
  if (w == 'database database-summary') return msg(showOspfDbSummary(d));
  if ((r = w.match(/^database(?: (router|network|summary|asbr-summary|external|nssa-external))?(?: (self-originate|adv-router \S+|\d+\.\d+\.\d+\.\d+))?$/))) {
    const ty = r[1] && +Object.keys(OLSA).find(k => OLSA[k][2] == r[1]), q = r[2] || '';
    return msg(showOspfDb(d, ty, q == 'self-originate' ? { self: 1 } : /^adv/.test(q) ? { adv: q.split(' ')[1] } : q ? { id: q } : null))
  }
  if (w == 'border-routers') return msg(showOspfBr(d));
  if (w == 'virtual-links') { const x = showOspfVl(d); return x ? msg(x) : true }
  if (w == 'statistics') return msg(showOspfStat(d));
  if (w == 'rib') return msg(showOspfRib(d));
  if (w == 'summary-address') return msg(['OSPF Process ' + oPid(d) + ', Summary-address', '', ...(d.osum || []).map(s => s.net + '/' + s.mask + ' Metric ' + (oExtOwn(d).find(e => e.net == s.net && e.mask == s.mask)?.metric ?? -1) + ', Type 0, Tag ' + (s.tag || 0))].join('\n'));
  return msg(/^database/.test(w) && /adv-router$/.test(w) ? OINC : OBAD)
}

/* ---------- running-config (order: 90-layers.js) ---------- */
function cfgOspfIf(d, k) {
  const o = [], v = f => d[f]?.[k], au = v('oauth'), lo = isLo(k) ? d.lo?.[k.slice(2)] : null, a = lo ? lo.area : v('oifa');
  if (v('bw') != null) o.push('bandwidth ' + v('bw'));
  if (au?.type) o.push('ip ospf authentication' + (au.type == 'md5' ? ' message-digest' : au.type == 'null' ? ' null' : ''));
  if (au?.key) o.push('ip ospf authentication-key ' + au.key);
  if (au?.md5) o.push('ip ospf message-digest-key ' + au.md5.n + ' md5 ' + au.md5.k);
  if (lo?.p2p) o.push('ip ospf network point-to-point');
  if (v('onet')) o.push('ip ospf network ' + v('onet'));
  if (v('odead') != null) o.push('ip ospf dead-interval ' + (v('odead') == 'min' ? 'minimal hello-multiplier ' + (v('ohm') || 3) : v('odead')));
  [['ohello', 'hello-interval'], ['oretr', 'retransmit-interval'], ['odelay', 'transmit-delay'], ['oprio', 'priority']].forEach(([f, n]) => { if (v(f) != null) o.push('ip ospf ' + n + ' ' + v(f)) });
  if (v('omtu')) o.push('ip ospf mtu-ignore');
  if (v('oifsh')) o.push('ip ospf shutdown');
  (v('oiraw') || []).forEach(x => o.push('ip ospf ' + x));
  if (d.ospf && a != null) o.push('ip ospf ' + oPid(d) + ' area ' + a);
  if (v('ocost') != null) o.push('ip ospf cost ' + v('ocost'));
  return o.map(x => ' ' + x)
}
function cfgOspfRouter(d) {
  const o = ['router ospf ' + oPid(d)], p = x => o.push(' ' + x);
  if (d.rid) p('router-id ' + d.rid);
  if (d.oshut) p('shutdown');
  if (d.no1583) p('no compatible rfc1583');
  if (d.olog === false) p('no log-adjacency-changes');
  if (d.olog == 'detail') p('log-adjacency-changes detail');
  if (d.omax) p('max-metric router-lsa' + (d.omax === true ? '' : ' ' + d.omax));
  if (d.refbw) p('auto-cost reference-bandwidth ' + d.refbw);
  (d.oraw || []).forEach(p);
  [...new Set([...Object.keys(d.oareaAuth || {}), ...Object.keys(d.oar || {})])].sort((a, b) => a - b).forEach(a => {
    const k = d.oar?.[a] || {}, au = d.oareaAuth?.[a];
    if (au) p('area ' + a + ' authentication' + (au == 'md5' ? ' message-digest' : ''));
    if (k.kind) p('area ' + a + ' ' + k.kind + (k.dio ? ' default-information-originate' : '') + (k.nosum ? ' no-summary' : ''));
    if (k.cost != null) p('area ' + a + ' default-cost ' + k.cost);
    (k.ranges || []).forEach(g => p('area ' + a + ' range ' + g.net + ' ' + g.mask + (g.noadv ? ' not-advertise' : '') + (g.cost != null ? ' cost ' + g.cost : '')));
    (k.vl || []).forEach(x => p('area ' + a + ' virtual-link ' + x))
  });
  (d.osum || []).forEach(s => p('summary-address ' + s.net + ' ' + s.mask + (s.noadv ? ' not-advertise' : '') + (s.tag ? ' tag ' + s.tag : '')));
  if (d.odefmet) p('default-metric ' + d.odefmet);
  Object.entries(d.oredist || {}).forEach(([k, v]) => { const x = oRed(v); p('redistribute ' + k + (k == 'eigrp' ? ' ' + (x.as ?? d.eigrp?.as ?? 1) : '') + (x.metric != null ? ' metric ' + x.metric : '') + (x.type == 1 ? ' metric-type 1' : '') + (x.sub ? ' subnets' : '') + (x.tag ? ' tag ' + x.tag : '')) });
  if (d.pasDef) {
    p('passive-interface default');
    const s = new Set(d.passive || []);
    (d.opasNo || allIfs(d).map(oArg).filter(k => !s.has(k))).forEach(k => p('no passive-interface ' + oKeyName(d, k)))
  } else (d.passive || []).forEach(k => p('passive-interface ' + oKeyName(d, k)));
  (d.onets || []).forEach(n => p('network ' + n.ip + ' ' + oWild(n.w) + ' area ' + (n.dot || n.area)));
  (d.onbr || []).forEach(n => p('neighbor ' + n.ip + (n.priority ? ' priority ' + n.priority : '') + (n.cost ? ' cost ' + n.cost : '')));
  if (d.defOrig) p('default-information originate' + (d.defAlways ? ' always' : '') + (d.defMet != null ? ' metric ' + d.defMet : '') + (d.defType == 1 ? ' metric-type 1' : ''));
  if (d.odin != null) p('distribute-list ' + d.odin + ' in');
  if (d.omp) p('maximum-paths ' + d.omp);
  if (d.odist) p('distance ' + d.odist);
  if (d.odistx) p('distance ospf' + Object.entries(d.odistx).map(([k, v]) => ' ' + k + ' ' + v).join(''));
  return o
}
function cfgOspf(d, next) {
  if (d.t != 'rt' && d.t != 'sw') return next(d);
  oMigrate(d);
  const L = next(d).split('\n'), after = /^(router |ip (route|nat|access-list|default-gateway|http)|access-list|line |ntp|logging|snmp)/;
  allIfs(d).forEach(x => { const k = oArg(x), b = cfgOspfIf(d, k); if (b.length) blockAdd(L, 'interface ' + oKeyName(d, k), b, after) });
  if (d.ospf) {
    const at = L.findIndex(l => after.test(l));
    L.splice(at < 0 ? L.length : at, 0, ...cfgOspfRouter(d))
  }
  return L.join('\n')
}

/* ---------- ? help (order: 90-layers.js) ---------- */
const ORH = new Set(ORC.concat(ORNO).map(s => s.split(' ')[0]));
function helpModesOspf(j, next) {
  const t = j.replace(/^no /, ''), w = t.split(' ')[0];
  if (/^router ospf/.test(t)) return ['c'];
  if (/^ip ospf/.test(t)) return ['i'];
  if (/^no debug/.test(j)) return ['#'];
  if (/^clear ip ospf/.test(t)) return ['#'];
  if (t == 'shutdown') return ['i', 'r'];
  if (ORH.has(w) && w != 'network') return ['r'];
  return next(j)
}
function helpOKOspf(j, d, next) {
  const t = j.replace(/^no /, ''), w = t.split(' ')[0];
  if (/^(router ospf|ip ospf|(show|clear) ip ospf|show ip route ospf)/.test(t) || ORH.has(w) && w != 'shutdown' && w != 'network') return isRtr(d);
  return next(j, d)
}
/* in router ospf mode, ? shows only what OSPF has (and RIP/EIGRP only theirs) */
const helpPoolO = helpPool;
helpPool = function(d, m0) {
  const L = helpPoolO(d, m0), m = modes[d.id] || {};
  if ((m0 || m.m) != 'r') return L;
  const mine = new Set(ORC.concat(ORNO.map(s => 'no ' + s)));
  const only = new Set([...ORH].filter(w => !/^(network|passive-interface|default-information|redistribute|distance|maximum-paths|default-metric|neighbor)$/.test(w)));
  if (m.proto && m.proto != 'ospf') return L.filter(p => !only.has(p[0] == 'no' ? p[1] : p[0]));
  return L.filter(p => mine.has(p.join(' ')) || /^(do|exit|end|help)$/.test(p[0]))
};

/* ---------- explanations under the command line ---------- */
EXPL.unshift(
  ['', /^router ospf/, 'מפעיל OSPF ונכנס להגדרות שלו. המספר הוא מזהה תהליך מקומי בלבד'],
  ['', /^clear ip ospf.*process/, 'מאתחל את OSPF: השכנויות נבנות מחדש, וכך router-id ו-priority חדשים נכנסים לתוקף'],
  ['', /^show ip ospf( \S+)? interface brief/, 'טבלה קצרה: באילו ממשקים OSPF פועל, area, עלות, DR/BDR ומספר שכנים'],
  ['', /^show ip ospf( \S+)? interface/, 'פרטי OSPF בממשק: סוג רשת, עלות, DR/BDR וטיימרים'],
  ['', /^show ip ospf( \S+)? database/, 'מסד הנתונים (LSDB): כל ה-LSA שהנתב מכיר'],
  ['', /^show ip ospf( \S+)? border-routers/, 'הדרך לנתבי ABR ו-ASBR'],
  ['', /^show ip ospf( \S+)? virtual-links/, 'מצב הקישורים הווירטואליים ל-area 0'],
  ['r', /^area \S+ stub no-summary/, 'totally stubby: לאזור נכנס רק נתיב ברירת מחדל (כותבים no-summary רק ב-ABR)'],
  ['r', /^area \S+ stub/, 'אזור stub: בלי נתיבים חיצוניים (E1/E2), ובמקומם ברירת מחדל. חייב להיות בכל הנתבים באזור'],
  ['r', /^area \S+ nssa/, 'כמו stub, אבל מותר להכניס בו נתיבים חיצוניים (N1/N2)'],
  ['r', /^area \S+ range/, 'ב-ABR: מפרסם רשת מסוכמת אחת במקום כמה רשתות של האזור'],
  ['r', /^area \S+ virtual-link/, 'מחבר אזור מרוחק ל-area 0 דרך אזור אחר. כותבים את ה-router-id של הצד השני, בשני הצדדים'],
  ['r', /^area \S+ default-cost/, 'העלות של נתיב ברירת המחדל שה-ABR שולח לאזור stub'],
  ['r', /^area \S+ authentication/, 'דורש סיסמה מכל השכנים באזור'],
  ['r', /^summary-address/, 'ב-ASBR: מסכם כמה נתיבים חיצוניים לרשת אחת'],
  ['r', /^redistribute/, 'מכניס ל-OSPF נתיבים ממקור אחר. בלי subnets עוברות רק רשתות classful'],
  ['r', /^auto-cost/, 'מהירות הייחוס לחישוב העלות (במגה). חייב להיות זהה בכל הנתבים'],
  ['r', /^distance/, 'משנה את ה-administrative distance (ברירת המחדל של OSPF היא 110)'],
  ['r', /^log-adjacency-changes/, 'מציג הודעה כששכן עולה או נופל'],
  ['r', /^max-metric/, 'מבקש מהשכנים לא להעביר דרך הנתב הזה (עלות מקסימלית), למשל לפני תחזוקה'],
  ['r', /^neighbor/, 'מגדיר שכן ידנית, ברשת מסוג non-broadcast'],
  ['r', /^distribute-list/, 'מסנן לפי ACL אילו נתיבי OSPF ייכנסו לטבלת הניתוב'],
  ['r', /^timers/, 'מכוון כמה מהר OSPF מחשב נתיבים מחדש'],
  ['r', /^maximum-paths/, 'כמה נתיבים שווים מותר להחזיק'],
  ['r', /^shutdown/, 'עוצר את OSPF בלי למחוק את ההגדרות'],
  ['', /^ip ospf \d+ area/, 'מפעיל OSPF ישירות על הממשק הזה, בלי הפקודה network'],
  ['', /^ip ospf hello-interval/, 'כל כמה שניות נשלחת הודעת Hello. חייב להיות זהה בשני הצדדים'],
  ['', /^ip ospf dead-interval/, 'אחרי כמה שניות בלי Hello השכן נחשב מנותק. חייב להיות זהה בשני הצדדים'],
  ['', /^ip ospf network point-to-point/, 'קישור בין שני נתבים בלבד: אין בחירת DR/BDR'],
  ['', /^ip ospf network/, 'סוג הרשת ב-OSPF: קובע אם יש DR ומה הטיימרים'],
  ['', /^ip ospf mtu-ignore/, 'מאפשר שכנות גם כשה-MTU שונה בין הצדדים'],
  ['', /^ip ospf (authentication|message-digest)/, 'סיסמה בין שכני OSPF. חייבת להיות זהה בשני הצדדים'],
  ['', /^ip ospf shutdown/, 'מכבה את OSPF בממשק הזה בלבד']
);
