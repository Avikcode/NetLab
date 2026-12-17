/* Save labs as files in a folder the user picks (Settings → "שמירת מעבדות בתיקייה").
   Desktop app: window.netlabFS from desktop/preload.js (real folder on disk).
   Browser (Chrome/Edge): File System Access API, the folder handle is kept in IndexedDB.
   Each lab is ONE file "<lab name>.netlab" (JSON), found again by the lab's id (S.uid). While
   "שמירה אוטומטית" is on, every FOLD.every seconds the open lab is compared with what was written
   last; only a change rewrites that same file. A renamed lab renames its file. Files from the folder open through openLinkBox (new tab or existing). */
const FOLD = (() => { try { return JSON.parse(localStorage.getItem('netlab-folder')) || {} } catch (e) { return {} } })();
const foldSave = () => { try { localStorage.setItem('netlab-folder', JSON.stringify(FOLD)) } catch (e) {} };
const fileName = j => ((T.names?.[j] || '').trim() || 'מעבדה ' + (j + 1)).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 80) + '.netlab';

/* browser side: a folder handle in IndexedDB */
const idb = (mode, fn) => new Promise((ok, no) => {
  const r = indexedDB.open('netlab-fs', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('h');
  r.onerror = () => no(r.error);
  r.onsuccess = () => { const t = r.result.transaction('h', mode), q = fn(t.objectStore('h')); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error) }
});
const BFS = {
  ok: typeof window.showDirectoryPicker == 'function',
  async dir(ask) {
    const h = await idb('readonly', s => s.get('dir'));
    if (!h) return null;
    let p = await h.queryPermission({ mode: 'readwrite' });
    if (p != 'granted' && ask) p = await h.requestPermission({ mode: 'readwrite' });
    return p == 'granted' ? h : null
  },
  async pick() { const h = await showDirectoryPicker({ mode: 'readwrite', id: 'netlab' }); await idb('readwrite', s => s.put(h, 'dir')); return h.name },
  async write(name, text) { const d = await this.dir(false); if (!d) return false; const f = await d.getFileHandle(name, { create: true }), w = await f.createWritable(); await w.write(text); await w.close(); return true },
  async list() { const d = await this.dir(true); if (!d) return null; const o = []; for await (const [n, h] of d.entries()) if (h.kind == 'file' && /\.netlab$/i.test(n)) { const f = await h.getFile(); o.push({ name: n, mtime: f.lastModified }) } return o },
  async read(name) { const d = await this.dir(true); return (await (await d.getFileHandle(name)).getFile()).text() },
  async del(name) { const d = await this.dir(false); if (d) try { await d.removeEntry(name) } catch (e) {} }
};
/* one interface for both */
const FSX = window.netlabFS ? {
  kind: 'app', ok: true,
  pick: async () => { const p = await netlabFS.pick(); if (p) FOLD.path = p; return p },
  write: (n, t) => FOLD.path ? netlabFS.write(FOLD.path, n, t) : Promise.resolve(false),
  list: () => FOLD.path ? netlabFS.list(FOLD.path) : Promise.resolve(null),
  read: n => netlabFS.read(FOLD.path, n),
  del: n => FOLD.path && netlabFS.remove ? netlabFS.remove(FOLD.path, n) : null,
  show: () => FOLD.path && netlabFS.reveal(FOLD.path)
} : {
  kind: 'web', ok: BFS.ok,
  pick: async () => { const n = await BFS.pick(); FOLD.path = n; return n },
  write: (n, t) => BFS.write(n, t), list: () => BFS.list(), read: n => BFS.read(n), del: n => BFS.del(n), show: null
};

/* every lab has its own id (kept inside the lab), so it always goes to the same file,
   even after a rename or when tabs move; FOLD.files maps id -> file name */
