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
const test = (rules, ext) => {
  const r = rules.find(r => r.s ? (r.proto == 'ip' || r.proto == PROTO) && hit(r.s, SRC) && hit(r.t, DST) && (r.port == null || r.port == PORT) : hit(r, SRC));
  return !!r && r.ok
};
allow = function(d, p, dir) {
  const rules = d.acl?.[d.acg?.[p + dir]];
  return !rules?.length || test(rules)
};

function hop(d, inP, out) {
  if (d.nat?.[inP] == 'inside' && d.nat?.[out] == 'outside') {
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
  return allow(d, out, 'out')
}
ping = function(d, dst, proto = 'icmp', port) {
  const src = ips(d);
  if (!src.length) return false;
  NAT = [];
  SRC = src[0].ip;
  DST = dst;
  PROTO = proto;
  PORT = port;
  const t = route(d, dst);
  if (!t) return false;
  if (src.some(f => f.ip == dst)) return true;
  const from = SRC,
    to = DST;
  return (from != src[0].ip ? [from] : src.map(f => f.ip)).some(back => {
    SRC = to;
    DST = back;
    PORT = undefined;
    return !!route(t, back)
  })
};
WORDS.push('nat', 'inside', 'outside', 'source', 'static', 'list', 'overload', 'translations', 'icmp', 'tcp', 'udp', 'host', 'any');
/* layer of config() - priority order: 90-layers.js */
function cfgAclNat(d, next) {
  const o = [next(d)];
  for (const p in d.nat || {}) o.push('interface ' + pname(d, +p), ' ip nat ' + d.nat[p]);
  (d.statics || []).forEach(s => o.push('ip nat inside source static ' + s.local + ' ' + s.global));
  if (d.pat) o.push('ip nat inside source list ' + d.pat.list + ' interface ' + pname(d, d.pat.port) + ' overload');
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
