/* usability round */
document.head.insertAdjacentHTML('beforeend', '<style>svg text{paint-order:stroke;stroke:var(--bg);stroke-width:4px}</style>');
/* IOS abbreviations */
const CMDS = ['enable', 'enable secret *', 'configure terminal', 'exit', 'end', 'write memory', 'copy running-config startup-config', 'hostname *', 'interface *', 'interface range * - *', 'interface range *', 'interface vlan *', 'ip address * *', 'ip address dhcp', 'ip route * * *', 'ip routing', 'ip nat inside', 'ip nat outside', 'ip nat inside source static * *', 'ip nat inside source list * interface * overload', 'ip access-group * in', 'ip access-group * out', 'ip dhcp pool *', 'ip helper-address *', 'ip domain-name *', 'no shutdown', 'shutdown', 'no access-list *', 'access-list * permit *', 'access-list * deny *', 'show ip interface brief', 'show ip route', 'show ip ospf neighbor', 'show ip nat translations', 'show running-config', 'show startup-config', 'show vlan brief', 'show spanning-tree', 'show etherchannel summary', 'show port-security', 'show access-lists', 'show standby brief', 'show logging', 'show clock', 'show ntp status', 'show ipv6 route', 'show ipv6 interface brief', 'show ipv6 ospf neighbor', 'switchport mode access', 'switchport mode trunk', 'switchport access vlan *', 'switchport port-security', 'switchport port-security maximum *', 'switchport port-security violation *', 'encapsulation dot1q *', 'network * * area *', 'network * *', 'default-router *', 'dns-server *', 'router ospf *', 'router-id *', 'passive-interface *', 'standby * ip *', 'standby * priority *', 'standby * preempt', 'spanning-tree vlan * priority *', 'channel-group * mode *', 'line console *', 'line vty * *', 'login', 'login local', 'password *', 'transport input *', 'username * secret *', 'crypto key generate rsa', 'ipv6 unicast-routing', 'ipv6 address *', 'ipv6 route * *', 'ipv6 ospf * area *', 'ipv6 router ospf *', 'ntp server *', 'ntp master', 'logging host *', 'vlan *', 'ping *'].map(s => s.split(' '));

function expand(c) {
  const v = check(c);
  if (v.t) return v.t;
  let t = c.trim().replace(/\b(gigabitethernet|gig|gi|g|fastethernet|fas|fa|f)\s*(?=\d+\/)/gi, x => x[0]).split(/\s+/),
    pool = CMDS;
  for (let i = 0; i < t.length; i++) {
    const w = t[i].toLowerCase(),
      lit = [...new Set(pool.map(p => p[i]).filter(x => x && x != '*' && x.startsWith(w)))];
    let k = lit.includes(w) ? w : lit.length == 1 ? lit[0] : null;
    if (!k && i == 0 && w == 'ex') k = 'exit';
    if (k) {
      t[i] = k;
      pool = pool.filter(p => p[i] == k)
    } else {
      pool = pool.filter(p => p[i] == '*');
      if (!pool.length) break
    }
  }
  return t.join(' ')
}
/* ping statistics */
const pings = {};
const out0 = out;
out = function(d, s) {
  const p = pings[d.id];
  if (p) {
    if (s.startsWith('Reply from') && !/unreachable/.test(s)) p.ok++;
    else if (/^Request timed|unreachable/.test(s)) p.lost++
  }
  out0(d, s);
  if (p && s == '^C\n') stats(d)
};

function stats(d) {
  const p = pings[d.id];
  delete pings[d.id];
  if (!p) return;
  const n = p.ok + p.lost;
  if (n) out0(d, `\nPing statistics:\n    Packets: Sent = ${n}, Received = ${p.ok}, Lost = ${p.lost} (${Math.round(p.lost*100/n)}% loss)\n`)
}
/* layer of run() - priority order: 90-layers.js */
function runAbbrevPingStats(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
    m: '>',
    p: 0
  });
  let c = line.trim(),
    back = null;
  if ((d.t == 'rt' || d.t == 'sw') && !m.ask) {
    if (/^do\s+/i.test(c) && m.m != '>') {
      back = m.m;
      m.m = '#';
      c = c.slice(3)
    }
    c = expand(c)
  }
  const isPing = !m.ask && /^ping\s/i.test(c);
  if (isPing) pings[d.id] = {
    ok: 0,
    lost: 0
  };
  next(d, c);
  if (back) m.m = back;
  if (isPing && !/\s-t\b/.test(c)) stats(d);
  prompt_()
}

/* echo what the user typed: abbreviations stay short on the screen (like real IOS);
   they are only completed with Tab, and ? lists the options */
let ECHO = null;
const echoed = d => !!ECHO && ECHO.id == d.id;

function runEcho(d, line, next) {
  const m = modes[d.id] || (modes[d.id] = {
      m: '>',
      p: 0
    }),
    prev = ECHO;
  ECHO = {
    id: d.id,
    line: line.trim(),
    mode: m.m,
    pr: m.m == 'x' ? promptText(d) : null,
    o3: m.proto == 'ospf3',
    i: ifPr(d),
    a: aclPr(d)
  };
  try {
    return next(d, line)
  } finally {
    ECHO = prev
  }
}
