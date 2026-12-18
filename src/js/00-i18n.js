// שפה: עברית או אנגלית. build.py עוטף כל מחרוזת עברית ב-__t / __T (ראו i18n.py),
// והתרגום לאנגלית נמצא ב-src/i18n/en.json. השפה נשמרת ב-netlab-lang.
// ברירת מחדל: מי שכבר השתמש ב-NetLab ממשיך בעברית; משתמש חדש לפי שפת הדפדפן.
var LANG_FORCE = ''; // לבדיקות: tests/lang.py מייצר עותק עם 'he' או 'en'
var LANG = (function () {
  if (LANG_FORCE) return LANG_FORCE;
  try {
    var s = localStorage.getItem('netlab-lang');
    if (s == 'he' || s == 'en') return s;
    if (localStorage.getItem('netlab') || localStorage.getItem('netlab-tabs')) return 'he';
  } catch (e) {}
  var l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).join(',');
  return /(^|,)\s*(he|iw)\b/i.test(l) ? 'he' : 'en';
})();
var I18N_EN = [], I18N_PAGE = {};
/*@@I18N@@*/
function __t(s, n) {
  return LANG == 'en' && I18N_EN[n] != null ? I18N_EN[n] : s;
}
function __T(n) {
  return function (st) {
    var v = [].slice.call(arguments, 1), i = 0, o;
    if (LANG == 'en' && I18N_EN[n] != null)
      return I18N_EN[n].replace(/\{(\d*)\}/g, function (m, k) { return String(k === '' ? v[i++] : v[+k]) });
    o = st[0];
    for (var j = 0; j < v.length; j++) o += String(v[j]) + st[j + 1];
    return o;
  };
}
function setLang(l) {
  try { localStorage.setItem('netlab-lang', l) } catch (e) {}
  location.reload();
}
(function i18nPage() {
  if (LANG != 'en') return;
  var h = document.documentElement;
  h.lang = 'en';
  h.dir = 'ltr';
  var tr = function (t) { var k = t.trim(); return I18N_PAGE[k] != null ? t.replace(k, I18N_PAGE[k]) : t };
  document.title = tr(document.title);
  document.querySelectorAll('meta[content]').forEach(function (m) { m.content = tr(m.content) });
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), x;
  while ((x = w.nextNode())) if (/[֐-׿]/.test(x.nodeValue)) x.nodeValue = tr(x.nodeValue);
  document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(function (e) {
    ['title', 'placeholder', 'aria-label'].forEach(function (a) { if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a))) });
  });
})();
