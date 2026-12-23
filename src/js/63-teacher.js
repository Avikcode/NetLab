/* Teacher mode: tasks with an automatic check on the teacher's own lab, shared by link.
   S.tdraft = the draft of the open lab; S.task = {kind:'t', title, intro, steps, res} in the student's lab.
   A step: {k: kind, a: device, b, c, hint}. Everything read from a link goes through teachClean(). */
const TCHK = {
  ping: { n: 'ping מצליח', f: ['host', 'to'], t: s => `${s.a} מצליח לעשות ping ל-${s.b}`, ok: s => pingOk(s.a, s.b) },
  noping: { n: 'ping חסום', f: ['host', 'to'], t: s => `${s.a} לא מצליח לעשות ping ל-${s.b}`, ok: s => { const A = byName(s.a), ip = teachIp(s.b); return !!(A && ip && ips(A).length) && !pingOk(s.a, s.b) } },
  ip: { n: 'כתובת IP', f: ['dev', 'ip'], t: s => `ל-${s.a} יש ממשק פעיל עם הכתובת ${s.b}`, ok: s => { const [ip, len] = s.b.split('/'), d = byName(s.a); return !!d && ips(d).some(f => f.ip == ip && (!len || f.mask == pmask(+len))) } },
  gw: { n: 'שער ברירת מחדל', f: ['host', 'ipx'], t: s => `שער ברירת המחדל של ${s.a} הוא ${s.b}`, ok: s => byName(s.a)?.gw == s.b },
  vlan: { n: 'פורט ב-VLAN', f: ['sw', 'port', 'vlan'], t: s => `ב-${s.a} הפורט ${s.b} שייך ל-VLAN ${s.c}`, ok: s => { const p = byName(s.a)?.sw?.[teachPort(s.b)]; return !!p && p.mode != 'trunk' && p.vlan == s.c } },
  trunk: { n: 'פורט trunk', f: ['sw', 'port'], t: s => `ב-${s.a} הפורט ${s.b} הוא trunk`, ok: s => byName(s.a)?.sw?.[teachPort(s.b)]?.mode == 'trunk' },
  route: { n: 'נתיב בטבלת הניתוב', f: ['rt', 'net'], t: s => `ל-${s.a} יש נתיב לרשת ${s.b}`, ok: s => { const d = byName(s.a), [net, len] = s.b.split('/'); return !!d && outOf(s.a, 'show ip route').split('\n').some(l => new RegExp('^[A-Z*].*\\s' + net.replace(/\./g, '\\.') + (len ? '/' + len : '(/|\\s)')).test(l)) } },
  ospf: { n: 'שכני OSPF', f: ['rt', 'num'], t: s => `ל-${s.a} יש לפחות ${s.b} שכני OSPF`, ok: s => { const d = byName(s.a); return !!d && ospfNbrRows(d).length >= +s.b } },
  cfg: { n: 'שורה בהגדרות', f: ['dev', 'line'], t: s => `בהגדרות של ${s.a} יש: ${s.b}`, ok: s => { const n = x => x.trim().replace(/\s+/g, ' ').toLowerCase(); return cfgOf(s.a).split('\n').some(l => n(l).startsWith(n(s.b))) } },
};
const teachIp = x => /^\d+\.\d+\.\d+\.\d+$/.test(x) ? x : byName(x)?.if?.[0]?.ip;
const teachPort = p => +(String(p).match(/(\d+)$/)?.[1] || 0) - 1;
const teachText = s => TCHK[s.k].t(s);
const teachOk = s => { try { return !!TCHK[s.k].ok(s) } catch (e) { return false } };
/* only known kinds and short plain strings survive (the link may come from anyone) */
function teachClean(t) {
  const str = (x, n) => String(x ?? '').slice(0, n);
  const steps = (Array.isArray(t?.steps) ? t.steps : []).filter(s => s && Object.hasOwn(TCHK, s.k)).slice(0, 40).map(s => ({ k: s.k, a: str(s.a, 64), b: str(s.b, 120), c: str(s.c, 10), hint: str(s.hint, 300) }));
  return steps.length ? { kind: 't', title: str(t.title, 100), intro: str(t.intro, 1500), steps, res: [] } : null
}

