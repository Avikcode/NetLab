/* notes join the selection: box-select, group drag, delete, copy/paste */
let selN = new Set(),
  gd = null;
const pick0N = pick;
pick = function(a) {
  selN.clear();
  return pick0N(a)
};
const draw0N = draw;
draw = function() {
  draw0N.apply(this, arguments);
  selN.forEach(i => {
    const el = svg.querySelector('[data-t="' + i + '"]');
    if (!el) return;
    el.style.fill = 'var(--acc)';
    try {
      const b = el.getBBox();
      el.insertAdjacentHTML('beforebegin', `<rect x="${b.x-5}" y="${b.y-3}" width="${b.width+10}" height="${b.height+6}" rx="4" fill="none" stroke="var(--acc)" stroke-width="1.5" stroke-dasharray="4 3" pointer-events="none"/>`)
    } catch (e) {}
  })
};
const pdN = svg.onpointerdown,
  pmN = svg.onpointermove,
  puN = svg.onpointerup;
svg.onpointerdown = e => {
  const ti = e.target.closest?.('[data-t]')?.dataset.t;
  if (ti != null && !writing && selN.has(+ti) && selN.size + sel.size > 1 && !e.shiftKey) {
    e.preventDefault();
    document.activeElement.blur();
    const w = world(e);
    gd = {
      x: w.clientX,
      y: w.clientY,
      i: +ti,
      moved: false,
      devs: [...sel].map(i => dev(i)).filter(Boolean).map(d => [d, d.x, d.y]),
      ns: [...selN].filter(i => S.t?.[i]).map(i => [S.t[i], S.t[i].x, S.t[i].y])
    };
    svg.setPointerCapture(e.pointerId);
    return
  }
  if (ti != null) selN.clear();
  pdN(e);
  if (box) box.keepN = [...selN];
  if (drag && selN.size) drag.notes = [...selN].filter(i => S.t?.[i]).map(i => [S.t[i], S.t[i].x, S.t[i].y])
};
svg.onpointermove = e => {
  if (gd) {
    const w = world(e),
      dx = w.clientX - gd.x,
      dy = w.clientY - gd.y;
    if (!gd.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      snap();
      gd.moved = true
    }
    gd.devs.forEach(([d, x, y]) => {
      d.x = Math.max(30, x + dx);
      d.y = Math.max(30, y + dy)
    });
    gd.ns.forEach(([n, x, y]) => {
      n.x = x + dx;
      n.y = y + dy
    });
    draw();
    return
  }
  pmN(e);
  if (drag && drag.moved && drag.notes) {
    const w = world(e),
      dx = w.clientX - drag.x,
      dy = w.clientY - drag.y;
    drag.notes.forEach(([n, x, y]) => {
      n.x = x + dx;
      n.y = y + dy
    });
    draw()
  }
  if (box) {
    const x0 = Math.min(box.x, box.x + box.w),
      x1 = Math.max(box.x, box.x + box.w),
      y0 = Math.min(box.y, box.y + box.h),
      y1 = Math.max(box.y, box.y + box.h),
      inN = (S.t || []).map((n, i) => n.x >= x0 && n.x <= x1 && n.y - 6 >= y0 && n.y - 6 <= y1 ? i : -1).filter(i => i >= 0),
      ns = new Set((box.keepN || []).concat(inN));
    if (ns.size != selN.size || [...ns].some(i => !selN.has(i))) {
      selN = ns;
      draw()
    }
  }
};
svg.onpointerup = svg.onpointercancel = e => {
  if (gd) {
    const g = gd;
    gd = null;
    if (g.moved) save();
    else {
      selN.clear();
      sel.clear();
      draw();
      panel();
      edit(0, 0, g.i)
    }
    return
  }
  puN(e)
};
$('#del').onclick = () => remove();
const remove0N = remove;
remove = function() {
  const had = sel.size || selL != null;
  if (had) remove0N();
  if (selN.size) {
    if (!had) snap();
    const k = selN;
    S.t = (S.t || []).filter((_, i) => !k.has(i));
    selN = new Set();
    save();
    draw();
    panel()
  }
};
const undo0N = undo;
undo = function() {
  selN.clear();
  return undo0N()
};
const copy0N = copy;
copy = function() {
  if (!sel.size && !selN.size) return;
  clip = JSON.stringify({
    d: S.d.filter(d => sel.has(d.id)),
    l: S.l.filter(l => sel.has(l.a) && sel.has(l.b)),
    t: [...selN].map(i => S.t?.[i]).filter(Boolean)
  })
};
const paste0N = paste;
paste = function() {
  if (!clip) return;
  const c = JSON.parse(clip);
  paste0N();
  if (c.t && c.t.length) {
    S.t = S.t || [];
    const a = S.t.length;
    c.t.forEach(n => S.t.push({
      ...n,
      x: n.x + 40,
      y: n.y + 40
    }));
    const nc = JSON.parse(clip);
    nc.t = c.t.map(n => ({
      ...n,
      x: n.x + 40,
      y: n.y + 40
    }));
    clip = JSON.stringify(nc);
    selN = new Set(c.t.map((_, i) => a + i));
    save();
    draw();
    panel()
  }
};
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.code == 'KeyA' && S.t && S.t.length) {
    selN = new Set(S.t.map((_, i) => i));
    draw()
  }
});
