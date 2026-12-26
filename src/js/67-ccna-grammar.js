/* ===== CCNA commands from a table =====
   Every command is one line of text in 68-ccna-config.js / 69-ccna-show.js; this file reads the table and runs the commands.
   Line format:  words and values, {a|b c|d} = one of, [x] = optional, "!" = end of the key (everything after it is the value).
     values: <1-255> A.B.C.D X:X::X X:X::X/P WORD LINE (rest of the line) IF (interface) MAC VLANS (10,20-30)
     first character:  ~ on by default (only "no ..." is written to the config)   & both forms are written
                       ^ accepted but not written to the config (IOS does not show it)   . passed on to the older layers
     at the end:  "=> name" = function CX[name]     "> kind" = enters a sub-mode (CMODE[kind])
   "@mode devices" starts a group: devices A all, R router, S switches, 2 = 2960, 3 = 3650, L = R+3.
   Commands without a function are kept in d.xc = {block: [lines]} ('' = global) and written to the running-config as they are.
   A line replaces the previous line with the same key; "no ..." removes the lines that start with it. */
const CSPEC = [], CIDX = new Map(), CMODES = new Map(), CX = {},
  CMODE = {}; // kind -> prompt text
const CTYPES = {
  'A.B.C.D': [v => num(v) != null, 'A.B.C.D  IP address'],
  'X:X::X': [v => n6(v) != null && !/\//.test(v), 'X:X:X:X::X  IPv6 address'],
  'X:X::X/P': [v => /^\S+\/\d+$/.test(v) && n6(v) != null && +v.split('/')[1] <= 128, 'X:X:X:X::X/<0-128>  IPv6 prefix'],
  'MAC': [v => /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(v), 'H.H.H  48 bit hardware address'],
  'VLANS': [v => !!parseVl(v), 'WORD  VLAN ID range (1-4094), example: 1,3-5,7'],
  'WORD': [v => v != null, 'WORD'], 'LINE': [v => v != null, 'LINE'], 'IF': [() => true, 'WORD  Interface name']
};
const IFWORDS = ['loopback', 'vlan', 'port-channel', 'tunnel', 'null'];
const cIsVal = t => t in CTYPES || /^<\d+-\d+>$/.test(t);
function cValOk(t, v) {
  const r = t.match(/^<(\d+)-(\d+)>$/);
  return r ? /^\d+$/.test(v) && +v >= +r[1] && +v <= +r[2] : CTYPES[t][0](v)
}
/* "a {b|c d} [e]" -> [['a','b'], ['a','b','e'], ...] */
function cExpand(s) {
  let i = 0;
  const seq = end => {
    let out = [[]], alts = [];
    for (;;) {
      while (s[i] == ' ') i++;
      if (i >= s.length || s[i] == end) break;
      if (s[i] == '|') { i++; alts.push(...out); out = [[]]; continue }
      let part;
      if (s[i] == '{') { i++; part = seq('}'); i++ }
      else if (s[i] == '[') { i++; part = [[], ...seq(']')]; i++ }
      else { let j = i; while (j < s.length && !/[ {}[\]|]/.test(s[j])) j++; part = [[s.slice(i, j)]]; i = j }
      out = out.flatMap(a => part.map(b => a.concat(b)))
    }
    return alts.concat(out)
  };
  return seq('')
}
const cKnown = new Set(CMDS.map(p => p.join(' '))), cOldP = CMDS.slice();
function cPush(p, mode, dev) {
  const j = p.join(' ');
  if (!cKnown.has(j)) { cKnown.add(j); CMDS.push(p) }
  if (!CMODES.has(j)) CMODES.set(j, []);
  CMODES.get(j).push([mode, dev])
}
const cDevOK = (dev, d) => dev == 'A' || dev.includes(d.t == 'rt' ? 'R' : isL3m(d) ? '3' : '2') || dev == 'S' && d.t == 'sw' || dev == 'L' && (d.t == 'rt' || isL3m(d));
const CTL = []; /* the lines as written: [mode, devices, line] (76-cli-modes.js) */
function cTable(text) {
  let mode = 'c', dev = 'A';
  text.split('\n').forEach(line => {
    line = line.trim();
    if (!line) return;
    let r;
    if ((r = line.match(/^@(\S+) (\S+)$/))) { mode = r[1]; dev = r[2]; return }
    CTL.push([mode, dev, line]);
    let fl = '', fn = null, sub = null;
    if (/^[~&^.]/.test(line)) { fl = line[0]; line = line.slice(1) }
    if ((r = line.match(/^(.*?) => (\w+)$/))) { line = r[1]; fn = r[2] }
    if ((r = line.match(/^(.*?) > (\w+)$/))) { line = r[1]; sub = r[2] }
    line = line.replace(/!/g, ' ! ');
    const hasKey = line.includes('!');
    cExpand(line).forEach(w => {
      const at = w.indexOf('!'), key = at < 0 ? w.length : at, tk = w.filter(x => x != '!');
      const alts = tk.includes('IF') ? [tk, ...IFWORDS.map(n => tk.flatMap(x => x == 'IF' ? [n, '<0-4294967295>'] : [x]))] : [tk];
      alts.forEach(t => {
        const sp = { mode, dev, tk: t, key: hasKey ? key : t.length, fl, fn, sub }, pat = t.map(x => cIsVal(x) ? '*' : x.toLowerCase());
        const k = mode + ' ' + pat[0];
        if (!CIDX.has(k)) CIDX.set(k, []);
        CIDX.get(k).push(sp); CSPEC.push(sp);
        const md = mode.split(':')[0];
        cPush(pat, mode, dev);
        if (md != 'e' && md != '#') for (let n = Math.min(sp.key, pat.length); n <= pat.length; n++) cPush(['no', ...pat.slice(0, n)], mode, dev);
        t.forEach((x, i) => {
          if (!cIsVal(x)) return;
          const q = pat.slice(0, i).join(' ') + (md == 'd' ? ' (dhcp)' : ''), h = CTYPES[x]?.[1] || x;
          const a = cHelp[q] || (cHelp[q] = ARGHELP[q] ? null : ARGHELP[q] = []);
          if (a && !a.includes(h)) a.push(h)
        })
      })
    })
  })
}
const cHelp = {};
/* the mode of the device, as written after @ in the table */
const cMode = (d, m) => m.m == 'x' ? 'x:' + m.x.k : m.m == 'r' ? 'r:' + (m.proto || 'ospf') : m.m == '>' || m.m == '#' ? m.m : m.m;
/* find the table line of a full command (words w). Returns {sp} | {bad: index} | null */
function cFind(d, mode, w, no) {
  let bad = null;
  for (const md of mode == '#' || mode == '>' ? (mode == '#' ? ['#', 'e'] : ['e']) : [mode])
    for (const sp of CIDX.get(md + ' ' + (w[0] || '').toLowerCase()) || CIDX.get(md + ' *') || []) {
      if (!cDevOK(sp.dev, d)) continue;
      const n = sp.tk.length, line = sp.tk[n - 1] == 'LINE';
      if (no ? w.length < Math.min(sp.key, n) || w.length > n && !line : w.length < n || w.length > n && !line) continue;
      let ok = true;
      for (let i = 0; i < Math.min(n, w.length) && ok; i++) {
        const t = sp.tk[i];
        if (!cIsVal(t)) { if (t.toLowerCase() != w[i].toLowerCase()) ok = false }
        else if (t == 'IF' ? !cIfName(d, w[i]) : !cValOk(t, w[i])) { if ((t != 'IF' || /\d/.test(w[i])) && (bad == null || i > bad)) bad = i; ok = false }
      }
      if (ok) return { sp }
    }
  return bad != null ? { bad } : null
}
/* interface names in stored lines: g0/1, Loopback0, Vlan10, Tunnel0 */
const cBig = { loopback: 'Loopback', vlan: 'Vlan', 'port-channel': 'Port-channel', tunnel: 'Tunnel', null: 'Null', dialer: 'Dialer' };
function cIfName(d, s) {
  const r = String(s).toLowerCase().match(/^([a-z-]+?)(\d+)$/), k = r && Object.keys(cBig).find(x => x.startsWith(r[1]) && r[1].length > 1);
  if (k) return cBig[k] + r[2];
  const [b, v] = String(s).split('.'), p = ifIdx(d, b);
  return p == null ? null : pname(d, p) + (v ? '.' + v : '')
}
/* name <-> key of an interface: 'g0/0.10' <-> '0.10', 'Vlan10' <-> 'v10', 'Loopback0' <-> 'lo0' */
const keyNm = (d, k) => { k = String(k); return k[0] == 'v' ? 'Vlan' + k.slice(1) : k.startsWith('lo') ? loName(k.slice(2)) : k.includes('.') ? pname(d, parseInt(k)) + '.' + subNo(d, parseInt(k), k.split('.')[1]) : pname(d, +k) };
function keyOfNm(d, s) {
  const n = cIfName(d, s);
  if (!n) return null;
  if (/^Vlan/.test(n)) return 'v' + n.slice(4);
  if (/^Loop/.test(n)) return 'lo' + n.slice(8);
  if (/^[A-Z]/.test(n)) return n;
  const [b, v] = n.split('.'), p = ifIdx(d, b);
  return v ? p + '.' + subV(d, p, v) : p
}

/* ---------- stored lines ---------- */
const xcL = (d, path) => d.xc?.[path] || [];
const xcHas = (d, path, start) => xcL(d, path).find(l => l == start || l.startsWith(start + ' '));
function xcAdd(d, path, line, key) {
  const x = d.xc = d.xc || {}, L = x[path] = x[path] || [], hit = l => l == key || l.startsWith(key + ' '), i = L.findIndex(hit);
  if (i >= 0) { x[path] = L.filter((l, n) => n == i || !hit(l)); x[path][i] = line }
  else L.push(line)
}
function xcDel(d, path, start) {
  const L = d.xc?.[path];
  if (!L) return false;
  const out = L.filter(l => l != start && !l.startsWith(start + ' '));
  if (out.length == L.length) return false;
  L.filter(l => !out.includes(l)).forEach(l => xcDrop(d, (path ? path + '\n' : '') + l));
  if (out.length) d.xc[path] = out;
  else delete d.xc[path];
  return true
}
/* forget a whole block (and the blocks inside it) */
function xcDrop(d, path) {
  for (const k of Object.keys(d.xc || {})) if (k == path || k.startsWith(path + '\n')) delete d.xc[k]
}
/* the block(s) that a command of the current mode belongs to */
function cPaths(d, m) {
  if (m.m == 'x') return [m.x.path];
  if (m.m == 'i') {
    if (m.svi) return ['interface Vlan' + m.svi];
    if (m.lo != null) return ['interface ' + loName(m.lo)];
    if (m.s) return ['interface ' + pname(d, m.p) + '.' + m.s];
    return (m.range || [m.p]).map(p => 'interface ' + pname(d, p))
  }
  if (m.m == 'l') return ['line ' + m.line];
  if (m.m == 'd') return ['ip dhcp pool ' + d.pools?.[m.pool]?.name];
  if (m.m == 'v') return ['vlan ' + m.vl];
  if (m.m == 'r') return [m.proto == 'rip' ? 'router rip' : m.proto == 'eigrp' ? 'router eigrp ' + d.eigrp?.as : m.proto == 'ospf3' ? 'ipv6 router ospf ' + (d.o3pid || 1) : 'router ospf ' + (d.opid || 1)];
  return ['']
}
/* interface keys that the current interface mode works on: 0, '0.10', 'v10', 'lo0' */
const cKeys = (d, m) => m.svi ? ['v' + m.svi] : m.lo != null ? ['lo' + m.lo] : m.s ? [m.p + '.' + (m.v ?? m.s)] : m.range || [m.p];

function xEnter(m, kind, path, up) {
  const prev = up || (m.m == 'x' ? { ...m.x } : null);
  ['range', 's', 'svi', 'lo', 'proto', 'po', 'svir'].forEach(k => delete m[k]);
  m.m = 'x'; m.x = { k: kind, path, ...(prev ? { up: prev } : {}) }
}
const CARET = "% Invalid input detected at '^' marker.";
/* the prompt as the terminal shows it */
const cPrompt = (d, m) => echoed(d) && ECHO.pr ? ECHO.pr : d.name + ({ '>': '>', '#': '#', c: '(config)#', i: echoed(d) ? ECHO.i : ifPr(d), d: '(dhcp-config)#', r: '(config-router)#', l: '(config-line)#', v: '(config-vlan)#', a: echoed(d) ? ECHO.a : aclPr(d) }[echoed(d) ? ECHO.mode : m.m] || '#');
function cCaret(d, m, say, i) {
  const line = echoed(d) ? ECHO.line : '', tk = [...line.matchAll(/\S+/g)], pr = cPrompt(d, m);
  const at = tk[i + (/^do\s/i.test(line) ? 1 : 0)]?.index ?? 0;
  say(' '.repeat(pr.length + 1 + at) + '^\n' + CARET);
  return true
}

/* the layer of extra(): order in 90-layers.js */
function cmdTable(d, c, m, say, next) {
  if (d.t != 'rt' && d.t != 'sw' || m.ask || m.xp) return next(d, c, m, say);
  const ck = check(c, d, m.m), t = (ck.t || c.trim()).replace(/\s+/g, ' ');
  const cfg = m.m != '>' && m.m != '#';
  /* leaving */
  if (/^exit$/i.test(t) && m.m == 'x') { if (m.x.up) m.x = m.x.up; else { m.m = 'c'; delete m.x } save(); return true }
  if (/^end$/i.test(t) && cfg) { ['range', 's', 'svi', 'lo', 'proto', 'po', 'svir', 'x', 'line2'].forEach(k => delete m[k]); m.m = '#'; return true }
  if (/^exit$/i.test(t) || cfg && /^(interface|line) /i.test(t)) ['po', 'svir', 'line2'].forEach(k => delete m[k]);
  if (/^exit$/i.test(t)) return m.m == 'i' ? (['range', 's', 'svi', 'lo'].forEach(k => delete m[k]), m.m = 'c', true) : next(d, c, m, say);
  const no = cfg && /^no /i.test(t), w = (no ? t.slice(3) : t).split(' ');
  /* one command for several interfaces / both vty blocks */
  if (m.m == 'i' && m.po != null && !/^(interface|do) /i.test(t)) { const r = cPoRun(d, c, m, say); if (r != null) return r }
  if (m.m == 'i' && !/^interface /i.test(t) && (m.svir || m.range && d.t == 'rt')) {
    const list = m.svir || m.range, k = m.svir ? 'svi' : 'p', seen = new Set(), had = m.range;
    delete m.svir; delete m.range;
    let r;
    list.forEach(x => { m[k] = x; r = extra(d, c, m, s => { if (!seen.has(s)) { seen.add(s); say(s) } }) });
    if (m.m == 'i') { if (k == 'svi') { m.svir = list; m.svi = list[0] } else { m.range = had; m.p = list[0] } }
    return r
  }
  if (m.m == 'l' && m.line2) {
    const a = m.line, b = m.line2;
    delete m.line2;
    const r = extra(d, c, m, say);
    if (m.m == 'l') { m.line = b; extra(d, c, m, () => {}); m.line = a; m.line2 = b }
    return r
  }
  /* find it: this mode, then the modes above it, then global config */
  let mode = cMode(d, m), f = cFind(d, mode, w, no), up = m.x;
  if (!f && m.m == 'x' && !/^do /i.test(t)) {
    while (!f && up?.up) { up = up.up; f = cFind(d, 'x:' + up.k, w, no) }
    if (f) m.x = up;
    else { delete m.x; m.m = 'c'; return extra(d, c, m, say) }
  }
  if (!f && cfg && m.m != 'c' && (f = cFind(d, 'c', w, no))) {
    if (f.bad == null && f.sp.fl != '.') { ['range', 's', 'svi', 'lo', 'proto', 'line2'].forEach(k => delete m[k]); m.m = 'c' }
  }
  /* a 3650 before "ip routing" */
  if (m.m == 'c' && isL3m(d) && !d.l3 && !no && (/^rou/i.test(w[0]) && /^(rip|eig)/i.test(w[1] || '') || w[0].toLowerCase() == 'ip' && w[1]?.toLowerCase() == 'route')) return say('IP routing not enabled\nרמז: קודם מפעילים ניתוב בסוויץ\' עם הפקודה ip routing.'), true;
  if (!f) return next(d, c, m, say);
  if (f.bad != null) {
    /* a word of a command that the older layers know (show ip interface brief) */
    const lw = w.map(x => x.toLowerCase()), hit = (p, z) => (p.length == z.length || p.at(-1) == '*' && z.length > p.length) && z.every((x, i) => i >= p.length || p[i] == '*' || p[i] == x) && p[f.bad + z.length - lw.length] == lw[f.bad];
    if (/^(ping|traceroute)$/.test(lw[0]) || cOldP.some(p => hit(p, lw) || no && hit(p, ['no', ...lw]))) return next(d, c, m, say);
    return cCaret(d, m, say, f.bad + (no ? 1 : 0))
  }
  return cRun(d, m, f.sp, w, no, say, next, c)
}
function cRun(d, m, sp, w, no, say, next, c) {
  /* full spelling of the words, and of interface names */
  w = w.slice();
  sp.tk.forEach((t, i) => { if (w[i] == null) return; if (t == 'IF') w[i] = cIfName(d, w[i]); else if (!cIsVal(t)) w[i] = t });
  let line = w.join(' ').replace(/\b(loopback|vlan|port-channel|tunnel|null) (\d+)$/, (x, a, b) => sp.tk.includes('<0-4294967295>') ? cBig[a] + b : x);
  const cfg = m.m != '>' && m.m != '#', ok = () => { save(); draw(); return true };
  const X = { d, m, w, no, say, next, c, sp, line, ok, bad: i => cCaret(d, m, say, i + (no ? 1 : 0)), go: s => next(d, s, m, say) };
  if (sp.fn) {
    const r = CX[sp.fn](X);
    if (typeof r == 'string') return next(d, r, m, say);
    if (r) return true;
    line = X.line
  }
  if (sp.fl == '.') return next(d, c, m, say);
  if (!cfg) return true;
  const key = line.split(' ').slice(0, sp.key).join(' '), pos = '^&~'.includes(sp.fl) && sp.fl;
  snap();
  cPaths(d, m).forEach(path => {
    if (sp.fl == '^') path = '\u0001' + path;
    if (no) {
      const hit = xcDel(d, path, line) || w.length >= sp.key && xcDel(d, path, key);
      if (pos == '~' || pos == '&') xcAdd(d, path, 'no ' + key, 'no ' + key)
    } else {
      xcDel(d, path, 'no ' + key);
      if (pos != '~' || w.length > sp.key) xcAdd(d, path, line, key);
      else xcDel(d, path, key)
    }
  });
  if (sp.sub && !no) xEnter(m, sp.sub, (m.m == 'x' ? m.x.path + '\n' : '') + line);
  return ok()
}

/* ---------- running-config ---------- */
const XPRE = /^(no )?(service|boot|enable|aaa|security|clock|ip (name-server|cef|vrf|domain|source-route|bootp|finger|dhcp|multicast|inspect|options|gratuitous|arp|igmp|device)|ipv6 (cef|dhcp|access-list)|vrf|login|config-register|no ip|parser|archive|username|license|key |track|class-map|policy-map|crypto|zone|voice|vlan|spanning-tree|errdisable|system|sdm|switch|mls|vtp|udld|lacp|port-channel|dot1x|power|auto|flow|redundancy|arp|macro|lldp|cdp|time-range|telephony|dial-peer|hostname)/,
  XORDER = ['service', 'hostname', 'boot', 'enable', 'aaa', 'clock'];
function xcRender(d, path, ind) {
  return xcL(d, path).flatMap(l => [' '.repeat(ind) + l, ...xcRender(d, (path ? path + '\n' : '') + l, ind + 1)])
}
function cfgTable(d, next) {
  const base = next(d);
  if (d.t != 'rt' && d.t != 'sw') return base;
  let L = base.split('\n');
  /* IOS always has the console and vty lines, last in the config */
  const lines = [];
  for (let i; (i = L.findIndex(l => /^line /.test(l))) >= 0;) { let j = i + 1; while (L[j]?.[0] == ' ') j++; lines.push(L.splice(i, j - i)) }
  if (!lines.some(b => b[0] == 'line console 0')) lines.push(['line console 0']);
  if (d.t == 'rt' && !lines.some(b => b[0] == 'line aux 0')) lines.push(['line aux 0']);
  if (!lines.some(b => /^line vty/.test(b[0]))) lines.push(['line vty 0 4', ' login']);
  L.push(...lines.sort((a, b) => ['c', 'a', 'v'].indexOf(a[0][5]) - ['c', 'a', 'v'].indexOf(b[0][5]) || (parseInt(a[0].slice(9)) || 0) - (parseInt(b[0].slice(9)) || 0)).flat());
  const conAt = () => { const i = L.indexOf('line console 0'); if (i >= 0) L[i] = 'line con 0' };
  const x = d.xc || {}, keep = /^ switchport port-security( mac-address sticky)?$/, over = (body, add) => body.filter(b => !add.some(a => a == b || !keep.test(b) && a.startsWith(b + ' ')));
  /* lines inside blocks that the older layers print */
  for (const path in x) {
    if (!path || path[0] == '\u0001' || path.includes('\n') || xcL(d, '').includes(path)) continue;
    const add = xcRender(d, path, 1);
    if (!add.length) continue;
    if (/^vlan /.test(path) && !L.includes(path)) { const i = L.findIndex(l => /^interface /.test(l)); L.splice(i < 0 ? L.length : i, 0, path, ...add); continue }
    if (L.includes(path)) blockEdit(L, path, b => over(b, add).concat(add));
    else if (/^interface /.test(path)) blockAdd(L, path, add, /^(router |ip |ipv6 |access-list|line |snmp|logging|ntp )/)
  }
  /* global lines */
  const g = xcL(d, ''), pre = [], post = [];
  g.forEach(l => (XPRE.test(l) ? pre : post).push([l, ...xcRender(d, l, 1)]));
  L = L.filter(b => b[0] == ' ' || !g.some(a => a == b || a.startsWith(b + ' ')));
  const rank = l => { const i = XORDER.indexOf(l.replace(/^no /, '').split(' ')[0]); return i < 0 ? 99 : i };
  pre.sort((a, b) => rank(a[0]) - rank(b[0]));
  const at = L.findIndex(l => /^interface /.test(l));
  const vif = post.filter(b => /^interface /.test(b[0])), rest = post.filter(b => !vif.includes(b));
  let end = L.findIndex(l => /^line /.test(l));
  L.splice(end < 0 ? L.length : end, 0, ...rest.flat());
  L.splice(at < 0 ? 1 : at, 0, ...vif.flat());
  L.splice(at < 0 ? 1 : at, 0, ...pre.flat());
  conAt();
  return L.join('\n')
}

/* ---------- help (?) and prompts ---------- */
const cMd1 = md => md == 'e' ? ['>', '#'] : [md[0] == 'x' || md[0] == 'r' ? md[0] : md];
function helpModesTable(j, next) {
  const h = CMODES.get(j);
  return h ? [...new Set(h.flatMap(([m]) => cMd1(m)).concat(cOld.has(j) ? next(j) : []))] : next(j)
}
function helpOKTable(j, d, next) {
  const h = CMODES.get(j);
  return h ? h.some(([, dv]) => cDevOK(dv, d)) || cOld.has(j) && next(j, d) : next(j, d)
}
const cOld = new Set(cKnown);
/* only the commands of this sub-mode / routing protocol, on this kind of device */
const helpPoolT = helpPool;
helpPool = function(d, m0) {
  const m = modes[d.id] || {}, md = m0 || m.m || '>', full = md == 'x' || md == 'r' ? cMode(d, { ...m, m: md }) : md;
  if (md == 'x') return CMDS.filter(p => (CMODES.get(p.join(' ')) || []).some(([q, dv]) => q == full && cDevOK(dv, d))).concat([['do'], ['exit'], ['end']]);
  const L = helpPoolT(d, m0);
  const mine = p => { const j = p.join(' '), h = CMODES.get(j); return !h || cOld.has(j) || h.some(([q, dv]) => (q == full || q == 'e' && (md == '>' || md == '#')) && cDevOK(dv, d)) };
  const out = L.filter(mine);
  if (md != 'r') return out;
  const have = new Set(out);
  return out.concat(CMDS.filter(p => !have.has(p) && (CMODES.get(p.join(' ')) || []).some(([q, dv]) => q == full && cDevOK(dv, d))))
};
function promptTable(d, next) {
  const m = modes[d.id];
  if (m?.q) return m.q.q[m.q.v.length][0];
  if (!m || m.rem || m.rs || m.xp || m.ask || d.t != 'rt' && d.t != 'sw') return next(d);
  if (m.m == 'x' && m.x) return d.name + '(' + (CMODE[m.x.k] || 'config') + ')#';
  if (m.m == 'i' && m.po != null) return d.name + '(config-if Po' + m.po + ')#';
  return next(d)
}
