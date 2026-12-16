/* simulation mode, export and import */
let sim = null,
  simOn = false,
  simSig = '';
$('#tabs').insertAdjacentHTML('afterend', '<div id="sim" hidden style="padding:6px 8px;border-bottom:1px solid var(--line);flex:none"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><b>סימולציה</b><select id="ss"></select>←<select id="sd"></select><button id="sn">צעד</button><button id="sa">אוטומטי</button></div><ol id="sl" dir="ltr" style="margin:4px 0 0;max-height:110px;overflow:auto;font:12px monospace;padding-inline-start:22px"></ol></div>');

function simFill() {
  $('#ss').innerHTML = S.d.filter(d => d.t != 'sw' && ips(d)[0]).map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
  $('#sd').innerHTML = S.d.filter(d => d.t != 'sw').flatMap(d => ips(d).map(f => `<option value="${f.ip}">${esc(d.name)} (${esc(f.ip)})</option>`)).join('')
}

function path_(a, b) {
  const q = [
      [a]
    ],
    seen = new Set([a]);
  while (q.length) {
    const p = q.shift(),
      u = p.at(-1);
    if (u == b) return p;
    S.l.forEach(l => {
      const v = l.a == u ? l.b : l.b == u ? l.a : null;
      if (v != null && !seen.has(v)) {
        seen.add(v);
        q.push([...p, v])
      }
    })
  }
  return [a]
}

function simBuild(src, ip) {
  const s = dev(src);
  if (!s || !ip) return;
  const sip = ips(s)[0]?.ip;
  SRC = sip;
  const req = pktPlan(s, ip, sip);
  let ev = planEvents(req, 'ICMP echo request'), dropAt = req.ok ? null : req.last;
  if (req.ok) {
    SRC = ip;
    const rep = pktPlan(req.t, sip, ip);
    ev = ev.concat(planEvents(rep, 'ICMP echo reply'));
    if (!rep.ok) dropAt = rep.last
  }
  if (dropAt) ev.push({ a: dropAt.id, b: null, text: 'נפל ב-' + dropAt.name + ': ' + hint(s, ip), k: 'drop' });
  sim = {
    ev,
    i: 0,
    busy: false,
    x: s.x,
    y: s.y
  };
  $('#sl').innerHTML = '';
  draw()
}

function simStep(done) {
  if (!sim || sim.busy || sim.i >= sim.ev.length) return done && done();
  const e = sim.ev[sim.i++],
    a = dev(e.a);
  sim.busy = true;
  const li = document.createElement('li');
  li.textContent = (e.b != null ? a.name + ' → ' + dev(e.b).name + ' : ' : e.k == 'rt' ? '' : a.name + ' : ') + e.text;
  if (e.k == 'drop') li.style.color = 'var(--bad)';
  if (e.c) li.style.borderInlineStart = '4px solid ' + e.c, li.style.paddingInlineStart = '4px';
  if (e.k == 'rt' || e.k == 'drop') li.dir = 'rtl', li.style.font = '12px system-ui, sans-serif', li.style.color = e.k == 'rt' ? 'var(--acc)' : 'var(--bad)';
  $('#sl').append(li);
  $('#sl').scrollTop = 1e9;
  if (e.b == null) {
    sim.x = a.x;
    sim.y = a.y;
    sim.mark = a;
    sim.markRt = e.k == 'rt';
    sim.busy = false;
    draw();
    return done && done()
  }
  const b = dev(e.b),
    t0 = performance.now();
  sim.mark = null;
  sim.reply = e.text.includes('reply');
  sim.ev0 = e;
  (function f(t) {
    if (!sim) return; /* simulation was closed during the move */
    const k = Math.min(1, (t - t0) / 650);
    sim.x = a.x + (b.x - a.x) * k;
    sim.y = a.y + (b.y - a.y) * k;
    const p = $('#pkt');
    if (p) p.setAttribute('transform', `translate(${sim.x},${sim.y})`);
    else draw();
    if (k < 1) requestAnimationFrame(f);
    else {
      sim.busy = false;
      done && done()
    }
  })(t0)
}

