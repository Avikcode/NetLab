/* ===== remote sessions (telnet/ssh), errdisable recovery ===== */
const mgmtIps = x => ips(x).map(f => f.ip).concat(Object.values(x.svi || {}).map(v => v && v.ip).filter(Boolean));
const findTarget = ip => S.d.find(x => (x.t == 'rt' || x.t == 'sw') && mgmtIps(x).includes(ip));
const reachTcp = (d, ip, port) => {
  if (ips(d).some(f => f.ip == ip)) return true;
  if (ips(d).length) return ping(d, ip, 'tcp', port);
  const sv = Object.values(d.svi || {}).find(v => v && v.ip);
  if (sv && d.gw !== undefined) {
    try {
      return pingFrom(d, ip, sv.ip)
    } catch (e) {
      return false
    }
  }
  return false
};
/* layer of promptText() - priority order: 90-layers.js */
function promptRemoteSessions(d, next) {
  const m = modes[d.id];
  if (m && m.rs) return m.rs.step == 'user' ? 'Username:' : 'Password:';
  if (m && m.rem) {
    const t = dev(m.rem.t),
      sv = modes[t.id];
    modes[t.id] = m.rem.mode;
    try {
      return next(t)
    } finally {
      modes[t.id] = sv
    }
  }
  return next(d)
}