FOLD.files = FOLD.files || {};
const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function labUid(j) {
  if (j == T.i) { if (!S.uid) { S.uid = newUid(); save() } return S.uid }
  const o = JSON.parse(T.l[j] || '{}');
  if (!o.uid) { o.uid = newUid(); T.l[j] = JSON.stringify(o); save() }
  return o.uid
}
function labFile(j) {
  const o = JSON.parse(T.l[j] || '{"d":[],"l":[]}');
  (o.d || []).forEach(x => delete x.log);
  return JSON.stringify({ app: 'NetLab', v: 1, name: (T.names?.[j] || '').trim(), uid: o.uid, lab: { d: o.d || [], l: o.l || [], n: o.n, v2: 1, t: o.t || [] } }, null, 1)
}
const written = {};
/* write lab j to its file only if something changed since the last write (force: always) */
async function foldWrite(j, force) {
  if (!FOLD.path || !FSX.ok) return false;
  const uid = labUid(j), name = fileName(j), old = FOLD.files[uid], text = labFile(j);
  const body = text.replace(/\n "name": .*\n/, '\n'); /* the name alone changing is handled by the rename below */
  if (!force && old && (old == name || old.startsWith(name.replace(/\.netlab$/, ' ('))) && written[uid] === body) return true;
  if (!force && !JSON.parse(text).lab.d.length) return true; /* an empty lab is not worth a file */
  /* another lab already owns that file name: add a number instead of overwriting it */
  let fn = name;
  for (let k = 2; Object.entries(FOLD.files).some(([u, f]) => u != uid && f == fn); k++) fn = name.replace(/\.netlab$/, ' (' + k + ').netlab');
  try {
    const ok = await FSX.write(fn, text);
    if (!ok) return false;
    if (old && old != fn && FSX.del) await FSX.del(old); /* the lab was renamed: the old file goes away, no extra copies */
    FOLD.files[uid] = fn; written[uid] = body; FOLD.last = Date.now(); foldSave();
    const fl = document.getElementById('flast'); if (fl) fl.textContent = 'נשמר לאחרונה: ' + new Date(FOLD.last).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    return true
  } catch (e) { return false }
}
/* autosave: every FOLD.every seconds (default: one minute) look at the open lab; write only if it changed */
FOLD.every = FOLD.every || 60;
let foldTimer = null;
const foldTick = () => { if (FOLD.auto && FOLD.path) foldWrite(T.i) };
function foldSchedule() { clearInterval(foldTimer); foldTimer = setInterval(foldTick, FOLD.every * 1000) }
foldSchedule();
/* also when leaving the window or switching labs, so nothing waits a whole minute */
document.addEventListener('visibilitychange', () => { if (document.hidden) foldTick() });
const goFold0 = go;
go = function(j) { if (FOLD.auto && FOLD.path && j != T.i && T.l[T.i] != null) foldWrite(T.i); return goFold0.apply(this, arguments) };
/* a lab that came from a file keeps that file's id (unless another open lab already has it) */
const labLoadFold0 = labLoad;
labLoad = function(o, name, j) {
  labLoadFold0.apply(this, arguments);
  if (o.uid && !T.l.some((x, k) => k != T.i && JSON.parse(x).uid == o.uid)) { S.uid = o.uid; save() }
};

/* a .netlab file is accepted by the "open from link" window too */
const linkRead0 = linkRead;
linkRead = async function(txt) {
  const s = String(txt).trim();
  if (s[0] == '{') { const o = JSON.parse(s); if (o.app == 'NetLab' && o.lab) return { o: Object.assign(o.lab, o.uid ? { uid: o.uid } : {}), name: o.name || '' }; return { o, name: '' } }
  return linkRead0(txt)
};

