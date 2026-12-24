/* ===== New design: top bar with icons, equipment bar, device colors, VLAN zones, minimap, color terminal ===== */

/* --- top bar: brand + lab tabs + tool buttons in one row --- */
const ICONS = {
  feedback: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  del: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  cable: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  pdub: 'M3 6h18v12H3zM3 6l9 7 9-7',
  simb: 'M7 4l13 8-13 8z',
  share: 'M18 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 15a3 3 0 1 0 0 6a3 3 0 1 0 0-6M8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  learn: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  audit: 'M10 6h10M10 12h10M10 18h10M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17',
  write: 'M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4M13.5 6.5l4 4',
  demo: 'M10 3h4v4h-4zM3 17h4v4H3zM17 17h4v4h-4zM12 7v5M5 17v-5h14v5',
  open: 'M3 6h6l2 2h10v11H3z',
  imp: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  exp: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  reset: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  arr: 'M4 6h8M16 6h4M4 12h2M10 12h10M4 18h11M19 18h1M14 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4M8 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M17 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  theme: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  settings: 'M10.3 4.3c.4-1.8 2.9-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.6c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.8 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.8-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-2.9 0-3.4a1.7 1.7 0 0 0 1-2.6c-.9-1.5.8-3.3 2.4-2.4c1 .6 2.3.1 2.6-1.1M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0'
};
const TIPS = { feedback: 'דיווח על באג או הצעת רעיון', share: 'שיתוף מעבדה בקישור / פתיחה מקישור', learn: 'למידה: תרגילים, מצא את התקלה, Subnetting', undo: 'ביטול (Ctrl+Z)', del: 'מחיקה', cable: 'כבלים', pdub: 'פינג מהיר', simb: 'סימולציה', audit: 'בדיקת מעבדה', write: 'כתיבה (N)', demo: 'רשת לדוגמה', open: 'פתיחת קובץ pkt', imp: 'ייבוא', exp: 'ייצוא', reset: 'איפוס מעבדה', arr: 'התאמת סרגל: סידור והסתרה של כפתורים', theme: 'מצב כהה / בהיר', settings: 'הגדרות' };
const LABELS = { feedback: 'משוב', share: 'שיתוף', learn: 'למידה', undo: LANG == 'en' ? 'Undo' : 'ביטול', del: 'מחיקה', cable: 'כבלים', pdub: 'פינג', simb: 'סימולציה', audit: 'בדיקה', write: 'כתיבה', demo: 'רשת לדוגמה', open: 'פתיחה', imp: 'ייבוא', exp: 'ייצוא', reset: 'איפוס', arr: 'התאמת סרגל', theme: 'כהה / בהיר', settings: 'הגדרות' };
const iconUrl = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='${d}'/></svg>`)}")`;

function designTopBar() {
  const head = $('header'), top = document.createElement('div');
  top.id = 'top';
  head.before(top);
  top.insertAdjacentHTML('beforeend', '<span id="brand">NetLab</span>');
  top.append($('#tabs'), head);
  const gear = $('#settings');
  if (gear) head.append(gear);
  /* The saved order is applied here, when every button exists. 08-toolbar-buttons.js runs before most
     buttons are created, so alone it moved only the early ones and the rest jumped to other places.
     A button the saved order does not know (new in an update) goes next to its default neighbour. */
  const DEF = ['undo', 'del', 'pdub', 'simb', 'learn', 'audit', 'write', 'demo', 'open', 'imp', 'exp', 'share', 'feedback', 'reset', 'arr', 'theme', 'settings'];
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('netlab-order')) || [] } catch (e) {}
  const order = saved.filter(k => typeof k == 'string');
  if (!order.length) order.push(...DEF);
  DEF.forEach((id, i) => {
    if (order.includes(id)) return;
    const prev = DEF.slice(0, i).reverse().find(x => order.includes(x));
    order.splice(prev ? order.indexOf(prev) + 1 : 0, 0, id)
  });
  order.forEach(k => { const b = [...head.querySelectorAll('button')].find(b => (b.id || b.textContent) == k); if (b) head.append(b) });
  /* restore hidden buttons here too: some buttons are created after 08-toolbar-buttons.js ran */
  try {
    const hid = JSON.parse(localStorage.getItem('netlab-hidden')) || [];
    head.querySelectorAll('button').forEach(b => { if (b.id != 'arr' && hid.includes(b.id || b.textContent)) b.classList.add('off') })
  } catch (e) {}
  for (const id in ICONS) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.style.setProperty('--ic', iconUrl(ICONS[id]));
    b.dataset.lb = LABELS[id];
    b.title = TIPS[id];
    b.setAttribute('aria-label', TIPS[id])
  }
}

