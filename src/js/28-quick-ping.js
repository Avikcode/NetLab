/* quick ping: envelope tool (simple PDU) */
let pduOn = false,
  pduSrc = null,
  pduFlash = null,
  pduRows = [],
  pduN = 0;
document.head.insertAdjacentHTML('beforeend', `<style>#net.pdu,#net.pdu *{cursor:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='28' height='20'><rect x='1' y='1' width='26' height='18' rx='2' fill='%23fff' stroke='%23222' stroke-width='2'/><path d='M1 2l13 9 13-9' fill='none' stroke='%23222' stroke-width='2'/></svg>") 14 10,copy !important}#pdu{position:fixed;right:68px;bottom:14px;z-index:15;width:min(320px,calc(100vw - 90px));max-height:180px;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:6px 8px;box-shadow:0 2px 8px #0004;font-size:12px}#pdu .r{display:flex;gap:6px;align-items:flex-start;padding:3px 0;border-top:1px solid var(--line)}#pdu .r small{opacity:.8}@media(max-width:700px){#pdu{bottom:calc(46% + 10px)}}</style>`);
document.head.insertAdjacentHTML('beforeend', '<style>#pdu{position:static!important;flex:none;width:auto!important;max-height:116px!important;margin:0;border-radius:0!important;border-width:1px 0 0!important;box-shadow:none!important;padding:5px 12px!important;display:flex;flex-wrap:wrap;gap:0 14px;align-content:flex-start;overflow:auto}#pdu[hidden]{display:none!important}#pdu>div:first-child{flex:0 0 100%}#pdu .r{flex:0 1 260px;min-width:210px}</style>');
document.body.insertAdjacentHTML('beforeend', '<div id="pdu" hidden></div>');

function pduRender() {
  const p = $('#pdu');
  p.hidden = !pduOn && !pduRows.length;
  if (p.hidden) return;
  p.innerHTML = '<div style="display:flex;gap:6px;align-items:center;justify-content:space-between"><b>✉ פינג מהיר' + (pduOn ? (pduSrc != null && dev(pduSrc) ? ' — בחרו יעד (מ-' + esc(dev(pduSrc).name) + ')' : ' — בחרו מקור') : '') + '</b><span><button id="pduclr" style="font-size:11px;padding:2px 6px">נקה</button> <button id="pduoff" style="font-size:11px;padding:2px 6px">סגירה</button></span></div>' + pduRows.slice().reverse().map(r => `<div class="r"><b style="color:${r.ok===null?'#999':r.ok?'#27b35a':'#e03b3b'}">${r.ok===null?'…':r.ok?'✓':'✗'}</b><span><span dir="ltr">${esc(r.a)} → ${esc(r.b)}</span><br><small>${r.ok===null?(r.wait?'ההודעה אבדה. ממתין לתשובה... '+Math.max(0,(r.t0+r.to-Date.now())/1000).toFixed(1)+' ש׳':'נשלח...'):r.ok?'הצליח':esc(r.why)}</small></span></div>`).join('')
}
$('#pdu').addEventListener('click', e => {
  if (e.target.id == 'pduclr') {
    pduRows = pduRows.filter(r => r.ok === null);
    pduRender()
  } else if (e.target.id == 'pduoff' && pduOn) pduToggle(false);
  else if (e.target.id == 'pduoff') {
    pduRows = [];
    pduRender()
  }
});

function pduToggle(on) {
  pduOn = on;
  pduSrc = null;
  $('#net').classList.toggle('pdu', on);
  $('#pdub').classList.toggle('on', on);
  if (on) {
    cab = false;
    from = null;
    setW(false);
    pick([])
  }
  draw();
  pduRender()
}
$('#reset').insertAdjacentHTML('beforebegin', '<button id="pdub">✉ פינג מהיר</button>');
$('#pdub').onclick = () => {
  if (arranging) return;
  pduToggle(!pduOn)
};
addEventListener('keydown', e => {
  if (e.key == 'Escape' && pduOn && !e.target.matches?.('input,textarea')) pduToggle(false)
});
let pduTimer = null;

function pduAnim(ids, done, drop, info) {
  const pts = ids.map(i => dev(i)).filter(Boolean),
    id = 'penv' + (++pduN);
  if (pts.length < 2) return done();
  const seg = 450,
    segs = pts.length - 1,
    fall = drop ? 650 : 0,
    t0 = performance.now();
  const el = () => {
    let e = document.getElementById(id);
    if (!e) {
      const g = document.querySelector('#net>g');
      if (!g) return null;
      g.insertAdjacentHTML('beforeend', `<g id="${id}"><g class="pe"><rect x="-11" y="-8" width="22" height="16" rx="2" fill="#fff" stroke="#222" stroke-width="2"/><path d="M-11 -7L0 2L11 -7" fill="none" stroke="#222" stroke-width="2"/></g></g>`);
      e = document.getElementById(id)
    }
    return e
  };
  (function f(t) {
    const e = el(),
      dt = Math.max(0, t - t0),
      s = Math.min(segs - 1, Math.floor(dt / seg)),
      k = Math.min(1, (dt - s * seg) / seg),
      a = pts[s],
      b = pts[s + 1];
    const x = a.x + (b.x - a.x) * k,
      y = a.y + (b.y - a.y) * k;
    if (dt < seg * segs) {
      if (e) {
        e.setAttribute('transform', `translate(${x},${y})`);
        const c = info?.[s]?.c, r = e.querySelector('.pe rect');
        if (c && r && r.getAttribute('fill') != c) r.setAttribute('fill', c);
        if (info && s > 0 && info[s - 1]?.note && !e['n' + s]) { e['n' + s] = 1; pduNote(a, info[s - 1].note, info[s].c) }
      }
      requestAnimationFrame(f)
    } else if (drop && dt < seg * segs + fall) {
      const q = (dt - seg * segs) / fall,
        p = pts.at(-1);
      if (e) {
        e.setAttribute('transform', `translate(${p.x},${p.y+q*34}) scale(${1-q*.6})`);
        e.style.opacity = 1 - q;
        const r = e.querySelector('.pe rect');
        if (r) r.setAttribute('fill', '#f3b0b0')
      }
      requestAnimationFrame(f)
    } else {
      document.getElementById(id)?.remove();
      done()
    }
  })(t0)
}

