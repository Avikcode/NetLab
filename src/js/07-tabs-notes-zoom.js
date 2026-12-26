/* tabs */
function go(j) {
  const want = T.l[j];
  save();
  if (T.l[j] !== want && T.l.includes(want)) j = T.l.indexOf(want); // the save took labs of another window
  j = Math.min(j, T.l.length - 1);
  T.i = j;
  S = JSON.parse(T.l[j]);
  stop();
  hist = [];
  logs = S.logs || {};
  modes = S.modes || {};
  sel.clear();
  selL = from = null;
  cab = false;
  refresh();
  tabs()
}

function tabs() {
  const bar = $('#tabs');
  bar.innerHTML = '';
  const btn = (text, fn) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    bar.append(b);
    return b
  };
  T.l.forEach((_, j) => {
    T.names = T.names || [];
    const name = T.names[j] || 'מעבדה ' + (j + 1),
      b = btn(name, () => {
        if (j != T.i) go(j)
      });
    b.style.whiteSpace = 'nowrap';
    if (j != T.i) return;
    b.className = 'on';
    b.title = 'לחיצה כפולה לשינוי שם';
    b.ondblclick = () => {
      const i = document.createElement('input');
      i.value = name;
      b.replaceWith(i);
      i.focus();
      i.onblur = () => {
        T.names[j] = i.value.trim();
        save();
        tabs()
      };
      i.onkeydown = e => {
        if (e.key == 'Enter') i.blur()
      }
    };
    if (T.l.length > 1) {
      const x = btn('×', () => {
        /* an empty lab (no devices, no notes) closes at once; otherwise ask */
        if (x.textContent == '×' && (S.d.length || S.t?.length || S.l.length)) {
          x.textContent = 'לסגור?';
          return
        }
        T.l.splice(j, 1);
        T.names.splice(j, 1);
        T.i = j ? j - 1 : 0;
        S = JSON.parse(T.l[T.i]);
        stop();
        hist = [];
        logs = S.logs || {};
        modes = S.modes || {};
        sel.clear();
        selL = null;
        refresh();
        tabs()
      })
    }
  });
  btn('+', () => {
    T.l.push(JSON.stringify({
      d: [],
      l: [],
      n: 1,
      v2: 1
    }));
    go(T.l.length - 1)
  })
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', save);
/* notes */
let writing = false,
  note = null;
const setW = v => {
  writing = v;
  $('#write').classList.toggle('on', v);
  $('#net').style.cursor = v ? 'text' : ''
};

function edit(x, y, i) {
  const r = $('#net').getBoundingClientRect(),
    old = S.t?.[i],
    box = document.createElement('div'),
    inp = document.createElement('textarea'),
    nl = document.createElement('button');
  inp.dir = 'auto';
  inp.value = old ? old.s : '';
  inp.rows = Math.min(8, Math.max(2, inp.value.split('\n').length));
  inp.placeholder = 'Enter \u05dc\u05e9\u05de\u05d9\u05e8\u05d4, Shift+Enter \u05dc\u05e9\u05d5\u05e8\u05d4 \u05d7\u05d3\u05e9\u05d4';
  inp.style.cssText = 'width:200px;resize:none;display:block';
  nl.textContent = '\u21b5 \u05e9\u05d5\u05e8\u05d4 \u05d7\u05d3\u05e9\u05d4';
  nl.style.cssText = 'display:block;margin-top:2px;font-size:12px';
  const v = V(),
    wx = old ? old.x : x - r.left,
    wy = old ? old.y : y - r.top,
    left = r.left + (wx - v.x) * v.z - 100,
    top = r.top + (wy - v.y) * v.z - 15;
  box.style.cssText = `position:fixed;left:${Math.max(4,left)}px;top:${top}px;z-index:20`;
  box.append(inp, nl);
  document.body.append(box);
  inp.focus();
  nl.onpointerdown = e => e.preventDefault();
  nl.onclick = () => {
    const a = inp.selectionStart,
      b = inp.selectionEnd;
    inp.value = inp.value.slice(0, a) + '\n' + inp.value.slice(b);
    inp.selectionStart = inp.selectionEnd = a + 1;
    inp.rows = Math.min(8, Math.max(2, inp.value.split('\n').length));
    inp.focus()
  };
  inp.oninput = () => {
    inp.rows = Math.min(8, Math.max(2, inp.value.split('\n').length))
  };
  inp.onkeydown = e => {
    if (e.key == 'Escape') inp.value = old ? old.s : '';
    if (e.key == 'Escape' || e.key == 'Enter' && !e.shiftKey) {
      e.preventDefault();
      inp.blur()
    }
  };
  inp.onblur = () => {
    const s = inp.value.trim();
    box.remove();
    if (s == (old ? old.s : '')) return;
    snap();
    S.t = S.t || [];
    if (!old) S.t.push({
      x: x - r.left,
      y: y - r.top,
      s
    });
    else if (s) old.s = s;
    else S.t.splice(i, 1);
    save();
    draw()
  }
}
const down = svg.onpointerdown,
  move = svg.onpointermove,
  up = svg.onpointerup;