/* --- equipment bar: big colored device buttons, click or drag onto the canvas --- */
const PAL = { pc: ['מחשב', 'PC'], sv: ['שרת', 'Server'], sw: ["סוויץ'", ''], rt: ['נתב', ''] };

/* the bar holds the kinds the user works with (a click adds the device at once);
   "עוד" opens the list of all kinds beside it (left in Hebrew, right in English); ✎ chooses which kinds are in the bar */
const PALINFO = { pclap: ['מחשב נייד', 'Laptop'], pcprn: ['מדפסת', 'Printer'], pc: ['מחשב', 'PC'], sw2960: ['2960', 'L2'], sw3560: ['3560', 'L3 + ISL'], sw3650: ['3650', 'L3'],
  rt1941: ['1941', '2 × g0/N'], rt2901: ['2901', '2 × g0/N'], rt2911: ['2911', '3 × g0/N'], rt4321: ['4321', '2 × g0/0/N'], rt4331: ['4331', '3 × g0/0/N'], sv: ['שרת', 'Server'] };
const PALHEAD = { pc: 'ציוד קצה', sw: "סוויצ'ים", rt: 'נתבים' };
const palPic = (t, k) => `<svg viewBox="-44 -26 88 52"><g fill="var(--${t}-f)" stroke="var(--${t}-s)" stroke-width="2.5">${ICON[k] || ICON[t]}</g></svg>`;