/* short note next to a router while the envelope passes through it */
function pduNote(d, text, c) {
  const g = document.querySelector('#net>g');
  if (!g) return;
  const id = 'pn' + (++pduN);
  g.insertAdjacentHTML('beforeend', `<g id="${id}" pointer-events="none" transform="translate(${d.x},${d.y - 46})"><rect x="-58" y="-11" width="116" height="20" rx="6" fill="var(--panel)" stroke="${c}" stroke-width="1.5"/><text y="4" text-anchor="middle" style="font:600 11px system-ui;fill:var(--ink)">${text}</text></g>`);
  setTimeout(() => document.getElementById(id)?.remove(), 1100)
}

function pduFire(a, b) {
  const ip = ips(b)[0]?.ip,
    t0 = Date.now(),
    to = a.t == 'rt' ? 2000 : 4000,
    row = {
      a: a.name,
      b: b.name,
      ok: null,
      why: '',
      t0,
      to,
      wait: false
    };
  pduRows.push(row);
  if (pduRows.length > 30) pduRows.shift();
  const finish = (ok, why, flashId) => {
    row.ok = ok;
    row.why = why;
    row.wait = false;
    pduFlash = {
      id: flashId,
      ok,
      until: Date.now() + 1600
    };
    draw();
    setTimeout(draw, 1700);
    pduRender()
  };
  if (!pduTimer) pduTimer = setInterval(() => {
    if (!pduRows.some(r => r.ok === null)) {
      clearInterval(pduTimer);
      pduTimer = null
    }
    pduRender()
  }, 200);
  if (!ip) {
    finish(false, 'ליעד אין כתובת IP', a.id);
    return
  }
  if (!ips(a)[0]) {
    finish(false, hint(a, ip), a.id);
    return
  }
  SRC = ips(a)[0].ip;
  TRON = [];
  let hops = [];
  try {
    route(a, ip)
  } finally {
    hops = TRON || [];
    TRON = null
  }
  const ok = ping(a, ip), sip = ips(a)[0].ip;
  SRC = sip;
  const req = pktPlan(a, ip, sip), T1 = planTrip(req);
  pduRender();
  if (ok) {
    SRC = ip;
    const T2 = planTrip(pktPlan(req.t || b, sip, ip));
    pduAnim(T1.ids.concat(T2.ids.slice(1)), () => finish(true, '', b.id), false, T1.info.concat(T2.info));
    return
  }
  const why = hint(a, ip),
    m = failMsg(a, ip),
    last = hops.length ? hops.at(-1)[0] : a;
  if (/unreachable/.test(m)) {
    const P = T1.ids;
    pduAnim(P.concat(P.slice(0, -1).reverse()), () => finish(false, 'Destination host unreachable (מ-' + last.name + ') — ' + why, last.id), false, T1.info.concat(T1.info.slice().reverse().map(x => ({ c: x.c }))));
    return
  }
  pduAnim(T1.ids, () => {
    row.wait = true;
    pduFlash = {
      id: last.id,
      ok: false,
      until: Date.now() + 700
    };
    draw();
    pduRender();
    setTimeout(() => {
      if (row.ok === null) finish(false, 'Request timed out (' + to / 1000 + ' שניות) — ' + why, last.id)
    }, Math.max(0, t0 + to - Date.now()))
  }, true, T1.info)
}
$('#net').addEventListener('pointerdown', e => {
  if (!pduOn) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  const g = e.target.closest?.('[data-id]');
  if (!g) return;
  const d = dev(+g.dataset.id);
  if (!d || d.t == 'sw') return;
  if (pduSrc == null) {
    pduSrc = d.id;
    draw();
    pduRender();
    return
  }
  if (pduSrc == d.id) {
    pduSrc = null;
    draw();
    pduRender();
    return
  }
  const a = dev(pduSrc);
  pduSrc = null;
  draw();
  pduFire(a, d)
}, true);
const draw6 = draw;
draw = function() {
  draw6();
  const g = document.querySelector('#net>g');
  if (!g) return;
  let s = '';
  const ring = (d, c, w, dash) => `<circle cx="${d.x}" cy="${d.y}" r="38" fill="none" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="6 4"':''}/>`;
  if (pduSrc != null && dev(pduSrc)) s += ring(dev(pduSrc), '#2f7de1', 4, 1);
  if (pduFlash && Date.now() < pduFlash.until && dev(pduFlash.id)) s += ring(dev(pduFlash.id), pduFlash.ok ? '#27b35a' : '#e03b3b', 5);
  if (s) g.insertAdjacentHTML('beforeend', s)
};