function simAuto() {
  simStep(() => {
    if (sim && sim.i < sim.ev.length) setTimeout(simAuto, 200)
  })
}
const draw2 = draw;
draw = function() {
  draw2();
  const g = $('#net g');
  if (!g || !simOn) return;
  const sig = S.d.map(d => d.id + ips(d).map(f => f.ip)).join();
  if (sig !== simSig) {
    simSig = sig;
    const a = $('#ss').value,
      b = $('#sd').value;
    simFill();
    $('#ss').value = a;
    $('#sd').value = b
  }
  if (sim) {
    const e = sim.ev0, s = e?.info;
    const lab = s ? `<g class="pktlab" transform="translate(0,${e.tag ? -66 : -54})"><rect x="-118" y="0" width="236" height="${e.tag ? 52 : 40}" rx="5" fill="var(--panel)" stroke="${e.c}" stroke-width="1.5" opacity=".95"/>` +
      `<text y="13" text-anchor="middle" style="font:600 10px monospace;fill:var(--ink)">IP ${s.sip} → ${s.dip}</text>` +
      `<text y="25" text-anchor="middle" style="font:10px monospace;fill:var(--ink)">MAC ${s.smac} → ${s.dmac}</text>` +
      `<text y="36" text-anchor="middle" style="font:10px monospace;fill:var(--muted)">TTL ${s.ttl}${e.reply ? ' · reply' : ''}</text>` +
      (e.tag ? `<text y="48" text-anchor="middle" style="font:600 10px monospace;fill:${e.c}">802.1Q VLAN ${e.tag}</text>` : '') + '</g>' : '';
    g.insertAdjacentHTML('beforeend', `<g id="pkt" transform="translate(${sim.x},${sim.y})"><rect x="-10" y="-7" width="20" height="14" rx="2" fill="${e?.c || (sim.reply ? '#27b35a' : '#f0b429')}" stroke="#222"/><path d="M-10 -7L0 1L10 -7" fill="none" stroke="#222"/>${lab}</g>` + (sim.mark ? `<circle cx="${sim.mark.x}" cy="${sim.mark.y}" r="32" fill="none" stroke="${sim.markRt ? 'var(--acc)' : '#e03b3b'}" stroke-width="4"${sim.markRt ? ' stroke-dasharray="7 4"' : ''}/>` : ''))
  }
};
$('#reset').insertAdjacentHTML('beforebegin', '<button id="simb">סימולציה</button><button id="exp">ייצוא</button><button id="imp">ייבוא</button>');
$('#simb').onclick = () => {
  simOn = !simOn;
  $('#sim').hidden = !simOn;
  $('#simb').classList.toggle('on', simOn);
  if (simOn) {
    simSig = '';
    simFill()
  } else sim = null;
  draw()
};
const simGo = () => {
  if (sim && (sim.busy || sim.i < sim.ev.length)) return;
  simBuild(+$('#ss').value, $('#sd').value)
};
$('#sn').onclick = () => {
  simGo();
  simStep()
};
$('#sa').onclick = () => {
  simGo();
  simAuto()
};
$('#ss').onchange = $('#sd').onchange = () => {
  sim = null;
  $('#sl').innerHTML = '';
  draw()
};

function modal(title, text, btn, fn) {
  const m = document.createElement('div');
  m.style.cssText = 'position:fixed;inset:0;z-index:40;background:#0008;display:flex;align-items:center;justify-content:center';
  m.innerHTML = `<div style="background:var(--panel);padding:14px;border-radius:10px;width:min(520px,92vw);display:flex;flex-direction:column;gap:8px"><b>${title}</b><textarea dir="ltr" rows="8" style="width:100%;background:var(--bg);color:var(--ink);border:1px solid var(--line)"></textarea><div style="display:flex;gap:6px"><button id="mo">${btn}</button><button id="mc">סגירה</button></div></div>`;
  document.body.append(m);
  const ta = m.querySelector('textarea');
  ta.value = text;
  m.querySelector('#mc').onclick = () => m.remove();
  m.querySelector('#mo').onclick = () => fn(ta, m)
}
$('#exp').onclick = () => {
  const c = 'NETLAB1:' + btoa(unescape(encodeURIComponent(JSON.stringify({
    d: S.d,
    l: S.l,
    n: S.n,
    v2: 1,
    t: S.t
  }))));
  modal('ייצוא מעבדה (העתיקו את הטקסט)', c, 'העתק', ta => {
    ta.select();
    try {
      navigator.clipboard.writeText(ta.value)
    } catch (e) {
      document.execCommand('copy')
    }
  })
};
$('#imp').onclick = () => modal('ייבוא מעבדה (הדביקו טקסט שיואצ מ-NetLab)', '', 'טען כמעבדה חדשה', (ta, m) => {
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(ta.value.trim().replace(/^NETLAB1:/, ''))))),
      ids = new Set((o.d || []).map(x => x.id));
    if (!Array.isArray(o.d) || !Array.isArray(o.l) || !o.d.every(x => NS[x.t] && Number.isFinite(x.x) && Number.isFinite(x.y) && Array.isArray(x.if)) || !o.l.every(l => ids.has(l.a) && ids.has(l.b))) throw 0;
    T.l.push(JSON.stringify({
      d: o.d,
      l: o.l,
      n: +o.n || o.d.length + 1,
      v2: 1,
      t: Array.isArray(o.t) ? o.t : []
    }));
    m.remove();
    go(T.l.length - 1);
    tabs()
  } catch (e) {
    ta.value = 'הטקסט לא תקין'
  }
});
