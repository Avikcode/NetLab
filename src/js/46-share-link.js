/* Share a lab as a link: netlab://lab?n=<name>&d=<compressed lab>.
   The desktop app opens netlab:// links by itself (desktop/main.js calls netlabOpenLink);
   anywhere else the link (or the old NETLAB1: text) is pasted into "פתיחה מקישור".
   Opening asks: load into a new lab tab, or replace one of the existing labs. */
const B64U = {
  enc: u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') },
  dec: s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u }
};
async function zip_(str, back) {
  const st = new Blob([str]).stream().pipeThrough(back ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(st).arrayBuffer())
}
/* only what builds the network: devices, cables, notes (no terminal history) */
function labPack() {
  const d = JSON.parse(JSON.stringify(S.d));
  d.forEach(x => { delete x.log });
  return { d, l: S.l, n: S.n, v2: 1, t: S.t || [], ...(S.task ? { task: S.task.kind == 't' ? teachClean(S.task) : { kind: S.task.kind, id: S.task.id, res: [], hint: 0 } } : {}) }
}
/* web = a link that opens NetLab in the browser (a click works anywhere, also in WhatsApp);
   the lab is after the #, so it never reaches the web server */
const WEB_URL = 'https://avikcode.github.io/NetLab/';
async function shareLink(web, pack, title) {
  const json = JSON.stringify(pack || labPack()), name = (title || T.names?.[T.i] || '').trim();
  let data;
  try { data = 'z' + B64U.enc(await zip_(json)) } catch (e) { data = 'j' + B64U.enc(new TextEncoder().encode(json)) }
  return (web ? WEB_URL + '#' : 'netlab://lab?') + (name ? 'n=' + encodeURIComponent(name) + '&' : '') + 'd=' + data
}
/* link, NETLAB1: text, or a bare data part -> {o, name} or throws */
async function linkRead(txt) {
  txt = txt.trim();
  if (/^NETLAB1:/.test(txt) || /^[A-Za-z0-9+/=\s]+$/.test(txt) && !/^[zj]/.test(txt)) return { o: JSON.parse(decodeURIComponent(escape(atob(txt.replace(/^NETLAB1:/, '').replace(/\s+/g, ''))))), name: '' };
  const q = (txt.match(/[?#&](?:n=[^&]*&)?d=([zj][A-Za-z0-9_-]+)/) || [])[1] || (/^[zj][A-Za-z0-9_-]{20,}$/.test(txt) ? txt : null);
  if (!q) throw 0;
  const nm = (txt.match(/[?&#]n=([^&]*)/) || [])[1];
  const raw = B64U.dec(q.slice(1)), json = q[0] == 'z' ? new TextDecoder().decode(await zip_(raw, true)) : new TextDecoder().decode(raw);
  return { o: JSON.parse(json), name: nm ? decodeURIComponent(nm) : '' }
}
/* A lab from a link or a file is somebody else's text: what goes into the page as it is (numbers, port keys, model, names of fields) must look like that.
   Free text (names, notes, banners) is escaped where it is shown. A second lock: the page runs only its own script (CSP, build.py). tests/xss.py */
const labKeys = o => !o || typeof o != 'object' || Object.entries(o).every(([k, v]) => !/[<>]/.test(k) && labKeys(v));
function labValid(o) {
  const ids = new Set((o?.d || []).map(x => x.id)), fin = Number.isFinite, word = (x, re) => x == null || /^(string|number)$/.test(typeof x) && re.test(x);
  if (!Array.isArray(o?.d) || !Array.isArray(o.l) || !labKeys(o)) return false;
  if (!o.d.every(x => x && Object.hasOwn(NS, x.t) && fin(x.id) && word(x.model, /^\w{0,12}$/) && word(x.kind, /^[\w-]{0,20}$/) && (x.sub == null || Array.isArray(x.sub) && x.sub.every(q => q && [q.p, q.v, q.n].every(k => word(k, /^\d{0,10}$/))))) || !o.l.every(l => l && [l.ap, l.bp].every(p => word(p, /^[\w.\/-]{1,24}$/)))) return false;
  if (o.t != null && !(Array.isArray(o.t) && o.t.every(n => n && fin(n.x) && fin(n.y)))) return false;
  return Array.isArray(o?.d) && Array.isArray(o.l) && o.d.every(x => NS[x.t] && Number.isFinite(x.x) && Number.isFinite(x.y) && Array.isArray(x.if)) && o.l.every(l => ids.has(l.a) && ids.has(l.b))
}
/* put a lab into tab j (j == null: a new tab) */
function labLoad(o, name, j) {
  save();
  const tt = o.task?.kind == 't' ? teachClean(o.task) : null; // tasks written by a teacher (63-teacher.js)
  const lab = JSON.stringify({ d: o.d, l: o.l, n: +o.n || o.d.length + 1, v2: 1, t: Array.isArray(o.t) ? o.t : [], ...(tt ? { task: tt } : o.task && (o.task.kind == 'ex' ? EXS.some(e => e.id == o.task.id) : FAULTS.some(f => f.k == o.task.id)) ? { task: o.task } : {}) });
  T.names = T.names || [];
  if (j == null) { T.l.push(lab); j = T.l.length - 1; T.names[j] = name || '' }
  else { T.l[j] = lab; if (name) T.names[j] = name }
  /* go() first saves the open tab: when we replaced the open tab, make that save write the new lab */
  if (j == T.i) { S = JSON.parse(lab); logs = {}; modes = {} }
  go(j);
  tabs();
  if (typeof taskUI == 'function') taskUI()
}

const sharedBox = (title, body) => {
  document.getElementById('sharebox')?.remove();
  const m = document.createElement('div');
  m.id = 'sharebox';
  m.innerHTML = `<div class="shb"><div class="shh"><b>${title}</b><button class="shx" title="סגירה">×</button></div>${body}</div>`;
  document.body.append(m);
  const close = () => m.remove();
  m.querySelector('.shx').onclick = close;
  m.onclick = e => { if (e.target == m) close() };
  m.addEventListener('keydown', e => { if (e.key == 'Escape') close() });
  return m
};
async function shareOpen() {
  if (arranging) return;
  const name = (T.names?.[T.i] || '').trim() || 'מעבדה ' + (T.i + 1);
  const m = sharedBox('שיתוף מעבדה', `
<div class="shsec"><div class="shl">שיתוף "${esc(name)}" (${S.d.length} מכשירים)</div>
<textarea id="shlink" dir="ltr" rows="4" readonly>יוצר קישור...</textarea>
<div class="shrow"><button id="shcopy" class="pri">העתק קישור</button><button id="shcopyapp">קישור לאפליקציה</button><span id="shmsg"></span></div>
<div class="shtip">הקישור נפתח בדפדפן בלחיצה, גם בוואטסאפ ובמייל, ולא צריך להתקין כלום. מי שיש לו את האפליקציה יכול להדביק אותו ב"פתיחה מקישור", או לקבל "קישור לאפליקציה" שפותח אותה ישר.</div></div>
<div class="shsec"><div class="shl">פתיחה מקישור</div><div class="shtip">קיבלתם קישור למעבדה? הדביקו אותו כאן.</div>
<button id="shpaste">פתיחה מקישור...</button></div>`);
  const webL = await shareLink(true), appL = await shareLink();
  const ta = m.querySelector('#shlink');
  ta.value = webL;
  m.querySelector('#shcopy').onclick = () => copy(webL);
  m.querySelector('#shcopyapp').onclick = () => copy(appL);
  const copy = async link => {
    ta.value = link;
    ta.select();
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true } catch (e) { try { ok = document.execCommand('copy') } catch (e2) {} }
    if (ok) clipSeen(link);
    m.querySelector('#shmsg').textContent = ok ? 'הקישור הועתק ✓' : 'סמנו את הקישור והעתיקו (Ctrl/⌘+C)'
  };
  m.querySelector('#shpaste').onclick = () => openLinkBox('')
}
/* the "open a lab from a link" window */
async function openLinkBox(pre, fromClip) {
  const m = sharedBox(fromClip ? 'העתקתם קישור למעבדה. לפתוח אותו?' : 'פתיחת מעבדה מקישור', `
<textarea id="oplink" dir="ltr" rows="4" placeholder="netlab://lab?...  או טקסט NETLAB1:..."></textarea>
<div id="opinfo" class="shtip"></div>
<div id="opwhere" hidden>
 <label><input type="radio" name="opw" value="new" checked> במעבדה חדשה (לשונית חדשה)</label>
 <label><input type="radio" name="opw" value="old"> במקום מעבדה קיימת: <select id="optab">${T.l.map((_, j) => `<option value="${j}"${j == T.i ? ' selected' : ''}>${esc((T.names?.[j] || '').trim() || 'מעבדה ' + (j + 1))}</option>`).join('')}</select></label>
 <div id="opwarn" class="shwarn" hidden>מה שיש עכשיו במעבדה הזאת יוחלף.</div>
</div>
<div class="shrow"><button id="opgo" class="pri" disabled>פתיחה</button><button id="opcancel">ביטול</button></div>`);
  const ta = m.querySelector('#oplink'), info = m.querySelector('#opinfo'), where = m.querySelector('#opwhere'), go_ = m.querySelector('#opgo');
  let got = null;
  const check = async () => {
    got = null; go_.disabled = true; where.hidden = true;
    if (!ta.value.trim()) { info.textContent = ''; return }
    try {
      const r = await linkRead(ta.value);
      if (!labValid(r.o)) throw 0;
      got = r;
      const kinds = { pc: 'מחשבים', sv: 'שרתים', sw: 'סוויצ\'ים', rt: 'נתבים' }, cnt = {};
      r.o.d.forEach(x => { const k = x.t == 'sw' && x.l3 ? 'sw' : x.t; cnt[k] = (cnt[k] || 0) + 1 });
      info.textContent = (r.name ? '"' + r.name + '": ' : 'מעבדה עם ') + Object.entries(cnt).map(([k, n]) => n + ' ' + (kinds[k] || k)).join(', ') + ', ' + r.o.l.length + ' כבלים' + (r.o.task?.kind == 't' ? ' · ' + (teachClean(r.o.task)?.steps.length || 0) + ' משימות' : '');
      info.className = 'shtip good';
      where.hidden = false; go_.disabled = false
    } catch (e) { info.textContent = 'זה לא קישור תקין של NetLab. ודאו שהעתקתם את כל הקישור.'; info.className = 'shtip bad' }
  };
  ta.oninput = check;
  m.querySelectorAll('[name=opw]').forEach(r => r.onchange = () => { m.querySelector('#opwarn').hidden = m.querySelector('[name=opw]:checked').value != 'old' });
  m.querySelector('#optab').onfocus = () => { m.querySelector('[value=old]').checked = true; m.querySelector('#opwarn').hidden = false };
  m.querySelector('#opcancel').onclick = () => m.remove();
  go_.onclick = () => {
    if (!got) return;
    const old = m.querySelector('[name=opw]:checked').value == 'old';
    m.remove();
    labLoad(got.o, got.name, old ? +m.querySelector('#optab').value : null)
  };
  ta.value = pre || '';
  if (pre) check(); else ta.focus()
}
/* called by the desktop app when a netlab:// link was clicked */
window.netlabOpenLink = url => { document.getElementById('learnbox')?.remove(); openLinkBox(String(url || '')) };
/* the page itself opened with a lab in its address (#d=... or ?d=...) */
const hashLab = () => { const h = location.hash + location.search; if (/[#?&]d=[zj]/.test(h)) { openLinkBox(h); history.replaceState(null, '', location.pathname) } };
addEventListener('load', hashLab);
addEventListener('hashchange', hashLab);

$('#exp').insertAdjacentHTML('beforebegin', '<button id="share">שיתוף</button>');
$('#share').onclick = shareOpen;
/* the old "import" button opens the same window (accepts NETLAB1: text too, and asks where) */
$('#imp').onclick = () => openLinkBox('');

/* a small 🔗 next to the open lab's name: copies its link at once */
function toast(t) {
  document.getElementById('nltoast')?.remove();
  const e = document.createElement('div');
  e.id = 'nltoast';
  e.textContent = t;
  document.body.append(e);
  setTimeout(() => e.remove(), 2200)
}
async function copyLabLink() {
  save();
  const link = await shareLink(true);
  let ok = false;
  try { await navigator.clipboard.writeText(link); ok = true } catch (e) {
    const ta = document.createElement('textarea'); ta.value = link; document.body.append(ta); ta.select();
    try { ok = document.execCommand('copy') } catch (e2) {} ta.remove()
  }
  if (ok) clipSeen(link);
  toast(ok ? 'הקישור למעבדה הועתק ✓ אפשר להדביק ולשלוח' : 'לא הצלחתי להעתיק. נסו דרך "שיתוף"');
  return ok
}
const tabsShare0 = tabs;
tabs = function() {
  tabsShare0.apply(this, arguments);
  const on = $('#tabs button.on');
  if (!on) return;
  const b = document.createElement('button');
  b.className = 'tablink';
  b.textContent = '🔗';
  b.title = 'העתקת קישור למעבדה הזאת';
  b.setAttribute('aria-label', 'העתקת קישור למעבדה הזאת');
  b.onclick = copyLabLink;
  on.after(b)
};

/* In the app: links sent in WhatsApp/Telegram/Messages are not clickable (netlab:// is not a web link).
   So when NetLab gets focus and the clipboard holds a lab link nobody opened yet, offer to open it.
   (main.js returns the clipboard only when it is a netlab:// link.) */
const clipKey = t => t.length + ':' + t.slice(-48);
function clipSeen(t) { try { localStorage.setItem('netlab-clip-seen', clipKey(t)) } catch (e) {} }
async function clipCheck() {
  if (!window.netlabFS?.clip || document.getElementById('sharebox') || arranging) return;
  let t = null;
  try { t = await netlabFS.clip() } catch (e) {}
  if (!t) return;
  let seen = ''; try { seen = localStorage.getItem('netlab-clip-seen') || '' } catch (e) {}
  if (seen == clipKey(t)) return;
  clipSeen(t);
  openLinkBox(t, true)
}
addEventListener('focus', () => setTimeout(clipCheck, 150));
addEventListener('load', () => setTimeout(clipCheck, 600));

/* the desktop app tells us a newer NetLab was installed while this one is open */
window.netlabUpdated = () => {
  if (document.getElementById('nlupd')) return;
  const b = document.createElement('div');
  b.id = 'nlupd';
  b.innerHTML = '<span>יש גרסה חדשה של NetLab. הפעלה מחדש תפתח אותה (המעבדות נשמרות).</span><button class="pri">הפעלה מחדש</button><button class="x" title="אחר כך">×</button>';
  document.body.append(b);
  b.querySelector('.x').onclick = () => b.remove();
  b.querySelector('.pri').onclick = async () => {
    save();
    try { if (typeof foldWrite == 'function' && FOLD.auto && FOLD.path) await foldWrite(T.i) } catch (e) {}
    window.netlabFS?.relaunch?.()
  }
};