/* ---------- the student's card ---------- */
const taskUI63 = taskUI;
taskUI = function () {
  const t = S.task;
  if (t?.kind != 't') return taskUI63.apply(this, arguments);
  let box = document.getElementById('task');
  if (!box) { box = document.createElement('div'); box.id = 'task'; document.body.append(box) }
  const st = taskSteps(), full = st.length && t.res.length == st.length, good = t.res.filter(x => x === true).length, pct = Math.round(good * 100 / st.length);
  box.className = t.min ? 'min' : '';
  box.innerHTML = `<div class="tb"><b>${esc(t.title || 'משימות')}</b>${t.intro ? `<div class="ti tpre">${fmt(t.intro, 1)}</div>` : ''}</div>
<ol>${st.map(([x, , h], i) => `<li class="${t.res[i] === true ? 'ok' : t.res[i] === false ? 'bad' : ''}">${fmt(x, 1)}${t.res[i] === false && h ? `<div class="th">${fmt(h, 1)}</div>` : ''}</li>`).join('')}</ol>
${full ? `<div class="tscore ${pct == 100 ? 'good' : pct >= 50 ? 'mid' : 'bad'}">ציון: ${pct}%</div>` : ''}${full && pct == 100 ? '<div class="win">כל הכבוד! הכל עובד ✓</div>' : ''}
<div class="tbtn"><button id="tchk">בדוק</button>${full ? '<button id="tres">העתקת התוצאה למורה</button>' : ''}<button id="tmin" title="מזער">${t.min ? '▢' : '–'}</button><button id="tx" title="סגירת המשימות">×</button></div>`;
  taskPlace();
  $('#tchk').onclick = () => { t.res = st.map(s => { try { return !!s[1]() } catch (e) { return false } }); save(); draw(); panel(); taskUI() };
  if ($('#tres')) $('#tres').onclick = async () => {
    const txt = `${t.title || 'NetLab'}: ${good}/${st.length} (${pct}%)\n` + st.map(([x], i) => (t.res[i] ? '✓ ' : '✗ ') + x).join('\n');
    let ok = true;
    try { await navigator.clipboard.writeText(txt) } catch (e) { ok = false }
    toast(ok ? 'התוצאה הועתקה ✓ אפשר להדביק ולשלוח למורה' : 'לא הצלחתי להעתיק')
  };
  $('#tmin').onclick = () => { t.min = !t.min; save(); taskUI() };
  /* there is no way back to these tasks without the link, so the first click only asks */
  $('#tx').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'לסגור את המשימות?'; return } delete S.task; save(); taskUI() }
};
const labLoad63 = labLoad;
labLoad = function () {
  labLoad63.apply(this, arguments);
  if (S.task?.kind == 't') { taskFit(); save(); draw(); taskUI() }
};

