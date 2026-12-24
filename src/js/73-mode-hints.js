/* A hint after "% Invalid input": the command is right but typed in the wrong mode, or a word has an extra / missing "s".
   cmdHint(d, line) returns the hint ('' = nothing sure to say). Shown in the terminal (runHints) and live under the command line (explain). */
const HINT_EXEC = /^(show|ping|traceroute|clear|copy|write|debug|undebug|reload|erase|delete|dir)( |$)/;
function hintValid(d, c, md) {
  const v = check(c, d, md);
  if (!v.t) return false;
  if (!/^show /.test(v.t)) return true;
  /* check() lets some wrong last words pass, so a show command is really tried (it changes nothing) */
  const o = [];
  try { if (!extra(d, v.t, { m: md, p: 0 }, s => o.push(s))) return false } catch (e) { return false }
  return !/^\s*\^|% (Invalid|Incomplete|Ambiguous|Unrecognized)/m.test(o.join('\n'))
}
/* the same line with one word that lost or got a final "s" */
function hintSpell(d, c, md) {
  const w = c.split(/\s+/);
  for (let i = w.length - 1; i > 0; i--) {
    if (!/^[a-z-]{4,}$/i.test(w[i])) continue;
    const t = w.map((x, j) => j != i ? x : /s$/i.test(x) ? x.slice(0, -1) : x + 's').join(' ');
    if (hintValid(d, t, md)) return t
  }
  return null
}
/* a missing space: vlan20 -> vlan 20, add10.0.0.1 -> add 10.0.0.1. Only when a command word fits exactly there
   (names the user made up, passwords, free text and interface names like vlan20 / gi0/1 are left alone). Returns {t: the fixed line, i: which word} or null */
