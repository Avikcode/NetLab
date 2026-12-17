logs = S.logs || {};
modes = S.modes || {}; /* more IOS commands */
WORDS.push('hostname', 'access-list', 'access-group', 'range', 'permit', 'deny', 'copy', 'startup-config');

/* named ACLs are kept under a number (d.an: name -> number); the config shows them by name, as IOS does */
const aclNm = d => Object.fromEntries(Object.entries(d.an || {}).map(([k, v]) => [v, k]));
function cfgCore(d) {
  const o = ['hostname ' + d.name];
  if (d.t == 'sw') {
    for (let p = 0; p < 24; p++) {
      const c = d.sw?.[p];
      if (c) o.push('interface f0/' + (p + 1), ...[c.mode && ' switchport mode ' + c.mode, c.vlan && ' switchport access vlan ' + c.vlan, c.off && ' shutdown'].filter(Boolean))
    }
    if (d.l3) o.splice(1, 0, 'ip routing');
    Object.entries(d.svi || {}).sort((a, b) => a[0] - b[0]).forEach(([v, x]) => o.push('interface Vlan' + v, x.ip ? ' ip address ' + x.ip + ' ' + x.mask : ' no ip address', ...(x.off || x.shut ? [' shutdown'] : [])));
    if (d.gw) o.push('ip default-gateway ' + d.gw);
    return o.join('\n')
  }
  (d.pools || []).forEach(q => o.push('ip dhcp pool ' + q.name, ...[q.net && ' network ' + q.net + ' ' + q.mask, q.gw && ' default-router ' + q.gw, q.dns && ' dns-server ' + q.dns].filter(Boolean)));
  for (let p = 0; p < ports(d); p++) {
    const f = d.if[p];
    o.push('interface ' + pname(d, p));
    if (f?.ip) o.push(' ip address ' + f.ip + ' ' + f.mask);
    for (const k of ['in', 'out'])
      if (d.acg?.[p + k]) o.push(' ip access-group ' + (aclNm(d)[d.acg[p + k]] || d.acg[p + k]) + ' ' + k);
    o.push(d.down?.[p] ? ' shutdown' : ' no shutdown');
    (d.sub || []).filter(s => s.p == p).forEach(s => o.push('interface ' + pname(d, p) + '.' + s.v, ' encapsulation dot1q ' + s.v, ' ip address ' + s.ip + ' ' + s.mask))
  }
  d.routes.forEach(r => o.push('ip route ' + r.net + ' ' + r.mask + ' ' + r.nh));
  for (const n in d.acl || {}) {
    const nm = aclNm(d)[n];
    if (nm) o.push('ip access-list ' + (+n >= 100 ? 'extended ' : 'standard ') + nm, ...d.acl[n].map(r => (r.ok ? ' permit ' : ' deny ') + r.text));
    else d.acl[n].forEach(r => o.push('access-list ' + n + (r.ok ? ' permit ' : ' deny ') + r.text))
  }
  if (d.ospf) o.push('router ospf 1');
  return o.join('\n')
}
/* layer of extra() - priority order: 90-layers.js */
function cmdIosBasics(d, c, m, say, next) {
  if (d.t != 'rt' && d.t != 'sw') return next(d, c, m, say);
  let r;
  const done = () => {
      save();
      draw();
      return true
    },
    cfg = m.m != '>' && m.m != '#';
  if (/^(int|exit|end)/i.test(c)) delete m.range;
  if (/^(sh\w*\s+run|sh\w*\s+start)/i.test(c)) {
    say(config(d));
    return true
  }
  if (/^(wr(ite)?(\s+me\w*)?|copy\s+run\S*\s+start\S*)$/i.test(c)) {
    save();
    say((/^copy/i.test(c) ? 'Destination filename [startup-config]? \n' : '') + 'Building configuration...\n[OK]');
    return true
  }
  if ((r = c.match(/^hostname\s+(\S+)$/i)) && cfg) {
    snap();
    d.name = r[1];
    return done()
  }
  if (d.t == 'sw' && cfg && (r = c.match(/^int\w*\s+range\s+f\D*0\/(\d+)\s*-\s*(\d+)$/i))) {
    const a = +r[1],
      b = +r[2];
    if (a < 1 || b > 24 || a > b) {
      say('% Invalid range');
      return true
    }
    m.m = 'i';
    m.range = [...Array(b - a + 1).keys()].map(i => a - 1 + i);
    m.p = a - 1;
    return true
  }
  if (m.range && m.m == 'i' && /^(sw|shut|no\s+shut)/i.test(c)) {
    const list = m.range;
    delete m.range;
    list.forEach(p => {
      m.p = p;
      extra(d, c, m, say)
    });
    m.range = list;
    return true
  }
  if ((r = c.match(/^(no\s+)?shut(down)?$/i)) && m.m == 'i') {
    snap();
    if (d.t == 'sw') {
      d.sw = d.sw || {};
      d.sw[m.p] = {
        ...d.sw[m.p],
        off: !r[1]
      }
    } else {
      d.down = d.down || {};
      if (r[1]) delete d.down[m.p];
      else d.down[m.p] = 1
    }
    return done()
  }
  if (d.t == 'rt') {
    if ((r = c.match(/^access-list\s+(\d{1,2})\s+(permit|deny)\s+(.+)$/i)) && cfg) {
      const a = r[3].trim().split(/\s+/),
        e = a[0] == 'any' ? {
          ip: '0.0.0.0',
          w: 4294967295
        } : a[0] == 'host' ? {
          ip: a[1],
          w: 0
        } : {
          ip: a[0],
          w: a[1] ? num(a[1]) : 0
        };
      if (num(e.ip) == null || e.w == null) {
        say('% Invalid input');
        return true
      }
      snap();
      d.acl = d.acl || {};
      (d.acl[r[1]] = d.acl[r[1]] || []).push({
        ...e,
        ok: r[2].toLowerCase() == 'permit',
        text: r[3]
      });
      return done()
    }
    if ((r = c.match(/^ip\s+access-group\s+(\d+)\s+(in|out)$/i)) && m.m == 'i') {
      snap();
      d.acg = d.acg || {};
      d.acg[m.p + r[2].toLowerCase()] = r[1];
      return done()
    }
    if (/^sh\w*\s+(ip\s+)?access/i.test(c)) {
      say(config(d).split('\n').filter(l => l.startsWith('access-list')).join('\n') || '(ריק)');
      return true
    }
  }
  if (/^(help|\?)$/.test(c)) say('hostname, [no] shutdown, sh run, wr, int range f0/1 - 5 (switch),\naccess-list 1 permit|deny, ip access-group 1 in|out (router)');
  return next(d, c, m, say)
}
/* choose where to open a file */
function choose(doc) {
  if (!doc.querySelector('DEVICES > DEVICE')) throw 0;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0008;display:flex;align-items:center;justify-content:center';
  const card = document.createElement('div');
  card.style.cssText = 'background:var(--panel);padding:16px;border-radius:10px;display:flex;flex-direction:column;gap:8px;min-width:240px;max-height:80%;overflow:auto';
  card.textContent = 'איפה לפתוח את הקובץ?';
  const add = (text, fn) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = () => {
      box.remove();
      if (!fn) return;
      try {
        fn();
        load(doc)
      } catch (e) {
        alertBar('טעינת הקובץ נכשלה')
      }
    };
    card.append(b)
  };
  add('מעבדה חדשה', () => {
    T.l.push(JSON.stringify({
      d: [],
      l: [],
      n: 1,
      v2: 1
    }));
    go(T.l.length - 1)
  });
  T.l.forEach((_, j) => add('להחליף את: ' + (T.names?.[j] || 'מעבדה ' + (j + 1)), () => go(j)));
  add('ביטול');
  box.append(card);
  document.body.append(box)
}
