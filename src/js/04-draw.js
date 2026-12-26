/* drawing */
const ICON = {
  pc: '<rect x="-20" y="-18" width="40" height="27" rx="3"/><path d="M-8 18H8M0 9V18"/>',
  sv: '<rect x="-15" y="-22" width="30" height="42" rx="3"/><path d="M-8 -12H8M-8 -3H8"/>',
  sw: '<rect x="-27" y="-13" width="54" height="26" rx="4"/><path d="M-17 -4H15l-6-5M17 5H-15l6 5"/>',
  rt: '<rect x="-34" y="-17" width="68" height="34" rx="7"/><path d="M-26 -9H-8M-26 -4H-8M-26 1H-8"/><path d="M2 4h8v7H2zM17 4h8v7h-8z"/><circle cx="6" cy="-7" r="2"/><circle cx="15" cy="-7" r="2"/>'
};
ICON.sw = '<rect x="-40" y="-13" width="80" height="26" rx="2"/><path d="' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `M${-30+i*8} -7h5v5h-5zM${-30+i*8} 3h5v5h-5z`).join('') + '"/><circle cx="35" cy="0" r="1.5"/>';

ICON.lap = '<rect x="-19" y="-19" width="38" height="25" rx="3"/><path d="M-26 6H26L30 15H-30Z"/>';
ICON.prn = '<path d="M-13 -8V-21H13V-8"/><rect x="-23" y="-8" width="46" height="19" rx="3"/><path d="M-13 4V18H13V4ZM-7 9H7M-7 13H7"/><circle cx="16" cy="-2" r="1.5"/>';

function draw() {
  let h = '';
  S.l.forEach((l, i) => {
    const a = dev(l.a),
      b = dev(l.b);
    h += `<line data-l="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="var(${selL==i?'--bad':'--cab'})" stroke-width="${selL==i?7:4}"/>`;
    [
      [a, b, l.ap],
      [b, a, l.bp]
    ].forEach(([u, v, p]) => {
      const k = 48 / (Math.hypot(v.x - u.x, v.y - u.y) || 1);
      h += `<text x="${u.x+(v.x-u.x)*k}" y="${u.y+(v.y-u.y)*k}">${pname(u,p)}</text>`
    })
  });
  S.d.forEach(d => {
    h += `<g data-id="${d.id}" transform="translate(${d.x},${d.y})" style="cursor:grab"><g fill="var(--panel)" stroke="var(${sel.has(d.id)||from==d.id?'--acc':'--ink'})" stroke-width="${sel.has(d.id)||from==d.id?4:2}">${ICON[d.kind] || ICON[d.t]}</g><text y="38">${esc(d.name)}${d.model?' ('+d.model+')':''}</text>${nameIp(d)?`<text y="53">${esc(nameIp(d))}</text>`:''}${dup(d)?'<text y="-28" style="fill:var(--bad)">IP כפול!</text>':''}</g>`
  });
  (S.t || []).forEach((n, i) => h += `<text data-t="${i}" x="${+n.x}" y="${+n.y}" style="font-size:16px;font-weight:600;cursor:move;unicode-bidi:plaintext">${String(n.s).split('\n').map((l,k)=>`<tspan x="${+n.x}" dy="${k?'1.2em':0}">${esc(l)||'\u00a0'}</tspan>`).join('')}</text>`);
  if (box) h += `<rect x="${Math.min(box.x,box.x+box.w)}" y="${Math.min(box.y,box.y+box.h)}" width="${Math.abs(box.w)}" height="${Math.abs(box.h)}" fill="var(--acc)" fill-opacity=".15" stroke="var(--acc)" stroke-dasharray="5 3"/>`;
  $('#net').innerHTML = `<g transform="scale(${V().z}) translate(${-V().x} ${-V().y})">${h}</g>`;
  $('#cable').classList.toggle('on', cab)
}
