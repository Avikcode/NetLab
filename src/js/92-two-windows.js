/* ===== The same labs open in two browser windows, and a save that failed =====
   All windows of NetLab share one storage. Each window keeps the list of labs in memory, so without this the last one to save erased the work of the other.
   - Another window saved (storage event): this window takes its labs, and stays on the lab it shows.
   - Before every save the same check runs again (a sleeping window can miss the event). A lab that was changed in both windows is kept twice.
   The app has one window, so nothing of this happens there. */
const labNet = t => { try { const o = typeof t == 'string' ? JSON.parse(t) : t; return JSON.stringify([o.d, o.l, o.t || [], o.uid || '']) } catch (e) { return '' } };
/* take the labs that another window saved; returns true if the open lab was replaced */
function mergeWindows() {
  const now = localStorage.getItem('netlab-tabs');
  if (now == null || onDisk == null || now == onDisk) return false;
  let t, was;
  try { t = JSON.parse(now); was = JSON.parse(onDisk) } catch (e) { return false }
  if (!Array.isArray(t?.l) || !t.l.length) return false;
  onDisk = now;
  const mine = labNet(S), base = labNet(was.l[T.i]), my = T.i, name = T.names?.[my] || '', nets = t.l.map(labNet);
  t.names = t.names || [];
  /* where is my lab in the new list: the same place, or it moved because a lab before it was closed */
  let j = [base, mine].includes(nets[my]) ? my : nets.findIndex(n => n == base || n == mine);
  const changed = mine != base;
  if (j < 0 && t.l.length >= was.l.length) j = my; // the other window changed the same lab
  const theirs = j >= 0 && nets[j] != base && nets[j] != mine;
  if (changed && (j < 0 || theirs)) { t.l.push(JSON.stringify(S)); j = t.l.length - 1; t.names[j] = theirs ? ((name || 'מעבדה ' + (my + 1)) + ' (עותק)') : name }
  /* labs that were added here and not saved yet */
  const old = was.l.map(labNet);
  T.l.forEach((x, k) => { const n = labNet(x); if (k != my && n && !old.includes(n) && !nets.includes(n)) { t.l.push(x); t.names[t.l.length - 1] = T.names?.[k] || '' } });
  T = t;
  T.i = j < 0 ? Math.min(my, t.l.length - 1) : j;
  const swap = !changed && nets[T.i] != mine;
  if (swap) { S = JSON.parse(T.l[T.i]); logs = S.logs || {}; modes = S.modes || {}; hist = []; sel.clear(); selL = from = null }
  setTimeout(() => { if (swap) { stop(); refresh() } tabs() });
  return swap
}
addEventListener('storage', e => { if (e.key == 'netlab-tabs' && e.newValue) try { mergeWindows() } catch (x) {} });

/* the browser refused to save (its storage is full or blocked): say it, once, until a save works again */
function saveFail(bad) {
  const b = document.getElementById('savefail');
  if (!bad) { b?.remove(); saveFail.off = false; return }
  if (b || saveFail.off) return;
  const m = document.createElement('div');
  m.id = 'savefail';
  m.setAttribute('role', 'alert');
  m.innerHTML = '<span><b>המעבדה לא נשמרת.</b> אין מקום פנוי לשמירה, או שהדפדפן חוסם אותה. כדי לא לאבד עבודה: שמרו קישור מ"שיתוף", או סגרו מעבדות שלא צריך.</span><button aria-label="סגירה">×</button>';
  m.querySelector('button').onclick = () => { saveFail.off = true; m.remove() };
  document.body.append(m)
}
document.head.insertAdjacentHTML('beforeend', '<style>#savefail{position:fixed;z-index:60;bottom:14px;left:50%;transform:translateX(-50%);max-width:min(560px,92vw);display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border-radius:10px;background:var(--panel);color:var(--ink);border:2px solid var(--bad);font-size:13.5px;line-height:1.5;box-shadow:0 6px 24px rgba(0,0,0,.4)}#savefail button{flex:none}</style>');
