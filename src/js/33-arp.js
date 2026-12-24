/* ===== ARP tables, Cisco-style router ping ===== */
const portN = p => isLo(p) ? 300 + (+p.slice(2)) : typeof p == 'string' ? 200 + (+p.slice(1)) : p,
  macOf = (x, p) => mac(x, portN(p));

function ifLong(d, p) {
  if (typeof p == 'string' && /^\d+\./.test(p)) return ifLong(d, parseInt(p)) + '.' + subNo(d, parseInt(p), p.split('.')[1]);
  return isLo(p) ? 'Loopback' + p.slice(2) : typeof p == 'string' ? 'Vlan' + p.slice(1) : d.t == 'rt' ? pname(d, p).replace(/^g/, 'GigabitEthernet') : 'FastEthernet0/' + (p + 1)
}

function arpChain(d, ip) {
  const sv = SRC,
    oT = TRON;
  let ok = false,
    hops = [];
  try {
    SRC = ips(d)[0]?.ip;
    TRON = [];
    ok = !!route(d, ip);
    hops = TRON || []
  } catch (e) {} finally {
    TRON = oT;
    SRC = sv
  }
  const nodes = [{
    x: d,
    inP: null
  }];
  hops.forEach(([r, q]) => {
    if (nodes.at(-1).x !== r) nodes.push({
      x: r,
      inP: q
    })
  });
  const dd = S.d.find(x => hasIp(x, ip));
  if (ok && dd && dd !== nodes.at(-1).x) nodes.push({
    x: dd,
    inP: null,
    ip
  });
  const links = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const A = nodes[i],
      B = nodes[i + 1],
      fb = ips(B.x).filter(f => B.ip ? f.ip == B.ip : f.p == B.inP);
    for (const fa of ips(A.x)) {
      const f = fb.find(f => same(fa.ip, f.ip, fa.mask));
      if (f) {
        links.push({
          a: A.x,
          ai: fa,
          b: B.x,
          bi: f
        });
        break
      }
    }
  }
  return links
}

function arpAdd(x, ip, m, p) {
  x.arp = x.arp || {};
  if (!x.arp[ip]) x.arp[ip] = {
    mac: m,
    p,
    t: Date.now()
  }
}

function arpFresh(d, ip) {
  const ch = arpChain(d, ip);
  return ch.length > 0 && !(d.arp && d.arp[ch[0].bi.ip])
}

function arpLearn(ch) {
  ch.forEach(l => {
    arpAdd(l.a, l.bi.ip, macOf(l.b, l.bi.p), l.ai.p);
    arpAdd(l.b, l.ai.ip, macOf(l.a, l.ai.p), l.bi.p)
  })
}
let pingMode = null;
const pingAR = ping;
ping = function(d, dst, proto, port) {
  const res = pingAR.apply(this, arguments);
  if (res && typeof dst == 'string' && dst && !dup(d)) {
    try {
      const ch = arpChain(d, dst);
      if (ch.length) {
        const fresh = !(d.arp && d.arp[ch[0].bi.ip]);
        arpLearn(ch);
        if (fresh && (!proto || proto == 'icmp') && pingMode && pingMode.id == d.id && pingMode.first) {
          pingMode.first = false;
          return false
        }
      }
    } catch (e) {}
  }
  return res
};

function arpRows(d) {
  const now = Date.now(),
    own = ips(d).filter(f => !isLo(f.p)).map(f => ({
      ip: f.ip,
      m: macOf(d, f.p),
      age: '-',
      p: f.p
    })),
    lrn = Object.entries(d.arp || {}).filter(([ip]) => S.d.some(x => x !== d && hasIp(x, ip))).map(([ip, e]) => ({
      ip,
      m: e.mac,
      age: String(Math.floor((now - e.t) / 60000)),
      p: e.p
    }));
  return {
    own,
    lrn
  }
}

function showArp(d) {
  const {
    own,
    lrn
  } = arpRows(d), o = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
  own.concat(lrn).forEach(r => o.push('Internet  ' + r.ip.padEnd(17) + r.age.padStart(9) + '  ' + r.m + '  ARPA   ' + ifLong(d, r.p)));
  return o.join('\n')
}
CMDS.push(['show', 'ip', 'arp'], ['show', 'arp'], ['clear', 'arp-cache'], ['clear', 'ip', 'arp'], ['ping', '*'], ['ping', 'ip', '*'], ['arp', '*']);
/* layer of extra() - priority order: 90-layers.js */
function cmdArp(d, c, m, say, next) {
  if ((d.t == 'rt' || d.l3) && !m.ask) {
    if (/^sh\w*\s+(ip\s+)?arp$/i.test(c)) {
      say(showArp(d));
      return true
    }
    if (/^clear\s+(arp-cache|ip\s+arp)/i.test(c) && m.m == '#') {
      d.arp = {};
      save();
      return true
    }
  }
  return next(d, c, m, say)
}
let xpO = {};

