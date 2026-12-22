/* ===== new version on GitHub =====
 * NETLAB_VERSION is this copy's version: raise it (and desktop/package.json) before every GitHub release,
 * and name the release tag vX.Y.Z. At start (at most every 12 hours) NetLab asks GitHub for the latest release;
 * if it is newer, a bar offers the right file: the Mac or Windows zip in the app; a downloaded NetLab.html gets the online link (always the newest).
 * Settings shows the version and a "check for updates" button. Nothing about the user is sent. */
const NETLAB_VERSION = '1.4.0', NETLAB_REPO = 'Avikcode/NetLab';
const verNum = v => String(v || '').replace(/^v/i, '').split('.').map(n => parseInt(n) || 0);
function verNewer(a, b) {
  const x = verNum(a), y = verNum(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false
}
function updState() { try { return JSON.parse(localStorage.getItem('netlab-upd') || '{}') } catch (e) { return {} } }
function updSave(s) { try { localStorage.setItem('netlab-upd', JSON.stringify(s)) } catch (e) {} }
async function updFetch() {
  const r = await fetch('https://api.github.com/repos/' + NETLAB_REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return { tag: j.tag_name, url: j.html_url, assets: (j.assets || []).map(a => ({ name: a.name, url: a.browser_download_url })) }
}
/* which file fits this copy: the app knows its system, a browser takes the html */
const updKind = () => !window.netlabFS ? 'html' : /Mac/i.test(navigator.platform) ? 'mac' : /Win/i.test(navigator.platform) ? 'win' : 'html';
function updAsset(rel) {
  if (updKind() == 'html') return { url: WEB_URL };
  const want = { mac: /mac/i, win: /win/i }[updKind()];
  return (rel.assets || []).find(a => want.test(a.name))
}
async function updCheck(manual) {
  const s = updState();
  let rel = s.rel;
  if (manual || !rel || Date.now() - (s.at || 0) > 12 * 3600e3) {
    try { rel = await updFetch(); updSave({ ...s, rel, at: Date.now() }) }
    catch (e) { return manual ? { err: true } : null }
  }
  const newer = !!rel && verNewer(rel.tag, NETLAB_VERSION);
  if (newer && (manual || s.skip != rel.tag)) updBar(rel);
  return { rel, newer }
}
function updBar(rel) {
  document.getElementById('nlnew')?.remove();
  const v = String(rel.tag).replace(/^v/i, ''), web = updKind() == 'html', a = updAsset(rel), b = document.createElement('div');
  b.id = 'nlnew';
  b.innerHTML = `<span>יש גרסה חדשה של NetLab: <b dir="ltr">${v}</b> (אצלך <span dir="ltr">${NETLAB_VERSION}</span>). ${web ? 'הקישור תמיד מעודכן. המעבדות שלך נשארות בקובץ הזה, ואפשר להעביר אותן עם "ייצוא" ו"ייבוא".' : 'המעבדות שלך נשמרות.'}</span><button class="pri" data-u="dl">${web ? 'פתיחת הקישור' : 'להורדה'}</button><button data-u="news">מה חדש?</button><button class="x" title="לא להזכיר על הגרסה הזאת">×</button>`;
  document.body.append(b);
  b.querySelector('[data-u=dl]').onclick = () => window.open(a ? a.url : rel.url, '_blank');
  b.querySelector('[data-u=news]').onclick = () => window.open(rel.url, '_blank');
  b.querySelector('.x').onclick = () => { updSave({ ...updState(), skip: rel.tag }); b.remove() }
}
/* automatic check after start; not on the online version (always the newest) and not in automated test browsers (they would only spend GitHub's rate limit) */
addEventListener('load', () => { if (!navigator.webdriver && location.hostname != 'avikcode.github.io') setTimeout(() => updCheck(false), 4000) });

/* settings: version + check now */
const updSetOpen0 = $('#settings').onclick;
$('#settings').onclick = function (e) {
  const had = document.getElementById('setbox');
  updSetOpen0.call(this, e);
  const m = document.getElementById('setbox');
  if (!m || m === had) return;
  const row = document.createElement('div');
  row.id = 'nlver';
  row.innerHTML = `<span>גרסה <b dir="ltr">${NETLAB_VERSION}</b></span><button id="nlvchk">בדיקת עדכונים</button><span id="nlvmsg"></span>`;
  const note = m.querySelector('#nlnote');
  note ? note.before(row) : (m.firstElementChild || m).appendChild(row);
  const msg = row.querySelector('#nlvmsg'), btn = row.querySelector('#nlvchk');
  btn.onclick = async () => {
    btn.disabled = true; msg.textContent = 'בודק...';
    const r = await updCheck(true);
    btn.disabled = false;
    msg.textContent = !r || r.err ? 'אין חיבור ל-GitHub כרגע. נסו שוב מאוחר יותר.' : r.newer ? 'יש גרסה חדשה (ראו את ההודעה למעלה).' : 'יש לך את הגרסה האחרונה ✓';
  }
};
