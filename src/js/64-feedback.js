/* "משוב" button: opens a new GitHub issue (bug / idea) with the version already filled in.
   Nothing is sent from here: the person sees and submits the text on GitHub. */
function feedbackUrl(kind) {
  const app = window.netlabFS ? 'app' : 'browser', os = /Mac/i.test(navigator.platform) ? 'Mac' : /Win/i.test(navigator.platform) ? 'Windows' : 'other';
  const info = `\n\n---\nNetLab ${NETLAB_VERSION} · ${app} · ${os} · ${LANG}`;
  const body = kind == 'bug' ? 'מה עשיתם?\n\n\nמה קרה?\n\n\nמה ציפיתם שיקרה?\n\n\nאפשר לצרף צילום מסך או קישור למעבדה (שיתוף ← העתק קישור).' : 'מה הייתם רוצים שיהיה ב-NetLab, ולמה זה יעזור?\n\n';
  return 'https://github.com/' + NETLAB_REPO + '/issues/new?labels=' + (kind == 'bug' ? 'bug' : 'enhancement') + '&title=' + encodeURIComponent(kind == 'bug' ? 'באג: ' : 'רעיון: ') + '&body=' + encodeURIComponent(body + info)
}
function feedbackOpen() {
  if (arranging) return;
  const m = sharedBox('משוב על NetLab', `<div class="shtip">מצאתם משהו שלא עובד? יש לכם רעיון? זה עוזר מאוד. ייפתח דף ב-GitHub עם טופס קצר (צריך חשבון GitHub, חינם). הכל שם ציבורי, אז אל תכתבו סיסמאות או פרטים אישיים.</div>
<div class="shrow"><button id="fbbug" class="pri">דיווח על באג</button><button id="fbidea" class="pri">הצעת רעיון</button></div>
<div class="shrow"><button id="fball">לראות מה כבר דווח</button></div>`);
  const go_ = u => { window.open(u, '_blank'); m.remove() };
  m.querySelector('#fbbug').onclick = () => go_(feedbackUrl('bug'));
  m.querySelector('#fbidea').onclick = () => go_(feedbackUrl('idea'));
  m.querySelector('#fball').onclick = () => go_('https://github.com/' + NETLAB_REPO + '/issues')
}
$('#share').insertAdjacentHTML('afterend', '<button id="feedback">משוב</button>');
$('#feedback').onclick = feedbackOpen;
