/* ===== persistent NAT table, description/duplex/speed, extended ping ===== */
function pingFrom(d, dst, srcIp) {
  NAT = [];
  SRC = srcIp;
  DST = dst;
  PROTO = 'icmp';
  PORT = undefined;
  BACK = false;
  const t = route(d, dst);
  if (!t) return false;
  if (ips(d).some(f => f.ip == dst)) return true;
  const from = SRC,
    to = DST;
  SRC = to;
  DST = from;
  PORT = undefined;
  BACK = true;
  try { return !!route(t, from) } finally { BACK = false }
}
const pingNT = ping;
ping = function(d, dst, proto, port) {
  const res = pingNT.apply(this, arguments);
  try {
    if (NAT.length && typeof dst == 'string') {
      const pr = proto || 'icmp',
        now = Date.now();
      NAT.forEach(e => {
        const r = dev(e.r);
        if (!r) return;
        r.ntab = (r.ntab || []).filter(x => x.simple || now - x.t < 60000);
        if (e.pool && !r.dyn?.ov && !r.ntab.some(x => x.simple && x.local == e.local)) r.ntab.push({
          simple: 1,
          local: e.local,
          global: e.global
        });
        let x = r.ntab.find(x => !x.simple && x.local == e.local && x.global == e.global && x.dst == dst && x.proto == pr);
        if (x) x.t = now;
        else {
          r.nid = (r.nid || 0) + 1;
          r.ntab.push({
            local: e.local,
            global: e.global,
            dst,
            proto: pr,
            id: pr == 'icmp' ? r.nid : (port || 1024 + r.nid),
            t: now
          })
        }
      })
    }
  } catch (e) {}
  return res
};

function natRows(d) {
  const now = Date.now(),
    L = [],
    tab = (d.ntab || []).filter(x => x.simple || now - x.t < 60000);
  tab.filter(x => !x.simple).forEach(x => {
    const i = x.id;
    L.push([x.proto, x.global + ':' + i, x.local + ':' + i, x.dst + ':' + i, x.dst + ':' + i])
  });
  (d.pf || []).forEach(w => L.push([w.proto, pfG(d, w) + ':' + w.gp, w.local + ':' + w.lp, '---', '---']));
  statics(d).forEach(s => L.push(['---', s.global, s.local, '---', '---']));
  tab.filter(x => x.simple).forEach(x => L.push(['---', x.global, x.local, '---', '---']));
  return L
}

function showNat(d) {
  const R = natRows(d);
  if (!R.length) return '';
  return ['Pro  Inside global      Inside local       Outside local      Outside global', ...R.map(r => r[0].padEnd(5) + r[1].padEnd(19) + r[2].padEnd(19) + r[3].padEnd(19) + r[4])].join('\n')
}

function showNatStat(d) {
  const R = natRows(d),
    tot = R.length,
    dyn = R.filter(r => r[0] != '---').length,
    ins = Object.keys(d.nat || {}).filter(p => d.nat[p] == 'inside').map(p => pname(d, +p)),
    outs = Object.keys(d.nat || {}).filter(p => d.nat[p] == 'outside').map(p => pname(d, +p));
  return ['Total active translations: ' + tot + ' (' + statics(d).length + ' static, ' + (tot - statics(d).length) + ' dynamic; ' + dyn + ' extended)', 'Outside interfaces:', outs.length ? '  ' + outs.join(', ') : '', 'Inside interfaces:', ins.length ? '  ' + ins.join(', ') : '', 'Hits: ' + (d.nhit || 0) + '  Misses: 0', 'Expired translations: 0', 'Dynamic mappings:'].join('\n')
}
const shP = (d, p) => pname(d, p).replace(/^f/, 'Fa').replace(/^g/, 'Gi'),
  ifWords = d => d.t == 'rt' ? 'g' : 'f';

function descRows(d) {
  return [...Array(ports(d)).keys()].map(p => {
    const st = status(d, p),
      up = st == 'connected' || st == 'up';
    return shP(d, p).padEnd(14) + (up ? 'up' : st == 'notconnect' ? 'down' : st.includes('admin') || st == 'disabled' ? 'admin down' : 'down').padEnd(16) + (up ? 'up' : 'down').padEnd(9) + (d.desc?.[p] || '')
  })
}