/* ---------- the teacher's tab ---------- */
const teachDraft = () => S.tdraft = S.tdraft || { title: '', intro: '', steps: [], mode: 'net' };
/* tasks that describe what already works in the open lab */
function teachSuggest() {
  const L = [], add = (k, a, b, c) => L.push({ k, a, b: String(b), c: String(c ?? ''), hint: '' });
  const hosts = S.d.filter(d => (d.t == 'pc' || d.t == 'sv') && num(d.if[0]?.ip) != null);
  S.d.filter(d => d.t == 'rt').forEach(d => ips(d).filter(f => !isLo(f.p)).slice(0, 4).forEach(f => add('ip', d.name, f.ip + '/' + f.mask.split('.').map(x => (+x).toString(2)).join('').split('1').slice(1).length)));
  const sws = S.d.filter(d => d.t == 'sw'), vl = new Set(sws.flatMap(d => Object.values(d.sw || {}).filter(p => p.mode != 'trunk' && p.vlan).map(p => +p.vlan)));
  sws.forEach(d => Object.entries(d.sw || {}).forEach(([p, x]) => { if (!linked(d, +p)) return; if (x.mode == 'trunk') add('trunk', d.name, pname(d, +p)); else if (vl.size && +x.vlan > 1) add('vlan', d.name, pname(d, +p), x.vlan) }));
  S.d.filter(d => d.t == 'rt' && d.ospf).forEach(d => { const n = ospfNbrRows(d).length; if (n) add('ospf', d.name, n) });
  for (let i = 1; i < hosts.length && i < 6; i++) add(pingOk(hosts[0].name, hosts[i].name) ? 'ping' : 'noping', hosts[0].name, hosts[i].name);
  return L.filter(teachOk).slice(0, 20)
}
/* the lab the students get: as it is, without router/switch settings, or only devices and cables */
function teachPack(D) {
  const p = labPack(), wipe = d => D.mode == 'all' || D.mode == 'net' && (d.t == 'rt' || d.t == 'sw');
  p.d = p.d.map(d => wipe(d) ? { id: d.id, t: d.t, name: d.name, x: d.x, y: d.y, ...(d.model ? { model: d.model } : {}), ...(d.kind ? { kind: d.kind } : {}), if: [], routes: [] } : d);
  p.task = teachClean({ ...D, title: D.title || T.names?.[T.i] });
  return p
}
function teachRender(pane) {
  if (!S.d.length) { pane.innerHTML = '<p>כאן מכינים תרגיל לתלמידים: בונים רשת, מוסיפים משימות עם בדיקה אוטומטית, ושולחים קישור.</p><p>המעבדה הפתוחה ריקה. בנו קודם רשת (אפשר כבר עם הפתרון), ואז חזרו לכאן.</p>'; return }
  const D = teachDraft(), keep = () => save();
  pane.innerHTML = `<p>כאן מכינים תרגיל לתלמידים מהמעבדה הפתוחה: כותבים משימות, NetLab בודק אותן לבד, והתלמידים מקבלים הכל בקישור אחד. הכי נוח לבנות קודם את הרשת עם הפתרון המלא.</p>
<label class="tcl"><span>שם התרגיל</span><input id="tct" maxlength="100" value="${esc(D.title)}" placeholder="${esc((T.names?.[T.i] || '').trim() || 'מעבדה ' + (T.i + 1))}"></label>
<label class="tcl"><span>הסבר לתלמידים</span><textarea id="tci" rows="3" maxlength="1500">${esc(D.intro)}</textarea></label>
<h4>משימות <small>${D.steps.length}</small></h4>
<div id="tcs">${D.steps.map((s, i) => { const ok = teachOk(s); return `<div class="tcr"><span class="${ok ? 'good' : 'bad'}" title="${ok ? 'עובד עכשיו במעבדה הזאת' : 'לא עובד עכשיו במעבדה הזאת'}">${ok ? '✓' : '✗'}</span><div><span>${fmt(teachText(s), 1)}</span><input data-h="${i}" maxlength="300" value="${esc(s.hint)}" placeholder="רמז (לא חובה), מוצג כשהמשימה נכשלת"></div><button data-x="${i}" title="מחיקת המשימה">×</button></div>` }).join('') || '<p class="exnote">אין עדיין משימות.</p>'}</div>
<div class="tca"><select id="tck">${Object.entries(TCHK).map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join('')}</select><span id="tcf"></span><button id="tcadd">+ הוספת משימה</button></div>
<div id="tcm" class="exnote"></div>
<div class="domb"><button id="tcsug">הצעת משימות לפי מה שעובד עכשיו</button></div>
<h4>מה התלמידים מקבלים</h4>
<div class="tco">${[['net', 'בלי ההגדרות של הנתבים והסוויצ\'ים (המחשבים נשארים מוגדרים)'], ['all', 'רק ציוד וכבלים, בלי שום הגדרה'], ['asis', 'את המעבדה כמו שהיא עכשיו (למשל עם תקלה שצריך לתקן)']].map(([k, n]) => `<label><input type="radio" name="tcmode" value="${k}"${D.mode == k ? ' checked' : ''}> <span>${n}</span></label>`).join('')}</div>
<div class="exnav"><button id="tclink" class="pri" ${D.steps.length ? '' : 'disabled'}>העתקת קישור לתלמידים</button><button id="tctry" ${D.steps.length ? '' : 'disabled'}>ניסיון כתלמיד</button></div>
<p class="exnote">הבדיקה רצה אצל התלמיד, והתוצאה שהוא מעתיק היא טקסט רגיל. היא מתאימה לתרגול, לא למבחן עם ציון.</p>`;
  const q = s => pane.querySelector(s), again = () => { const y = pane.scrollTop; keep(); teachRender(pane); pane.scrollTop = y };
  q('#tct').oninput = e => { D.title = e.target.value; keep() };
  q('#tci').oninput = e => { D.intro = e.target.value; keep() };
  pane.querySelectorAll('[data-h]').forEach(x => x.oninput = () => { D.steps[+x.dataset.h].hint = x.value; keep() });
  pane.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { D.steps.splice(+b.dataset.x, 1); again() });
  pane.querySelectorAll('[name=tcmode]').forEach(r => r.onchange = () => { D.mode = r.value; keep() });
  const names = f => S.d.filter(d => f == 'host' || f == 'to' ? d.t == 'pc' || d.t == 'sv' || f == 'to' && d.t == 'rt' : f == 'sw' || f == 'rt' ? d.t == f || f == 'rt' && isL3m(d) : true).map(d => d.name);
  const PH = { ip: '192.168.1.254/24', ipx: '192.168.1.254', net: '192.168.2.0/24', num: '1', line: 'ip route 0.0.0.0 0.0.0.0 10.0.0.1', vlan: '10', port: 'f0/1' };
  const fields = () => {
    q('#tcf').innerHTML = TCHK[q('#tck').value].f.map((f, i) => ['host', 'dev', 'sw', 'rt', 'to'].includes(f) ? `<select data-f="${i}">${names(f).map((n, k) => `<option${f == 'to' && k == 1 ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : `<input data-f="${i}" dir="ltr" class="tf-${f}" placeholder="${PH[f]}">`).join('')
  };
  q('#tck').onchange = fields;
  fields();
  q('#tcadd').onclick = () => {
    const k = q('#tck').value, v = [...pane.querySelectorAll('[data-f]')].map(x => x.value.trim()), F = TCHK[k].f;
    const okV = F.every((f, i) => { const x = v[i]; return !!x && (f == 'ip' || f == 'net' ? /^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(x) && num(x.split('/')[0]) != null && +(x.split('/')[1] || 0) <= 32 : f == 'ipx' ? num(x) != null : f == 'num' || f == 'vlan' ? /^\d+$/.test(x) : f == 'port' ? /\d$/.test(x) : true) }) && !(F[1] == 'to' && v[0] == v[1]);
    if (!okV) { q('#tcm').textContent = 'חסר ערך או שהוא לא תקין. בדקו את השדות.'; return }
    D.steps.push({ k, a: v[0], b: v[1] || '', c: v[2] || '', hint: '' });
    again()
  };
  q('#tcsug').onclick = () => {
    const key = s => [s.k, s.a, s.b, s.c].join('|'), had = new Set(D.steps.map(key)), L = teachSuggest().filter(s => !had.has(key(s)));
    if (!L.length) { q('#tcm').textContent = 'אין משימות חדשות להציע. ודאו שהרשת מוגדרת ועובדת.'; return }
    D.steps.push(...L); again()
  };
  q('#tclink').onclick = async () => {
    const link = await shareLink(true, teachPack(D), D.title);
    let ok = true;
    try { await navigator.clipboard.writeText(link) } catch (e) { ok = false }
    if (ok) { clipSeen(link); toast('הקישור לתלמידים הועתק ✓') }
    else { q('#tcm').innerHTML = `<textarea dir="ltr" rows="3" readonly>${esc(link)}</textarea>`; q('#tcm textarea').select() }
  };
  q('#tctry').onclick = () => { const p = JSON.parse(JSON.stringify(teachPack(D))); document.getElementById('learnbox').remove(); labLoad(p, 'ניסיון: ' + (D.title || 'תרגיל'), null) }
}
learnTab('teach', 'למורים', teachRender);
