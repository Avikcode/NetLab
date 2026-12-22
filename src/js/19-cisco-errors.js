/* Cisco-style errors */
const NOOP = ['terminal length *', 'disable', 'clock set *', 'spanning-tree portfast', 'spanning-tree mode *', 'description *', 'duplex *', 'speed *', 'bandwidth *', 'clock rate *', 'no ip domain-lookup', 'ip domain-lookup', 'logging synchronous', 'exec-timeout *', 'enable password *', 'name *', 'no cdp run', 'cdp run', 'switchport trunk *', 'switchport nonegotiate'].map(s => s.split(' '));
CMDS.push(...NOOP, ['write'], ['write', 'memory'], ['show', 'standby'], ['show', 'port-security', '*'], ['show', 'ntp', 'associations'], ['crypto', 'key', 'generate', 'rsa', '*'], ['username', '*', 'password', '*']);
const pt = (p, i) => p[i] ?? (p.at(-1) == '*' ? '*' : undefined),
  ALIAS = {
    en: 'enable',
    ex: 'exit',
    sh: 'show',
    conf: 'configure',
    wr: 'write',
    int: 'interface',
    ro: 'router',
    rou: 'router',
    rout: 'router',
    route: 'router'
  };

function check(c) {
  const t = c.trim().replace(/\b(gigabitethernet|gig|gi|g|fastethernet|fas|fa|f)\s*(?=\d+\/)/gi, x => x[0]).split(/\s+/);
  let pool = CMDS;
  for (let i = 0; i < t.length; i++) {
    const w = t[i].toLowerCase(),
      words = [...new Set(pool.map(p => pt(p, i)).filter(x => x && x != '*' && x.startsWith(w)))],
      k = words.includes(w) ? w : i == 0 && words.includes(ALIAS[w]) ? ALIAS[w] : words.length == 1 ? words[0] : null;
    if (k) {
      t[i] = k;
      pool = pool.filter(p => pt(p, i) == k)
    } else if (words.length > 1) return {
      err: 'amb',
      i
    };
    else {
      const s = pool.filter(p => pt(p, i) == '*');
      if (!s.length) return {
        err: 'bad',
        i
      };
      pool = s
    }
  }
  if (!pool.some(p => p.length == t.length || p.at(-1) == '*' && t.length >= p.length)) return {
    err: 'inc'
  };
  return {
    t: t.join(' ')
  }
}
const isNoop = t => {
  const w = t.split(' ');
  return NOOP.some(p => p.length == w.length && p.every((x, i) => x == '*' || x == w[i]) || p.at(-1) == '*' && w.length >= p.length && p.slice(0, -1).every((x, i) => x == w[i]))
};
/* layer of run() - priority order: 90-layers.js */
function runCiscoErrors(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    c = line.trim();
  if (d.t != 'rt' && d.t != 'sw' || m.ask || !c) return next(d, line);
  const v = check(c.replace(/^do\s+/i, '')),
    say = s => out(d, s + '\n'),
    pr = promptText(d);
  if (v.err) {
    say(pr + ' ' + c);
    const tk = [...c.matchAll(/\S+/g)],
      at = tk[v.i]?.index || 0;
    if (v.err == 'inc') {
      say('% Incomplete command.');
      const w = c.toLowerCase().split(/\s+/);
      if (m.m != '>' && m.m != '#' && w.length == 2 && /^ro/.test(w[0]) && w[1].length > 1 && 'ospf'.startsWith(w[1])) say('רמז: חסר מספר תהליך. כותבים למשל: router ospf 1');
      else if (m.m != '>' && m.m != '#' && w.length == 2 && /^ro/.test(w[0]) && 'eigrp'.startsWith(w[1])) say('רמז: חסר מספר AS. כותבים למשל: router eigrp 100')
    }
    else if (v.err == 'amb') say('% Ambiguous command:  "' + c.slice(0, at + (tk[v.i]?.[0].length || 0)) + '"');
    else {
      say(' '.repeat(pr.length + 1 + at) + '^');
      say("% Invalid input detected at '^' marker. (או פקודה שלא נתמכה בסימולטור)")
    }
    prompt_();
    return
  }
  if (d.t == 'sw' && (m.m == 'c' || m.m == 'v') && /^vlan \d+$/.test(v.t)) {
    say(pr + ' ' + c);
    m.m = 'v';
    m.vl = +v.t.split(' ')[1];
    vlanMake(d, m.vl);
    save();
    prompt_();
    return
  }
  if (isNoop(v.t) || v.t == 'enable' && m.m == '#') {
    say(pr + ' ' + c);
    if (v.t == 'disable' && m.m == '#') m.m = '>';
    prompt_();
    return
  }
  /* show commands go on with the full words, so any short form (sh ip ro, sh ip prot) works; the screen keeps what was typed (ECHO) */
  if (/^show /.test(v.t)) return next(d, (/^do\s/i.test(c) ? 'do ' : '') + v.t);
  return next(d, v.t == 'write memory' ? 'write' : line)
}