function statusRows(d) {
  const o = ['Port      Name               Status       Vlan       Duplex  Speed Type'];
  [...Array(ports(d)).keys()].forEach(p => {
    const st = status(d, p),
      up = st == 'connected' || st == 'up',
      gi = /^g/.test(pname(d, p)),
      sp = d.spd?.[p] ?? 'auto',
      du = d.dup?.[p] ?? 'auto',
      vl = d.t == 'sw' && !d.sw?.[p]?.routed ? (d.sw?.[p]?.mode == 'trunk' ? 'trunk' : String(d.sw?.[p]?.vlan || 1)) : 'routed';
    const duT = du != 'auto' ? du : up ? 'a-full' : 'auto',
      spT = sp != 'auto' ? String(sp) : up ? 'a-' + (gi ? 1000 : 100) : 'auto';
    o.push(shP(d, p).padEnd(10) + (d.desc?.[p] || '').slice(0, 18).padEnd(19) + (st == 'administratively down' ? 'disabled' : st).padEnd(13) + vl.padEnd(11) + duT.padEnd(8) + spT.padEnd(6) + (gi ? '10/100/1000BaseTX' : '10/100BaseTX'))
  });
  return o.join('\n')
}
CMDS.push(['no', 'ip', 'nat', 'inside', 'source', 'static', '*', '*'], ['no', 'ip', 'nat', 'inside', 'source', 'list', '*', 'interface', '*', 'overload'], ['no', 'ip', 'nat', 'inside', 'source', 'list', '*', 'pool', '*'], ['no', 'ip', 'nat', 'inside', 'source', 'list', '*', 'pool', '*', 'overload'], ['description', '*'], ['no', 'description'], ['duplex', '*'], ['no', 'duplex'], ['speed', '*'], ['no', 'speed'], ['show', 'interfaces', 'description'], ['show', 'interfaces', 'status'], ['show', 'ip', 'nat', 'statistics']);
for (let i = NOOP.length - 1; i >= 0; i--)
  if (/^(description|duplex|speed)\b/.test(NOOP[i].join(' '))) NOOP.splice(i, 1);