function remStart(d, m, t, kind, ip) {
  m.rem = {
    t: t.id,
    kind,
    ip,
    mode: {
      m: '>',
      p: 0
    }
  };
  delete m.rs;
  out(d, (kind == 'telnet' ? '' : '') + '\n');
  prompt_()
}
/* layer of run() - priority order: 90-layers.js */
function runRemoteSessions(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    c = line.trim(),
    say = s => out(d, s + '\n');
  if (m.rs) {
    const st = m.rs,
      t = dev(st.t),
      V = t.lines?.['vty 0 4'] || t.lines?.['vty 0 15'] || {};
    say((st.step == 'user' ? 'Username: ' : 'Password: ') + (st.step == 'user' ? c : '****'));
    if (st.kind == 'ssh') {
      if (c == t.user?.pass && true) {
        delete m.rs;
        m.rem = {
          t: t.id,
          kind: 'ssh',
          ip: st.ip,
          mode: {
            m: loginMode(t, V, t.user?.name),
            p: 0
          }
        };
        say('');
        prompt_()
      } else {
        st.tries = (st.tries || 0) + 1;
        say('% Authentication failed');
        if (st.tries >= 3) {
          delete m.rs;
          say('[Connection to ' + st.ip + ' closed]')
        }
        prompt_()
      }
      return
    }
    if (st.step == 'user') {
      if (c == t.user?.name) {
        st.step = 'pass';
        st.u = c
      } else {
        st.step = 'pass';
        st.u = null
      }
      prompt_();
      return
    }
    const good = V.login == 'local' ? (st.u != null && c == t.user?.pass) : c == V.password;
    if (good) {
      delete m.rs;
      m.rem = {
        t: t.id,
        kind: 'telnet',
        ip: st.ip,
        mode: {
          m: loginMode(t, V, V.login == 'local' ? st.u : null),
          p: 0
        }
      };
      prompt_();
      return
    }
    st.tries = (st.tries || 0) + 1;
    say('% Login invalid');
    if (st.tries >= 3) {
      delete m.rs;
      say('% Bad passwords\n[Connection to ' + st.ip + ' closed by foreign host]')
    } else st.step = V.login == 'local' ? 'user' : 'pass';
    prompt_();
    return
  }
  if (m.rem && !m.ask && !m.xp) {
    const t = dev(m.rem.t);
    if (!t) {
      delete m.rem;
      return next(d, line)
    }
    const rm = m.rem.mode;
    if (/^(exit|logout|quit)$/i.test(c) && (rm.m == '>' || rm.m == '#') && !rm.ask) {
      say(promptText(d) + ' ' + c);
      const ip = m.rem.ip;
      delete m.rem;
      say('[Connection to ' + ip + ' closed by foreign host]');
      prompt_();
      return
    }
    const sv = modes[t.id];
    modes[t.id] = rm;
    let r;
    try {
      r = runCap(t, c)
    } finally {
      modes[t.id] = rm;
      modes[t.id] = sv
    }
    out(d, r.echo + '\n' + r.body.map(l => l + '\n').join(''));
    prompt_();
    return
  }
  if (!m.ask && !m.xp && (m.m == '>' || m.m == '#' || d.t == 'pc' || d.t == 'sv')) {
    let r;
    if ((r = c.match(/^(?:ssh\s+-l\s+(\S+)\s+(\S+)|ssh\s+(\S+)@(\S+))$/i))) {
      say(promptText(d) + ' ' + c);
      const user = r[1] || r[3],
        ip = r[2] || r[4];
      if (num(ip) == null) {
        say('% Unknown command or computer name, or unable to find computer address');
        prompt_();
        return
      }
      const t = findTarget(ip),
        v = t?.lines?.['vty 0 4'] || t?.lines?.['vty 0 15'];
      if (!t || !reachTcp(d, ip, 22)) {
        say('% Connection timed out; remote host not responding');
        prompt_();
        return
      }
      if (!vtyAllowed(t, d)) {
        say('% Connection refused by remote host');
        prompt_();
        return
      }
      if (!t.domain || !t.rsa || !t.user || t.user.name != user || v?.login != 'local' || !/ssh|all/.test(v.transport || '')) {
        say('% Connection refused by remote host');
        prompt_();
        return
      }
      m.rs = {
        step: 'pass',
        kind: 'ssh',
        t: t.id,
        ip
      };
      prompt_();
      return
    }
    if ((r = c.match(/^(?:telnet\s+(\S+))$/i)) && d.t != 'sv' || (r = c.match(/^telnet\s+(\S+)$/i))) {
      say(promptText(d) + ' ' + c);
      const ip = r[1];
      if (num(ip) == null) {
        say('% Unknown command or computer name, or unable to find computer address');
        prompt_();
        return
      }
      const t = findTarget(ip),
        v = t?.lines?.['vty 0 4'] || t?.lines?.['vty 0 15'];
      say('Trying ' + ip + ' ... ');
      if (!t || !reachTcp(d, ip, 23)) {
        say('% Destination unreachable; gateway or host down');
        prompt_();
        return
      }
      if (!vtyAllowed(t, d)) {
        say('% Connection refused by remote host');
        prompt_();
        return
      }
      if (v?.transport && !/telnet|all/.test(v.transport)) {
        say('% Connection refused by remote host');
        prompt_();
        return
      }
      if (!v || (!v.login) || (v.login == 'line' && !v.password)) {
        say('Open\n\n% Password required, but none set\n\n[Connection to ' + ip + ' closed by foreign host]');
        prompt_();
        return
      }
      say('Open\n');
      m.rs = {
        step: v.login == 'local' ? 'user' : 'pass',
        kind: 'telnet',
        t: t.id,
        ip
      };
      prompt_();
      return
    }
  }
  return next(d, line)
}
CMDS.push(['telnet', '*'], ['ssh', '-l', '*', '*'], ['ssh', '*'], ['errdisable', 'recovery', 'cause', '*'], ['no', 'errdisable', 'recovery', 'cause', '*'], ['errdisable', 'recovery', 'interval', '*'], ['show', 'errdisable', 'recovery'], ['show', 'errdisable', 'detection']);
/* errdisable recovery */
const ERRC = ['arp-inspection', 'bpduguard', 'channel-misconfig (STP)', 'dhcp-rate-limit', 'dtp-flap', 'gbic-invalid', 'inline-power', 'l2ptguard', 'link-flap', 'mac-limit', 'link-monitor-failure', 'loopback', 'oam-remote-failure', 'pagp-flap', 'port-mode-failure', 'pppoe-ia-rate-limit', 'psecure-violation', 'security-violation', 'sfp-config-mismatch', 'storm-control', 'udld', 'unicast-flood', 'vmps'];
const errReason = c => typeof c.err == 'string' ? c.err : c.ps ? 'psecure-violation' : 'bpduguard';
const recOn = (d, r) => !!(d.errrec?.all || d.errrec?.causes?.includes(r)),
  recInt = d => d.errrec?.int || 300;

