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
      if (c.ps && !c.off && !secure(x, op, d, port)) continue;
      if (c.off) continue;
      if (c.routed) {
        /* routed port (no switchport): the frame ends here, at layer 3 */
        if (!tag) out.push([x, op, 1]);
        continue
      }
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
        if (e.off || e.routed) return;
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
      if (e.off || e.routed) return;
      if (e.mode == 'trunk') {
        if (alw(e, v)) go(d.id, q, v == (e.native || 1) ? 0 : v)
      } else if ((e.vlan || 1) == v) go(d.id, q, 0)
    }))
  } else {
    const nat = d.sub?.some(q => q.p == p && q.v == tag && q.nat);
    go(d.id, p, nat || tag === 1 && !tagged1(d, p) ? 0 : tag)
  }
  return out
}
/* tagged1: VLAN 1 comes with a tag (the native VLAN of the trunk is another one) and the sub-interface takes it
   untagged frames (t = 1): the sub-interface "encapsulation dot1q 1 native" if there is one, else the port itself */
const tagged1 = (x, p) => !!x.sub?.some(s => s.p == p && s.v == 1 && !s.nat) && S.l.some(l => { const q = l.a == x.id && l.ap == p ? [l.b, l.bp] : l.b == x.id && l.bp == p ? [l.a, l.ap] : 0, c = q && dev(q[0])?.sw?.[q[1]]; return !!c && c.mode == 'trunk' && (c.native || 1) != 1 });
const sub1 = (x, p) => { const s = x.sub?.find(s => s.p == p && s.v == 1 && (s.nat || tagged1(x, p))); return s ? s.off ? undefined : s : x.if[p] };
const ifc = (x, p, t) => typeof p == 'string' ? (x.svi?.[p.slice(1)]?.off ? undefined : x.svi?.[p.slice(1)]) : x.down?.[p] || x.t == 'sw' && x.sw?.[p]?.off ? undefined : t == 1 ? sub1(x, p) : x.sub?.find(s => s.p == p && s.v == t && !s.off);
/* the interface owns address a (primary or secondary) */
const ifHas = (x, p, t, a) => { const f = ifc(x, p, t); return !!f && (f.ip == a || !!f.sec?.some(s => s.ip == a)) };
/* a sub-interface has a number (g0/0.10) and a VLAN (dot1q 1), and they may differ. Keys inside the lab use the VLAN ('0.1'),
   everything the user reads or types uses the number: subNo = VLAN -> number, subV = number -> VLAN */
const subBy = (d, p, no) => (d.sub || []).find(s => s.p == p && (s.n ?? s.v) == no);
const subNo = (d, p, v) => { const s = (d.sub || []).find(s => s.p == p && s.v == v); return s ? s.n ?? s.v : Math.abs(v) };
const subV = (d, p, no) => subBy(d, p, no)?.v ?? +no;
/* encapsulation dot1q <v> [native] on sub-interface m.s. Returns an error text or '' */
function setEncap(d, m, v, nat) {
  const L = d.sub = d.sub || [], me = subBy(d, m.p, m.s), other = L.find(s => s.p == m.p && s.v == v && s != me);
  if (other) {
    const nm = '.' + (other.n ?? other.v);
    return '%Configuration of multiple subinterfaces of the same main\ninterface with the same VID (' + v + ') is not permitted.\nThis VID is already configured on ' + ifLong(d, m.p) + nm + '.\n' +
      'רמז: ה-VLAN הזה כבר מוגדר על תת-ממשק אחר. עורכים אותו, או מוחקים אותו עם: no interface ' + pname(d, m.p) + nm
  }
  const was = me ? me.v : m.v, s = { ...me, p: m.p, v, ip: me?.ip || '', mask: me?.mask || '' };
  delete s.n; delete s.nat;
  if (m.s != v) s.n = m.s;
  if (nat) s.nat = true;
  if (me) L[L.indexOf(me)] = s; else L.push(s);
  /* what was already set on this sub-interface (ACL, NAT, OSPF, HSRP...) goes with it to the new VLAN */
  if (was != null && was != v) {
    const from = m.p + '.' + was, to = m.p + '.' + v;
    for (const k in d) {
      const o = d[k];
      if (Array.isArray(o)) { if (k != 'sub') o.forEach((x, i) => { if (x === from) o[i] = to }) }
      else if (o && typeof o == 'object') ['', 'in', 'out'].forEach(e => { if (from + e in o) { o[to + e] = o[from + e]; delete o[from + e] } })
    }
  }
  m.v = v;
  return ''
}
/* key of an interface: 0, '0.10' (sub-interface), 'v10' (SVI) */
const subK = (d, p, v) => typeof p == 'number' && (d.sub || []).some(s => s.p == p && s.v == v) ? p + '.' + v : p;
const ips = d => d.if.flatMap((f, p) => f ? [{
  ...f,
  p,
  v: 1
}, ...(f.sec || []).map(s => ({ ip: s.ip, mask: s.mask, p, v: 1, s2: 1 }))] : []).concat((d.sub || []).filter(s => !s.off).map(s => ({
  ...s
}))).filter(f => f && num(f.ip) != null && linked(d, f.p) && !d.down?.[f.p] && !(d.t == 'sw' && d.sw?.[f.p]?.off) && !peerDown(d, f.p)).concat(Object.entries(d.svi || {}).filter(([, s]) => num(s.ip) != null && !s.off).map(([v, s]) => ({
  ...s,
  p: 'v' + v,
  v: 1
}))).concat(Object.entries(d.lo || {}).filter(([, s]) => num(s.ip) != null && !s.off).map(([n, s]) => ({
  ip: s.ip,
  mask: s.mask,
  p: 'lo' + n,
  v: 1
})));

