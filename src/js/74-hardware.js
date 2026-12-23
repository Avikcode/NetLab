/* ===== Kinds of equipment (the pop-out list of the equipment bar is in 89-design.js) =====
   Models: routers 1941 2901 2911 (g0/N) and 4321 4331 (g0/0/N), switches 2960 (L2), 3560 and 3650 (L3).
   d.kind = 'lap' | 'prn': a laptop / printer is a PC (d.t = 'pc') with another picture. */
/* the 3560 also knows ISL, so a port must be set to dot1q before "switchport mode trunk", as on the real switch */
function cmdHardware(d, c, m, say, next) {
  if (d.model == '3560' && m.m == 'i' && /^sw/i.test(c) && check(c, d, 'i').t == 'switchport mode trunk') {
    const bad = (m.range || [m.p]).filter(p => typeof p == 'number' && !/ (dot1q|isl)$/.test(xcHas(d, 'interface ' + pname(d, p), 'switchport trunk encapsulation') || ''));
    if (bad.length) {
      bad.forEach(() => say('Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.'));
      say('רמז: בסוויץ\' 3560 כותבים קודם: switchport trunk encapsulation dot1q');
      return true
    }
  }
  return next(d, c, m, say)
}
/* show run: the encapsulation line comes before "switchport mode trunk", so the text can be typed back in that order */
function cfgHardware(d, next) {
  const s = next(d);
  return d.t == 'sw' ? s.replace(/^( switchport mode trunk\n)((?: .*\n)*?)( switchport trunk encapsulation .*\n)/gm, '$3$1$2') : s
}
