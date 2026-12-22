/* step 2: extended ACL and NAT */
let NAT = [],
  DST, PROTO, PORT;

function statics(d) {
  return (d.statics || []).map(s => ({
    ...s,
    r: d.id
  }))
}
const hit = (e, ip) => ((num(ip) | e.w) >>> 0) == ((num(e.ip) | e.w) >>> 0);
/* the packet being checked: SRC, DST, PROTO, PORT (destination port). BACK = this is the answer (source port BPORT, echo-reply, established).
   While CNT is on, matches are counted for "show access-lists" (HITS: ACL line -> count) */
let BACK = false, BPORT, CNT = false;
const HITS = new WeakMap(), EPH = 50000;
const portOk = (o, n) => !o || n != null && (o.op == 'eq' ? o.a.includes(n) : o.op == 'neq' ? !o.a.includes(n) : o.op == 'gt' ? n > o.a[0] : o.op == 'lt' ? n < o.a[0] : n >= o.a[0] && n <= o.a[1]);
function aceHit(r) {
  if (r.rem != null) return false;
  if (!r.s) return hit(r, SRC);
  if (r.proto != 'ip' && r.proto != PROTO || r.never || !hit(r.s, SRC) || !hit(r.t, DST)) return false;
  if (r.icmp) return r.icmp == (BACK ? 'echo-reply' : 'echo');
  return portOk(r.sp, BACK ? BPORT : EPH) && portOk(r.dp || (r.port != null ? { op: 'eq', a: [r.port] } : null), BACK ? EPH : PORT) && (!r.est || BACK)
}
const test = rules => {
  const r = rules.find(aceHit);
  if (r && CNT) HITS.set(r, (HITS.get(r) || 0) + 1);
  return !!r && r.ok
};
const natOf = (d, p, v) => d.nat?.[subK(d, p, v)] ?? d.nat?.[p];
/* static NAT of one port (ip nat inside source static tcp A 80 B 8080) */
const pfG = (d, w) => w.gif != null ? d.if[w.gif]?.ip : w.global;
const pfIn = (d, dst) => PORT != null && (d.pf || []).find(w => w.proto == PROTO && pfG(d, w) == dst && w.gp == PORT);
allow = function(d, p, dir, v) {
  const rules = d.acl?.[d.acg?.[subK(d, p, v) + dir] ?? d.acg?.[p + dir]];
  return !rules?.some(r => r.rem == null) || test(rules)
};

