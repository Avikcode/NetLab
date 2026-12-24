/* terminal bar: language, live prompt, fast forward */
let lang = 'EN';

/* the prompt of an interface, as in IOS: subinterface and range have their own */
/* the prompt of a printed line: as in IOS, without the port (only the live prompt shows which port) */
const echoPr = d => { const m = modes[d.id] || {}; return m.m == 'i' && !m.rem && !m.ask ? d.name + ifPr(d) : promptText(d) };
const ifPr = d => { const m = modes[d.id] || {}; return m.range ? '(config-if-range)#' : m.s && d.t == 'rt' ? '(config-subif)#' : '(config-if)#' };
const aclPr = d => { const id = (modes[d.id] || {}).aid; return '(config-' + (id != null && isExt(id) ? 'ext' : 'std') + '-nacl)#' };
function promptCore(d) {
  const m = modes[d.id] || {
    m: '>',
    p: 0
  };
  if (d.t != 'rt' && d.t != 'sw') return 'C:\\>';
  if (m.ask) return 'Password:';
  const i = m.range ? 'config-if-range' : m.svi ? 'config-if Vlan' + m.svi : (m.s && d.t == 'rt' ? 'config-subif ' : 'config-if ') + pname(d, m.p) + (m.s && d.t == 'rt' ? '.' + m.s : '');
  return d.name + ({
    '>': '>',
    '#': '#',
    c: '(config)#',
    i: '(' + i + ')#',
    d: '(dhcp-config)#',
    r: m.proto == 'ospf3' ? '(config-rtr)#' : '(config-router)#',
    l: '(config-line)#',
    a: aclPr(d),
    v: '(config-vlan)#'
  })[m.m]
}

function prompt_() {
  const d = cur(),
    e = $('#prm');
  if (d && e) {
    e.textContent = promptText(d);
    $('#lang').textContent = lang
  }
}
const panel0 = panel;
panel = function() {
  panel0();
  const i = $('#cmd'),
    d = cur();
  if (!i || !d) return;
  i.insertAdjacentHTML('beforebegin', '<div dir="ltr"><small id="prm" style="font-family:monospace;font-weight:600"></small><div style="display:flex;gap:4px"><b id="lang" title="שפת המקלדת" style="align-self:center;min-width:26px"></b><button id="ff" title="הרצת זמן">⏩</button></div></div>');
  const row = $('#prm').nextSibling;
  i.style.cssText = 'flex:1;min-width:0';
  row.insertBefore(i, $('#ff'));
  const r = document.createElement('button');
  r.textContent = 'איפוס הגדרות הציוד';
  r.onclick = () => {
    if (!r.dataset.ok) {
      r.dataset.ok = 1;
      r.textContent = 'לחצו שוב לאישור';
      return
    }
    snap();
    reset([d]);
    panel()
  };
  $('#side').append(r);
  prompt_()
};
$('#side').addEventListener('keydown', e => {
  if (e.target.id != 'cmd') return;
  const d = cur();
  d.hist = d.hist || [];
  if (cmds !== d.hist) {
    cmds = d.hist;
    ci = cmds.length
  }
  if (e.key.length == 1 && /[\u0590-\u05ff]/.test(e.key)) lang = 'עב';
  else if (/^[a-z]$/i.test(e.key)) lang = 'EN';
  prompt_()
}, true);
$('#side').addEventListener('click', e => {
  if (e.target.id == 'ff') {
    for (const k in upAt) upAt[k] = 0;
    draw();
    $('#cmd').focus()
  }
});
/* reset */
function reset(list) {
  stop();
  list.forEach(d => {
    const keep = {
      id: d.id,
      t: d.t,
      name: d.name,
      x: d.x,
      y: d.y,
      model: d.model
    };
    for (const k in d) delete d[k];
    Object.assign(d, keep, {
      if: [],
      routes: []
    });
    if (d.t == 'rt') d.down = {
      0: 1,
      1: 1,
      2: 1
    };
    delete logs[d.id];
    delete modes[d.id]
  });
  save();
  draw()
}
$('#arr').insertAdjacentHTML('beforebegin', '<button id="reset">איפוס מעבדה</button>');
$('#reset').onclick = () => {
  const b = $('#reset');
  if (arranging) return;
  if (!b.dataset.ok) {
    b.dataset.ok = 1;
    b.textContent = 'לאפס הכול? לחצו שוב';
    setTimeout(() => {
      delete b.dataset.ok;
      b.textContent = 'איפוס מעבדה'
    }, 3000);
    return
  }
  snap();
  reset(S.d);
  panel()
};
/* order preview */
try {
  const o = JSON.parse(localStorage.getItem('netlab-order')) || [];
  o.forEach(k => {
    const b = [...document.querySelectorAll('header button')].find(b => (b.id || b.textContent) == k);
    if (b) $('header').append(b)
  });
  if (JSON.parse(localStorage.getItem('netlab-hidden'))?.includes('reset')) $('#reset').classList.add('off')
} catch (e) {}
/* (the "כך זה ייראה" preview row was removed: the buttons themselves show their state) */