function designPalette() {
  const stage = document.createElement('div'), pal = document.createElement('div'), fly = document.createElement('div');
  stage.id = 'stage';
  pal.id = 'palette';
  fly.id = 'palfly';
  fly.hidden = true;
  pal.innerHTML = '<div class="pt"><span>ציוד</span><button id="paledit" title="הוספה או הסרה של ציוד בסרגל" aria-label="עריכת סרגל הציוד">✎</button><button id="palsize"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 6l6 6-6 6M5 6l6 6-6 6"/></svg></button></div>';
  svg.before(stage);
  stage.append(pal, svg, fly);
  stage.insertAdjacentHTML('beforeend', '<div id="mini" hidden title="מפה: לחצו או גררו כדי לזוז"><svg></svg></div>');
  /* cables: the first button of the bar */
  const cb = $('#cable');
  cb.classList.remove('off');
  cb.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS.cable}"/></svg><span>${LABELS.cable}</span>`;
  cb.title = TIPS.cable;
  cb.setAttribute('aria-label', TIPS.cable);
  delete ICONS.cable;
  pal.append(cb);
  const pkey = b => b.dataset.add + (b.dataset.model || b.dataset.kind || ''), PP = 'netlab-pal-pins', PO = 'netlab-pal-order', PS = 'netlab-pal-small';
  const get = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v } catch (e) { return v } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  const group = t => t == 'sv' ? 'pc' : t, all = [...document.querySelectorAll('[data-add]')].sort((a, b) => 'pcswrt'.indexOf(group(a.dataset.add)) - 'pcswrt'.indexOf(group(b.dataset.add)));
  /* order in the bar: PC, laptop, printer, switches, routers, server */
  const ORD = all.filter(b => b.dataset.add != 'sv').concat(all.filter(b => b.dataset.add == 'sv')).map(pkey), master = k => all.find(b => pkey(b) == k);
  /* pins = the kinds in the bar, in the order of the bar (PO: saved since the order can be changed) */
  let pins = get(PO, null) || get(PP, null)?.sort?.((a, b) => ORD.indexOf(a) - ORD.indexOf(b));
  if (!Array.isArray(pins)) {
    /* what an older version hid */
    const hid = get('netlab-pal-hidden', []), old = ['pc', 'sw2960', 'sw3650', 'rt2911', 'rt1941', 'rt4321', 'sv'];
    pins = hid.some(k => old.includes(k)) ? old.filter(k => !hid.includes(k)) : ['pc', 'sw2960', 'rt2911', 'sv'].filter(k => !hid.includes('g:' + k.slice(0, 2)))
  }
  pins = pins.filter((k, i) => master(k) && pins.indexOf(k) == i);
  let moved = false;
  const more = document.createElement('button');
  more.id = 'palmore';
  more.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg><span>עוד ציוד</span>';
  more.title = 'כל סוגי הציוד';
  more.setAttribute('aria-label', 'כל סוגי הציוד');
  more.setAttribute('aria-haspopup', 'true');
  more.setAttribute('aria-expanded', 'false');
  pal.append(more);
  const editing = () => pal.classList.contains('edit');
  const paint = () => {
    pal.querySelectorAll('[data-p]').forEach(b => b.remove());
    pins.forEach(k => {
      const m = master(k), t = m.dataset.add, i = PALINFO[k], g = document.createElement('button'), model = t == 'sw' || t == 'rt';
      g.dataset.p = k;
      g.dataset.g = t;
      g.title = editing() ? 'גררו כדי להזיז, לחצו כדי להסיר' : 'לחצו או גררו אל המסך';
      g.innerHTML = palPic(t, m.dataset.kind) + `<span>${model ? PAL[t][0] : i[0]}</span><small${model ? ' class="mdl"' : ''}>${model ? i[0] : i[1]}</small>`;
      g.setAttribute('aria-label', model ? PAL[t][0] + ' ' + i[0] : i[0]);
      g.onclick = () => moved ? 0 : editing() ? pin(k) : (close(), m.click());
      more.before(g)
    });
    all.forEach(b => { b.classList.toggle('pinned', pins.includes(pkey(b))); b.title = !editing() ? 'לחצו או גררו אל המסך' : pins.includes(pkey(b)) ? 'הסרה מהסרגל' : 'הוספה לסרגל' })
  };
  const pin = k => {
    if (pins.includes(k)) pins = pins.filter(x => x != k);
    else {
      /* a new kind goes after the last one of its type, else to the end */
      const i = pins.findLastIndex(x => master(x).dataset.add == master(k).dataset.add);
      pins.splice(i < 0 ? pins.length : i + 1, 0, k)
    }
    put(PO, pins);
    paint();
    place()
  };
  const place = () => {
    if (fly.hidden) return;
    fly.style.insetInlineStart = pal.offsetWidth + 4 + 'px';
    fly.style.maxHeight = stage.clientHeight - 10 + 'px';
    fly.style.top = Math.max(4, Math.min(more.offsetTop - pal.scrollTop - 24, stage.clientHeight - fly.offsetHeight - 6)) + 'px'
  };
  const close = () => {
    fly.classList.remove('gone');
    if (editing()) return place();
    fly.hidden = true;
    more.setAttribute('aria-expanded', 'false')
  };
  const open = () => { fly.hidden = false; more.setAttribute('aria-expanded', 'true'); fly.scrollTop = 0; place() };
  all.forEach((b, i) => {
    const t = b.dataset.add, k = pkey(b), h = group(t);
    if (!i || group(all[i - 1].dataset.add) != h) fly.insertAdjacentHTML('beforeend', `<div class="pfh">${PALHEAD[h]}</div>`);
    b.classList.remove('off');
    b.innerHTML = palPic(t, b.dataset.kind) + `<span>${PALINFO[k][0]}</span><small dir="ltr">${PALINFO[k][1]}</small>`;
    fly.append(b)
  });
  fly.insertAdjacentHTML('afterbegin', '<div class="pfe">לחצו על סוג כדי להוסיף אותו לסרגל או להסיר אותו. כדי לשנות את הסדר, גררו את הציוד בסרגל למעלה או למטה. בסיום לוחצים "סיום".</div>');
  fly.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (!b || !editing()) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    pin(pkey(b))
  }, true);
  more.onclick = () => fly.hidden ? open() : close();
  addEventListener('pointerdown', e => { if (!fly.hidden && !e.target.closest?.('#palfly, #palmore')) close() }, true);
  addEventListener('keydown', e => { if (e.key == 'Escape' && !fly.hidden) editing() ? palEdit(false) : close() });
  addEventListener('resize', close);
  new ResizeObserver(() => place()).observe(stage);
  /* small bar: icons only */
  const small = on => {
    pal.classList.toggle('small', on);
    const b = $('#palsize'), s = on ? 'הגדלת סרגל הציוד' : 'הקטנת סרגל הציוד';
    b.title = s;
    b.setAttribute('aria-label', s);
    editLabel();
    close()
  };
  const editLabel = () => { $('#paledit').textContent = editing() ? pal.classList.contains('small') ? '✓' : 'סיום' : '✎' };
  /* choose what is in the bar: ✎ next to "ציוד", or "התאמת סרגל" */
  const palEdit = on => {
    pal.classList.toggle('edit', on);
    fly.classList.toggle('edit', on);
    editLabel();
    paint();
    on ? open() : close()
  };
  small(get(PS, 0) == 1);
  paint();
  $('#palsize').onclick = () => { const on = !pal.classList.contains('small'); small(on); put(PS, on ? 1 : 0); draw(); place() };
  $('#paledit').onclick = () => palEdit(!editing());
  $('#arr')?.addEventListener('click', () => setTimeout(() => palEdit(arranging)));
  /* editing: drag a button up or down (or the arrow keys) to change the order */
  let mv = null;
  const order = () => { pins = [...pal.querySelectorAll('[data-p]')].map(b => b.dataset.p); put(PO, pins) };
  pal.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-p]');
    moved = false;
    if (b && !e.button && editing()) mv = { b, y: e.clientY, off: e.clientY - b.getBoundingClientRect().top }
  });
  addEventListener('pointermove', e => {
    if (!mv || !moved && Math.abs(e.clientY - mv.y) < 6) return;
    const { b, off } = mv, y = e.clientY - off + b.offsetHeight / 2, P = pal.getBoundingClientRect();
    moved = true;
    b.classList.add('mv');
    if (e.clientY < P.top + 40) pal.scrollTop -= 12;
    else if (e.clientY > P.bottom - more.offsetHeight - 30) pal.scrollTop += 12;
    const rest = [...pal.querySelectorAll('[data-p]')].filter(x => x != b), next = rest.find(x => { const r = x.getBoundingClientRect(); return y < r.top + r.height / 2 }) || more;
    if (b.nextElementSibling != next) next.before(b);
    b.style.transform = '';
    b.style.transform = `translateY(${e.clientY - off - b.getBoundingClientRect().top}px)`
  });
  const drop = () => {
    if (!mv) return;
    mv.b.classList.remove('mv');
    mv.b.style.transform = '';
    mv = null;
    if (moved) order();
    setTimeout(() => moved = false) /* the click that ends the drag must not remove the kind */
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  pal.addEventListener('keydown', e => {
    const b = e.target.closest('[data-p]'), up = e.key == 'ArrowUp';
    if (!b || !editing() || !up && e.key != 'ArrowDown') return;
    e.preventDefault();
    e.stopPropagation();
    const o = up ? b.previousElementSibling : b.nextElementSibling;
    if (!o?.dataset.p) return;
    up ? o.before(b) : o.after(b);
    b.focus();
    order()
  });
  let dragB = null, start = null, ghost = null;
  stage.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-add], [data-p]');
    if (!b || e.button || pal.classList.contains('edit')) return;
    dragB = b.dataset.p ? master(b.dataset.p) : b;
    start = [e.clientX, e.clientY]
  });
  addEventListener('pointermove', e => {
    if (!dragB) return;
    if (!ghost && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) {
      ghost = dragB.querySelector('svg').cloneNode(true);
      ghost.id = 'ghost';
      ghost.style.width = '80px';
      ghost.style.height = '48px';
      document.body.append(ghost);
      fly.classList.add('gone') /* the list must not cover the place of the drop */
    }
    if (ghost) {
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px'
    }
  });
  addEventListener('pointerup', e => {
    const b = dragB;
    dragB = null;
    if (!ghost) return;
    ghost.remove();
    ghost = null;
    close();
    if (!document.elementFromPoint(e.clientX, e.clientY)?.closest('#net')) return;
    const n = S.d.length, prev = [...sel];
    b.click();
    if (S.d.length == n) return;
    const d = S.d.at(-1), r = svg.getBoundingClientRect(), v = V();
    d.x = Math.round(v.x + (e.clientX - r.left) / v.z);
    d.y = Math.round(v.y + (e.clientY - r.top) / v.z);
    sel = new Set(prev.filter(i => dev(i))); /* dragging in new equipment doesn't open the command panel */
    refresh()
  });
}

