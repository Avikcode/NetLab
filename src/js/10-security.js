/* step 1: passwords, SSH, port security, relay */
/* the MACs written by hand on a port (switchport port-security mac-address X): kept as config lines */
const psFixed = (d, p) => xcL(d, 'interface ' + pname(d, p)).filter(l => l.startsWith('switchport port-security mac-address ')).map(l => l.split(' ').pop()).filter(x => /\./.test(x));
/* the learned ones: s.macs holds device ids, s.via the port each frame came from */
const psLearned = (d, p) => { const s = d.sw?.[p]?.ps, fx = psFixed(d, p); return (s?.macs || []).map(id => dev(id) ? macOf(dev(id), s.via?.[id] ?? 0) : '').filter(x => x && !fx.includes(x)) };
/* may device `from` (its port fp) send into port p of switch x? */
function secure(x, p, from, fp) {
  const c = x.sw[p], s = c.ps, id = from.id, fx = psFixed(x, p);
  s.macs = s.macs || [];
  if (s.macs.includes(id) || fx.includes(macOf(from, fp))) return true;
  if (s.macs.length + fx.length < (s.max || 1)) {
    s.macs.push(id);
    (s.via = s.via || {})[id] = fp;
    save();
    return true
  }
  s.count = (s.count || 0) + 1;
  if ((s.viol || 'shutdown') == 'shutdown') {
    c.off = true;
    c.err = true
  }
  save();
  return false
}
/* how IOS shows passwords in the config: secret = "5 $1$salt$hash", service password-encryption = "7 <hex>" */
function type7(pw) {
  const K = 'dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87', seed = [...pw].reduce((a, c) => a + c.charCodeAt(0), 0) % 16;
  return String(seed).padStart(2, '0') + [...pw].map((c, i) => (c.charCodeAt(0) ^ K.charCodeAt((seed + i) % K.length)).toString(16).toUpperCase().padStart(2, '0')).join('')
}
function md5Look(pw) {
  const A = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  let h = 2166136261;
  const g = n => { let o = ''; for (let i = 0; i < n; i++) { h = Math.imul(h ^ (pw.charCodeAt(i % pw.length) + i), 16777619) >>> 0; o += A[h % 64] } return o };
  return '$1$' + g(4) + '$' + g(22)
}
/* layer of config() - priority order: 90-layers.js */
function cfgSecurity(d, next) {
  const o = [next(d)];
  if (d.pwenc) o[0] = 'service password-encryption\n' + o[0];
  if (d.motd != null) o.push('banner motd ^C' + d.motd + '^C');
  if (d.secret) o.push('enable secret ' + (d.secalg ? d.secalg + ' $' + d.secalg + md5Look(d.secret).slice(2) + md5Look(d.secret + 'x').slice(8) : '5 ' + md5Look(d.secret)));
  if (d.enpw) o.push('enable password ' + (d.pwenc ? '7 ' + type7(d.enpw) : d.enpw));
  Object.entries(d.ux || {}).forEach(([n, u]) => o.push('username ' + n + (u.priv != null ? ' privilege ' + u.priv : '') + (u.pass ? ' secret 5 ' + md5Look(u.pass) : '')));
  if (d.user) o.push('username ' + d.user.name + ' secret 5 ' + md5Look(d.user.pass || d.user.name));
  if (d.domain) o.push('ip domain-name ' + d.domain);
  for (const k in d.lines || {}) {
    const l = d.lines[k];
    o.push('line ' + k, ...[l.password && ' password ' + (d.pwenc ? '7 ' + type7(l.password) : l.password), l.login && ' login' + (l.login == 'local' ? ' local' : ''), l.transport && ' transport input ' + l.transport].filter(Boolean))
  }
  for (const p in d.helper || {}) o.push('interface ' + keyNm(d, p), ' ip helper-address ' + d.helper[p]);
  for (const p in d.sw || {}) {
    const c = d.sw[p],
      s = c.ps;
    if (s) o.push('interface f0/' + (+p + 1), ' switchport port-security', ' switchport port-security maximum ' + (s.max || 1), ' switchport port-security violation ' + (s.viol || 'shutdown'))
  }
  return o.join('\n')
}
/* layer of extra() - priority order: 90-layers.js */
function cmdSecurity(d, c, m, say, next) {
  let r;
  const done = () => {
    save();
    draw();
    return true
  };
  if (m.ask) {
    const a = m.ask;
    delete m.ask;
    if (a == 'en') {
      if (c == (d.secret || d.enpw)) m.m = '#';
      else say('% Bad secret')
    } else {
      const t = dev(m.to);
      say(t?.user?.pass == c ? 'SSH: ההתחברות ל-' + t.name + ' הצליחה' : '% Authentication failed')
    }
    return true
  }
  if (d.t == 'pc' || d.t == 'sv') {
    if (r = c.match(/^ssh\s+-l\s+(\S+)\s+(\S+)$/i)) {
      const t = S.d.find(x => x.t == 'rt' && ips(x).some(f => f.ip == r[2])),
        v = t?.lines?.['vty 0 4'];
      if (!t || !ping(d, r[2], 'tcp', 22)) say('% Connection timed out');
      else if (!t.domain || !t.rsa || !t.user || t.user.name != r[1] || v?.login != 'local' || !/ssh|all/.test(v.transport || '')) say('% Connection refused (check domain-name, rsa key, username, line vty)');
      else {
        m.ask = 'ssh';
        m.to = t.id;
        say('Password:')
      }
      return true
    }
    return next(d, c, m, say)
  }
  const cfg = m.m != '>' && m.m != '#';
  if (/^en(able)?$/i.test(c) && m.m == '>' && (d.secret || d.enpw)) {
    m.ask = 'en';
    say('Password:');
    return true
  }
  if ((r = c.match(/^enable\s+secret\s+(\S+)$/i)) && cfg) {
    d.secret = r[1];
    return done()
  }
  if ((r = c.match(/^username\s+(\S+)\s+(?:secret|password)\s+(\S+)$/i)) && cfg) {
    d.user = {
      name: r[1],
      pass: r[2]
    };
    return done()
  }
  if ((r = c.match(/^ip\s+domain[- ]name\s+(\S+)$/i)) && cfg) {
    d.domain = r[1];
    return done()
  }
  if (/^crypto\s+key\s+gen\w*\s+rsa/i.test(c) && cfg) {
    if (!d.domain || /^(Router|Switch)\d+$/.test(d.name)) say('% Set hostname and ip domain-name first');
    else {
      d.rsa = true;
      say('RSA keys generated [OK]')
    }
    return done()
  }
  if ((r = c.match(/^line\s+(console\s+0|vty\s+0\s+(4|15))$/i)) && cfg) {
    m.m = 'l';
    m.line = /^c/i.test(r[1]) ? 'console 0' : 'vty 0 4';
    d.lines = d.lines || {};
    d.lines[m.line] = d.lines[m.line] || {};
    return done()
  }
  if (m.m == 'l') {
    const l = d.lines[m.line];
    if (r = c.match(/^password\s+(\S+)$/i)) {
      l.password = r[1];
      return done()
    }
    if (r = c.match(/^login(\s+local)?$/i)) {
      l.login = r[1] ? 'local' : 'line';
      return done()
    }
    if (r = c.match(/^transport\s+input\s+(ssh|telnet|all|none)$/i)) {
      l.transport = r[1].toLowerCase();
      return done()
    }
  }
  if (d.t == 'rt' && m.m == 'i' && (r = c.match(/^ip\s+helper-address\s+(\S+)$/i))) {
    if (num(r[1]) == null) {
      say('% Invalid address');
      return true
    }
    snap();
    d.helper = d.helper || {};
    d.helper[m.p] = r[1];
    return done()
  }
  if (d.t == 'sw') {
    d.sw = d.sw || {};
    if (m.m == 'i' && (r = c.match(/^sw\w*\s+port-sec\w*(?:\s+(maximum|violation|mac-address)\s+(\S+))?$/i))) {
      if (m.range) {
        const list = m.range;
        delete m.range;
        list.forEach(p => {
          m.p = p;
          extra(d, c, m, say)
        });
        m.range = list;
        return true
      }
      const port = d.sw[m.p] || (d.sw[m.p] = {});
      if (port.mode != 'access') {
        say('Command rejected: set switchport mode access first');
        return true
      }
      snap();
      if (!r[1]) port.ps = port.ps || {
        max: 1
      };
      else if (!port.ps) say('% Enable port-security first');
      else if (r[1] == 'maximum') port.ps.max = +r[2] || 1;
      else if (r[1] == 'violation' && /^(shutdown|restrict|protect)$/i.test(r[2])) port.ps.viol = r[2].toLowerCase();
      return done()
    }
    if (/^sh\w*\s+port-sec/i.test(c)) {
      say(Object.entries(d.sw).filter(([, c]) => c.ps).map(([p, c]) => `f0/${+p+1}  max ${c.ps.max}  learned ${c.ps.macs?.length||0}  violations ${c.ps.count||0}  ${c.off?(c.err?'err-disabled':'shutdown'):'up'}`).join('\n') || '(ריק)');
      return true
    }
  }
  if (/^(help|\?)$/.test(c)) say('enable secret, username X secret Y, ip domain-name, crypto key generate rsa,\nline vty 0 4, login local, transport input ssh, ip helper-address,\nswitchport port-security [maximum N|violation MODE], sh port-security');
  return next(d, c, m, say)
}
