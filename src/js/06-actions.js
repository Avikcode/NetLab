/* actions */
const refresh = () => {
  draw();
  panel();
  save()
};

function pick(ids) {
  stop();
  sel = new Set(ids);
  selL = null;
  draw();
  panel()
}

function remove() {
  if (!sel.size && selL == null) return;
  snap();
  stop();
  if (selL != null) S.l.splice(selL, 1);
  S.d = S.d.filter(d => !sel.has(d.id));
  S.l = S.l.filter(l => !sel.has(l.a) && !sel.has(l.b));
  sel.clear();
  selL = null;
  refresh()
}

function undo() {
  if (!hist.length) return;
  stop();
  S = JSON.parse(hist.pop());
  sel.clear();
  selL = null;
  refresh()
}

function copy() {
  if (sel.size) clip = JSON.stringify({
    d: S.d.filter(d => sel.has(d.id)),
    l: S.l.filter(l => sel.has(l.a) && sel.has(l.b))
  })
}

function paste() {
  if (!clip) return;
  snap();
  const c = JSON.parse(clip),
    map = {};
  c.d.forEach(o => {
    const id = S.n++;
    map[o.id] = id;
    S.d.push({
      ...o,
      id,
      name: nextName(o.t, o.kind),
      x: o.x + 40,
      y: o.y + 40
    })
  });
  c.l.forEach(l => S.l.push({
    ...l,
    a: map[l.a],
    b: map[l.b]
  }));
  clip = JSON.stringify({
    d: c.d.map(o => ({
      ...o,
      x: o.x + 40,
      y: o.y + 40
    })),
    l: c.l
  });
  sel = new Set(Object.values(map));
  selL = null;
  refresh()
}
document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
  snap();
  const n = S.d.length,
    w = $('#net').clientWidth;
  const d = make(b.dataset.add, 60 + (n * 110) % Math.max(w - 110, 110), 70 + Math.floor(n * 110 / Math.max(w - 110, 110)) * 100 % 400);
  d.x += V().x;
  d.y += V().y;
  if (b.dataset.model) d.model = b.dataset.model;
  if (b.dataset.kind) { d.kind = b.dataset.kind; d.name = nextName(d.t, d.kind) }
  if (d.t == 'rt') d.down = {
    0: 1,
    1: 1,
    2: 1,
    3: 1
  };
  pick([d.id]);
  save()
});
$('#cable').onclick = () => {
  const a = [...sel].map(dev),
    hub = a.find(d => d.t == 'sw') || a.find(d => d.t == 'rt');
  if (a.length > 1 && hub) {
    snap();
    a.forEach(d => d != hub && connect(hub, d));
    cab = false;
    save()
  } else cab = !cab;
  from = null;
  draw()
};
$('#undo').onclick = undo;
$('#del').onclick = remove;
$('#theme').onclick = () => {
  const r = document.documentElement,
    dark = r.dataset.theme ? r.dataset.theme == 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark';
  try {
    localStorage.setItem('netlab-theme', r.dataset.theme)
  } catch (e) {}
};
$('#demo').onclick = () => {
  snap();
  stop();
  S = {
    d: [],
    l: [],
    n: 1
  };
  const a = make('pc', 80, 100),
    b = make('pc', 80, 280),
    s = make('sw', 210, 190),
    r = make('rt', 340, 190),
    v = make('sv', 460, 190);
  [
    [a, s],
    [b, s],
    [s, r],
    [r, v]
  ].forEach(x => connect(...x));
  [
    [a, '192.168.1.10'],
    [b, '192.168.1.11']
  ].forEach(([d, ip]) => {
    iface(d, 0).ip = ip;
    d.gw = '192.168.1.254'
  });
  iface(r, 0).ip = '192.168.1.254';
  iface(r, 1).ip = '10.0.0.1';
  iface(v, 0).ip = '10.0.0.2';
  v.gw = '10.0.0.1';
  logs = {};
  modes = {};
  pick([a.id]);
  save()
};
let drag = null;
const svg = $('#net');
svg.onpointerdown = e => {
  document.activeElement.blur();
  const g = e.target.closest('[data-id]'),
    l = e.target.dataset.l;
  if (!g) {
    if (l != null) {
      pick([]);
      selL = +l;
      draw()
    } else {
      if (!e.shiftKey) pick([]);
      const r = svg.getBoundingClientRect();
      box = {
        x: e.clientX - r.left,
        y: e.clientY - r.top,
        w: 0,
        h: 0,
        keep: [...sel]
      };
      svg.setPointerCapture(e.pointerId)
    }
    return
  }
  const d = dev(+g.dataset.id);
  if (cab) {
    /* every cable is two clicks: start device, end device. Clicking the start again cancels it */
    if (from == null) from = d.id;
    else if (from == d.id) from = null;
    else {
      snap();
      if (!connect(dev(from), d)) {
        hist.pop();
        alertBar('אין פורט פנוי ב-' + dev(from).name + ' או ב-' + d.name)
      }
      from = null;
      save()
    }
    draw();
    panel();
    return
  }
  if (e.shiftKey) {
    sel.has(d.id) ? sel.delete(d.id) : sel.add(d.id);
    draw();
    panel();
    return
  }
  /* pressing an unselected device only selects it quietly: the command panel opens on a click, not on a drag */
  let prev = null;
  if (!sel.has(d.id)) {
    stop();
    prev = [...sel];
    sel = new Set([d.id]);
    selL = null;
    draw()
  }
  drag = {
    prev,
    id: d.id,
    x: e.clientX,
    y: e.clientY,
    start: [...sel].map(i => [dev(i), dev(i).x, dev(i).y]),
    moved: false
  };
  svg.setPointerCapture(e.pointerId)
};
svg.onpointermove = e => {
  if (box) {
    const r = svg.getBoundingClientRect();
    box.w = e.clientX - r.left - box.x;
    box.h = e.clientY - r.top - box.y;
    const inside = (v, a, w) => v >= Math.min(a, a + w) && v <= Math.max(a, a + w);
    sel = new Set(box.keep.concat(S.d.filter(d => inside(d.x, box.x, box.w) && inside(d.y, box.y, box.h)).map(d => d.id)));
    draw();
    return
  }
  if (!drag) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
    snap();
    drag.moved = true
  }
  drag.start.forEach(([d, x, y]) => {
    d.x = Math.max(30, x + e.clientX - drag.x);
    d.y = Math.max(30, y + e.clientY - drag.y)
  });
  draw()
};
svg.onpointerup = svg.onpointercancel = () => {
  if (box) {
    box = null;
    selL = null;
    stop();
    draw();
    panel()
  }
  if (drag?.moved) save();
  if (drag?.prev) {
    if (drag.moved) {
      sel = new Set(drag.prev.filter(i => dev(i)));
      draw()
    } else pick([drag.id])
  }
  drag = null
};

