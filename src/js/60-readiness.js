/* "מוכנות" tab: how ready you are in each of the 6 official CCNA (200-301) domains.
   Per domain: lessons done, exercises + faults solved, and exam answers (the last 30 in that domain,
   netlab-dom = {domain: '1011...'}). DOMS[].w = the official weight of the domain in the exam. */
const DOMS = [
  { id: 1, w: 20, name: 'יסודות הרשת', en: 'Network Fundamentals' },
  { id: 2, w: 20, name: 'גישה לרשת', en: 'Network Access' },
  { id: 3, w: 25, name: 'קישוריות IP', en: 'IP Connectivity' },
  { id: 4, w: 10, name: 'שירותי IP', en: 'IP Services' },
  { id: 5, w: 15, name: 'יסודות האבטחה', en: 'Security Fundamentals' },
  { id: 6, w: 10, name: 'אוטומציה ותכנות', en: 'Automation and Programmability' },
];
const DOM_CAT = { 'יסודות': 1, 'סוויצ\'ים ו-VLAN': 2, 'ניתוב': 3, 'OSPF': 3, 'שירותי IP': 4, 'אבטחה': 5, 'IPv6': 1, 'אלחוט ואוטומציה': 2, 'סיכום': 3 };
/* items whose official domain differs from their topic here */
const DOM_LS = { fhrp: 3, intervlan: 3, automation: 6, wireless: 2, ipv6b: 3, mgmt2: 4 };
const DOM_EX = { hsrp: 3, ospfv3: 3, svi: 3, l3sw: 3, ssh: 4 };
const DOM_FL = { shut: 1, gw: 1, mask: 1, ip: 1, dupip: 1, rmask: 1, speed: 1, vlan: 2, acl: 5, icmp: 5 };
const domLs = l => DOM_LS[l.id] || DOM_CAT[l.cat] || 1;
const domEx = e => DOM_EX[e.id] || DOM_CAT[e.cat] || 1;
const domFl = f => DOM_FL[f.k] || 3;
let domQMap = null;
/* exam question -> domain (lesson questions follow their lesson) */
function domQ(q) {
  if (!domQMap) { domQMap = new Map(); LESSONS.forEach(l => (l.quiz || []).forEach(x => domQMap.set(x[0], domLs(l)))) }
  const t = q[0] + ' ' + q[1].join(' ');
  if (domQMap.has(q[0])) return domQMap.get(q[0]);
  if (/SDN|REST|JSON|Ansible|Northbound/.test(t)) return 6;
  if (/HSRP|OSPFv3/.test(t)) return 3;
  return DOM_CAT[q[4]] || 1
}
const domGet = () => { try { return JSON.parse(localStorage.getItem('netlab-dom')) || {} } catch (e) { return {} } };
/* called when an exam ends */
function domSave(items) {
  const o = domGet();
  items.forEach(it => { const d = domQ(it.q); o[d] = ((o[d] || '') + (examRight(it) ? 1 : 0)).slice(-30) });
  try { localStorage.setItem('netlab-dom', JSON.stringify(o)) } catch (e) {}
}
function domStats() {
  const done = DONE(), ans = domGet();
  return DOMS.map(D => {
    const ls = LESSONS.filter(l => domLs(l) == D.id), ex = EXS.filter(e => domEx(e) == D.id), fl = FAULTS1().filter(f => domFl(f) == D.id), a = String(ans[D.id] || '');
    const r = { D, ls, ex, fl, lsN: ls.filter(l => done['ls-' + l.id]).length, prN: ex.filter(e => done['ex-' + e.id]).length + fl.filter(f => done['tr-' + f.k]).length, prT: ex.length + fl.length, qN: a.length, qOk: a.split('1').length - 1 };
    /* few answers do not prove much: below 10 answers the exam part grows slowly */
    const parts = [[.3, r.lsN / ls.length], [.4, r.qOk / Math.max(10, r.qN)]];
    if (r.prT) parts.push([.3, r.prN / r.prT]);
    r.pct = Math.round(100 * parts.reduce((s, [w, v]) => s + w * v, 0) / parts.reduce((s, [w]) => s + w, 0));
    return r
  })
}
const domCls = p => p >= 85 ? 'good' : p >= 50 ? 'mid' : 'bad';
/* the most useful next step in a domain */
function domNext(r) {
  const done = DONE(), l = r.ls.find(x => !done['ls-' + x.id]), LV = ['מתחילים', 'בינוני', 'מתקדם'];
  const e = r.ex.filter(x => !done['ex-' + x.id]).sort((a, b) => LV.indexOf(a.lvl) - LV.indexOf(b.lvl))[0];
  if (l && r.lsN <= r.ls.length * (r.prT ? r.prN / r.prT : 1) + .5) return { t: 'שיעור: ' + l.title, go: 'ls', id: l.id };
  if (e) return { t: 'תרגיל: ' + e.title, go: 'ex', id: e.id };
  if (l) return { t: 'שיעור: ' + l.title, go: 'ls', id: l.id };
  return { t: 'שאלות מבחן בתחום הזה', go: 'q', id: r.D.id }
}
function domRender(pane) {
  const R = domStats(), all = Math.round(R.reduce((s, r) => s + r.pct * r.D.w, 0) / 100);
  const weak = R.slice().sort((a, b) => (100 - b.pct) * b.D.w - (100 - a.pct) * a.D.w)[0];
  pane.innerHTML = `<p>כמה אתם מוכנים בכל אחד מ-6 התחומים של מבחן ה-CCNA (200-301). האחוז מחושב מהשיעורים, התרגילים והתקלות שסיימתם, ומהתשובות במבחני התרגול.</p>
<div class="exres ${domCls(all)}"><b>${all}%</b><span>מוכנות כללית, לפי המשקל של כל תחום במבחן</span>${all < 85 ? `<span class="domfocus">הכי כדאי להתמקד עכשיו: <b>${esc(weak.D.name)}</b></span>` : '<span>נראה מצוין! המשיכו עם מבחנים מלאים.</span>'}</div>` +
    R.map(r => {
      const n = domNext(r);
      return `<div class="domc" data-dom="${r.D.id}"><div class="domh"><span><b>${esc(r.D.name)}</b> ${LANG == 'en' ? '' : `<small dir="ltr">${r.D.en}</small>`}</span><i>${r.D.w}% מהמבחן</i><b class="${domCls(r.pct)}">${r.pct}%</b></div>
<div class="lprog"><div class="p-${domCls(r.pct)}" style="width:${r.pct}%"></div></div>
<div class="doms"><span>שיעורים ${r.lsN}/${r.ls.length}</span>${r.prT ? `<span>תרגילים ותקלות ${r.prN}/${r.prT}</span>` : ''}<span>${r.qN ? `תשובות נכונות ${r.qOk}/${r.qN}` : 'עוד לא ענית על שאלות מבחן'}</span></div>
<div class="domb"><button data-go="${n.go}" data-id="${n.id}"><span>▶ ${lsTxt(n.t)}</span></button>${n.go == 'q' ? '' : `<button data-go="q" data-id="${r.D.id}"><span>10 שאלות</span></button>`}</div></div>`
    }).join('') + '<p class="exnote">זו הערכה לפי התרגול ב-NetLab, לא ציון רשמי. המשקלים הם לפי נושאי המבחן ש-Cisco פרסמה.</p>';
  pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    const m = document.getElementById('learnbox'), id = b.dataset.id;
    if (b.dataset.go == 'ex') { m.remove(); taskOpen('ex', id) }
    else if (b.dataset.go == 'ls') { m.querySelector('.ltabs [data-t=ls]').click(); lsShow(m.querySelector('[data-p=ls]'), id) }
    else { m.querySelector('.ltabs [data-t=exam]').click(); examRun(m.querySelector('[data-p=exam]'), examBank().filter(q => domQ(q) == +id), 10, 12) }
  })
}
/* one more tab in the learning window. add(key, title, draw): draw(pane) runs every time the tab opens */
function learnTab(key, title, drawTab) {
  const learnPrev = learnOpen;
  learnOpen = function (tab) {
    if (arranging || document.getElementById('learnbox')) return;
    const want = tab || ltab() || 'ls';
    learnPrev(want == key ? 'ex' : want);
    const m = document.getElementById('learnbox');
    if (!m) return;
    const btn = document.createElement('button'), pane = document.createElement('div');
    btn.dataset.t = key; btn.textContent = title;
    m.querySelector('.ltabs').append(btn);
    pane.className = 'lpane'; pane.dataset.p = key; pane.hidden = true;
    m.querySelector('.lbox').append(pane);
    btn.onclick = () => {
      m.querySelectorAll('.ltabs button').forEach(b => b.classList.toggle('on', b == btn));
      m.querySelectorAll('.lpane').forEach(p => p.hidden = p != pane);
      try { localStorage.setItem('netlab-learn-tab', key) } catch (e) {}
      drawTab(pane)
    };
    if (want == key) btn.onclick()
  }
}
learnTab('ready', 'מוכנות', domRender);
