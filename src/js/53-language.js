/* language: עברית / English in Settings (the page reloads; labs are saved in localStorage) */
const langOpen0 = $('#settings').onclick;
$('#settings').onclick = function (e) {
  const had = document.getElementById('setbox');
  langOpen0.call(this, e);
  const m = document.getElementById('setbox');
  if (!m || m === had) return;
  const t = m.querySelector('b');
  if (!t) return;
  t.insertAdjacentHTML('afterend', `<div id="langset"><span>שפה / Language</span>
<div class="lsw" role="radiogroup"><button data-lang="he" lang="he" dir="rtl" ${LANG == 'he' ? 'class="on" aria-checked="true"' : ''}>עברית</button><button data-lang="en" lang="en" dir="ltr" ${LANG == 'en' ? 'class="on" aria-checked="true"' : ''}>English</button></div></div>`);
  m.querySelectorAll('#langset [data-lang]').forEach(b => b.onclick = () => {
    if (b.dataset.lang == LANG) return;
    try { save() } catch (x) {}
    setLang(b.dataset.lang)
  })
  const hs = document.createElement('label');
  hs.id = 'hintset';
  hs.innerHTML = '<input type="checkbox"><span>הצגת חלון ההסבר "איך מתחילים"</span>';
  hs.firstChild.checked = !hintOff();
  hs.firstChild.onchange = e => hintSet(e.target.checked);
  m.querySelector('#langset').after(hs);
  const nb = document.createElement('div');
  nb.id = 'nlnote';
  nb.textContent = 'NetLab הוא פרויקט לימודי עצמאי ולא מסחרי, ואין לו קשר לחברת Cisco. ‏Cisco, ‏CCNA, ‏IOS ו-Packet Tracer הם סימנים מסחריים של Cisco Systems, Inc.';
  const btns = m.querySelector("#fsr")?.parentElement;
  btns ? btns.before(nb) : (m.firstElementChild || m).appendChild(nb)
};