function showErrRec(d) {
  const o = ['ErrDisable Reason            Timer Status', '-----------------            --------------', ...ERRC.map(r => r.padEnd(29) + (recOn(d, r) ? 'Enabled' : 'Disabled')), '', 'Timer interval: ' + recInt(d) + ' seconds', '', 'Interfaces that will be enabled at the next timeout:', '', 'Interface       Errdisable reason       Time left(sec)', '---------       -----------------       --------------'];
  for (let q = 0; q < ports(d); q++) {
    const c = d.sw?.[q];
    if (c?.err && (c.errT = c.errT || Date.now()) && recOn(d, errReason(c))) o.push(shP(d, q).padEnd(16) + errReason(c).padEnd(24) + String(Math.max(0, Math.ceil(recInt(d) - (Date.now() - c.errT) / 1000))).padStart(8))
  }
  return o.join('\n')
}
setInterval(() => {
  try {
    let ch = false;
    S.d.forEach(d => {
      if (d.t != 'sw') return;
      for (const q in d.sw || {}) {
        const c = d.sw[q];
        if (c.err && c.off) {
          if (!c.errT) c.errT = Date.now();
          else if (recOn(d, errReason(c)) && Date.now() - c.errT >= recInt(d) * 1000) {
            const rs = errReason(c);
            c.off = false;
            c.err = false;
            delete c.errT;
            if (c.ps && c.ps.macs) c.ps.macs = [];
            ch = true;
            out(d, '\n*Mar  1 00:10:00.000: %PM-4-ERR_RECOVER: Attempting to recover from ' + rs + ' err-disable state on ' + shP(d, +q) + '\n')
          }
        } else if (c.errT) delete c.errT
      }
    });
    if (ch) {
      save();
      draw()
    }
  } catch (e) {}
}, 1000);
/* layer of extra() - priority order: 90-layers.js */
function cmdRemoteSessions(d, c, m, say, next) {
  if (d.t == 'sw' && !m.ask) {
    let r;
    if (/^sh\w*\s+errdisable\s+rec\w*$/i.test(c)) {
      say(showErrRec(d));
      return true
    }
    if (/^sh\w*\s+errdisable\s+det\w*$/i.test(c)) {
      say('ErrDisable Reason            Detection    Mode\n-----------------            ---------    ----\nbpduguard                    Enabled      port\npsecure-violation            Enabled      port\nlink-flap                    Enabled      port');
      return true
    }
    if (m.m == 'c' && (r = c.match(/^(no\s+)?errdisable\s+recovery\s+cause\s+(\S+)$/i))) {
      const k = r[2].toLowerCase();
      if (k != 'all' && !ERRC.some(x => x.split(' ')[0] == k)) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      d.errrec = d.errrec || {
        causes: []
      };
      if (k == 'all') d.errrec.all = !r[1];
      else {
        const a = new Set(d.errrec.causes);
        r[1] ? a.delete(k) : a.add(k);
        d.errrec.causes = [...a]
      }
      save();
      return true
    }
    if (m.m == 'c' && (r = c.match(/^errdisable\s+recovery\s+interval\s+(\d+)$/i))) {
      if (+r[1] < 30 || +r[1] > 86400) {
        say('% Invalid input detected at \'^\' marker.');
        return true
      }
      snap();
      d.errrec = d.errrec || {
        causes: []
      };
      d.errrec.int = +r[1];
      save();
      return true
    }
  }
  return next(d, c, m, say)
}
/* layer of config() - priority order: 90-layers.js */
function cfgRemoteSessions(d, next) {
  let t = next(d);
  if (d.t != 'sw' || !d.errrec) return t;
  const g = [];
  if (d.errrec.all) g.push('errdisable recovery cause all');
  (d.errrec.causes || []).forEach(k => g.push('errdisable recovery cause ' + k));
  if (d.errrec.int && d.errrec.int != 300) g.push('errdisable recovery interval ' + d.errrec.int);
  if (!g.length) return t;
  const L = t.split('\n'),
    i = L.findIndex(l => /^interface /.test(l));
  if (i < 0) L.push(...g);
  else L.splice(i, 0, ...g);
  return L.join('\n')
}
/* layer of helpModes() - priority order: 90-layers.js */
function helpModesRemoteSessions(j, next) {
  if (/^(no )?errdisable/.test(j)) return ['c'];
  return next(j)
}
/* layer of helpOK() - priority order: 90-layers.js */
function helpOKRemoteSessions(j, d, next) {
  if (/errdisable/.test(j)) return d.t == 'sw';
  return next(j, d)
}
