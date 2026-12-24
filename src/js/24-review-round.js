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

/* walk over the first n words of t in the commands of mode md. Returns {pool, pre (the full words), words (what fits next)} or null */
function helpWalk(d, md, t, n) {
  let pool = helpPool(d, md);
  const pre = [], at = i => [...new Set(pool.map(p => pt(p, i)).filter(x => x && x != '*'))];
  for (let i = 0; i < n; i++) {
    const w = t[i].toLowerCase(), own = at(i), more = tabMore(d, md, pre, own).map(x => x.toLowerCase()), all = [...new Set(own.concat(more))], s = all.filter(x => x.startsWith(w));
    const k = all.includes(w) ? w : s.length == 1 ? s[0] : i == 0 && own.includes(ALIAS[w]) ? ALIAS[w] : null;
    const free = pool.filter(p => pt(p, i) == '*');
    if (k && own.includes(k)) pool = pool.filter(p => pt(p, i) == k);
    else if (free.length || k || t[i] == '|' && pre[0] == 'show') pool = free;
    else return null;
    pre.push(k || w)
  }
  const own = at(n), more = tabMore(d, md, pre, own);
  return { pool, pre, more, words: [...new Set(own.concat(more))] }
}

function qhelp(d, c) {
  const dm = helpDo(d, c),
    body = dm.c.replace(/\?$/, ''),
    ends = body === '' || /\s$/.test(body),
    t = body.trim() ? body.trim().split(/\s+/) : [],
    n = t.length - (ends ? 0 : 1),
    wk = helpWalk(d, dm.m, t, n);
  if (!wk) return null;
  const part = ends ? '' : t.at(-1).toLowerCase(),
    o = new Set(wk.more.filter(x => x.toLowerCase().startsWith(part)));
  let cr = false;
  wk.pool.forEach(p => {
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
   the words before it). Otherwise nothing happens: no list (that is what ? is for). Returns the new line or null.
   Words that are not in CMDS: tabMore (77-tab-words.js), which also handles a PC and a telnet/ssh session. */
function tabDone(d, line) {
  const dm = helpDo(d, line), t = dm.c.trim().split(/\s+/), n = t.length - 1, last = t[n].toLowerCase(), wk = helpWalk(d, dm.m, t, n);
  if (!wk) return null;
  const low = new Map(wk.words.map(x => [x.toLowerCase(), x])), o = [...low.keys()].filter(x => x.startsWith(last)),
    k = o.length == 1 ? o[0] : low.has(last) ? last : null;
  if (!k) return null;
  const isIf = low.has('loopback') && low.has('tunnel') || low.has('loopback') && low.has('port-channel');
  return line.slice(0, line.length - last.length) + (isIf && TABCASE[k] || low.get(k)) + ' '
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
