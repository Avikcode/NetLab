try {
  for (const k of ['netlab-order', 'netlab-hidden']) {
    const v = localStorage.getItem(k);
    if (v) localStorage.setItem(k, v.replace(/מתג/g, 'סוויץ'))
  }
} catch (e) {}
const $ = s => document.querySelector(s),
  NS = {
    pc: 'PC',
    sw: 'Switch',
    rt: 'Router',
    sv: 'Server'
  },
  PORTS = {
    pc: 1,
    sv: 1,
    sw: 24
  },
  /* device families: 3560/3650 can route, 43xx runs IOS XE (ports g0/0/N). Models: HW in 74-hardware.js */
  isL3m = d => /^3[56]/.test(d.model || ''),
  isXe = d => /^43/.test(d.model || ''),
  ports = d => d.t == 'rt' ? (/^(2911|4331)$/.test(d.model || '2911') ? 3 : 2) : PORTS[d.t];
let box = null,
  S = {
    d: [],
    l: [],
    n: 1
  },
  hist = [],
  sel = new Set(),
  selL = null,
  cab = false,
  from = null,
  clip = null,
  timer = null,
  logs = {},
  modes = {},
  cmds = [],
  ci = 0;
try {
  const s = JSON.parse(localStorage.getItem('netlab'));
  if (s && s.d) S = s;
  const t = localStorage.getItem('netlab-theme');
  if (t) document.documentElement.dataset.theme = t
} catch (e) {}
let onDisk = null; // the text of netlab-tabs that this window wrote or read last (92-two-windows.js)
let T = {
  l: [''],
  i: 0
};
try {
  const t = JSON.parse(localStorage.getItem('netlab-tabs'));
  if (t && t.l) { T = t; onDisk = localStorage.getItem('netlab-tabs') }
} catch (e) {}
const save = () => {
  try {
    S.logs = logs;
    S.modes = modes;
    if (typeof mergeWindows == 'function') mergeWindows();
    T.l[T.i] = JSON.stringify(S);
    localStorage.setItem('netlab', T.l[T.i]);
    const all = JSON.stringify(T);
    localStorage.setItem('netlab-tabs', all);
    onDisk = all;
    if (typeof saveFail == 'function') saveFail(false)
  } catch (e) { if (typeof saveFail == 'function') saveFail(true) }
};
const snap = () => {
  hist.push(JSON.stringify(S));
  if (hist.length > 80) hist.shift()
};
const dev = id => S.d.find(x => x.id == id),
  esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

function make(t, x, y) {
  const id = S.n++;
  const d = {
    id,
    t,
    name: nextName(t),
    x,
    y,
    if: [],
    routes: []
  };
  S.d.push(d);
  return d
}
const iface = (d, p) => d.if[p] || (d.if[p] = {
  ip: '',
  mask: '255.255.255.0'
});
const free = d => {
  for (let p = 0; p < ports(d); p++)
    if (!S.l.some(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p)) return p;
  return -1
};

function connect(a, b) {
  const ap = free(a),
    bp = free(b);
  if (a == b || ap < 0 || bp < 0) return false;
  S.l.push({
    a: a.id,
    ap,
    b: b.id,
    bp
  });
  return true
}
const pname = (d, p) => isLo(p) ? 'lo' + p.slice(2) : d.t == 'rt' ? (isXe(d) ? 'g0/0/' : 'g0/') + p : d.t == 'sw' ? 'f0/' + (p + 1) : 'fa0';
