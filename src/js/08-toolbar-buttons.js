/* button order */
const head = $('header'),
  key = b => b.id || b.textContent;
let arranging = false,
  held = null;
try {
  (JSON.parse(localStorage.getItem('netlab-order')) || []).forEach(k => {
    const b = [...head.querySelectorAll('button')].find(b => key(b) == k);
    if (b) head.append(b)
  })
} catch (e) {}
head.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id == 'arr') {
    arranging = !arranging;
    b.classList.toggle('on', arranging);
    b.textContent = arranging ? 'סיום סידור' : 'סידור כפתורים';
    head.style.touchAction = arranging ? 'none' : '';
    head.style.cursor = arranging ? 'move' : ''
  } else if (arranging) {
    e.stopPropagation();
    e.preventDefault()
  }
}, true);
head.addEventListener('pointerdown', e => {
  held = arranging ? e.target.closest('button') : null;
  if (held) held.releasePointerCapture(e.pointerId)
});
addEventListener('pointermove', e => {
  if (!held) return;
  held.style.opacity = .5;
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('header button');
  if (over && over != held) {
    const all = [...head.querySelectorAll('button')];
    all.indexOf(held) < all.indexOf(over) ? over.after(held) : over.before(held)
  }
});
addEventListener('pointerup', () => {
  if (held) {
    held.style.opacity = '';
    try {
      localStorage.setItem('netlab-order', JSON.stringify([...head.querySelectorAll('button')].map(key)))
    } catch (x) {}
  }
  held = null
});
/* remove and restore buttons */
let moved = false,
  from0 = [0, 0];
try {
  const h = JSON.parse(localStorage.getItem('netlab-hidden')) || [];
  head.querySelectorAll('button').forEach(b => b.classList.toggle('off', b.id != 'arr' && h.includes(key(b))))
} catch (e) {}
head.addEventListener('pointerdown', e => {
  moved = false;
  from0 = [e.clientX, e.clientY]
});
addEventListener('pointermove', e => {
  if (held && Math.hypot(e.clientX - from0[0], e.clientY - from0[1]) > 6) moved = true
});
head.addEventListener('click', e => {
  const b = e.target.closest('button');
  head.classList.toggle('arr', arranging);
  if (!b || !arranging || b.id == 'arr' || moved) return;
  b.classList.toggle('off');
  try {
    localStorage.setItem('netlab-hidden', JSON.stringify([...head.querySelectorAll('button.off')].map(key)))
  } catch (x) {}
}, true);
