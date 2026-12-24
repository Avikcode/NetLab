/* dock: command panel opens at the bottom (full width) */
let dockOn = true,
  dockH = 0;
try {
  dockOn = localStorage.getItem('netlab-dock') != 'side';
  dockH = +localStorage.getItem('netlab-dockh') || 0
} catch (e) {}
document.head.insertAdjacentHTML('beforeend', '<style>body.dock main{flex-direction:column}body.dock aside{position:relative;width:auto;height:36vh;min-height:130px;max-height:75vh;border-inline-start:0;border-top:1px solid var(--line);flex-direction:row;gap:14px;overflow:hidden;padding:12px 12px 8px}body.dock aside.nodev{display:none}#cfg{width:300px;flex:none;overflow:auto;display:flex;flex-direction:column;gap:6px;padding-inline-end:4px}#con{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}body.dock #term{min-height:0}#dgrip{position:absolute;top:0;left:0;right:0;height:10px;cursor:ns-resize;z-index:3;touch-action:none}#dgrip::after{content:"";position:absolute;left:50%;top:3px;width:46px;height:4px;margin-left:-23px;border-radius:2px;background:var(--line)}#dgrip:hover::after{background:var(--acc)}#dbar{display:flex;gap:6px;justify-content:space-between;align-items:center;position:relative}#dkmenu{position:absolute;top:100%;inset-inline-start:0;margin-top:4px;z-index:8;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px;box-shadow:0 4px 14px #0004;display:flex;flex-direction:column;gap:4px;min-width:240px}#dkmenu[hidden]{display:none}#dbar button{font-size:11px;padding:2px 8px}#hint{position:fixed;left:12px;bottom:12px;z-index:5;max-width:270px;font-size:12px;line-height:1.5;opacity:.75;pointer-events:none;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px 10px}#hint[hidden]{display:none}@media(max-width:700px){body.dock aside{flex-direction:column;height:55vh;overflow:auto}#cfg{width:auto;flex:none;overflow:visible}#con{min-height:240px}}</style>');
document.body.insertAdjacentHTML('beforeend', '<div id="hint" hidden><b>איך מתחילים</b><br>הוסיפו התקנים וגררו אותם. לחצו "כבלים" ואז על שני התקנים.<br>לחיצה על התקן פותחת את חלון הפקודות למטה.<br>Ctrl / ⌘ + C, V, X, D, Z, A · Delete מוחק · Shift+לחיצה בוחר כמה.</div>');
/* the ✕ closes the "how to start" box for good; Settings brings it back */
const hintOff = () => { try { return localStorage.getItem('netlab-nohint') == '1' } catch (e) { return false } };
const hintSet = show => {
  try { show ? localStorage.removeItem('netlab-nohint') : localStorage.setItem('netlab-nohint', '1') } catch (e) {}
  $('#hint').hidden = !show || !dockOn || !!cur();
  draw()
};
{
  const x = document.createElement('button');
  x.id = 'hintx';
  x.textContent = '✕';
  x.title = 'סגירה (אפשר להחזיר בהגדרות)';
  x.setAttribute('aria-label', 'סגירה');
  x.onclick = () => hintSet(false);
  $('#hint').prepend(x)
}
document.head.insertAdjacentHTML('beforeend', '<style>#hint #hintx{all:unset;float:inline-end;pointer-events:auto;cursor:pointer;box-sizing:border-box;width:26px;height:26px;margin:-3px -7px 0 0;margin-inline:6px -7px;line-height:26px;text-align:center;font-size:14px;border-radius:6px}#hint #hintx:hover{background:var(--line)}#hint #hintx:focus-visible{outline:2px solid var(--acc)}#setbox #hintset{display:flex;flex-direction:row;justify-content:flex-start;align-items:center;gap:8px;font-size:13px;cursor:pointer}#setbox #hintset span{flex:1;width:auto}#setbox #hintset input{flex:none;width:16px;min-width:0;height:16px;margin:0;accent-color:var(--acc)}</style>');
let dockLast = null;
const panelD = panel;
panel = function() {
  panelD();
  const a = $('#side'),
    d = cur(),
    on = dockOn;
  document.body.classList.toggle('dock', on);
  a.classList.toggle('nodev', on && !d);
  $('#hint').hidden = !(on && !d) || hintOff();
  a.style.height = on && dockH ? dockH + 'px' : '';
  if (d) {
    const mv = [...a.children].filter(x => x.tagName == 'BUTTON' && /^(איפוס הגדרות הציוד|ייבוא הגדרות|Reset device settings|Import config)/.test(x.textContent || '')),
      bar = document.createElement('div');
    bar.id = 'dbar';
    bar.innerHTML = (mv.length ? '<button id="dkmore" title="פעולות נוספות להתקן">⋯ עוד</button>' : '<span></span>') + '<span>' + (on ? '<button id="dkside" title="החזרת הפאנל לצד">⇆ הצמד לצד</button> <button id="dkx" title="סגירה">✕</button>' : '<button id="dkdock">⇩ הצמד למטה</button>') + '</span>';
    if (mv.length) {
      const m = document.createElement('div');
      m.id = 'dkmenu';
      m.hidden = true;
      mv.forEach(x => {
        if (x.textContent.startsWith('איפוס')) x.style.color = 'var(--bad)';
        m.appendChild(x)
      });
      bar.appendChild(m)
    }
    a.prepend(bar)
  }
  if (!on || !d) {
    dockLast = null;
    return
  }
  const term = $('#term'),
    cmd = $('#cmd'),
    had = document.activeElement == cmd,
    wrap = cmd.parentNode.parentNode;
  const cfg = document.createElement('div');
  cfg.id = 'cfg';
  const con = document.createElement('div');
  con.id = 'con';

  [...a.childNodes].forEach(n => {
    if (n !== term && n !== wrap) cfg.appendChild(n)
  });
  con.appendChild(term);
  con.appendChild(wrap);
  a.innerHTML = '<div id="dgrip" title="גררו לשינוי הגובה"></div>';
  a.appendChild(cfg);
  a.appendChild(con);
  term.scrollTop = 1e9;
  if (had) $('#cmd').focus();
  if (dockLast != d.id) {
    dockLast = d.id;
    requestAnimationFrame(() => {
      const v = V(),
        h = svg.clientHeight,
        sy = (d.y - v.y) * v.z;
      if (sy > h - 90) {
        v.y = Math.max(0, d.y - (h - 120) / v.z);
        draw();
        save()
      }
    })
  }
};
document.addEventListener('click', e => {
  const m = $('#dkmenu');
  if (!m) return;
  if (e.target.id == 'dkmore') {
    m.hidden = !m.hidden;
    return
  }
  if (!e.target.closest('#dkmenu') || /^(ייבוא|Import)/.test(e.target.textContent)) m.hidden = true
});
$('#side').addEventListener('click', e => {
  const id = e.target.id;
  if (id == 'dkx') {
    sel.clear();
    selL = null;
    draw();
    panel()
  } else if (id == 'dkdock') {
    dockOn = true;
    try {
      localStorage.setItem('netlab-dock', 'bottom')
    } catch (x) {}
    panel()
  } else if (id == 'dkside') {
    dockOn = false;
    try {
      localStorage.setItem('netlab-dock', 'side')
    } catch (x) {}
    panel()
  }
});
$('#side').addEventListener('pointerdown', e => {
  if (e.target.id != 'dgrip') return;
  e.preventDefault();
  const a = $('#side'),
    mv = ev => {
      dockH = Math.round(Math.max(130, Math.min(innerHeight * .75, innerHeight - ev.clientY)));
      a.style.height = dockH + 'px'
    },
    up = () => {
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      try {
        localStorage.setItem('netlab-dockh', dockH)
      } catch (x) {}
    };
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up)
});
