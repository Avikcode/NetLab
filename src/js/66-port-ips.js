/* ---------- the map: every router address next to its own port ----------
   A port with a cable: the address is written beside the port name. Sub-interfaces: one line each (.10 192.168.10.254).
   A port with no cable has no place on the map, so its address stays under the device name, with the port name. */
const portIps = (d, p) => [d.if[p]?.ip, ...(d.sub || []).filter(s => s.p == p && s.ip).map(s => '.' + (s.n ?? s.v) + ' ' + s.ip)].filter(Boolean);
function nameIp(d) {
  if (d.t != 'rt' && d.t != 'sw') return d.if[0]?.ip || '';
  const L = [];
  for (let p = 0; p < ports(d); p++) if (!linked(d, p)) portIps(d, p).forEach(x => L.push(pname(d, p) + (x[0] == '.' ? x : ': ' + x)));
  return L.length ? L[0] + (L.length > 1 ? ' +' + (L.length - 1) : '') : ''
}
function portIpLayout() {
  const g = document.querySelector('#net>g');
  if (!g) return;
  const box = el => {
    const b = el.getBBox(), t = (el.getAttribute('transform') || '').match(/translate\(([-\d.]+)[ ,]+([-\d.]+)/), x = b.x + (t ? +t[1] : 0), y = b.y + (t ? +t[2] : 0);
    return { l: x, r: x + b.width, t: y, b: y + b.height }
  };
  const want = [];
  S.l.forEach((l, i) => {
    const names = [...g.querySelectorAll(`:scope>text[data-pl="${i}"]`)];
    [[l.a, l.ap, l.b], [l.b, l.bp, l.a]].forEach(([id, p, o], k) => {
      const d = dev(id), L = d && names[k] && (d.t == 'rt' || d.t == 'sw') ? portIps(d, p) : [];
      if (L.length) want.push({ d, p, o: dev(o), L, name: names[k] })
    })
  });
  if (!want.length) return;
  const busy = S.d.map(d => { const [w, h] = HBX[d.t] || [30, 20]; return { l: d.x - w - 9, r: d.x + w + 9, t: d.y - h - 9, b: d.y + h + 9 } });
  g.querySelectorAll(':scope>text').forEach(t => busy.push(box(t)));
  g.querySelectorAll(':scope>g[data-id]').forEach(n => {
    const d = dev(+n.dataset.id);
    n.querySelectorAll(':scope>text').forEach(t => { const b = t.getBBox(); busy.push({ l: d.x + b.x, r: d.x + b.x + b.width, t: d.y + b.y, b: d.y + b.y + b.height }) })
  });
  want.forEach(w => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'text'), n = box(w.name);
    el.dataset.pip = w.d.id + ':' + w.p;
    el.style.cssText = 'fill:var(--rt-s);font-weight:600;pointer-events:none' + (portOff(w.d, w.p) ? ';opacity:.5' : '');
    w.L.forEach((x, i) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      s.setAttribute('x', 0);
      if (i) s.setAttribute('dy', '1.15em');
      s.textContent = x;
      el.append(s)
    });
    g.append(el);
    const b = el.getBBox(), W = b.width, H = b.height, cx = (n.l + n.r) / 2, cy = (n.t + n.b) / 2, len = Math.hypot(w.o.x - w.d.x, w.o.y - w.d.y) || 1, ux = (w.o.x - w.d.x) / len, uy = (w.o.y - w.d.y) / len;
    /* places around the port name, nearest first; then the same a little further along the cable */
    const nh = (n.b - n.t) / 2, nw = (n.r - n.l) / 2, spots = [];
    [0, 14, 28, 44, 64].forEach(e => [[0, nh + H / 2], [0, -nh - H / 2], [nw + W / 2 + 4, 0], [-nw - W / 2 - 4, 0], [W / 2 - nw, nh + H / 2], [nw - W / 2, nh + H / 2], [W / 2 - nw, -nh - H / 2], [nw - W / 2, -nh - H / 2]]
      .forEach(([dx, dy], i) => spots.push({ x: cx + dx + ux * e, y: cy + dy + uy * e, c: e * 2 + i })));
    let best = null;
    spots.forEach(s => {
      const r = { l: s.x - W / 2 - 1, r: s.x + W / 2 + 1, t: s.y - H / 2, b: s.y + H / 2 };
      let c = s.c;
      busy.forEach(q => { if (ovl(q, r) > 0) c += 5000 + ovl(q, r) });
      S.l.forEach(l => { const a = dev(l.a), z = dev(l.b); if (segR(a.x, a.y, z.x, z.y, r)) c += 150 });
      if (!best || c < best.c) best = { c, r, x: s.x, y: s.y }
    });
    el.setAttribute('transform', `translate(${best.x.toFixed(1)} ${(best.y - (b.y + H / 2)).toFixed(1)})`);
    busy.push(best.r)
  })
}
const drawPip0 = draw;
draw = function() {
  drawPip0.apply(this, arguments);
  try { portIpLayout() } catch (e) {}
};
