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
function cmdHint(d, line) {
  const m = modes[d.id], c0 = line.trim();
  if (d.t != 'rt' && d.t != 'sw' || !c0 || /[?|]/.test(c0) || m && (m.ask || m.xp || m.q || m.rem || m.rs)) return '';
  const md = m?.m || '>', cfg = md != '>' && md != '#', dw = cfg && /^do\s+/i.test(c0), c = c0.replace(/^do\s+/i, ''), pre = dw ? 'do ' : '';
  const first = check(c.split(/\s+/)[0], d, '#'), ex = HINT_EXEC.test((first.t || check(c, d, '#').t || c).toLowerCase()) || /^sh(o|ow)?\s/i.test(c);
  if (ex) {
    if (/^show\s+(current|pending)\b/i.test(c) && m?.x?.k == 'mst') return '';
    const here = !cfg || dw, run = cfg ? '#' : md;
    if (here && hintValid(d, c, run)) return '';
    const good = hintValid(d, c, '#') ? c : hintSpell(d, c, '#');
    if (!good) return '';
    const typo = good != c;
    if (cfg && !dw) return (typo ? 'שתי בעיות: יש טעות באות אחת, והפקודה לא עובדת במצב הגדרות' : 'הפקודה לא עובדת במצב הגדרות') + '. צאו עם end, או כתבו: do ' + good;
    if (md == '>' && !hintValid(d, good, '>')) return 'קודם כותבים enable, ואז: ' + good;
    return typo ? 'טעות באות אחת. כותבים: ' + pre + good : ''
  }
  const t = check(c, d, md).t || check(c, d, 'c').t, hm = t && helpModes(t) || [];
  /* other commands of > and # that helpModes does not know */
  if (/^(ssh|telnet|more|verify|disconnect|resume|test|release|renew|license|login|logout|terminal|where|who|lock|send|setup|connect|mkdir|rmdir|rename|cd|pwd|archive|calendar|squeeze|format|help|enable|disable)\b/.test(t || '')) return '';
  if (!hm.length || hm.includes(md) || md == 'x' || cfg && md != 'c') return '';
  if (hm.includes('#')) return md == '>' ? 'קודם כותבים enable, ואז: ' + c : '';
  if (md == 'c') return hm.includes('i') && /^(no )?(shutdown|ip address|duplex|speed|switchport|encapsulation|description|channel-group|standby)/.test(t) ? 'זו פקודה של ממשק. קודם נכנסים לממשק, למשל: interface g0/0' : '';
  if (!hm.includes('c')) return '';
  return (md == '>' ? 'זו פקודת הגדרה. קודם כותבים enable ואז conf t, ואז: ' : 'זו פקודת הגדרה. קודם כותבים conf t, ואז: ') + c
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
  const n = (logs[d.id] || '').length, r = next(d, line);
  if (modes[d.id]?.m === md && /% Invalid input/.test((logs[d.id] || '').slice(n).split('\n').slice(-3).join('\n'))) {
    const h = cmdHint(d, line);
    if (h) out(d, 'רמז: ' + h + '\n')
  }
  return r
}
const explainHint0 = explain;
explain = function(d, line) { const h = cmdHint(d, line); return h ? 'רמז: ' + h : explainHint0(d, line) };
