/* "שיעורים" tab in the learning window: lesson list by topic, lesson page, quiz (data in 51-lessons-data.js).
   A lesson is marked done (✓, 'ls-<id>' in netlab-done) when every quiz question was answered right. */
/* English words, numbers, prefixes (/8) and ranges (10.0.0.0 – 10.255.255.255) stay left-to-right inside the Hebrew text */
const LS_LTR = /\/?[A-Za-z0-9][A-Za-z0-9.\/:#*_+=-]*(?:(?: | ?– ?)\/?[A-Za-z0-9][A-Za-z0-9.\/:#*_+=-]*)*/g;
const lsRun = p => esc(p).replace(LS_LTR, m => { if (/^\d+$/.test(m)) return m; const t = m.match(/[.:=-]+$/)?.[0] || ''; return `<bdi dir="ltr">${m.slice(0, m.length - t.length)}</bdi>${t}` });
const lsTxt = s => String(s).split('`').map((p, i) => i % 2 ? `<code dir="ltr">${esc(p)}</code>` : lsRun(p)).join('');
function lsParts(parts) {
  let h = '', ul = '';
  const flush = () => { if (ul) { h += '<ul>' + ul + '</ul>'; ul = '' } };
  for (const p of parts) {
    if (Array.isArray(p)) { flush(); h += '<table class="lst"><tr>' + p[0].map(c => `<th>${lsTxt(c)}</th>`).join('') + '</tr>' + p.slice(1).map(r => '<tr>' + r.map(c => `<td>${lsTxt(c)}</td>`).join('') + '</tr>').join('') + '</table>'; continue }
    if (p.startsWith('## ')) { flush(); h += `<h5>${lsTxt(p.slice(3))}</h5>`; continue }
    if (p.startsWith('- ')) { ul += `<li>${lsTxt(p.slice(2))}</li>`; continue }
    flush(); h += `<p>${lsTxt(p)}</p>`
  }
  flush();
  return h
}
const lsOrder = () => (typeof CATS != 'undefined' ? CATS : ['יסודות']).flatMap(c => LESSONS.filter(l => l.cat == c)).concat(LESSONS.filter(l => typeof CATS == 'undefined' || !CATS.includes(l.cat)));
function lsList(pane) {
  const done = DONE(), all = lsOrder(), n = all.filter(l => done['ls-' + l.id]).length;
  const cats = [...new Set(all.map(l => l.cat))];
  pane.innerHTML = `<p>שיעורים קצרים על כל נושאי ה-CCNA, מהבסיס. בכל שיעור: הסבר, פקודות חשובות, טעויות נפוצות, חידון קצר ותרגול בסימולטור. מומלץ ללכת לפי הסדר.</p>
<div class="lprog"><div style="width:${Math.round(n * 100 / all.length)}%"></div></div><p class="lprogt">סיימתם ${n} מתוך ${all.length} שיעורים</p>` +
    cats.map(c => { const L = all.filter(l => l.cat == c); return `<h4>${esc(c)} <small>${L.filter(l => done['ls-' + l.id]).length}/${L.length}</small></h4>` + L.map(l => `<button class="lx${done['ls-' + l.id] ? ' done' : ''}" data-ls="${l.id}"><b><span>${done['ls-' + l.id] ? '✓ ' : ''}${lsTxt(l.title)}</span><i class="lv lmin">${l.min} דק'</i></b><span>${lsTxt(l.sum)}</span></button>`).join('') }).join('');
  pane.querySelectorAll('[data-ls]').forEach(b => b.onclick = () => lsShow(pane, b.dataset.ls));
  pane.dataset.view = 'list'
}
function lsShow(pane, id) {
  const all = lsOrder(), i = all.findIndex(l => l.id == id), L = all[i];
  if (!L) return lsList(pane);
  try { localStorage.setItem('netlab-lesson', id) } catch (e) {}
  const prev = all[i - 1], next = all[i + 1];
  const quiz = L.quiz.map(([q, opts, ok, why], k) => {
    const order = opts.map((o, j) => j).sort(() => Math.random() - .5);
    return `<div class="lq" data-q="${k}"><b>${k + 1}. ${lsTxt(q)}</b><div class="lqo">${order.map(j => `<button data-o="${j}" data-ok="${j == ok ? 1 : 0}"><span>${lsTxt(opts[j])}</span></button>`).join('')}</div><div class="lqw" hidden>${lsTxt(why)}</div></div>`
  }).join('');
  const exs = (L.ex || []).map(e => EXS.find(x => x.id == e)).filter(Boolean);
  pane.innerHTML = `<div class="lsnav"><button class="lsback">→ כל השיעורים</button><span>${esc(L.cat)} · ${L.min} דקות קריאה</span></div>
<h3 class="lsh">${lsTxt(L.title)}</h3><div class="lsbody">${lsParts(L.parts)}</div>` +
    (L.cmds?.length ? `<h5>פקודות חשובות</h5><table class="lst lsc">${L.cmds.map(([c, d]) => `<tr><td><code dir="ltr">${esc(c)}</code></td><td>${lsTxt(d)}</td></tr>`).join('')}</table>` : '') +
    (L.err?.length ? `<div class="lsbox lserr"><b>⚠️ טעויות נפוצות</b><ul>${L.err.map(e => `<li>${lsTxt(e)}</li>`).join('')}</ul></div>` : '') +
    (L.tip ? `<div class="lsbox lstip"><b>🎯 טיפ למבחן</b><div>${lsTxt(L.tip)}</div></div>` : '') +
    `<h5>בדקו את עצמכם</h5>${quiz}<div class="lsdone" hidden>✓ כל הכבוד! סיימתם את השיעור</div>` +
    (exs.length || L.sub ? `<h5>תרגול בסימולטור</h5><div class="lsex">${exs.map(e => `<button data-ex="${e.id}"><span>▶ ${lsTxt(e.title)}</span></button>`).join('')}${L.sub ? '<button data-subtab="1">▶ מחשבון וחידון Subnetting</button>' : ''}</div>` : '') +
    `<div class="lsfoot">${next ? `<button class="lsgo" data-go="${next.id}"><span>השיעור הבא: ${lsTxt(next.title)} ←</span></button>` : ''}${prev ? `<button data-go="${prev.id}"><span>→ ${lsTxt(prev.title)}</span></button>` : ''}</div>`;
  pane.scrollTop = 0;
  pane.dataset.view = id;
  pane.querySelector('.lsback').onclick = () => { try { localStorage.removeItem('netlab-lesson') } catch (e) {} lsList(pane); pane.scrollTop = 0 };
  pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => lsShow(pane, b.dataset.go));
  pane.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { document.getElementById('learnbox')?.remove(); taskOpen('ex', b.dataset.ex) });
  pane.querySelectorAll('[data-subtab]').forEach(b => b.onclick = () => document.querySelector('#learnbox .ltabs [data-t=sub]')?.click());
  const solved = new Set();
  pane.querySelectorAll('.lq').forEach(q => q.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (q.classList.contains('right')) return;
    const good = b.dataset.ok == '1';
    b.classList.add(good ? 'good' : 'bad');
    if (!good) { b.disabled = true; return }
    q.classList.add('right');
    q.querySelector('.lqw').hidden = false;
    solved.add(q.dataset.q);
    if (solved.size == L.quiz.length) { markDone('ls-' + L.id); pane.querySelector('.lsdone').hidden = false }
  }))
}
const learnOpen52 = learnOpen;
learnOpen = function (tab) {
  if (arranging || document.getElementById('learnbox')) return;
  const want = tab || ltab() || 'ls';
  learnOpen52(want == 'ls' ? 'ex' : want);
  const m = document.getElementById('learnbox');
  if (!m) return;
  const bar = m.querySelector('.ltabs'), btn = document.createElement('button');
  btn.dataset.t = 'ls'; btn.textContent = 'שיעורים';
  bar.prepend(btn);
  const pane = document.createElement('div');
  pane.className = 'lpane'; pane.dataset.p = 'ls';
  m.querySelector('.lhead').after(pane);
  const showLs = () => {
    m.querySelectorAll('.ltabs button').forEach(b => b.classList.toggle('on', b == btn));
    m.querySelectorAll('.lpane').forEach(p => p.hidden = p != pane);
    try { localStorage.setItem('netlab-learn-tab', 'ls') } catch (e) {}
  };
  btn.onclick = showLs;
  let last = null;
  try { last = localStorage.getItem('netlab-lesson') } catch (e) {}
  if (last && LESSONS.some(l => l.id == last)) lsShow(pane, last); else lsList(pane);
  pane.hidden = want != 'ls';
  if (want == 'ls') showLs()
};