function hintSpace(d, c, md) {
  if (/[|?]/.test(c)) return null;
  const w = c.split(/\s+/), cfg = md != '>' && md != '#';
  for (let i = 0; i < w.length; i++) {
    if (i && /^(password|secret|key-string|remark|description|banner|name|hostname|location|contact)$/i.test(w[i - 1])) return null;
    const r = w[i].match(/^([a-z][a-z-]+)(\d[\d.,:/-]*[a-z]?)$/i);
    if (!r) continue;
    const k = r[1].toLowerCase(), t = [...w.slice(0, i), r[1], r[2], ...w.slice(i + 1)];
    for (const q of cfg && md != 'c' ? [md, 'c'] : [md]) {
      const wk = helpWalk(d, q, w, i);
      if (!wk) continue;
      const L = wk.words.map(x => x.toLowerCase()), free = wk.pool.some(p => pt(p, i) == '*');
      if (L.includes(w[i].toLowerCase()) || L.includes('loopback') || wk.more.some(x => tabPorts(d).includes(x))) break;
      if (!(L.includes(k) || !free && L.filter(x => x.startsWith(k)).length == 1)) continue;
      if (checkIn(t.join(' '), poolOf(d, q)).t) return { t: t.join(' '), i }
    }
  }
  return null
}
function cmdHint(d, line) {
  const m = modes[d.id], c0 = line.trim();
  if (d.t != 'rt' && d.t != 'sw' || !c0 || /[?|]/.test(c0) || m && (m.ask || m.xp || m.q || m.rem || m.rs)) return '';
  const md = m?.m || '>', cfg = md != '>' && md != '#', dw = cfg && /^do\s+/i.test(c0), c = c0.replace(/^do\s+/i, ''), pre = dw ? 'do ' : '';
  const first = check(c.split(/\s+/)[0], d, '#'), ex = HINT_EXEC.test((first.t || check(c, d, '#').t || c).toLowerCase()) || /^sh(o|ow)?\s/i.test(c);
  const sp = hintSpace(d, c, dw ? '#' : md);
  if (sp) return 'חסר רווח. כותבים: ' + pre + sp.t;
  if (ex) {
    if (/^show\s+(current|pending)\b/i.test(c) && m?.x?.k == 'mst') return '';
    const here = !cfg || dw, run = cfg ? '#' : md;
    if (md == '>' && !dw && !cWhere(d, c).includes('>') && cWhere(d, c).includes('#')) return 'קודם כותבים enable, ואז: ' + c;
    if (here && hintValid(d, c, run)) return '';
    const good = hintValid(d, c, '#') ? c : hintSpell(d, c, '#');
    if (!good) return '';
    const typo = good != c;
    if (cfg && !dw) return (typo ? 'שתי בעיות: יש טעות באות אחת, והפקודה לא עובדת במצב הגדרות' : 'הפקודה לא עובדת במצב הגדרות') + '. צאו עם end, או כתבו: do ' + good;
    if (md == '>' && !hintValid(d, good, '>')) return 'קודם כותבים enable, ואז: ' + good;
    return typo ? 'טעות באות אחת. כותבים: ' + pre + good : ''
  }
  /* a configuration command: does it belong to another mode? (76-cli-modes.js) */
  if (dw) return '';
  if (md == '>' && !cWhere(d, c).includes('>') && cWhere(d, c).includes('#')) return 'קודם כותבים enable, ואז: ' + c;
  if (md == 'a') {
    const ext = isExt(m.aid);
    if (!ext && /^(\d+\s+)?(permit|deny)\s+(ip|tcp|udp|icmp|ospf|eigrp|gre|esp)\s/i.test(c)) return 'ACL רגיל (standard) בודק רק את כתובת המקור. לפרוטוקול, יעד ופורט צריך: ip access-list extended NAME';
    if (ext && /^(\d+\s+)?(permit|deny)\s+(any|host\s+\S+|\d+\.\S+(\s+\d+\.\S+)?)$/i.test(c)) return 'ב-ACL מורחב (extended) כותבים פרוטוקול, מקור ויעד, למשל: permit ip any any'
  }
  const W = modeWrong(d, c);
  return W ? modeHint(d, c, W) : ''
}
/* layer of run() - priority order: 90-layers.js */
function runHints(d, line, next) {
  if (d.t != 'rt' && d.t != 'sw') return next(d, line);
  const m = modes[d.id], md = m?.m, c = line.trim();
  /* show / ping / copy... in a configuration mode need "do", as in IOS */
  if (m && md && md != '>' && md != '#' && !/^do\s/i.test(c)) {
    const f = check(c.split(/\s+/)[0], d, '#').t || '', h = HINT_EXEC.test(f) || /^sh(o|ow)?\s/i.test(c) || HINT_EXEC.test(check(c, d, '#').t || '') ? cmdHint(d, line) : '';
    if (h) {
      const pr = md == 'x' ? promptText(d) : cPrompt(d, m);
      out(d, pr + ' ' + c + '\n' + ' '.repeat(pr.length + 1) + '^\n' + CARET + '\n' + 'רמז: ' + h + '\n');
      return prompt_()
    }
  }
  /* switchport trunk native vlan99: refused also where the command takes free words, so it is never accepted without doing anything */
  if (m && !m.ask && !m.xp && !m.q && !m.rem && !m.rs) {
    const dw = md != '>' && md != '#' && /^do\s/i.test(c), sp = hintSpace(d, c.replace(/^do\s+/i, ''), dw ? '#' : md || '>');
    if (sp) {
      const pr = echoPr(d), at = [...c.matchAll(/\S+/g)][sp.i + dw].index;
      out(d, pr + ' ' + c + '\n' + ' '.repeat(pr.length + 1 + at) + '^\n' + CARET + '\n' + 'רמז: ' + cmdHint(d, line) + '\n');
      return prompt_()
    }
  }
  /* a command of another mode is refused, with the name of its mode */
  if (m && md && md != '>' && md != '#') {
    const W = modeWrong(d, c), h = W && modeHint(d, c, W);
    if (h) {
      const pr = md == 'x' ? promptText(d) : cPrompt(d, m);
      out(d, pr + ' ' + c + '\n' + ' '.repeat(pr.length + 1) + '^\n' + CARET + '\n' + 'רמז: ' + h + '\n');
      return prompt_()
    }
  }
  const was = m && JSON.stringify(m), leave = m && !m.ask && !m.q && !m.rem && !m.rs && modeLeaves(d, c, mKey(d));
  const n = (logs[d.id] || '').length, r = next(d, line);
  if ((modes[d.id]?.m || '>') === (md || '>') && /% Invalid input/.test((logs[d.id] || '').slice(n).split('\n').slice(-3).join('\n'))) {
    const h = cmdHint(d, line);
    if (h) out(d, 'רמז: ' + h + '\n')
  }
  /* as in IOS: a global command typed in a sub-mode also goes back to global configuration */
  if (leave && modes[d.id] && JSON.stringify(modes[d.id]) == was && !/^% |\n% /.test((logs[d.id] || '').slice(n))) { modes[d.id] = { m: 'c', p: 0 }; prompt_() }
  return r
}
const explainHint0 = explain;
explain = function(d, line) { const h = cmdHint(d, line); return h ? 'רמז: ' + h : explainHint0(d, line) };
