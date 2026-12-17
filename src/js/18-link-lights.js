/* link lights and easier cable delete */
const upAt = {};
let first = true,
  tick;
const hb = {
    pc: [20, 18],
    sv: [15, 22],
    sw: [40, 13],
    rt: [34, 17]
  },
  ex = (d, ux, uy) => Math.min(hb[d.t][0] / (Math.abs(ux) || 1e-9), hb[d.t][1] / (Math.abs(uy) || 1e-9));
const portOff = (d, p) => d.t == 'rt' ? !!d.down?.[p] : d.t == 'sw' && !!d.sw?.[p]?.off;
const draw0 = draw;
draw = function() {
  draw0();
  const g = $('#net g');
  if (!g) return;
  let hits = '',
    top = '',
    labs = '',
    wait = false;
  S.l.forEach((l, i) => {
    const a = dev(l.a),
      b = dev(l.b),
      k = [T.i, l.a, l.ap, l.b, l.bp].join(),
      bad = portOff(a, l.ap) || portOff(b, l.bp);
    if (bad) delete upAt[k];
    else if (!(k in upAt)) upAt[k] = first ? 0 : Date.now();
    const green = !bad && Date.now() - upAt[k] >= 3000;
    if (!bad && !green) wait = true;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      ux = (b.x - a.x) / len,
      uy = (b.y - a.y) / len;
    [
      [a, l.ap, 1],
      [b, l.bp, -1]
    ].map(([d0, p0, s]) => {
      const e = ex(d0, ux * s, uy * s);
      labs += `<text data-pl="${i}" x="${d0.x+ux*s*(e+30)-uy*s*10}" y="${d0.y+uy*s*(e+30)+ux*s*10+4}" style="font-weight:600">${pname(d0,p0)}</text>`;
      return [d0.x + ux * s * (e + 8), d0.y + uy * s * (e + 8)]
    }).forEach(([x, y]) => top += `<circle data-pl="${i}" cx="${x}" cy="${y}" r="5" fill="${green?'#27b35a':'#e03b3b'}"/>`);
    hits += `<line data-l="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="transparent" stroke-width="18"/>`;
    if (selL === i) top += `<g data-x="${i}" transform="translate(${(a.x+b.x)/2},${(a.y+b.y)/2})" style="cursor:pointer"><circle data-x="${i}" r="12" fill="#d12f2f"/><path data-x="${i}" d="M-5 -5L5 5M5 -5L-5 5" stroke="#fff" stroke-width="2"/></g>`
  });
  const node = g.querySelector(':scope>g[data-id]');
  if (node) node.insertAdjacentHTML('beforebegin', hits);
  g.querySelectorAll(':scope>text:not([data-t])').forEach(t => t.remove());
  g.insertAdjacentHTML('beforeend', top + labs);
  g.querySelectorAll(':scope>text').forEach(t => g.append(t));
  first = false;
  clearTimeout(tick);
  if (wait) tick = setTimeout(draw, 500)
};
$('#net').addEventListener('pointerdown', e => {
  if (e.target.dataset.x == null) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  selL = +e.target.dataset.x;
  sel.clear();
  remove()
}, true);
const go0 = go;
go = function(j) {
  first = true;
  go0(j)
};