function ciscoPing(d, c, r) {
  const pr = promptText(d),
    say = s => out(d, s + '\n');
  if (!xpO.noEcho) say(pr + ' ' + c);
  if (/:/.test(r[1]) && n6(r[1]) != null) {
    /* IPv6 ping on a router, IOS format */
    const n = r[2] ? Math.min(1000, Math.max(1, +r[2])) : 5, ok = ping6(d, r[1]);
    say('Type escape sequence to abort.');
    say('Sending ' + n + ', 100-byte ICMP Echos to ' + r[1].toUpperCase() + ', timeout is 2 seconds:');
    say((ok ? '!' : '.').repeat(n));
    say('Success rate is ' + (ok ? 100 : 0) + ' percent (' + (ok ? n : 0) + '/' + n + ')' + (ok ? ', round-trip min/avg/max = 0/1/4 ms' : ''));
    prompt_();
    return
  }
  const ip = resolve(d, r[1]),
    n = r[2] ? Math.min(1000, Math.max(1, +r[2])) : 5;
  if (!ip || num(ip) == null) {
    say('% Unrecognized host or address, or protocol not running.');
    prompt_();
    return
  }
  say('Type escape sequence to abort.');
  say('Sending ' + n + ', ' + (xpO.size || 100) + '-byte ICMP Echos to ' + ip + ', timeout is ' + (xpO.to || 2) + ' seconds:');
  if (xpO.src) say('Packet sent with a source address of ' + xpO.src);
  const own = ips(d).some(f => f.ip == ip);
  let fresh = false;
  try {
    fresh = !own && arpFresh(d, ip)
  } catch (e) {}
  const ok = xpO.src ? pingFrom(d, ip, xpO.src) : ping(d, ip), lossy = ok && dupLossy(d, ip);
  let line = '',
    okc = 0;
  if (ok) {
    for (let i = 0; i < n; i++) {
      const bad = fresh && i == 0 || lossy && i % 5 == 2;
      line += bad ? '.' : '!';
      if (!bad) okc++
    }
  } else {
    const f = failMsg(d, ip),
      u = /unreachable/.test(f);
    for (let i = 0; i < n; i++) line += u && i % 2 == 0 ? 'U' : '.'
  }
  say(line);
  const pct = Math.round(okc * 100 / n);
  let h = 0;
  try {
    h = arpChain(d, ip).length
  } catch (e) {}
  say('Success rate is ' + pct + ' percent (' + okc + '/' + n + ')' + (okc ? ', round-trip min/avg/max = ' + (1 + h) + '/' + (2 + h) + '/' + (4 + h) + ' ms' : ''));
  prompt_()
}
/* layer of run() - priority order: 90-layers.js */
function runArp(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    c = line.trim();
  if ((d.t == 'pc' || d.t == 'sv') && !m.ask) {
    if (/^ping\b/i.test(c)) {
      pingMode = {
        id: d.id,
        first: true
      };
      try {
        return next(d, line)
      } finally {
        pingMode = null
      }
    }
    if (/^arp(\s+.*)?$/i.test(c)) {
      const say = s => out(d, s + '\n');
      say(promptText(d) + ' ' + c);
      if (/^arp\s+-a$/i.test(c)) {
        const e = Object.entries(d.arp || {}).filter(([ip]) => S.d.some(x => x !== d && hasIp(x, ip)));
        say(e.length ? '  Internet Address      Physical Address      Type\n' + e.map(([ip, v]) => '  ' + ip.padEnd(22) + v.mac.padEnd(22) + 'dynamic').join('\n') : 'No ARP Entries Found')
      } else if (/^arp\s+-d(\s+\S+)?$/i.test(c)) {
        d.arp = {};
        save()
      } else say('Usage: arp -a | arp -d');
      prompt_();
      return
    }
  }
  if ((d.t == 'rt' || d.l3) && !m.ask && (m.m == '>' || m.m == '#')) {
    const r = c.match(/^pi(?:n|ng)?\s+(?:ip\s+)?(\S+)(?:\s+repeat\s+(\d+))?$/i);
    if (r && !/\?$/.test(c)) {
      ciscoPing(d, c, r);
      return
    }
  }
  return next(d, line)
}
