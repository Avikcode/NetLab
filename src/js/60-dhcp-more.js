/* ---------- DHCP: removing exclusions/pools and clearing bindings ----------
   no ip dhcp excluded-address A [B]   (config)  - removes that exact range
   no ip dhcp pool NAME                (config)  - removes the pool
   clear ip dhcp binding * | IP        (#)       - forgets leases; clients keep
                                                   their address until renew
   layer of extra(): 90-layers.js */
CMDS.push(['no', 'ip', 'dhcp', 'excluded-address', '*'], ['no', 'ip', 'dhcp', 'excluded-address', '*', '*'], ['no', 'ip', 'dhcp', 'pool', '*'], ['clear', 'ip', 'dhcp', 'binding', '*']);

function cmdDhcpMore(d, c, m, say, next) {
  if (m.ask || d.t != 'rt') return next(d, c, m, say);
  const t = c.trim().replace(/\s+/g, ' ');
  let r;
  if (m.m == 'c' && (r = t.match(/^no ip dhcp excluded-address (\S+)(?: (\S+))?$/i))) {
    if (num(r[1]) == null || (r[2] && num(r[2]) == null)) return say("% Invalid input detected at '^' marker."), true;
    const b = r[2] || r[1], i = (d.excl || []).findIndex(x => x.a == r[1] && x.b == b);
    if (i < 0) return true; // IOS: nothing to remove, no message
    snap();
    d.excl.splice(i, 1);
    save();
    return true
  }
  if (m.m == 'c' && (r = t.match(/^no ip dhcp pool (\S+)$/i))) {
    const i = (d.pools || []).findIndex(q => q.name == r[1]);
    if (i < 0) return say('%DHCP pool ' + r[1] + ' does not exist'), true;
    snap();
    d.pools.splice(i, 1);
    save();
    return true
  }
  if (m.m == '#' && (r = t.match(/^clear ip dhcp binding (\S+)$/i))) {
    if (r[1] == '*') {
      snap();
      d.binds = [];
      save();
      return true
    }
    if (num(r[1]) == null) return say("% Invalid input detected at '^' marker."), true;
    const i = (d.binds || []).findIndex(b => b.ip == r[1]);
    if (i < 0) return say('% Address ' + r[1] + ' not in binding table'), true;
    snap();
    d.binds.splice(i, 1);
    save();
    return true
  }
  return next(d, c, m, say)
}

EXPL.unshift(
  ['', /^no ip dhcp excluded-address/, 'מוחק טווח כתובות שהוחרג, כך שה-DHCP יוכל לחלק אותו שוב'],
  ['', /^no ip dhcp pool/, 'מוחק את מאגר הכתובות של DHCP'],
  ['', /^clear ip dhcp binding/, 'מוחק את רשימת הכתובות שחולקו (המחשב שומר את הכתובת עד חידוש)']
);
