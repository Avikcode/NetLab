/* network logic */
const num = s => {
  const a = String(s).split('.');
  return a.length == 4 && a.every(x => /^\d{1,3}$/.test(x) && +x < 256) ? a.reduce((n, x) => n * 256 + +x, 0) : null
};
const same = (a, b, m) => num(a) != null && num(b) != null && num(m) != null && ((num(a) & num(m)) >>> 0) == ((num(b) & num(m)) >>> 0);
const linked = (d, p) => S.l.some(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p);
/* the device on the other end of the cable shut its port (shutdown): this side goes down/down too, as on real gear */
/* both ends of a cable are set to a fixed speed (speed 10/100/1000) and the speeds differ: no link at all (down/down on both sides) */
function speedBadL(l) {
  const a = S.d.find(k => k.id == l.a), b = S.d.find(k => k.id == l.b), x = a?.spd?.[l.ap], y = b?.spd?.[l.bp];
  return typeof x == 'number' && typeof y == 'number' && x != y
}
const peerDown = (d, p) => S.l.some(l => {
  const o = l.a == d.id && l.ap == p ? [l.b, l.bp] : l.b == d.id && l.bp == p ? [l.a, l.ap] : null;
  if (!o) return false;
  if (speedBadL(l)) return true;
  const x = S.d.find(k => k.id == o[0]);
  return !!x && (x.t == 'rt' ? !!x.down?.[o[1]] : x.t == 'sw' && !!x.sw?.[o[1]]?.off)
});

function alw(c, v) {
  return !c.allowed || (c.allowed.inc ? c.allowed.inc.includes(v) : !(c.allowed.exc || []).includes(v))
}

function vOK(x, v) {
  return v == 1 || !x.vlans || x.vlans[v] != null
}

function peers(d, p, tag = 1) {
  const out = [],
    seen = new Set();
  /* tag: 0 = untagged frame, N = frame tagged with VLAN N */
  function go(id, port, tag) {
    for (const l of S.l) {
      let o, op;
      if (l.a == id && l.ap == port) {
        o = l.b;
        op = l.bp
      } else if (l.b == id && l.bp == port) {
        o = l.a;
        op = l.ap
      } else continue;
      if (speedBadL(l)) continue;
      const x = dev(o);
      if (x.t != 'sw') {
        const ns = x.sub?.find(q => q.p == op && q.nat);
        out.push([x, op, tag ? tag : ns ? ns.v : 1]);
        continue
      }
      const c = x.sw?.[op] || {};
      if (c.ps && !c.off && !secure(c, d.id)) continue;
      if (c.off) continue;
      let v;
      if (c.mode == 'trunk') {
        v = tag || (c.native || 1);
        if (!alw(c, v) || !vOK(x, v)) continue
      } else {
        if (tag) continue;
        v = c.vlan || 1;
        if (!vOK(x, v)) continue
      }
      if (seen.has(o + ':' + v)) continue;
      seen.add(o + ':' + v);
      if (x.svi?.[v] && o != d.id) out.push([x, 'v' + v, 1]);
      S.l.forEach(k => [
        [k.a, k.ap],
        [k.b, k.bp]
      ].forEach(([i, q]) => {
        if (i != o || q == op) return;
        const e = x.sw?.[q] || {};
        if (e.off) return;
        if (e.mode == 'trunk') {
          if (!alw(e, v) || !vOK(x, v)) return;
          go(o, q, v == (e.native || 1) ? 0 : v)
        } else if ((e.vlan || 1) == v) go(o, q, 0)
      }))
    }
  }
  if (typeof p == 'string') {
    const v = +p.slice(1);
    seen.add(d.id + ':' + v);
    S.l.forEach(k => [
      [k.a, k.ap],
      [k.b, k.bp]
    ].forEach(([i, q]) => {
      if (i != d.id) return;
      const e = d.sw?.[q] || {};
      if (e.off) return;
      if (e.mode == 'trunk') {
        if (alw(e, v)) go(d.id, q, v == (e.native || 1) ? 0 : v)
      } else if ((e.vlan || 1) == v) go(d.id, q, 0)
    }))
  } else {
    const nat = d.sub?.some(q => q.p == p && q.v == tag && q.nat);
    go(d.id, p, nat || tag === 1 ? 0 : tag)
  }
  return out
}
const ifc = (x, p, t) => typeof p == 'string' ? x.svi?.[p.slice(1)] : x.down?.[p] ? undefined : t == 1 ? x.if[p] : x.sub?.find(s => s.p == p && s.v == t);
const ips = d => d.if.map((f, p) => f && {
  ...f,
  p,
  v: 1
}).concat((d.sub || []).map(s => ({
  ...s
}))).filter(f => f && num(f.ip) != null && linked(d, f.p) && !d.down?.[f.p] && !peerDown(d, f.p)).concat(Object.entries(d.svi || {}).filter(([, s]) => num(s.ip) != null).map(([v, s]) => ({
  ...s,
  p: 'v' + v,
  v: 1
}))).concat(Object.entries(d.lo || {}).filter(([, s]) => num(s.ip) != null && !s.off).map(([n, s]) => ({
  ip: s.ip,
  mask: s.mask,
  p: 'lo' + n,
  v: 1
})));

