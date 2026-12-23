/* ===== An address that no device may have: the network itself (192.168.10.0/24), the broadcast (192.168.10.255/24), 0.x / 127.x / 224 and up =====
   PC, laptop, printer, server: the field keeps the text in red, nothing is saved, and a message explains (hostIpErr).
   Router / switch interface: "Bad mask /24 for address ..." as IOS prints it. /31 and /32 have no network or broadcast address. */
const ipText = n => [24, 16, 8, 0].map(s => n >>> s & 255).join('.');
/* 'net' | 'bc' | 'class' | '' */
function ipKind(ip, mask) {
  const n = num(ip), m = num(mask);
  if (n == null) return '';
  const a = n >>> 24;
  if (a == 0 || a == 127 || a > 223) return 'class';
  if (m == null || (~m >>> 0) < 2) return '';
  const net = (n & m) >>> 0, bc = (net | ~m) >>> 0;
  return n == net ? 'net' : n == bc ? 'bc' : ''
}
function hostIpErr(ip, mask) {
  const k = ipKind(ip, mask);
  if (!k) return '';
  const head = 'לא ניתן לתת את הכתובת ' + ip + ' לציוד קצה: ';
  if (k == 'class') return head + 'היא שמורה לשימוש מיוחד.';
  const net = (num(ip) & num(mask)) >>> 0, bc = (net | ~num(mask)) >>> 0;
  return head + (k == 'net' ? 'זו כתובת הרשת עצמה.' : 'זו כתובת ה-broadcast של הרשת.') + ' במסכה ' + mask + ' אפשר מ-' + ipText(net + 1) + ' עד ' + ipText(bc - 1) + '.'
}
/* runs before the handler that saves the field (06-actions.js) */
$('#side').addEventListener('change', e => {
  const k = e.target.dataset?.k, d = cur();
  if (k != 'ip' && k != 'mask' || !d || d.t != 'pc' && d.t != 'sv') return;
  $('#iperr')?.remove();
  const L = f => $('#side input[data-k="' + f + '"]');
  const msg = L('ip') && L('mask') ? hostIpErr(L('ip').value.trim(), L('mask').value.trim()) : '';
  ['ip', 'mask'].forEach(f => { if (L(f)) L(f).style.borderColor = '' });
  if (!msg) {
    /* the other field may still wait for its save (it was red until now) */
    const o = L(k == 'ip' ? 'mask' : 'ip'), f = iface(d, 0), ok = k == 'ip' ? 'mask' : 'ip', v = o?.value.trim();
    if (v && num(v) != null && v != f[ok] && num(e.target.value.trim()) != null) f[ok] = v;
    return
  }
  e.stopImmediatePropagation();
  e.target.style.borderColor = 'var(--bad)';
  e.target.closest('label').insertAdjacentHTML('afterend', '<div id="iperr" role="alert">' + esc(msg).replace(/\d+(\.\d+){3}/g, '<bdi dir="ltr">$&</bdi>') + '</div>')
}, true);
document.head.insertAdjacentHTML('beforeend', '<style>#iperr{color:var(--bad);font-size:12.5px;line-height:1.45;margin:2px 0 6px}</style>');
function cmdBadAddress(d, c, m, say, next) {
  const r = m.m == 'i' && c.match(/^ip\s+ad\w*\s+(\d\S*)\s+(\d\S*)(\s+s\w*)?$/i);
  if (r && ipKind(r[1], r[2])) {
    const k = ipKind(r[1], r[2]);
    say(k == 'class' ? 'Not a valid host address - ' + r[1] : 'Bad mask /' + maskLen(r[2]) + ' for address ' + r[1]);
    if (k != 'class') say(k == 'net' ? 'רמז: זו כתובת הרשת עצמה, אי אפשר לתת אותה לממשק' : 'רמז: זו כתובת ה-broadcast של הרשת, אי אפשר לתת אותה לממשק');
    return true
  }
  return next(d, c, m, say)
}