/* the settings section */
function foldSection(m) {
  const box = m.querySelector('#fsc')?.parentElement;
  if (!box) return;
  box.insertAdjacentHTML('beforebegin', `<div id="foldset"><b>שמירת מעבדות בתיקייה</b>
<div class="fdesc">כל מעבדה נשמרת כקובץ בשם של המעבדה (סיומת <bdi dir="ltr">.netlab</bdi>) בתיקייה שתבחרו. אפשר לגבות אותה, לשלוח קובץ לחבר או לפתוח אותו במחשב אחר.</div>
${FSX.ok ? `<div class="frow"><span id="fpath" dir="auto">${FOLD.path ? esc(FOLD.path) : 'לא נבחרה תיקייה'}</span><button id="fpick">${FOLD.path ? 'החלפת תיקייה' : 'בחירת תיקייה'}</button></div>
<label class="frow2"><input type="checkbox" id="fauto" ${FOLD.auto ? 'checked' : ''} ${FOLD.path ? '' : 'disabled'}> שמירה אוטומטית: לבדוק כל <select id="fevery">${[[30, '30 שניות'], [60, 'דקה'], [120, '2 דקות'], [300, '5 דקות'], [600, '10 דקות']].map(([v, t]) => `<option value="${v}"${FOLD.every == v ? ' selected' : ''}>${t}</option>`).join('')}</select> אם המעבדה השתנתה</label>
<div class="fdesc">אם היה שינוי, הקובץ של המעבדה מתעדכן (אותו קובץ, לא קובץ חדש). אם לא היה שינוי, לא קורה כלום. <span id="flast">${FOLD.last ? 'נשמר לאחרונה: ' + new Date(FOLD.last).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : ''}</span></div>
<div class="frow"><button id="fnow" ${FOLD.path ? '' : 'disabled'}>שמירת כל המעבדות עכשיו</button><button id="fopen" ${FOLD.path ? '' : 'disabled'}>פתיחת מעבדה מהתיקייה</button>${FSX.show ? `<button id="fshow" ${FOLD.path ? '' : 'disabled'}>הצגה ב-Finder</button>` : ''}</div>
<div id="fmsg" class="fdesc"></div><div id="flist"></div>` : `<div class="fdesc">הדפדפן הזה לא מאפשר לבחור תיקייה. זה עובד באפליקציה של NetLab (Mac / Windows) או ב-Chrome / Edge.</div>`}</div>`);
  if (!FSX.ok) return;
  const msg = t => { m.querySelector('#fmsg').textContent = t };
  const refreshUI = () => {
    m.querySelector('#fpath').textContent = FOLD.path || 'לא נבחרה תיקייה';
    m.querySelector('#fpick').textContent = FOLD.path ? 'החלפת תיקייה' : 'בחירת תיקייה';
    ['#fauto', '#fnow', '#fopen', '#fshow'].forEach(s => { const e = m.querySelector(s); if (e) e.disabled = !FOLD.path })
  };
  m.querySelector('#fpick').onclick = async () => {
    try {
      const p = await FSX.pick();
      if (!p) return;
      if (FOLD.auto == null) FOLD.auto = true;
      m.querySelector('#fauto').checked = FOLD.auto;
      foldSave(); refreshUI();
      const ok = await foldWrite(T.i, true);
      msg(ok ? 'נשמר: ' + (FOLD.files[labUid(T.i)] || fileName(T.i)) : 'לא הצלחתי לכתוב לתיקייה הזאת')
    } catch (e) { if (e?.name != 'AbortError') msg('לא הצלחתי לפתוח את התיקייה') }
  };
  m.querySelector('#fauto').onchange = e => { FOLD.auto = e.target.checked; foldSave(); if (FOLD.auto) foldWrite(T.i) };
  m.querySelector('#fevery').onchange = e => { FOLD.every = +e.target.value; foldSave(); foldSchedule() };
  m.querySelector('#fnow').onclick = async () => {
    save();
    let n = 0;
    for (let j = 0; j < T.l.length; j++) if (await foldWrite(j, true)) n++;
    msg(n ? 'נשמרו ' + n + ' מעבדות בתיקייה ✓' : 'לא נשמר כלום')
  };
  if (m.querySelector('#fshow')) m.querySelector('#fshow').onclick = () => FSX.show();
  m.querySelector('#fopen').onclick = async () => {
    const L = m.querySelector('#flist');
    let files = null;
    try { files = await FSX.list() } catch (e) {}
    if (!files) { msg('אין גישה לתיקייה. בחרו אותה שוב.'); return }
    if (!files.length) { L.innerHTML = '<div class="fdesc">אין עדיין קבצי מעבדה בתיקייה.</div>'; return }
    files.sort((a, b) => b.mtime - a.mtime);
    L.innerHTML = files.map((f, i) => `<button class="fitem" data-i="${i}"><span dir="auto">${esc(f.name.replace(/\.netlab$/i, ''))}</span><small>${new Date(f.mtime).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' })}</small></button>`).join('');
    L.querySelectorAll('.fitem').forEach(b => b.onclick = async () => {
      try { const t = await FSX.read(files[+b.dataset.i].name); m.remove(); openLinkBox(t) } catch (e) { msg('לא הצלחתי לקרוא את הקובץ') }
    })
  }
}
const setOpen0 = $('#settings').onclick;
$('#settings').onclick = function(e) {
  const had = document.getElementById('setbox');
  setOpen0.call(this, e);
  const m = document.getElementById('setbox');
  if (m && m !== had) foldSection(m)
};