function alertBar(t) {
  $('#side').insertAdjacentHTML('afterbegin', `<b style="color:var(--bad)">${t}</b>`)
}
$('#side').addEventListener('change', e => {
  const k = e.target.dataset.k,
    d = cur();
  if (!k || !d) return;
  const v = e.target.value.trim();
  if (!['name', 'rec', 'model', 'ip6', 'gw6'].includes(k) && v && num(v) == null) {
    e.target.style.borderColor = 'var(--bad)';
    return
  }
  e.target.style.borderColor = '';
  snap();
  if (k == 'ip' || k == 'mask') iface(d, 0)[k] = v;
  else d[k] = v;
  save();
  draw()
});
$('#side').addEventListener('click', e => {
  if (e.target.id == 'dh') {
    const d = cur(),
      s = dhcp(d);
    draw();
    panel();
    out(d, s + '\n')
  }
});
$('#side').addEventListener('keydown', e => {
  if (e.target.id != 'cmd') return;
  const i = e.target,
    d = cur();
  if (e.key == 'Tab') {
    e.preventDefault();
    const v = tabDone(d, i.value);
    if (v != null) i.value = v;
    return
  }
  if (e.ctrlKey && e.code == 'KeyC' && i.selectionStart == i.selectionEnd && !String(getSelection())) {
    e.preventDefault();
    stop();
    out(d, '^C\n')
  } else if (e.key == 'Enter') {
    if (i.value.trim()) cmds.push(i.value);
    ci = cmds.length;
    run(d, i.value);
    i.value = ''
  } else if (e.key == 'ArrowUp' || e.key == 'ArrowDown') {
    e.preventDefault();
    ci = Math.max(0, Math.min(cmds.length, ci + (e.key == 'ArrowUp' ? -1 : 1)));
    i.value = cmds[ci] || ''
  }
});
$('#side').addEventListener('paste', e => {
  if (e.target.id != 'cmd') return;
  const t = e.clipboardData.getData('text');
  if (!t.includes('\n')) return;
  e.preventDefault();
  t.split(/\r?\n/).filter(x => x.trim()).forEach(x => run(cur(), x))
});
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  const mod = e.ctrlKey || e.metaKey,
    k = e.code;
  if (k == 'Delete' || k == 'Backspace') {
    e.preventDefault();
    remove()
  } else if (k == 'Escape') {
    cab = false;
    from = null;
    pick([])
  } else if (mod) {
    if (k == 'KeyC') {
      if (String(getSelection())) return;
      copy()
    } else if (k == 'KeyX') {
      copy();
      remove()
    } else if (k == 'KeyV') paste();
    else if (k == 'KeyD') {
      copy();
      paste()
    } else if (k == 'KeyZ') undo();
    else if (k == 'KeyA') pick(S.d.map(d => d.id));
    else return;
    e.preventDefault()
  }
});