/* layer of extra() - priority order: 90-layers.js */
function cmdNatTableExtPing(d, c, m, say, next) {
  if ((d.t == 'rt' || d.t == 'sw') && !m.ask) {
    let r;
    if (/^sh\w*\s+ip\s+nat\s+tr\w*$/i.test(c) && d.t == 'rt') {
      say(showNat(d) || '');
      return true
    }
    if (d.t == 'rt' && m.m == 'c' && (r = c.match(/^no\s+ip\s+nat\s+inside\s+source\s+(static|list)\s+(.+)$/i))) {
      snap();
      const w = r[2].trim().split(/\s+/);
      if (r[1].toLowerCase() == 'static') d.statics = (d.statics || []).filter(x => !(x.local == w[0] && x.global == w[1]));
      else {
        if (d.pat && d.pat.list == w[0]) delete d.pat;
        if (d.dyn && d.dyn.list == w[0]) delete d.dyn
      }
      d.ntab = [];
      save();
      draw();
      return true
    }
    if (/^sh\w*\s+ip\s+nat\s+stat\w*$/i.test(c) && d.t == 'rt') {
      say(showNatStat(d));
      return true
    }
    if (/^sh\w*\s+int\w*\s+desc\w*$/i.test(c)) {
      say('Interface     Status         Protocol Description\n' + descRows(d).join('\n'));
      return true
    }
    if (/^sh\w*\s+int\w*\s+status$/i.test(c)) {
      say(statusRows(d));
      return true
    }
    if (m.m == 'i' && !m.svi) {
      const list = m.range || [m.p],
        ok = () => {
          save();
          draw();
          return true
        };
      if ((r = c.match(/^description\s+(.+)$/i))) {
        if (m.s) return true;
        snap();
        d.desc = d.desc || {};
        list.forEach(p => d.desc[p] = r[1].slice(0, 200));
        return ok()
      }
      if (/^no\s+description/i.test(c)) {
        snap();
        list.forEach(p => {
          if (d.desc) delete d.desc[p]
        });
        return ok()
      }
      if ((r = c.match(/^duplex\s+(auto|full|half)$/i))) {
        if (m.s) return true;
        snap();
        d.dup = d.dup || {};
        list.forEach(p => d.dup[p] = r[1].toLowerCase());
        return ok()
      }
      if (/^duplex\b/i.test(c)) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      if (/^no\s+duplex/i.test(c)) {
        snap();
        list.forEach(p => {
          if (d.dup) delete d.dup[p]
        });
        return ok()
      }
      if ((r = c.match(/^speed\s+(auto|10|100|1000)$/i))) {
        if (m.s) return true;
        if (d.t == 'sw' && r[1] == '1000' && list.some(p => !/^g/.test(pname(d, p)))) {
          say('% Invalid input detected at \'^\' marker.');
          return true
        }
        snap();
        d.spd = d.spd || {};
        list.forEach(p => d.spd[p] = /^\d/.test(r[1]) ? +r[1] : 'auto');
        return ok()
      }
      if (/^speed\b/i.test(c)) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      if (/^no\s+speed/i.test(c)) {
        snap();
        list.forEach(p => {
          if (d.spd) delete d.spd[p]
        });
        return ok()
      }
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgNatTableExtPing(d, next) {
  let t = next(d);
  if (d.t != 'rt' && d.t != 'sw') return t;
  const L = t.split('\n'),
    out = [];
  let cur = null;
  const nameOf = {};
  for (let q = 0; q < ports(d); q++) nameOf['interface ' + pname(d, q)] = q;
  const lines = q => [d.desc?.[q] && ' description ' + d.desc[q], d.dup?.[q] && ' duplex ' + d.dup[q], d.spd?.[q] != null && ' speed ' + d.spd[q]].filter(Boolean),
    seen = new Set();
  L.forEach(l => {
    out.push(l);
    if (nameOf[l] != null) {
      const q = nameOf[l];
      seen.add(q);
      out.push(...lines(q))
    }
  });
  const miss = [];
  for (let q = 0; q < ports(d); q++)
    if (!seen.has(q)) {
      const x = lines(q);
      if (x.length) miss.push('interface ' + pname(d, q), ...x)
    }
  if (miss.length) {
    let at = out.length,
      li = -1;
    out.forEach((l, i) => {
      if (/^interface /.test(l)) li = i
    });
    if (li >= 0) {
      at = li + 1;
      while (at < out.length && /^ /.test(out[at])) at++
    } else {
      at = out.findIndex(l => /^hostname /.test(l)) + 1 || 0
    }
    out.splice(at, 0, ...miss)
  }
  return out.join('\n')
}
/* extended ping */
/* layer of promptText() - priority order: 90-layers.js */
function promptNatTableExtPing(d, next) {
  const m = modes[d.id];
  if (m && m.xp) return m.xp.q;
  return next(d)
}
const XP = [{
    k: 'proto',
    q: 'Protocol [ip]: ',
    df: 'ip'
  }, {
    k: 'ip',
    q: 'Target IP address: ',
    df: ''
  }, {
    k: 'n',
    q: 'Repeat count [5]: ',
    df: '5'
  }, {
    k: 'size',
    q: 'Datagram size [100]: ',
    df: '100'
  }, {
    k: 'to',
    q: 'Timeout in seconds [2]: ',
    df: '2'
  }, {
    k: 'ext',
    q: 'Extended commands [n]: ',
    df: 'n'
  }],
  XE = [{
    k: 'src',
    q: 'Source address or interface: ',
    df: ''
  }, {
    k: 'tos',
    q: 'Type of service [0]: ',
    df: '0'
  }, {
    k: 'dfb',
    q: 'Set DF bit in IP header? [no]: ',
    df: 'no'
  }, {
    k: 'val',
    q: 'Validate reply data? [no]: ',
    df: 'no'
  }, {
    k: 'pat',
    q: 'Data pattern [0xABCD]: ',
    df: '0xABCD'
  }, {
    k: 'opt',
    q: 'Loose, Strict, Record, Timestamp, Verbose[none]: ',
    df: ''
  }, {
    k: 'sw',
    q: 'Sweep range of sizes [n]: ',
    df: 'n'
  }];

function xpAsk(d, m) {
  const st = m.xp,
    step = st.steps[st.i];
  st.q = step.q;
  prompt_()
}

function xpFinish(d, m) {
  const v = m.xp.v,
    say = s => out(d, s + '\n');
  delete m.xp;
  let src = null;
  if (v.src) {
    const f = ips(d).find(f => f.ip == v.src || pname(d, f.p).toLowerCase() == v.src.toLowerCase().replace(/^gigabitethernet/, 'g').replace(/^gi/, 'g'));
    if (!f) {
      say('% Invalid source');
      prompt_();
      return
    }
    src = f.ip
  }
  xpO = {
    noEcho: 1,
    size: +v.size || 100,
    to: +v.to || 2,
    src
  };
  try {
    ciscoPing(d, '', [null, v.ip, v.n])
  } finally {
    xpO = {}
  }
}
/* layer of run() - priority order: 90-layers.js */
function runNatTableExtPing(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    c = line.trim();
  if ((d.t == 'rt' || d.l3) && m.xp) {
    const st = m.xp,
      step = st.steps[st.i],
      ans = c || step.df;
    out(d, step.q + c + '\n');
    if (step.k == 'proto' && !/^ip$/i.test(ans)) {
      out(d, '% Unrecognized protocol\n');
      delete m.xp;
      prompt_();
      return
    }
    if (step.k == 'ip') {
      const ip = resolve(d, ans);
      if (!ans || !ip || num(ip) == null) {
        out(d, '% Bad IP address\n');
        delete m.xp;
        prompt_();
        return
      }
      st.v.ip = ip
    } else if (['n', 'size', 'to'].includes(step.k)) {
      const n = +ans;
      if (!/^\d+$/.test(ans) || n < 1 || n > (step.k == 'n' ? 2147483647 : step.k == 'size' ? 18024 : 3600)) {
        out(d, '% Invalid input detected at \'^\' marker.\n');
        delete m.xp;
        prompt_();
        return
      }
      st.v[step.k] = ans
    } else st.v[step.k] = ans;
    if (step.k == 'ext') {
      if (/^y/i.test(ans)) st.steps = st.steps.concat(XE)
    }
    st.i++;
    if (st.i >= st.steps.length) {
      xpFinish(d, m);
      return
    }
    xpAsk(d, m);
    return
  }
  if ((d.t == 'rt' || d.l3) && !m.ask && (m.m == '>' || m.m == '#') && /^pi(?:n|ng)?$/i.test(c)) {
    out(d, promptText(d) + ' ' + c + '\n');
    m.xp = {
      i: 0,
      v: {},
      steps: XP.slice(),
      q: XP[0].q
    };
    prompt_();
    return
  }
  return next(d, line)
}
