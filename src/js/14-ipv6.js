/* step 5: IPv6 and OSPFv3 */
WORDS.push('ipv6', 'unicast-routing', 'ospf', 'ntp', 'server', 'master', 'logging', 'clock');

function n6(s) {
  s = String(s || '').split('/')[0].toLowerCase();
  const h = s.split('::');
  if (h.length > 2) return null;
  const a = h[0] ? h[0].split(':') : [],
    b = h[1] ? h[1].split(':') : [],
    z = 8 - a.length - b.length;
  if (h.length == 1 ? z != 0 : z < 1) return null;
  const g = [...a, ...Array(h.length == 1 ? 0 : z).fill('0'), ...b];
  return g.every(x => /^[0-9a-f]{1,4}$/.test(x)) ? g.reduce((n, x) => (n << 16n) + BigInt('0x' + x), 0n) : null
}
const in6 = (a, p, len) => n6(a) != null && n6(p) != null && n6(a) >> BigInt(128 - len) == n6(p) >> BigInt(128 - len),
  eq6 = (a, b) => n6(a) != null && n6(a) == n6(b);

function ifs6(d) {
  const l = d.t == 'pc' || d.t == 'sv' ? [{
    a: d.ip6,
    len: 64,
    p: 0
  }] : isRtr(d) ? Object.entries(d.v6 || {}).map(([p, f]) => ({
    ...f,
    p: /^\d+$/.test(p) ? +p : p
  })) : [];
  return l.filter(f => n6(f.a) != null && up6If(d, f.p))
}
/* interface keys of IPv6: 0, '0.10' (sub-interface), 'v10' (SVI) */
function up6If(d, k) {
  if (typeof k == 'string' && k[0] == 'v') return !d.svi?.[k.slice(1)]?.off;
  const p = parseInt(k);
  return linked(d, p) && !d.down?.[p] && !d.sw?.[p]?.off && !(typeof k == 'string' && (d.sub || []).some(s => s.p == p && s.v == +k.split('.')[1] && s.off))
}
/* peers() of an interface key: [device, interface key] */
function peers6(d, k) {
  const [p, v] = typeof k == 'string' && /^\d/.test(k) ? k.split('.').map(Number) : [k, 1];
  return peers(d, p, v).map(([x, q, t]) => [x, subK(x, q, t)])
}
const peer6 = (d, p, a) => peers6(d, p).find(([x, q]) => ifs6(x).some(f => f.p == q && eq6(f.a, a)));

function nbr6(r) {
  const o = [];
  if (!r.ospf3) return o;
  for (const f of ifs6(r))
    if (f.area != null)
      for (const [x, q] of peers6(r, f.p)) {
        const g = ifs6(x).find(g => g.p == q);
        if (isRtr(x) && x.ospf3 && g && g.area === f.area && in6(g.a, f.a, f.len)) o.push({
          r: x,
          a: g.a,
          p: f.p
        })
      }
  return o
}

function learned6(d) {
  const o = [],
    q = [
      [d, null]
    ],
    seen = new Set([d.id]);
  while (q.length) {
    const [r, first] = q.shift();
    if (first)
      for (const f of ifs6(r))
        if (f.area != null && !ifs6(d).some(h => in6(f.a, h.a, h.len)) && !o.some(x => in6(f.a, x.net, x.len))) o.push({
          net: f.a,
          len: f.len,
          nh: first
        });
    for (const n of nbr6(r))
      if (!seen.has(n.r.id)) {
        seen.add(n.r.id);
        q.push([n.r, first || n.a])
      }
  }
  return o
}

