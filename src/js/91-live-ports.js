/* ---------- live port list in the device panel ----------
   The list (#ports) follows the port lights on the map: it says "on" exactly
   when the light turns green, "connecting..." while it is still red after
   no shutdown, "blocked (STP)" when it is orange. It is refreshed on every
   draw(), so it also follows IP / VLAN changes without reopening the device.
   Comes after every other draw() wrapper (35-pvst paints the orange lights). */
const LIGHT = { on: '#27b35a', stp: '#f0b429' };

function portLight(d, p) {
  const i = S.l.findIndex(l => (l.a == d.id && l.ap == p) || (l.b == d.id && l.bp == p));
  if (i < 0) return null;
  const l = S.l[i], j = l.a == d.id && l.ap == p ? 0 : 1,
    c = document.querySelectorAll('#net>g>circle[r="5"]')[2 * i + j];
  return { fill: c?.getAttribute('fill'), peerOff: j ? portOff(dev(l.a), l.ap) : portOff(dev(l.b), l.bp) }
}

portSummary = function(d) {
  if (d.t != 'rt' && d.t != 'sw') return '';
  const rows = [];
  for (let p = 0; p < ports(d); p++) {
    const up = linked(d, p), off = portOff(d, p);
    if (d.t == 'sw' && !up) continue;
    const info = d.t == 'rt' ? d.if[p]?.ip || (portSubs(d, p).length ? '' : 'ללא IP') : d.sw?.[p]?.mode == 'trunk' ? 'trunk' : 'vlan ' + (d.sw?.[p]?.vlan || 1);
    let c, s, x = '';
    if (!up) c = 'var(--muted)', s = 'לא מחובר', x = info;
    else if (off) c = 'var(--bad)', s = 'כבוי';
    else {
      const L = portLight(d, p) || {};
      if (L.fill == LIGHT.on) c = 'var(--t-ok)', s = 'דלוק', x = info;
      else if (L.fill == LIGHT.stp) c = LIGHT.stp, s = 'חסום (STP)', x = info;
      else if (L.peerOff) c = 'var(--bad)', s = 'למטה (הצד השני כבוי)';
      else c = 'var(--bad)', s = 'מתחבר...';
    }
    rows.push(`<div class="r"><span>${pname(d, p)}</span><span><i style="background:${c}"></i>${esc(s)}${x ? ` · <bdi dir="ltr">${esc(x)}</bdi>` : ''}</span></div>`);
    if (d.t == 'rt') portSubs(d, p).forEach(q => rows.push(`<div class="r sb"><span>${subName(d, q)}</span><span><i style="background:${vlanColor(q.v) || 'var(--rt-s)'}"></i>VLAN ${q.v} · ${q.off ? 'כבוי' + ' · ' : ''}<bdi dir="ltr">${esc(q.ip || 'ללא IP')}</bdi></span></div>`))
  }
  return rows.length ? `<div id="ports">${rows.join('')}</div>` : ''
};

const drawLP = draw;
draw = function() {
  drawLP.apply(this, arguments);
  try {
    const d = cur(), box = $('#ports');
    if (!d || !box) return;
    const h = portSummary(d);
    if (h && box.outerHTML != h) box.outerHTML = h
  } catch (e) {}
};