let SRC;

function allow(d, p, dir) {
  const rules = d.acl?.[d.acg?.[p + dir]];
  if (!rules?.length) return true;
  const r = rules.find(r => ((num(SRC) | r.w) >>> 0) == ((num(r.ip) | r.w) >>> 0));
  return !!r && r.ok
}

function route(d, dst, ttl = 16, inP, inV = 1) {
  if (ttl < 1) return null;
  if (inP != null && TRON) TRON.push([d, inP]);
  if (inP != null && !allow(d, inP, 'in', inV)) return null;
  if (d.t == 'rt' && inP != null && natOf(d, inP, inV) == 'outside') {
    const w = pfIn(d, dst);
    if (w) { dst = DST = w.local; PORT = w.lp }
    const e = NAT.concat(statics(d)).find(e => e.r == d.id && e.global == dst);
    if (e) dst = DST = e.local
  }
  const mine = ips(d);
  if (mine.some(f => f.ip == dst)) return d;
  const c = mine.find(f => same(f.ip, dst, f.mask));
  if (c) {
    if (inP != null && !hop(d, inP, c.p, inV, c.v)) return null;
    const h = peers(d, c.p, c.v).find(([x, p, t]) => ifHas(x, p, t, dst) || vip(x, p, dst, t) || natOf(x, p, t) == 'outside' && natg(x, dst));
    if (h && natg(h[0], dst)) return route(h[0], dst, ttl - 1, h[1], h[2]);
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
  if (!o || inP != null && !hop(d, inP, o.p, inV, o.v)) return null;
  if (xo) {
    const hh = peers(d, o.p, o.v).find(([x, p, t]) => ifHas(x, p, t, dst) || hasIp(x, dst));
    return hh ? (hh[0].t == 'rt' || hh[0].l3 ? route(hh[0], dst, ttl - 1, hh[1], hh[2]) : hh[0]) : null
  }
  const h = peers(d, o.p, o.v).find(([x, p, t]) => (x.t == 'rt' || x.l3) && (ifHas(x, p, t, nh) || vip(x, p, nh, t)));
  return h ? route(h[0], dst, ttl - 1, h[1], h[2]) : null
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
    const hp = x.helper?.[subK(x, p, t)] || x.helper?.[p];
    if ((x.t == 'rt' || x.t == 'sw') && f) o = poolFor(x, f, d);
    if (!o && f && hp) {
      const s = route(x, hp);
      if (s && route(s, f.ip)) srv = s, o = poolFor(s, f, d)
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
      n = o.host ? num(o.host) : o.start ? num(o.start) : ((num(o.net) & num(o.mask)) >>> 0) + 1,
      ip;
    do {
      ip = [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
      n++
    } while (!o.host && (used.includes(ip) || (srv.excl || []).some(r => num(ip) >= num(r.a) && num(ip) <= num(r.b))) && k++ < 512);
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
