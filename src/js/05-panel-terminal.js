/* panel and terminal */
const cur = () => sel.size == 1 ? dev([...sel][0]) : null;

function panel() {
  const d = cur();
  if (!d) {
    $('#side').innerHTML = '<b>איך מתחילים</b><div>הוסיפו התקנים וגררו אותם. לחצו "כבלים" ואז על שני התקנים.<br>בחרו התקן כדי להגדיר אותו.<br><br>Ctrl / ⌘ + C, V, X, D, Z, A<br>Delete מוחק, Shift+לחיצה בוחר כמה.</div>';
    return
  }
  const F = (k, l, v) => `<label><span>${l}</span><input data-k="${k}" value="${esc(v||'')}"></label>`;
  let h = F('name', 'שם', d.name);
  if (d.t == 'pc' || d.t == 'sv') {
    const f = iface(d, 0);
    h += F('ip', 'כתובת IP', f.ip) + F('mask', 'מסכה', f.mask) + F('gw', 'שער ברירת מחדל', d.gw) + F('dns', 'שרת DNS', d.dns) + F('ip6', 'IPv6 (/64)', d.ip6) + F('gw6', 'שער IPv6', d.gw6)
  }
  if (d.t == 'pc') h += '<button id="dh">קבל כתובת ב-DHCP</button>';
  if (d.t == 'sv') h += F('start', 'DHCP מ-', d.start) + F('rec', 'רשומות DNS', d.rec) + '<small dir="ltr">web.lab=10.0.0.2</small>';
  if (d.t == 'rt') h += '<label><span>דגם</span><select data-k="model">' + ['1941', '2901', '2911', '4321', '4331'].map(x => `<option ${x==(d.model||'2911')?'selected':''}>${x}</option>`).join('') + '</select></label>';
  if (d.t == 'sw') h += `<b>Catalyst ${esc(d.model||2960)}, 24 פורטים</b>`;
  h += `<div id="term"></div><input id="cmd" autocomplete="off" spellcheck="false" placeholder="${d.t=='rt'||d.t=='sw'?'enable':'ping 192.168.1.2'}  (help)">`;
  $('#side').innerHTML = h;
  out(d, '')
}

function out(d, s) {
  logs[d.id] = ((logs[d.id] || '') + s).slice(-6000);
  const t = $('#term');
  if (t && cur() == d) {
    t.textContent = logs[d.id];
    t.scrollTop = 1e9
  }
}
const stop = () => {
  clearInterval(timer);
  timer = null
};

function runCore(d, line) {
  const c = line.trim(),
    m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    });
  let r;
  const say = s => out(d, s + '\n');
  say((echoed(d) && ECHO.pr ? ECHO.pr : d.t == 'rt' || d.t == 'sw' ? d.name + ({
    '>': '>',
    '#': '#',
    'c': '(config)#',
    'i': echoed(d) ? ECHO.i : ifPr(d),
    d: '(dhcp-config)#',
    r: (echoed(d) ? ECHO.o3 : m.proto == 'ospf3') ? '(config-rtr)#' : '(config-router)#',
    l: '(config-line)#',
    v: '(config-vlan)#',
    a: echoed(d) ? ECHO.a : aclPr(d)
  })[echoed(d) ? ECHO.mode : m.m] : 'C:\\>') + ' ' + (m.ask ? '****' : echoed(d) ? ECHO.line : c));
  if (!c) return;
  if (extraTry(d, c, m, say)) return;
  if (r = c.match(/^ping\s+(-t\s+)?(\S+?)(\s+-t)?$/i)) {
    stop();
    const ip = resolve(d, r[2]),
      lossy = num(ip) != null && dupLossy(d, ip);
    let k = 0;
    const one = () => { const ok = ping(d, ip); k++; say(ok && !(lossy && k % 4 == 3) ? 'Reply from ' + ip + ': bytes=32 TTL=128' : ok ? 'Request timed out.' : failMsg(d, ip)) };
    if (num(ip) == null) return say(num(r[2]) == null && !/^\d+\.\d+/.test(r[2]) ? 'Ping request could not find host ' + r[2] + '. Please check the name and try again.' : 'Bad IP address');
    if (num(r[2]) == null) say('Pinging ' + r[2] + ' [' + ip + '] with 32 bytes of data:');
    if (r[1] || r[3]) {
      one();
      timer = setInterval(one, 900);
      say('(Ctrl+C לעצירה)')
    } else
      for (let i = 0; i < (m.pn || 4); i++) one();
    return
  }
  if (c == 'cls') {
    logs[d.id] = '';
    return out(d, '')
  }
  if (d.t == 'pc' || d.t == 'sv') {
    if (/^ipconfig/i.test(c)) {
      const f = iface(d, 0);
      return say(`IPv4: ${f.ip||'-'}\nMask: ${f.mask}\nGateway: ${d.gw||'-'}`)
    }
    return say(c == 'help' ? 'ping [-t] IP|name, ipconfig [/renew], nslookup name, cls' : 'Unknown command')
  }
  if (/^(help|\?)$/.test(c)) return say('enable, conf t, int g0/0, ip address IP MASK, no shut,\nip route NET MASK NEXTHOP, int g0/0.10 + encapsulation dot1q 10,\nip dhcp pool NAME + network/default-router/dns-server, router ospf 1, exit, end, sh ip int br, sh ip route, ping IP');
  if (/^sh\w*\s+ip\s+int/i.test(c)) return say([...Array(ports(d)).keys()].map(p => `g0/${p}  ${d.if[p]?.ip||'unassigned'}  ${peers(d,p).length?'up':'down'}`).join('\n'));
  if (/^sh\w*\s+ip\s+ro/i.test(c)) return say(ips(d).map(f => `C ${f.ip} ${f.mask} g0/${f.p}`).concat(d.routes.map(x => `S ${x.net} ${x.mask} via ${x.nh}`)).join('\n') || '(ריק)');
  if (/^en(able)?$/i.test(c) && m.m == '>') m.m = '#';
  else if (/^conf\w*\s+t/i.test(c) && m.m == '#') m.m = 'c';
  else if ((r = c.match(/^int\w*\s+g\D*0\/([0-3])$/i)) && 0) {} else if ((r = c.match(/^ip\s+add\w*\s+(\S+)\s+(\S+)$/i)) && m.m == 'i') {
    if (num(r[1]) == null || num(r[2]) == null) return say('% Invalid address');
    snap();
    Object.assign(iface(d, m.p), {
      ip: r[1],
      mask: r[2]
    });
    save();
    draw()
  } else if ((r = c.match(/^ip\s+route\s+(\S+)\s+(\S+)\s+(\S+)$/i)) && 'cidrlav'.includes(m.m)) {
    m.m = 'c';
    if (r.slice(1).some(x => num(x) == null)) return say('% Invalid address');
    snap();
    d.routes.push({
      net: r[1],
      mask: r[2],
      nh: r[3]
    });
    save()
  } else if (c == 'end' && 'cidrlva'.includes(m.m)) m.m = '#';
  else if (c == 'exit') m.m = {
    d: 'c',
    r: 'c',
    l: 'c',
    v: 'c',
    a: 'c',
    i: 'c',
    c: '#',
    '#': '>',
    '>': '>'
  } [m.m];
  else if (!retryCmd(d, c, m, say) && !(/^no\s+sh/i.test(c) && m.m == 'i')) say("% Invalid input detected at '^' marker. (הפקודה לא קיימת במצב הנוכחי, או לא נתמכה)")
}