function nextName(t, kind) {
  const n = { lap: 'Laptop', prn: 'Printer' }[kind] || NS[t];
  let i = 1;
  while (S.d.some(x => x.name == n + i)) i++;
  return n + i
}
if (!S.v2) {
  const c = {};
  S.d.forEach(d => {
    if (/^(PC|Switch|Router|Server)\d+$/.test(d.name)) d.name = NS[d.t] + (c[d.t] = (c[d.t] || 0) + 1)
  });
  S.v2 = 1;
  save()
}
async function readPkt(file) {
  const raw = new Uint8Array(await file.arrayBuffer());
  let xml = new TextDecoder().decode(raw);
  if (!xml.trimStart().startsWith('<')) {
    const b = raw.map((v, i) => v ^ ((raw.length - i) & 255));
    xml = await new Response(new Blob([b.slice(4)]).stream().pipeThrough(new DecompressionStream('deflate'))).text()
  }
  return new DOMParser().parseFromString(xml, 'text/xml')
}

function load(doc) {
  const list = [...doc.querySelectorAll('DEVICES > DEVICE')];
  if (!list.length) throw 0;
  snap();
  const keep = hist.slice();
  stop();
  S = {
    d: [],
    l: [],
    n: 1,
    v2: 1
  };
  logs = {};
  modes = {};
  sel.clear();
  selL = null;
  const refs = {},
    txt = (e, q) => e.querySelector(q)?.textContent.trim() || '';
  const made = list.map(e => {
    const type = txt(e, 'ENGINE > TYPE').toLowerCase(),
      t = type.includes('router') ? 'rt' : /switch|hub/.test(type) ? 'sw' : type.includes('server') ? 'sv' : /pc|laptop/.test(type) ? 'pc' : null;
    if (!t) return null;
    const d = make(t, +txt(e, 'LOGICAL > X') || 100, +txt(e, 'LOGICAL > Y') || 100);
    if (type.includes('laptop')) d.kind = 'lap';
    d.name = txt(e, 'ENGINE > NAME') || nextName(t);
    if (t == 'rt') {
      const m = e.querySelector('ENGINE > TYPE').getAttribute('model') || '';
      d.model = ['1941', '2901', '4321', '4331'].find(x => m.includes(x)) || '2911'
    }
    if (t == 'pc' || t == 'sv') {
      Object.assign(iface(d, 0), {
        ip: txt(e, 'PORT > IP'),
        mask: txt(e, 'PORT > SUBNET') || '255.255.255.0'
      });
      d.gw = txt(e, 'ENGINE > GATEWAY') || txt(e, 'PORT > PORT_GATEWAY')
    }
    refs[txt(e, 'SAVE_REF_ID') || txt(e, 'SAVEREFID')] = d;
    return d
  });
  const dx = 60 - Math.min(...S.d.map(d => d.x)),
    dy = 60 - Math.min(...S.d.map(d => d.y));
  S.d.forEach(d => {
    d.x += dx;
    d.y += dy
  });
  doc.querySelectorAll('LINKS > LINK > CABLE').forEach(c => {
    const end = q => {
        const v = txt(c, ':scope > ' + q);
        return refs[v] || made[v]
      },
      a = end('FROM'),
      b = end('TO');
    if (!a || !b) return;
    const names = [...c.querySelectorAll(':scope > PORT')].map(p => p.textContent),
      port = (d, n = '') => {
        let p = +(n.match(/(\d+)$/) || [0, 0])[1];
        if (d.t == 'sw') p = /^Fast/i.test(n) ? p - 1 : -1;
        if (d.t == 'pc' || d.t == 'sv') p = 0;
        return p >= 0 && p < ports(d) && !linked(d, p) ? p : free(d)
      },
      ap = port(a, names[0]),
      bp = port(b, names[1]);
    if (ap >= 0 && bp >= 0) S.l.push({
      a: a.id,
      ap,
      b: b.id,
      bp
    })
  });
  list.forEach((e, i) => {
    const d = made[i];
    if (!d || (d.t != 'rt' && d.t != 'sw')) return;
    modes[d.id] = {
      m: 'c',
      p: 0
    };
    e.querySelectorAll('RUNNINGCONFIG > LINE').forEach(l => {
      const s = l.textContent.trim();
      if (s && s != '!' && s != 'end' && s != 'exit') run(d, s)
    })
  });
  hist = keep;
  logs = {};
  modes = {};
  refresh();
  const skipped = made.filter(d => !d).length;
  if (skipped) alertBar(skipped + ' התקנים מסוג לא נתמך לא נטענו')
}
$('#open').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    choose(await readPkt(f))
  } catch (err) {
    alertBar('לא הצלחתי לקרוא את הקובץ. קבצים מוצפנים מגרסאות חדשות של Packet Tracer לא נתמכים.')
  }
};
