/* duplicate IP: no reliable ping */
const ping1 = ping;
ping = function(d, dst, proto, port) {
  if (dup(d) || S.d.filter(x => hasIp(x, dst)).length > 1) return false;
  return ping1(d, dst, proto, port)
};
const hint1 = hint;
hint = function(d, dst) {
  if (dup(d) || S.d.filter(x => hasIp(x, dst)).length > 1) return 'יש כתובת IP כפולה במעבדה (IP address conflict). החליפו אחת הכתובות כדי שה-ping יעבוד';
  return hint1(d, dst)
};
/* review round: unreachable, contextual ?, startup-config, reload */
function failMsg(d, ip) {
  if (dup(d) || hasIp(d, ip)) return 'Request timed out.';
  SRC = ips(d)[0]?.ip;
  TRON = [];
  let t, hops;
  try {
    t = route(d, ip)
  } finally {
    hops = TRON;
    TRON = null
  }
  const l = hops.at(-1);
  if (l && !t) {
    const r = l[0];
    if (r.t == 'rt' && !r.acg && ips(r)[0]) return 'Reply from ' + (r.if[l[1]]?.ip || ips(r)[0].ip) + ': Destination host unreachable.'
  }
  return 'Request timed out.'
}
CMDS.push(['reload'], ['erase', 'startup-config'], ['write', 'erase'], ['show', 'startup-config']);
const SKIPK = ['id', 't', 'x', 'y', 'model', 'kind', 'startup', 'hist', 'binds', 'log'];
const cfgSnap = d => {
  const o = {};
  for (const k in d)
    if (!SKIPK.includes(k)) o[k] = d[k];
  return JSON.stringify(o)
};

function qhelp(d, c) {
  const dm = helpDo(d, c),
    body = dm.c.replace(/\?$/, ''),
    ends = body === '' || /\s$/.test(body),
    t = body.trim() ? body.trim().split(/\s+/) : [],
    n = t.length - (ends ? 0 : 1);
  let pool = helpPool(d, dm.m);
  for (let i = 0; i < n; i++) {
    const w = t[i].toLowerCase();
    let k = pool.filter(p => pt(p, i) == w);
    if (!k.length) {
      const s = [...new Set(pool.map(p => pt(p, i)).filter(x => x && x != '*' && x.startsWith(w)))];
      if (s.length == 1) k = pool.filter(p => pt(p, i) == s[0]);
      else if (i == 0 && ALIAS[w]) k = pool.filter(p => pt(p, i) == ALIAS[w]);
      else k = pool.filter(p => pt(p, i) == '*')
    }
    if (!k.length) return null;
    pool = k
  }
  const part = ends ? '' : t.at(-1).toLowerCase(),
    o = new Set();
  let cr = false;
  pool.forEach(p => {
    if (p.length == n) cr = true;
    const w = pt(p, n);
    if (!w) return;
    if (w == '*') {
      if (!part) (ARGHELP[p.slice(0, n).join(' ') + (modes[d.id]?.m == 'd' ? ' (dhcp)' : '')] || ['WORD']).forEach(x => o.add(x))
    } else if (w.startsWith(part)) o.add(w)
  });
  if (cr && ends) o.add('<cr>');
  return o.size ? [...o].sort().map(x => '  ' + x).join('\n') : null
}
/* Tab, like IOS: complete the last word only when exactly one command word fits here (this mode, this device,
   the words before it). Otherwise nothing happens: no list (that is what ? is for). Returns the new line or null. */
function tabDone(d, line) {
  if (!/\S$/.test(line)) return null;
  const words = line.split(' '), last = words.at(-1).toLowerCase();
  if (d.t != 'rt' && d.t != 'sw') {
    const h = WORDS.filter(x => x.startsWith(last));
    if (h.length != 1) return null;
    words[words.length - 1] = h[0];
    return words.join(' ') + ' '
  }
  const dm = helpDo(d, line), t = dm.c.trim().split(/\s+/), n = t.length - 1;
  let pool = helpPool(d, dm.m);
  for (let i = 0; i < n; i++) {
    const w = t[i].toLowerCase();
    let k = pool.filter(p => pt(p, i) == w);
    if (!k.length) {
      const s = [...new Set(pool.map(p => pt(p, i)).filter(x => x && x != '*' && x.startsWith(w)))];
      if (s.length == 1) k = pool.filter(p => pt(p, i) == s[0]);
      else if (i == 0 && ALIAS[w]) k = pool.filter(p => pt(p, i) == ALIAS[w]);
      else k = pool.filter(p => pt(p, i) == '*')
    }
    if (!k.length) return null;
    pool = k
  }
  const opts = [...new Set(pool.map(p => pt(p, n)).filter(x => x && x != '*' && x.startsWith(last)))];
  const hit = opts.length == 1 ? opts[0] : opts.includes(last) ? last : null;
  if (!hit) return null;
  words[words.length - 1] = hit;
  return words.join(' ') + ' '
}
/* layer of run() - priority order: 90-layers.js */
function runReviewRound(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    c = line.trim();
  if ((d.t != 'rt' && d.t != 'sw') || m.ask || !c) return next(d, line);
  const pr = promptText(d),
    say = s => out(d, s + '\n');
  if (/\?$/.test(c)) {
    say(pr + ' ' + c);
    say(qhelp(d, c) || '% Unrecognized command');
    return
  }
  if (m.m == '#') {
    if (/^sh\w*\s+start/i.test(c)) {
      say(pr + ' ' + c);
      say(d.startup ? config(Object.assign({
        id: d.id,
        t: d.t,
        model: d.model
      }, JSON.parse(d.startup))) : 'startup-config is not present');
      return
    }
    if (/^(era\w*\s+st\w*|wr\w*\s+era\w*)/i.test(c)) {
      say(pr + ' ' + c);
      delete d.startup;
      save();
      say('[OK] Erase of nvram: complete');
      return
    }
    if (/^rel\w*$/i.test(c)) {
      say(pr + ' ' + c);
      say('Reloading' + (d.startup && d.startup == cfgSnap(d) ? '' : ' (שינויים שלא נשמרו עם write יאבדו)') + '...');
      stop();
      for (const k of Object.keys(d))
        if (!SKIPK.includes(k)) delete d[k];
      d.name = '';
      d.if = [];
      d.routes = [];
      if (d.startup) Object.assign(d, JSON.parse(d.startup));
      else {
        d.name = nextName(d.t, d.kind);
        if (d.t == 'rt') {
          d.down = {};
          for (let p = 0; p < ports(d); p++) d.down[p] = 1
        }
      }
      modes[d.id] = {
        m: '>',
        p: 0
      };
      save();
      draw();
      say('*** ' + d.name + ' restarted ***');
      prompt_();
      return
    }
  }
  next(d, line);
  if (m.m == '#' && /^(wr(ite)?(\s+me\w*)?|copy\s+run\S*\s+start\S*)$/i.test(c)) {
    d.startup = cfgSnap(d);
    save()
  }
}