svg.onpointerdown = e => {
  const i = e.target.closest?.('[data-t]')?.dataset.t;
  if (i == null && !writing) return down(e);
  e.preventDefault();
  document.activeElement.blur();
  if (i == null) {
    edit(e.clientX, e.clientY);
    setW(false);
    return
  }
  note = {
    i: +i,
    x: e.clientX,
    y: e.clientY,
    o: {
      ...S.t[i]
    },
    moved: false
  };
  svg.setPointerCapture(e.pointerId)
};
svg.onpointermove = e => {
  if (!note) return move(e);
  const dx = e.clientX - note.x,
    dy = e.clientY - note.y;
  if (!note.moved) {
    if (Math.hypot(dx, dy) < 4) return;
    snap();
    note.moved = true
  }
  S.t[note.i].x = note.o.x + dx;
  S.t[note.i].y = note.o.y + dy;
  draw()
};
svg.onpointerup = svg.onpointercancel = e => {
  if (!note) return up(e);
  if (note.moved) save();
  else edit(0, 0, note.i);
  note = null
};
$('#write').onclick = () => setW(!writing);
/* zoom and scroll */
function V() {
  return S.view || (S.view = {
    x: 0,
    y: 0,
    z: 1
  })
}
const world = e => {
  const r = svg.getBoundingClientRect(),
    v = V();
  return {
    clientX: r.left + (e.clientX - r.left) / v.z + v.x,
    clientY: r.top + (e.clientY - r.top) / v.z + v.y,
    target: e.target,
    shiftKey: e.shiftKey,
    pointerId: e.pointerId,
    preventDefault: () => e.preventDefault()
  }
};
const d2 = svg.onpointerdown,
  m2 = svg.onpointermove,
  u2 = svg.onpointerup;
svg.onpointerdown = e => d2(world(e));
svg.onpointermove = e => m2(world(e));
svg.onpointerup = svg.onpointercancel = u2;

function zoom(f, px = svg.clientWidth / 2, py = svg.clientHeight / 2) {
  const v = V(),
    z = Math.min(3, Math.max(.3, v.z * f)),
    wx = v.x + px / v.z,
    wy = v.y + py / v.z;
  v.z = z;
  v.x = Math.max(0, wx - px / z);
  v.y = Math.max(0, wy - py / z);
  draw();
  save()
}
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect(),
    v = V();
  if (e.ctrlKey || e.metaKey) return zoom(Math.exp(-Math.max(-25, Math.min(25, e.deltaY)) * .01), e.clientX - r.left, e.clientY - r.top);
  v.x = Math.max(0, v.x + e.deltaX / v.z);
  v.y = Math.max(0, v.y + e.deltaY / v.z);
  draw();
  save()
}, {
  passive: false
});
let pinch = 1;
svg.addEventListener('gesturestart', e => {
  e.preventDefault();
  pinch = 1
});
svg.addEventListener('gesturechange', e => {
  e.preventDefault();
  zoom(e.scale / pinch);
  pinch = e.scale
});
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.code;
  if (k == 'Equal' || k == 'NumpadAdd') zoom(1.2);
  else if (k == 'Minus' || k == 'NumpadSubtract') zoom(1 / 1.2);
  else if (k == 'Digit0') zoom(1 / V().z);
  else return;
  e.preventDefault()
});
/* save what is still being typed */
const flush = () => {
  const a = document.activeElement;
  if (a?.dataset?.k) a.dispatchEvent(new Event('change', {
    bubbles: true
  }));
  else if (a?.tagName == 'INPUT') a.blur();
  save()
};
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush()
});
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey) return;
  if (e.code == 'KeyN') {
    e.preventDefault();
    setW(!writing)
  } else if (e.key == 'Escape') setW(false)
});
