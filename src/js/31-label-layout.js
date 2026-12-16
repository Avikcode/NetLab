/* automatic label layout: device names and port numbers never cover each other */
const HBX = {
    pc: [22, 20],
    sv: [17, 24],
    sw: [29, 15],
    rt: [36, 19]
  },
  ovl = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const segR = (x0, y0, x1, y1, r) => {
  let t0 = 0,
    t1 = 1;
  const dx = x1 - x0,
    dy = y1 - y0;
  for (const [p, q] of [
      [-dx, x0 - r.l],
      [dx, r.r - x0],
      [-dy, y0 - r.t],
      [dy, r.b - y0]
    ]) {
    if (p == 0) {
      if (q < 0) return false
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t
      }
    }
  }
  return true
};

function labelLayout() {
  const g = document.querySelector('#net>g');
  if (!g || !S.d.length) return;
  const icons = S.d.map(d => {
    const [w, h] = HBX[d.t] || [30, 20];
    return {
      l: d.x - w - 3,
      r: d.x + w + 3,
      t: d.y - h - 3,
      b: d.y + h + 3
    }
  });
  const pts = [...g.querySelectorAll(':scope>text:not([data-t])')],
    placed = [];
  if (pts.length == S.l.length * 2) pts.forEach((el, n) => {
    const l = S.l[n >> 1],
      a = dev(l.a),
      b = dev(l.b);
    if (!a || !b) return;
    const s = n & 1 ? -1 : 1,
      len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      ux = (b.x - a.x) / len,
      uy = (b.y - a.y) / len,
      bb = el.getBBox(),
      rc = (dx, dy) => ({
        l: bb.x + dx - 1,
        r: bb.x + bb.width + dx + 1,
        t: bb.y + dy,
        b: bb.y + bb.height + dy
      }),
      opts = [
        [0, 0],
        [uy * s * 20, -ux * s * 20],
        [ux * s * 14, uy * s * 14],
        [ux * s * 14 + uy * s * 20, uy * s * 14 - ux * s * 20],
        [ux * s * 28, uy * s * 28],
        [ux * s * 28 + uy * s * 20, uy * s * 28 - ux * s * 20]
      ];
    let pk = opts[0];
    for (const o of opts) {
      const r = rc(o[0], o[1]);
      if (!placed.some(q => ovl(q, r) > 0) && !icons.some(q => ovl(q, r) > 0)) {
        pk = o;
        break
      }
    }
    if (pk !== opts[0]) {
      el.setAttribute('x', +el.getAttribute('x') + pk[0]);
      el.setAttribute('y', +el.getAttribute('y') + pk[1])
    }
    placed.push(rc(pk[0], pk[1]))
  });
  const items = S.d.map(d => {
    const gd = g.querySelector(':scope>g[data-id="' + d.id + '"]');
    if (!gd) return null;
    const ts = [...gd.querySelectorAll(':scope>text')],
      nm = ts.find(t => t.getAttribute('y') == '38'),
      ip = ts.find(t => t.getAttribute('y') == '53'),
      dup = ts.find(t => t.getAttribute('y') == '-28');
    if (!nm) return null;
    const bn = nm.getBBox(),
      bi = ip ? ip.getBBox() : null,
      gap = ip ? Math.max(15, bn.height) : 0,
      w = Math.max(bn.width, bi ? bi.width : 0),
      [hw, hh] = HBX[d.t] || [30, 20];
    const ob = bn.y - 38,
      ob2 = bn.y + bn.height - 38;
    const C = [0, 18, 36].flatMap(e => [
      ['middle', 0, 38 + e],
      ['middle', 0, -(hh + 8) - gap - e],
      ['start', hw + 8 + e, ip ? -3 : 4],
      ['end', -(hw + 8 + e), ip ? -3 : 4],
      ['start', hw + 4 + e, hh + 14 + e],
      ['end', -(hw + 4 + e), hh + 14 + e],
      ['start', hw + 4 + e, -hh - gap - e],
      ['end', -(hw + 4 + e), -hh - gap - e]
    ].map(x => x.concat(e))).map(([an, X, NY, e]) => ({
      an,
      X,
      NY,
      e,
      r: {
        l: d.x + (an == 'middle' ? X - w / 2 : an == 'start' ? X : X - w) - 1,
        r: d.x + (an == 'middle' ? X + w / 2 : an == 'start' ? X + w : X) + 1,
        t: d.y + NY + ob,
        b: d.y + NY + gap + ob2
      }
    }));
    return {
      d,
      nm,
      ip,
      C,
      k: 0,
      warn: dup ? {
        l: d.x - 28,
        r: d.x + 28,
        t: d.y - 42,
        b: d.y - 24
      } : null
    }
  }).filter(Boolean);
  for (let pass = 0; pass < 2; pass++) items.forEach(it => {
    let best = 0,
      bs = 1e12;
    it.C.forEach((c, i) => {
      let sc = i + c.e / 3;
      placed.forEach(q => {
        if (ovl(q, c.r) > 0) sc += 10000
      });
      icons.forEach(q => {
        if (ovl(q, c.r) > 0) sc += 5000
      });
      items.forEach(o => {
        if (o !== it && ovl(o.C[o.k].r, c.r) > 0) sc += 3000
      });
      if (it.warn && ovl(it.warn, c.r) > 0) sc += 2000;
      S.l.forEach(l => {
        const a = dev(l.a),
          b = dev(l.b);
        if (a && b && segR(a.x, a.y, b.x, b.y, c.r)) sc += 400
      });
      if (sc < bs) {
        bs = sc;
        best = i
      }
    });
    it.k = best
  });
  items.forEach(it => {
    const c = it.C[it.k];
    if (!it.k) return;
    const gap = it.ip ? c.r.b - c.r.t : 0;
    [it.nm, it.ip].forEach((t, j) => {
      if (!t) return;
      t.setAttribute('x', c.X);
      t.setAttribute('y', j ? c.NY + Math.max(15, it.nm.getBBox().height) : c.NY);
      t.style.textAnchor = c.an
    })
  })
}
const drawLL = draw;
draw = function() {
  drawLL.apply(this, arguments);
  try {
    labelLayout()
  } catch (e) {}
};