function hop(d, inP, out, inV, outV) {
  if (natOf(d, inP, inV) == 'inside' && natOf(d, out, outV) == 'outside') {
    const w = BACK && (d.pf || []).find(w => w.proto == PROTO && w.local == SRC && w.lp == BPORT);
    if (w) { SRC = pfG(d, w); BPORT = w.gp; return allow(d, out, 'out', outV) }
    const s = statics(d).find(s => s.local == SRC);
    if (s) SRC = s.global;
    else if (d.pat && d.acl?.[d.pat.list] && test(d.acl[d.pat.list])) {
      const g = d.if[d.pat.port]?.ip;
      if (g) {
        NAT.push({
          r: d.id,
          local: SRC,
          global: g
        });
        SRC = g
      }
    } else if (d.dyn && d.acl?.[d.dyn.list] && test(d.acl[d.dyn.list])) {
      const g = dynGlobal(d, SRC);
      if (!g) return false;
      SRC = g
    }
  }
  return allow(d, out, 'out', outV)
}
ping = function(d, dst, proto = 'icmp', port) {
  const src = ips(d);
  if (!src.length) return false;
  NAT = [];
  SRC = src[0].ip;
  DST = dst;
  PROTO = proto;
  PORT = port;
  BACK = false;
  CNT = true;
  try {
  const t = route(d, dst);
  if (!t) return false;
  BPORT = PORT;
  if (src.some(f => f.ip == dst)) return true;
  const from = SRC,
    to = DST;
  return (from != src[0].ip ? [from] : src.map(f => f.ip)).some(back => {
    SRC = to;
    DST = back;
    PORT = undefined;
    BACK = true;
    return !!route(t, back)
  })
  } finally { BACK = CNT = false }
};
WORDS.push('nat', 'inside', 'outside', 'source', 'static', 'list', 'overload', 'translations', 'icmp', 'tcp', 'udp', 'host', 'any');
/* layer of config() - priority order: 90-layers.js */
function cfgAclNat(d, next) {
  const o = [next(d)];
  for (const p in d.nat || {}) o.push('interface ' + keyNm(d, p), ' ip nat ' + d.nat[p]);
  (d.statics || []).forEach(s => o.push('ip nat inside source static ' + s.local + ' ' + s.global));
  if (d.pat) o.push('ip nat inside source list ' + (aclNm(d)[d.pat.list] || d.pat.list) + ' interface ' + pname(d, d.pat.port) + ' overload');
  return o.join('\n')
}
const addr = a => {
  const x = a.shift();
  if (x == 'any') return {
    ip: '0.0.0.0',
    w: 4294967295
  };
  const e = x == 'host' ? {
    ip: a.shift(),
    w: 0
  } : {
    ip: x,
    w: num(a.shift())
  };
  return num(e.ip) == null || e.w == null ? null : e
};
/* layer of extra() - priority order: 90-layers.js */
function cmdAclNat(d, c, m, say, next) {
  if (d.t != 'rt') return next(d, c, m, say);
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  if ((r = c.match(/^access-list\s+(1\d\d)\s+(permit|deny)\s+(ip|icmp|tcp|udp)\s+(.+)$/i)) && cfg) {
    const a = r[4].trim().split(/\s+/),
      s = addr(a),
      t = s && addr(a);
    if (!t || a.length && (a[0] != 'eq' || !+a[1])) {
      say('% Invalid input');
      return true
    }
    snap();
    d.acl = d.acl || {};
    (d.acl[r[1]] = d.acl[r[1]] || []).push({
      ok: r[2].toLowerCase() == 'permit',
      proto: r[3].toLowerCase(),
      s,
      t,
      port: a.length ? +a[1] : null,
      text: r[3] + ' ' + r[4]
    });
    return done()
  }
  if ((r = c.match(/^no\s+access-list\s+(\d+)$/i)) && cfg) {
    snap();
    delete d.acl?.[r[1]];
    return done()
  }
  if ((r = c.match(/^ip\s+nat\s+(inside|outside)$/i)) && m.m == 'i') {
    snap();
    d.nat = d.nat || {};
    d.nat[m.p] = r[1].toLowerCase();
    return done()
  }
  if ((r = c.match(/^ip\s+nat\s+inside\s+source\s+static\s+(\S+)\s+(\S+)$/i)) && cfg) {
    if (num(r[1]) == null || num(r[2]) == null) {
      say('% Invalid address');
      return true
    }
    snap();
    d.statics = (d.statics || []).filter(s => s.local != r[1]);
    d.statics.push({
      local: r[1],
      global: r[2]
    });
    return done()
  }
  if ((r = c.match(/^ip\s+nat\s+inside\s+source\s+list\s+(\d+)\s+int\w*\s+g\D*(?:0\/)+(\d)(\s+overload)?$/i)) && cfg) {
    if (!r[3]) {
      say('% Only overload (PAT) is supported with interface');
      return true
    }
    snap();
    d.pat = {
      list: r[1],
      port: +r[2]
    };
    return done()
  }
  if (/^sh\w*\s+ip\s+nat\s+tr/i.test(c)) {
    say(statics(d).concat(NAT.filter(e => e.r == d.id)).map(e => e.local + '  ->  ' + e.global).join('\n') || '(ריק)');
    return true
  }
  if (/^(help|\?)$/.test(c)) say('access-list 100 permit|deny ip|icmp|tcp|udp SRC DST [eq N], ip nat inside|outside,\nip nat inside source static LOCAL GLOBAL, ... list 1 interface g0/1 overload, sh ip nat translations');
  return next(d, c, m, say)
}