/* --- canvas: colors by device type, dashed inactive cables, VLAN zones --- */
const VZC = ['#378add', '#d4537e', '#1d9e75', '#ba7517', '#7f77dd', '#d85a30', '#639922', '#e24b4a'];

function hostVlans() {
  const by = {};
  S.l.forEach(l => [
    [l.a, l.ap, l.b],
    [l.b, l.bp, l.a]
  ].forEach(([s, p, h]) => {
    const sw = dev(s), x = dev(h);
    if (!sw || !x || sw.t != 'sw' || (x.t != 'pc' && x.t != 'sv')) return;
    const c = sw.sw?.[p] || {};
    if (c.mode == 'trunk') return;
    (by[c.vlan || 1] = by[c.vlan || 1] || new Set()).add(x)
  }));
  return by
}

/* the color of a VLAN's zone, '' when the map shows no zones */
function vlanColor(v) {
  const ids = Object.keys(hostVlans()).map(Number).sort((a, b) => a - b), i = ids.indexOf(+v);
  return ids.length > 1 && i >= 0 ? VZC[i % VZC.length] : ''
}
function vlanZones(g) {
  const by = hostVlans(), ids = Object.keys(by).map(Number).sort((a, b) => a - b);
  if (ids.length < 2) return;
  let h = '<g class="vz" pointer-events="none">';
  ids.forEach((v, i) => {
    const ds = [...by[v]], c = VZC[i % VZC.length];
    const x0 = Math.min(...ds.map(d => d.x)) - 62, x1 = Math.max(...ds.map(d => d.x)) + 62;
    const y0 = Math.min(...ds.map(d => d.y)) - 52, y1 = Math.max(...ds.map(d => d.y)) + 68;
    h += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="16" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".55" stroke-dasharray="6 4"/><text x="${x0 + 12}" y="${y0 + 17}" style="fill:${c}">VLAN ${v}</text>`
  });
  g.insertAdjacentHTML('afterbegin', h + '</g>');
  placeVlanNames(g)
}

/* put each "VLAN N" name in a spot of its zone that no port label, device name or device covers */
function placeVlanNames(g) {
  const busy = [];
  g.querySelectorAll(':scope>text, :scope>g[data-id]').forEach(el => {
    try {
      const b = el.getBBox(), t = el.getAttribute('transform')?.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)/);
      busy.push(t ? { x: b.x + +t[1], y: b.y + +t[2], width: b.width, height: b.height } : b)
    } catch (e) {}
  });
  const hit = (a, b) => a.x < b.x + b.width + 3 && b.x < a.x + a.width + 3 && a.y < b.y + b.height + 2 && b.y < a.y + a.height + 2;
  g.querySelectorAll('.vz text').forEach(t => {
    const r = t.previousElementSibling, x0 = +r.getAttribute('x'), y0 = +r.getAttribute('y'), w = +r.getAttribute('width'), hh = +r.getAttribute('height');
    let tb;
    try { tb = t.getBBox() } catch (e) { return }
    const tw = tb.width, th = tb.height, spots = [];
    /* corners first, then along the top and bottom edges */
    [[12, 17], [w - tw - 12, 17], [12, hh - 8], [w - tw - 12, hh - 8]].forEach(s => spots.push(s));
    for (let k = 1; k < 6; k++) spots.push([12 + (w - tw - 24) * k / 6, 17], [12 + (w - tw - 24) * k / 6, hh - 8]);
    const ok = spots.find(([dx, dy]) => !busy.some(b => hit({ x: x0 + dx, y: y0 + dy - th + 3, width: tw, height: th }, b))) || spots[0];
    t.setAttribute('x', x0 + ok[0]);
    t.setAttribute('y', y0 + ok[1]);
    busy.push({ x: x0 + ok[0], y: y0 + ok[1] - th + 3, width: tw, height: th })
  })
}

function designCanvas() {
  const g = document.querySelector('#net>g');
  if (!g) return;
  g.querySelectorAll(':scope>g[data-id]').forEach(n => {
    const d = dev(+n.dataset.id), body = n.firstElementChild;
    if (!d || !body) return;
    body.setAttribute('fill', `var(--${d.t}-f)`);
    if (!(sel.has(d.id) || from == d.id)) body.setAttribute('stroke', `var(--${d.t}-s)`)
  });
  g.querySelectorAll(':scope>line[data-l]').forEach(ln => {
    const l = S.l[+ln.dataset.l];
    if (!l || ln.getAttribute('stroke') == 'transparent' || selL === +ln.dataset.l) return;
    if (portOff(dev(l.a), l.ap) || portOff(dev(l.b), l.bp)) ln.setAttribute('stroke-dasharray', '9 7')
  });
  vlanZones(g)
}

/* --- PC: Static / DHCP choice (like Packet Tracer's IP Configuration) --- */
const APIPA = d => '169.254.' + (d.id % 254 + 1) + '.' + (d.id * 7 % 253 + 1);
function dhcpAsk(d) {
  const s = dhcp(d);
  if (/^DHCP:/.test(s)) return s;
  const f = iface(d, 0);
  Object.assign(f, { ip: APIPA(d), mask: '255.255.0.0' });
  d.gw = '';
  d.dns = '';
  save();
  return 'DHCP failed. APIPA is being used: ' + f.ip + '\nרמז: אף שרת לא נתן כתובת. בדקו שהכבל מחובר ושבנתב מוגדר pool לרשת של המחשב:\n  ip dhcp pool LAN\n   network 192.168.1.0 255.255.255.0\n   default-router 192.168.1.254'
}
/* DHCP mode and still no real address: ask again (a cable or a pool may have been added since) */
function dhcpRetry(d) {
  const ip = d.if[0]?.ip;
  if (ip && !/^169\.254\./.test(ip)) return null;
  const s = dhcp(d);
  return /^DHCP:/.test(s) ? s : null
}
function ipModeUI(d) {
  const ipIn = $('#side input[data-k="ip"]'), dh = $('#dh');
  if (dh) dh.hidden = true;
  if (!ipIn) return;
  ipIn.closest('label').insertAdjacentHTML('beforebegin', `<div id="ipmode" role="radiogroup" aria-label="הגדרת כתובת IP"><span>הגדרת IP</span>
    <label><input type="radio" name="ipm" value="static" ${d.dhcpOn ? '' : 'checked'}> ידני (Static)</label>
    <label><input type="radio" name="ipm" value="dhcp" ${d.dhcpOn ? 'checked' : ''}> DHCP</label>${d.dhcpOn ? '<button id="renew" title="לבקש כתובת מחדש מהשרת">חידוש</button>' : ''}</div>`);
  if (d.dhcpOn) ['ip', 'mask', 'gw', 'dns'].forEach(k => {
    const i = $('#side input[data-k="' + k + '"]');
    if (i) { i.readOnly = true; i.classList.add('auto'); i.title = 'הכתובת מגיעה מ-DHCP' }
  })
}
$('#side').addEventListener('change', e => {
  if (e.target.name != 'ipm') return;
  const d = cur();
  if (!d) return;
  snap();
  d.dhcpOn = e.target.value == 'dhcp';
  const s = d.dhcpOn ? dhcpAsk(d) : null;
  save();
  draw();
  panel();
  if (s) out(d, s + '\n')
});
$('#side').addEventListener('click', e => {
  if (e.target.id != 'renew') return;
  const d = cur();
  if (!d) return;
  const s = dhcpAsk(d);
  draw();
  panel();
  out(d, s + '\n')
});

/* --- minimap --- */
function minimap() {
  const box = $('#mini');
  if (!box) return;
  const v = V(), vw = svg.clientWidth / v.z, vh = svg.clientHeight / v.z;
  /* only when part of the lab is out of view */
  box.hidden = S.d.length < 2 || S.d.every(d => d.x - 45 >= v.x && d.x + 45 <= v.x + vw && d.y - 30 >= v.y && d.y + 60 <= v.y + vh);
  if (box.hidden) return;
  const hint = $('#hint');
  box.style.bottom = hint && !hint.hidden ? hint.offsetHeight + 22 + 'px' : '';
  const xs = S.d.map(d => d.x).concat(v.x, v.x + vw), ys = S.d.map(d => d.y).concat(v.y, v.y + vh);
  const x0 = Math.min(...xs) - 40, y0 = Math.min(...ys) - 40, w = Math.max(...xs) + 40 - x0, h = Math.max(...ys) + 40 - y0;
  const k = Math.min((box.clientWidth || 130) / w, (box.clientHeight || 84) / h), X = x => ((x - x0) * k).toFixed(1), Y = y => ((y - y0) * k).toFixed(1);
  box.mm = { x0, y0, k, vw, vh };
  let s = S.l.map(l => {
    const a = dev(l.a), b = dev(l.b);
    return a && b ? `<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="var(--cab)" stroke-width="1"/>` : ''
  }).join('');
  s += S.d.map(d => `<circle cx="${X(d.x)}" cy="${Y(d.y)}" r="3" fill="var(--${d.t}-s)"/>`).join('');
  s += `<rect x="${X(v.x)}" y="${Y(v.y)}" width="${(vw * k).toFixed(1)}" height="${(vh * k).toFixed(1)}" fill="none" stroke="var(--acc)" stroke-width="1.5" rx="2"/>`;
  box.firstElementChild.innerHTML = s
}

function minimapGo(e) {
  const box = $('#mini'), m = box.mm;
  if (!m) return;
  const r = box.getBoundingClientRect(), v = V();
  v.x = Math.max(0, Math.round(m.x0 + (e.clientX - r.left) / m.k - m.vw / 2));
  v.y = Math.max(0, Math.round(m.y0 + (e.clientY - r.top) / m.k - m.vh / 2));
  draw()
}

/* --- color terminal --- */
function termLine(s) {
  const e = esc(s);
  const p = s.match(/^([\w.-]+(?:\([\w -]+\))?[>#]|C:\\>|Password:)( .*)?$/);
  if (p) return `<span class="tp">${esc(p[1])}</span>${esc(p[2] || '')}`;
  /* Hebrew hint with commands inside: right-to-left order, still at the left edge */
  if (/^\u05e8\u05de\u05d6: /.test(s)) return `<bdi dir="rtl">${e}</bdi>`;
  if (/^%OSPF-5-ADJCHG.* to FULL|^%(LINK|LINEPROTO)-\d-\w+:.* to up$/.test(s)) return `<span class="tok">${e}</span>`;
  if (/^%OSPF-4-NORTRID/.test(s)) return `<span class="tdim">${e}</span>`;
  if (/^%|Request timed out|unreachable|^\.+$|Success rate is 0 |fail|נכשל|Dropped at/i.test(s)) return `<span class="terr">${e}</span>`;
  if (/^[.!]*!+[.!]*$|^Reply from|Success rate is [1-9]|\[OK\]|^\s*Packets: Sent = \d+, Received = [1-9]/.test(s)) return `<span class="tok">${e}</span>`;
  if (/^(Sending|Type escape|Tracing|Building|Translating)/.test(s)) return `<span class="tdim">${e}</span>`;
  return e
}

function termPaint(d) {
  const t = $('#term');
  if (!t || cur() != d) return;
  const end = t.scrollHeight - t.scrollTop - t.clientHeight < 30;
  t.innerHTML = (logs[d.id] || '').split('\n').map(termLine).join('\n');
  if (end) t.scrollTop = 1e9
}

/* --- port summary at the top of the side panel --- */
function portSummary(d) {
  if (d.t != 'rt' && d.t != 'sw') return '';
  const rows = [];
  for (let p = 0; p < ports(d); p++) {
    const up = linked(d, p), off = portOff(d, p);
    if (d.t == 'sw' && !up) continue;
    const c = !up ? 'var(--muted)' : off ? 'var(--bad)' : 'var(--t-ok)';
    const ip = d.t == 'rt' ? d.if[p]?.ip : d.sw?.[p]?.mode == 'trunk' ? 'trunk' : 'vlan ' + (d.sw?.[p]?.vlan || 1);
    rows.push(`<div class="r"><span>${pname(d, p)}</span><span><i style="background:${c}"></i>${esc(off ? 'כבוי' : !up ? 'לא מחובר' : ip || 'ללא IP')}</span></div>`)
  }
  return rows.length ? `<div id="ports">${rows.join('')}</div>` : ''
}

/* --- hook the design into the existing functions --- */
designTopBar();
designPalette();
const drawDS = draw;
draw = function() {
  drawDS.apply(this, arguments);
  try {
    designCanvas();
    minimap()
  } catch (e) {}
};
const outDS = out;
out = function(d, s) {
  const r = outDS.apply(this, arguments);
  termPaint(d);
  return r
};
const panelDS = panel;
panel = function() {
  const d0 = cur(), renewed = d0?.t == 'pc' && d0.dhcpOn && dhcpRetry(d0);
  panelDS.apply(this, arguments);
  const d = cur();
  if (!d) return;
  if (d.t == 'pc') ipModeUI(d);
  if (renewed) { out(d, renewed + '\n'); setTimeout(draw) }
  const h = portSummary(d), at = $('#cfg') || $('#side');
  if (h) (at.querySelector(':scope>b,:scope>label') || at.firstChild)?.insertAdjacentHTML('afterend', h);
  termPaint(d)
};
(() => {
  const box = $('#mini');
  let down = false;
  box.addEventListener('pointerdown', e => {
    e.stopPropagation();
    down = true;
    box.setPointerCapture(e.pointerId);
    minimapGo(e)
  });
  box.addEventListener('pointermove', e => {
    if (down) minimapGo(e)
  });
  box.addEventListener('pointerup', () => {
    if (down) save();
    down = false
  });
  addEventListener('resize', minimap)
})();

/* --- lab names: a visible pencil next to the current lab; a new lab asks for a name --- */
function renameTab() {
  const b = $('#tabs button.on');
  if (b) b.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  $('#tabs input')?.select()
}
const tabsDS = tabs;
tabs = function() {
  tabsDS.apply(this, arguments);
  const on = $('#tabs button.on');
  if (on) {
    const pen = document.createElement('button');
    pen.className = 'tabpen';
    pen.textContent = '✎';
    pen.title = 'שינוי שם המעבדה';
    pen.setAttribute('aria-label', 'שינוי שם המעבדה');
    pen.onclick = renameTab;
    on.after(pen)
  }
  const plus = [...$('#tabs').children].find(b => b.textContent == '+');
  if (plus) {
    plus.title = 'מעבדה חדשה';
    const add = plus.onclick;
    plus.onclick = () => {
      add();
      setTimeout(renameTab, 0)
    }
  }
};
