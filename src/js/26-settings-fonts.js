/* settings: fonts */
const FONTS = [
    ['ברירת מחדל', 'inherit'],
    ['Rubik', 'Rubik,sans-serif'],
    ['Arial', 'Arial,sans-serif'],
    ['Tahoma', 'Tahoma,sans-serif'],
    ['Georgia', 'Georgia,serif'],
    ['Courier New', '"Courier New",monospace']
  ],
  FSEL = {
    dev: '#net g[data-id] text',
    port: '#net>g>text:not([data-t])',
    note: '#net text[data-t],#net text[data-t] tspan'
  },
  FDEF = {
    dev: {
      f: 'inherit',
      s: 12
    },
    port: {
      f: 'inherit',
      s: 12
    },
    note: {
      f: 'inherit',
      s: 16
    }
  },
  FNAME = {
    dev: 'שמות ציוד וכתובות',
    port: 'מספרי פורטים',
    note: 'כתיבה'
  };
let FS = JSON.parse(JSON.stringify(FDEF));
try {
  const o = JSON.parse(localStorage.getItem('netlab-font'));
  for (const k in FDEF)
    if (o?.[k] && FONTS.some(x => x[1] == o[k].f) && o[k].s >= 8 && o[k].s <= 40) FS[k] = o[k]
} catch (e) {}
document.head.insertAdjacentHTML('beforeend', '<style id="fsx"></style>');

function fontApply() {
  $('#fsx').textContent = Object.keys(FSEL).map(k => FSEL[k] + '{font-family:' + FS[k].f + ' !important;font-size:' + FS[k].s + 'px !important}').join('\n');
  try {
    localStorage.setItem('netlab-font', JSON.stringify(FS))
  } catch (e) {}
}
fontApply();
document.head.insertAdjacentHTML('beforeend', '<style>#settings{position:fixed;right:14px;bottom:14px;z-index:15;width:42px;height:42px;border-radius:50%;font-size:20px;line-height:1;padding:0;box-shadow:0 2px 8px #0004}@media(max-width:700px){#settings{bottom:calc(46% + 10px)}}</style>');
document.body.insertAdjacentHTML('beforeend', '<button id="settings" title="הגדרות" aria-label="הגדרות">⚙</button>');
$('#settings').onclick = () => {
  if (arranging || document.getElementById('setbox')) return;
  const m = document.createElement('div');
  m.id = 'setbox';
  m.style.cssText = 'position:fixed;inset:0;z-index:40;background:#0008;display:flex;align-items:center;justify-content:center';
  let rows = '';
  for (const k in FNAME) rows += `<div style="display:flex;gap:6px;align-items:center"><span style="width:120px">${FNAME[k]}</span><select data-k="${k}" data-w="f" style="flex:1;min-width:0">${FONTS.map(x=>`<option value='${x[1].replace(/'/g,'&#39;')}' ${x[1]==FS[k].f?'selected':''}>${x[0]}</option>`).join('')}</select><input data-k="${k}" data-w="s" type="number" min="8" max="40" value="${FS[k].s}" style="width:60px"></div>`;
  m.innerHTML = `<div style="background:var(--panel);padding:14px;border-radius:10px;width:min(460px,94vw);display:flex;flex-direction:column;gap:10px"><b>הגדרות</b><div style="font-size:12px">גופן וגודל (בפיקסלים). השינוי מתעדכן מיד ונשמר.</div>${rows}<div style="display:flex;gap:6px"><button id="fsr">איפוס לברירת מחדל</button><button id="fsc">סגירה</button></div></div>`;
  document.body.append(m);
  const upd = e => {
    const k = e.target.dataset.k,
      w = e.target.dataset.w;
    if (!k) return;
    if (w == 'f') FS[k].f = e.target.value;
    else {
      const n = +e.target.value;
      if (!(n >= 8 && n <= 40)) return;
      FS[k].s = n
    }
    fontApply()
  };
  m.addEventListener('input', upd);
  m.addEventListener('change', upd);
  m.querySelector('#fsc').onclick = () => m.remove();
  m.onpointerdown = e => {
    if (e.target == m) m.remove()
  };
  m.querySelector('#fsr').onclick = () => {
    FS = JSON.parse(JSON.stringify(FDEF));
    fontApply();
    m.querySelectorAll('[data-k]').forEach(el => {
      const k = el.dataset.k;
      el.value = el.dataset.w == 'f' ? FS[k].f : FS[k].s
    })
  }
};
