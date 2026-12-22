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

/* Which command is it? First with the commands of the mode the device is in (so abbreviations are ambiguous only when they are
   ambiguous in that mode), then the global config commands, then everything (a command of another mode is refused later). */
const POOLS = new Map();
function poolOf(d, md) {
  const m = modes[d.id] || {}, k = [d.t, d.model, !!d.l3, md, md == 'r' ? m.proto : md == 'x' ? m.x?.k : '', CMDS.length].join();
  if (!POOLS.has(k)) POOLS.set(k, helpPool(d, md));
  return POOLS.get(k)
}
/* abbreviations everybody uses although another command starts the same way */
const PREFER = { 'show log': 'logging', 'show ver': 'version', 'show arp': 'arp', net: 'network', dis: 'disable', 'show st': 'startup-config', 'show int': 'interfaces', 'show cl': 'clock', 'show fl': 'flash' };
/* every command, without the lines that start with a value (10 permit ... belongs only to the ACL mode) */
function allPool() {
  if (!POOLS.has(CMDS.length)) POOLS.set(CMDS.length, CMDS.filter(p => p[p[0] == 'no' ? 1 : 0] != '*'));
  return POOLS.get(CMDS.length)
}
function check(c, d, md) {
  if (!d && ECHO) d = dev(ECHO.id);
  if (!d || d.t != 'rt' && d.t != 'sw') return checkIn(c, CMDS);
  md = md || modes[d.id]?.m || '>';
  let r = checkIn(c, poolOf(d, md)), q;
  if (r.t) return r;
  if (md != '>' && md != '#' && md != 'c' && (q = checkIn(c, poolOf(d, 'c'))).t) return q;
  if ((q = checkIn(c, allPool())).t) return q;
  return r.err == 'bad' ? q : r
}
function checkIn(c, CMDS) {
  const t = c.trim().replace(/^(sh\w*)\s+(fl\w*):/i, '$1 flash').replace(/\b(gigabitethernet|gig|gi|g|fastethernet|fas|fa|f)\s*(?=\d+\/)/gi, x => x[0]).split(/\s+/);
  /* a word that is a command word is tried first; when the rest does not fit, the same place may also be a value (*) */
  const go = (i, pool, was) => {
    if (i == t.length) return pool.some(p => p.length == t.length || p.at(-1) == '*' && t.length >= p.length) ? { t: [] } : { err: 'inc', i };
    const w = t[i].toLowerCase(),
      words = [...new Set(pool.map(p => pt(p, i)).filter(x => x && x != '*' && x.startsWith(w)))],
      k = words.includes(w) ? w : i == 0 && words.includes(ALIAS[w]) ? ALIAS[w] : i < 2 && words.includes(PREFER[(i ? was + ' ' : '') + w]) ? PREFER[(i ? was + ' ' : '') + w] : words.length == 1 ? words[0] : null,
      star = pool.filter(p => pt(p, i) == '*');
    let a = null;
    if (k) { a = go(i + 1, pool.filter(p => pt(p, i) == k), k); if (a.t) return { t: [k, ...a.t] } }
    else if (words.length > 1 && !star.length) return { err: 'amb', i };
    if (!star.length) return a || { err: 'bad', i };
    const b = go(i + 1, star, t[i]);
    if (b.t) return { t: [t[i], ...b.t] };
    return a && a.i >= b.i ? a : b
  };
  const r = go(0, CMDS);
  return r.t ? { t: r.t.join(' ') } : r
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
  const dw = /^do\s+/i.test(c) && m.m != '>' && m.m != '#', v = check(c.replace(/^do\s+/i, ''), d, dw ? '#' : m.m),
    say = s => out(d, s + '\n'),
    pr = promptText(d);
  if (v.err) {
    say(pr + ' ' + c);
    const tk = [...c.matchAll(/\S+/g)],
      at = tk[v.i + dw]?.index || 0;
    if (v.err == 'inc') {
      say('% Incomplete command.');
      const w = c.toLowerCase().split(/\s+/);
      if (m.m != '>' && m.m != '#' && w.length == 2 && /^ro/.test(w[0]) && w[1].length > 1 && 'ospf'.startsWith(w[1])) say('רמז: חסר מספר תהליך. כותבים למשל: router ospf 1');
      else if (m.m != '>' && m.m != '#' && w.length == 2 && /^ro/.test(w[0]) && 'eigrp'.startsWith(w[1])) say('רמז: חסר מספר AS. כותבים למשל: router eigrp 100')
    }
    else if (v.err == 'amb') say('% Ambiguous command:  "' + c.slice(0, at + (tk[v.i + dw]?.[0].length || 0)) + '"');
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
