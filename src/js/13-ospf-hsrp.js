/* step 4: OSPF and HSRP */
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
const area = (r, f) => isLo(f.p) && r.lo?.[f.p.slice(2)]?.area != null ? r.lo[f.p.slice(2)].area : r.oifa?.[f.p] != null && typeof f.p == 'number' ? r.oifa[f.p] : !r.onets ? '0' : r.onets.find(n => wild(f.ip, n))?.area;

function nbrs(r) {
  const out = [];
  if (!r.ospf) return out;
  for (const f of ips(r)) {
    const a = area(r, f);
    if (a == null || r.passive?.includes(f.p)) continue;
    for (const [x, p, t] of peers(r, f.p, f.v)) {
      const g = ifc(x, p, t);
      if (x.t == 'rt' && x.ospf && g && !x.passive?.includes(p) && same(g.ip, f.ip, f.mask) && area(x, { ...g, p }) === a && ospfTimersOK(r, f.p, x, p)) out.push({
        r: x,
        ip: g.ip,
        p: f.p,
        xp: p
      })
    }
  }
  return out
}

function learned(d) {
  const out = [],
    have = ips(d),
    q = [
      [d, null, 0]
    ],
    done = new Set(),
    net = f => [24, 16, 8, 0].map(s => (num(f.ip) & num(f.mask)) >>> s & 255).join('.');
  while (q.length) {
    q.sort((a, b) => a[2] - b[2]);
    const [r, first, cost] = q.shift();
    if (done.has(r.id)) continue;
    done.add(r.id);
    if (first) {
      for (const f0 of ips(r)) {
        if (area(r, f0) == null) continue;
        const f = isLo(f0.p) && !r.lo?.[f0.p.slice(2)]?.p2p ? { ...f0, mask: '255.255.255.255' } : f0;
        const n = net(f),
          c = cost + ocostOf(r, f.p);
        if (have.some(x => same(x.ip, n, f.mask))) continue;
        const e = out.find(o => o.net == n && o.mask == f.mask);
        if (!e) out.push({
          net: n,
          mask: f.mask,
          nh: first,
          cost: c,
          area: area(r, f0)
        });
        else if (c < e.cost) {
          e.cost = c;
          e.nh = first;
          e.area = area(r, f0)
        }
      }
      if (r.defOrig && (r.defAlways || r.routes.some(x => x.net == '0.0.0.0' && x.mask == '0.0.0.0')) && !d.routes.some(x => x.net == '0.0.0.0')) {
        const e = out.find(o => o.net == '0.0.0.0' && o.mask == '0.0.0.0');
        if (!e) out.push({
          net: '0.0.0.0',
          mask: '0.0.0.0',
          nh: first,
          cost: 1,
          def: 1,
          ext: 1
        });
        else if (1 < e.cost) {
          e.cost = 1;
          e.nh = first
        }
      }
      ospfExt(r, first, out, have, d)
    }
    for (const n of nbrs(r))
      if (!done.has(n.r.id)) q.push([n.r, first || n.ip, cost + ocostOf(r, n.p)])
  }
  return out
}
ospf = (d, dst) => learned(d).filter(r => same(r.net, dst, r.mask)).sort((a, b) => num(b.mask) - num(a.mask))[0]?.nh;
/* layer of extra() - priority order: 90-layers.js */
function cmdOspfHsrp(d, c, m, say, next) {
  if (d.t != 'rt' || m.ask) return next(d, c, m, say);
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  if (/^router\s+ospf\s+\d+$/i.test(c) && cfg) {
    snap();
    d.ospf = true;
    d.onets = d.onets || [];
    m.m = 'r';
    return done()
  }
  if (m.m == 'r') {
    if (r = c.match(/^net\w*\s+(\S+)\s+(\S+)\s+area\s+(\d+)$/i)) {
      if (num(r[1]) == null || num(r[2]) == null) {
        say('% Invalid input');
        return true
      }
      snap();
      (d.onets = d.onets || []).push({
        ip: r[1],
        w: num(r[2]),
        area: r[3]
      });
      return done()
    }
    if (r = c.match(/^router-id\s+(\S+)$/i)) {
      d.rid = r[1];
      return done()
    }
    if (r = c.match(/^passive-int\w*\s+g\D*(?:0\/)+(\d)$/i)) {
      snap();
      (d.passive = d.passive || []).push(+r[1]);
      return done()
    }
    if (/^net/i.test(c)) {
      say('% Incomplete: network IP WILDCARD area N');
      return true
    }
  }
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
  if (/^sh\w*\s+ip\s+ospf\s+nei/i.test(c)) {
    say(nbrs(d).map(n => (n.r.rid || n.ip) + '  FULL  ' + n.ip + '  ' + pname(d, n.p)).join('\n') || '(אין שכנים)');
    return true
  }
  if (/^sh\w*\s+ip\s+ro/i.test(c)) {
    next(d, c, m, say);
    const o = d.ospf ? learned(d) : [];
    if (o.length) say(o.map(x => 'O ' + x.net + ' ' + x.mask + ' [110/' + x.cost + '] via ' + x.nh).join('\n'));
    return false
  }
  if (/^(help|\?)$/.test(c)) say('router ospf 1, network IP WILDCARD area 0, router-id, passive-interface g0/0, sh ip ospf neighbor,\nstandby 1 ip VIP, standby 1 priority N, standby 1 preempt, sh standby');
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgOspfHsrp(d, next) {
  const o = [next(d).replace(/\n?router ospf 1/, '')];
  for (const p in d.hsrp || {}) {
    const h = d.hsrp[p];
    o.push('interface ' + pname(d, +p), ...[h.ip && ' standby ' + h.g + ' ip ' + h.ip, h.pri != null && ' standby ' + h.g + ' priority ' + h.pri, h.pre && ' standby ' + h.g + ' preempt'].filter(Boolean))
  }
  if (d.ospf) o.push('router ospf 1', ...(d.onets || []).map(n => ' network ' + n.ip + ' ' + [24, 16, 8, 0].map(s => n.w >>> s & 255).join('.') + ' area ' + n.area));
  return o.join('\n')
}