function ospf(d, dst) {
  const q = [
      [d, null]
    ],
    seen = new Set([d.id]);
  while (q.length) {
    const [r, first] = q.shift();
    if (first && ips(r).some(f => same(f.ip, dst, f.mask))) return first;
    for (const f of ips(r))
      for (const [x, p, t] of peers(r, f.p, f.v)) {
        const g = ifc(x, p, t);
        if (x.t == 'rt' && x.ospf && !seen.has(x.id) && g && same(g.ip, f.ip, f.mask)) {
          seen.add(x.id);
          q.push([x, first || g.ip])
        }
      }
  }
}
let SRC;

function allow(d, p, dir) {
  const rules = d.acl?.[d.acg?.[p + dir]];
  if (!rules?.length) return true;
  const r = rules.find(r => ((num(SRC) | r.w) >>> 0) == ((num(r.ip) | r.w) >>> 0));
  return !!r && r.ok
}

function route(d, dst, ttl = 16, inP) {
  if (ttl < 1) return null;
  if (inP != null && TRON) TRON.push([d, inP]);
  if (inP != null && !allow(d, inP, 'in')) return null;
  if (d.t == 'rt' && inP != null && d.nat?.[inP] == 'outside') {
    const e = NAT.concat(statics(d)).find(e => e.r == d.id && e.global == dst);
    if (e) dst = DST = e.local
  }
  const mine = ips(d);
  if (mine.some(f => f.ip == dst)) return d;
  const c = mine.find(f => same(f.ip, dst, f.mask));
  if (c) {
    if (inP != null && !hop(d, inP, c.p)) return null;
    const h = peers(d, c.p, c.v).find(([x, p, t]) => ifc(x, p, t)?.ip == dst || vip(x, p, dst) || x.nat?.[p] == 'outside' && natg(x, dst));
    if (h && natg(h[0], dst)) return route(h[0], dst, ttl - 1, h[1]);
    return h ? h[0] : null
  }
  let nh = null,
    br = null;
  if (d.t == 'rt' || d.l3) {
    br = bestRoute(d, dst);
    nh = br ? br.nh : null
  } else nh = d.gw;
  const xo = br && br.exit != null && !br.nh,
    o = xo ? mine.find(f => f.p === br.exit) : mine.find(f => same(f.ip, nh, f.mask));
  if (!o || inP != null && !hop(d, inP, o.p)) return null;
  if (xo) {
    const hh = peers(d, o.p, o.v).find(([x, p, t]) => ifc(x, p, t)?.ip == dst || hasIp(x, dst));
    return hh ? (hh[0].t == 'rt' || hh[0].l3 ? route(hh[0], dst, ttl - 1, hh[1]) : hh[0]) : null
  }
  const h = peers(d, o.p, o.v).find(([x, p, t]) => (x.t == 'rt' || x.l3) && (ifc(x, p, t)?.ip == nh || vip(x, p, nh)));
  return h ? route(h[0], dst, ttl - 1, h[1]) : null
}

function ping(d, dst) {
  SRC = ips(d)[0]?.ip;
  const t = route(d, dst);
  if (!t) return false;
  const src = ips(d);
  SRC = dst;
  return src.some(f => f.ip == dst) || src.some(f => route(t, f.ip))
}
const dup = d => d.if.some(f => f && f.ip && S.d.some(o => o != d && o.if.some(g => g && g.ip == f.ip)));

function dhcp(d) {
  for (const [x, p, t] of peers(d, 0)) {
    if (snoopBlock(d, x)) continue;
    const f = ifc(x, p, t);
    let o, srv = x;
    if (x.t == 'rt' && f) o = x.pools?.find(q => q.net && same(q.net, f.ip, q.mask));
    if (!o && f && x.helper?.[p]) {
      const s = route(x, x.helper[p]);
      if (s && route(s, f.ip)) srv = s, o = s.pools?.find(q => q.net && same(q.net, f.ip, q.mask))
    } else if (x.t == 'sv' && x.start && f) o = {
      net: f.ip,
      mask: f.mask,
      gw: x.gw,
      dns: f.ip,
      start: x.start
    };
    if (!o) continue;
    const used = S.d.filter(y => y != d).flatMap(y => y.if.concat(y.sub || []).map(g => g && g.ip));
    let k = 0,
      n = o.start ? num(o.start) : ((num(o.net) & num(o.mask)) >>> 0) + 1,
      ip;
    do {
      ip = [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
      n++
    } while ((used.includes(ip) || (srv.excl || []).some(r => num(ip) >= num(r.a) && num(ip) <= num(r.b))) && k++ < 512);
    snap();
    (srv.binds = (srv.binds || []).filter(b => b.id != d.id)).push({
      id: d.id,
      ip,
      name: d.name
    });
    Object.assign(iface(d, 0), {
      ip,
      mask: o.mask
    });
    d.gw = o.gw || '';
    d.dns = o.dns || '';
    save();
    return 'DHCP: ' + ip
  }
  return 'DHCP failed (169.254.x.x)'
}

function resolve(d, n) {
  if (num(n) != null) return n;
  const s = S.d.find(x => x.t == 'sv' && x.if[0]?.ip == d.dns);
  if (!s || !ping(d, d.dns, 'udp', 53)) return;
  return (s.rec || '').split(/[ ,]+/).map(r => r.split('=')).find(r => r[0] == n)?.[1]
}
