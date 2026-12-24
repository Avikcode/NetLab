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
const PREFER = { 'router os': 'ospf', 'router osp': 'ospf', 'router o': 'ospf', 'show log': 'logging', 'show ver': 'version', 'show arp': 'arp', net: 'network', dis: 'disable', 'show st': 'startup-config', 'show int': 'interfaces', 'show cl': 'clock', 'show fl': 'flash' };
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
  /* "no" + any command that exists, with its value: no hostname R1, no duplex full */
  if (/^no\s+\S/i.test(c) && md != '>' && md != '#') {
    const p = check(c.trim().slice(3).trim(), d, md);
    if (p.t && !/^(no|do|show|exit|end|interface range) ?/.test(p.t)) return { t: 'no ' + p.t }
  }
  /* sw access vlan20: "sw" is clear in this mode, the wrong word is vlan20 (not "Ambiguous sw", which only other modes have) */
  return r.err != 'bad' || r.i > q.i || r.i == q.i && q.err == 'amb' ? r : q
}
/* The full spelling of a command: only the command words change, values stay as typed */
function fullCmd(d, c, md) {
  const t = check(c, d, md).t, a = c.trim().split(/\s+/), b = t?.split(' ');
  return !t ? c : a.length != b.length ? t : b.map((x, i) => x.startsWith(a[i].toLowerCase()) ? x : a[i]).join(' ')
}
/* A command that no layer accepted is tried again: in full words, from global config, and "no X value" as "no X" */
const NO_CUT = /^no (switchport|ip|ipv6|spanning-tree( vlan \S+)?|router .*|area \S+|neighbor \S+|interface .*|vlan|username|crypto .*|address-family.*)$/, BADOUT = /Invalid input|Incomplete command|No such|not exist/;
function retryCmd(d, c, m, say, keep) {
  if (d.t != 'rt' && d.t != 'sw' || m.ask || m.xp || m.m == '>' || /^(ping|trace)/i.test(c)) return false;
  const f = fullCmd(d, c, m.m), L = [], add = (l, md) => { if ((l != c || md != m.m) && !L.some(x => x[0] == l && x[1] == md)) L.push([l, md]) }, sub = m.m != '#' && m.m != 'c';
  add(f, m.m);
  if (/^no /i.test(f)) for (let w = f.split(' '); w.length > 2;) { w = w.slice(0, -1); if (NO_CUT.test(w.join(' '))) break; add(w.join(' '), m.m) }
  if (sub && checkIn(f, poolOf(d, 'c')).t) for (const [l] of [[f], ...L.slice()]) add(l, 'c');
  const was = JSON.stringify(m);
  for (const [l, md] of L) {
    const o = [], back = () => { Object.keys(m).forEach(k => delete m[k]); Object.assign(m, JSON.parse(was)) };
    let live = false;
    if (md != m.m) { ['range', 's', 'svi', 'lo', 'proto', 'po', 'svir', 'x', 'line2'].forEach(k => delete m[k]); m.m = md }
    const r = extra(d, l, m, s => live ? say(s) : o.push(s));
    if (r && !o.some(s => BADOUT.test(s))) { live = true; o.forEach(s => say(s)); return true }
    back()
  }
  return false
}
function extraTry(d, c, m, say) {
  if (d.t != 'rt' && d.t != 'sw') return extra(d, c, m, say);
  const o = [], was = JSON.stringify(m);
  let live = false;
  const r = extra(d, c, m, s => live ? say(s) : o.push(s));
  live = true;
  if (r && m.m != '>' && o.some(s => /Invalid input|Incomplete command/.test(s))) {
    const now = JSON.stringify(m), set = j => { Object.keys(m).forEach(k => delete m[k]); Object.assign(m, JSON.parse(j)) };
    set(was);
    if (retryCmd(d, c, m, say)) return true;
    set(now)
  }
  o.forEach(s => say(s));
  return r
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
  const dw = /^do\s+/i.test(c) && m.m != '>' && m.m != '#', v = tabInc(d, c) ? { err: 'inc' } : check(c.replace(/^do\s+/i, ''), d, dw ? '#' : m.m),
    say = s => out(d, s + '\n'),
    pr = echoPr(d);
  if (v.err) {
    say(pr + ' ' + (echoed(d) ? ECHO.line : c));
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
    say(pr + ' ' + (echoed(d) ? ECHO.line : c));
    m.m = 'v';
    m.vl = +v.t.split(' ')[1];
    vlanMake(d, m.vl);
    save();
    prompt_();
    return
  }
  if (isNoop(v.t) || v.t == 'enable' && m.m == '#') {
    say(pr + ' ' + (echoed(d) ? ECHO.line : c));
    if (v.t == 'disable' && m.m == '#') m.m = '>';
    prompt_();
    return
  }
  /* show commands go on with the full words, so any short form (sh ip ro, sh ip prot) works; the screen keeps what was typed (ECHO) */
  if (/^show /.test(v.t)) return next(d, (/^do\s/i.test(c) ? 'do ' : '') + v.t);
  if ((m.m == '>' || m.m == '#') && v.t != 'write memory') return next(d, fullCmd(d, c, m.m));
  return next(d, v.t == 'write memory' ? 'write' : line)
}