function route6(d, dst, ttl = 16) {
  if (ttl < 1) return null;
  const mine = ifs6(d);
  if (mine.some(f => eq6(f.a, dst))) return d;
  const c = mine.find(f => in6(dst, f.a, f.len));
  if (c) return peer6(d, c.p, dst)?.[0] || null;
  let nh = d.gw6;
  if (d.t == 'rt') {
    if (!d.uni) return null;
    const long = l => l.filter(r => in6(dst, r.net, r.len)).sort((a, b) => b.len - a.len)[0];
    nh = (long(d.r6 || []) || long(learned6(d)))?.nh
  }
  const o = mine.find(f => in6(nh, f.a, f.len)),
    h = o && peer6(d, o.p, nh);
  return h && h[0].t == 'rt' ? route6(h[0], dst, ttl - 1) : null
}
const ping6 = (d, a) => ifs6(d).some(f => {
  SRC6 = f.a;
  BACK = false;
  const t = route6(d, a);
  if (!t || t == d) return !!t;
  SRC6 = a;
  BACK = true;
  try { return !!route6(t, f.a) } finally { BACK = false }
});
/* ipv6 traffic-filter NAME in|out: d.v6f = {key+dir: name}, d.acl6 = {name: [entries]} */
let SRC6;
function allow6(d, k, dir, dst) {
  const R = d.acl6?.[d.v6f?.[k + dir]]?.filter(r => r.rem == null);
  if (!R?.length) return true;
  const r = R.find(r => (r.proto == 'ipv6' || r.proto == 'icmp' && (!r.icmp || r.icmp == (BACK ? 'echo-reply' : 'echo-request'))) && in6(SRC6, r.s.a, r.s.len) && in6(dst, r.t.a, r.t.len));
  return !!r && r.ok
}
/* layer of extra() - priority order: 90-layers.js */
function cmdIpv6(d, c, m, say, next) {
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  if (m.ask) return next(d, c, m, say);
  if (r = c.match(/^ping\s+(?:ipv6\s+)?(\S*:\S*)$/i)) {
    const ok = ping6(d, r[1]);
    for (let i = 0; i < 4; i++) say(ok ? 'Reply from ' + r[1] : 'Request timed out.');
    return true
  }
  if (d.t == 'pc' && /^ipconfig\s+\/renew6/i.test(c)) {
    for (const [x, q] of peers(d, 0)) {
      const f = x.uni && ifs6(x).find(f => f.p == q);
      if (f) {
        d.ip6 = f.a.split('::')[0] + '::' + (d.id + 256).toString(16);
        d.gw6 = f.a;
        say('SLAAC: ' + d.ip6);
        return done()
      }
    }
    say('No router advertisement');
    return true
  }
  if (!isRtr(d) && !(d.t == 'sw' && d.model == '3650')) return next(d, c, m, say);
  if (/^ipv6\s+unicast-routing$/i.test(c) && cfg) {
    d.uni = true;
    return done()
  }
  if ((r = c.match(/^ipv6\s+add\w*\s+(\S+)\/(\d+)$/i)) && m.m == 'i') {
    if (n6(r[1]) == null || +r[2] > 128) {
      say('% Invalid address');
      return true
    }
    snap();
    d.v6 = d.v6 || {};
    d.v6[m.p] = {
      ...d.v6[m.p],
      a: r[1],
      len: +r[2]
    };
    return done()
  }
  if ((r = c.match(/^ipv6\s+ospf\s+\d+\s+area\s+(\d+)$/i)) && m.m == 'i') {
    if (!d.v6?.[m.p]) {
      say('% Configure ipv6 address first');
      return true
    }
    snap();
    d.v6[m.p].area = r[1];
    d.ospf3 = true;
    return done()
  }
  if (/^ipv6\s+router\s+ospf\s+\d+$/i.test(c) && cfg) {
    d.ospf3 = true;
    m.m = 'r';
    return done()
  }
  if ((r = c.match(/^ipv6\s+route\s+(\S+)\/(\d+)\s+(\S+)$/i)) && cfg) {
    if (n6(r[1]) == null || n6(r[3]) == null) {
      say('% Invalid address');
      return true
    }
    snap();
    (d.r6 = d.r6 || []).push({
      net: r[1],
      len: +r[2],
      nh: r[3]
    });
    return done()
  }
  if (/^sh\w*\s+ipv6\s+int/i.test(c)) {
    say(ifs6(d).map(f => pname(d, f.p) + '  ' + f.a + '/' + f.len).join('\n') || '(ריק)');
    return true
  }
  if (/^sh\w*\s+ipv6\s+ro/i.test(c)) {
    say(ifs6(d).map(f => 'C ' + f.a + '/' + f.len + ' ' + pname(d, f.p)).concat((d.r6 || []).map(x => 'S ' + x.net + '/' + x.len + ' via ' + x.nh), learned6(d).map(x => 'O ' + x.net + '/' + x.len + ' via ' + x.nh)).join('\n') || '(ריק)');
    return true
  }
  if (/^sh\w*\s+ipv6\s+ospf\s+nei/i.test(c)) {
    say(nbr6(d).map(n => 'FULL  ' + n.a + '  ' + pname(d, n.p)).join('\n') || '(אין שכנים)');
    return true
  }
  return next(d, c, m, say)
}
