/* "כרטיסיות" tab: flashcards that come back sooner when you miss them (5 boxes, Leitner method).
   netlab-cards = {id: [box, due day]}. A card id is its deck + key and never changes (progress depends on it). */
const CARD_DAYS = [0, 1, 3, 7, 14, 30], CARD_NEW = 12; // box -> days until the next time; new cards per round
const CARD_DECKS = [
  { id: 'port', name: 'פורטים', q: x => `באיזה פורט עובד ${x}?`, c: [
    ['FTP (data)', 'TCP 20'], ['FTP (control)', 'TCP 21'], ['SSH', 'TCP 22'], ['Telnet', 'TCP 23'], ['SMTP', 'TCP 25'], ['DNS', 'UDP 53 / TCP 53'], ['DHCP server', 'UDP 67'], ['DHCP client', 'UDP 68'],
    ['TFTP', 'UDP 69'], ['HTTP', 'TCP 80'], ['POP3', 'TCP 110'], ['NTP', 'UDP 123'], ['SNMP (agent)', 'UDP 161'], ['SNMP trap', 'UDP 162'], ['HTTPS', 'TCP 443'], ['Syslog', 'UDP 514'],
    ['RADIUS', 'UDP 1812 (authentication) / 1813 (accounting)'], ['TACACS+', 'TCP 49']] },
  { id: 'ad', name: 'Administrative Distance', q: x => `מה ה-AD של ${x}?`, c: [
    ['Connected', '0'], ['Static', '1'], ['eBGP', '20'], ['EIGRP (internal)', '90'], ['OSPF', '110'], ['IS-IS', '115'], ['RIP', '120'], ['EIGRP (external)', '170'], ['iBGP', '200']] },
  { id: 'mask', name: 'מסכות', q: x => `כמה מחשבים אפשר לחבר ברשת ${x}, ומה המסכה?`, c: [
    ['/30', '2 · 255.255.255.252'], ['/29', '6 · 255.255.255.248'], ['/28', '14 · 255.255.255.240'], ['/27', '30 · 255.255.255.224'], ['/26', '62 · 255.255.255.192'], ['/25', '126 · 255.255.255.128'], ['/24', '254 · 255.255.255.0'], ['/23', '510 · 255.255.254.0'], ['/22', '1022 · 255.255.252.0'], ['/20', '4094 · 255.255.240.0']] },
  { id: 'range', name: 'טווחי כתובות', c: [
    ['a', 'מה טווח הכתובות הפרטיות ב-Class A?', '10.0.0.0 – 10.255.255.255 (/8)'], ['b', 'מה טווח הכתובות הפרטיות ב-Class B?', '172.16.0.0 – 172.31.255.255 (/12)'], ['c', 'מה טווח הכתובות הפרטיות ב-Class C?', '192.168.0.0 – 192.168.255.255 (/16)'],
    ['apipa', 'מה טווח ה-APIPA (מחשב שלא קיבל כתובת מ-DHCP)?', '169.254.0.0/16'], ['loop', 'מה טווח ה-loopback ב-IPv4?', '127.0.0.0/8'], ['mc', 'מה טווח ה-multicast ב-IPv4?', '224.0.0.0 – 239.255.255.255'],
    ['ll6', 'מה ה-prefix של link-local ב-IPv6?', 'FE80::/10'], ['gua', 'מה ה-prefix של כתובות ציבוריות (global unicast) ב-IPv6?', '2000::/3'], ['ula', 'מה ה-prefix של unique local ב-IPv6?', 'FC00::/7'], ['mc6', 'מה ה-prefix של multicast ב-IPv6?', 'FF00::/8'],
    ['ospf', 'לאיזו כתובת multicast נתבי OSPF שולחים Hello?', '224.0.0.5'], ['ospfdr', 'באיזו כתובת multicast שולחים ל-DR ול-BDR ב-OSPF?', '224.0.0.6'], ['rip', 'לאיזו כתובת multicast שולח RIPv2?', '224.0.0.9'], ['eigrp', 'לאיזו כתובת multicast שולח EIGRP?', '224.0.0.10']] },
  { id: 'cmd', name: 'פקודות', c: [
    ['brief', 'איזו פקודה מראה את כל הממשקים עם הכתובת והמצב?', 'show ip interface brief'], ['route', 'איזו פקודה מראה את טבלת הניתוב?', 'show ip route'], ['mac', 'איזו פקודה מראה את טבלת ה-MAC בסוויץ\'?', 'show mac address-table'], ['vlan', 'איזו פקודה מראה אילו פורטים שייכים לכל VLAN?', 'show vlan brief'],
    ['trunk', 'איזו פקודה מראה אילו פורטים הם trunk?', 'show interfaces trunk'], ['stp', 'איזו פקודה מראה מי ה-Root Bridge?', 'show spanning-tree'], ['ether', 'איזו פקודה מראה את מצב ה-EtherChannel?', 'show etherchannel summary'], ['nei', 'איזו פקודה מראה את שכני ה-OSPF?', 'show ip ospf neighbor'],
    ['save', 'איך שומרים את ההגדרות כדי שיישארו אחרי הפעלה מחדש?', 'copy running-config startup-config'], ['noshut', 'איך מדליקים ממשק כבוי?', 'no shutdown'], ['def', 'איך כותבים נתיב ברירת מחדל דרך 10.0.0.1?', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1'], ['access', 'איך משייכים פורט ל-VLAN 10?', 'switchport mode access, switchport access vlan 10'],
    ['dot1q', 'איזו פקודה נותנים לתת-ממשק כדי שיטפל ב-VLAN 10?', 'encapsulation dot1q 10'], ['secret', 'איך שומרים סיסמה מוצפנת למצב enable?', 'enable secret'], ['rsa', 'איזו פקודה יוצרת מפתח בשביל SSH?', 'crypto key generate rsa'], ['relay', 'איזו פקודה מעבירה בקשות DHCP לשרת ברשת אחרת?', 'ip helper-address'],
    ['pat', 'איזו מילה בסוף פקודת NAT הופכת אותה ל-PAT?', 'overload'], ['cdp', 'איזו פקודה מראה שכנים של Cisco עם כתובת IP וגרסה?', 'show cdp neighbors detail'], ['acg', 'איך מחברים ACL 10 לממשק בכניסה?', 'ip access-group 10 in'], ['snoop', 'איך מסמנים פורט כמהימן ב-DHCP Snooping?', 'ip dhcp snooping trust']] },
  { id: 'fact', name: 'מספרים וברירות מחדל', c: [
    ['stp', 'מה ה-priority של STP כברירת מחדל?', '32768'], ['hello', 'מה ה-Hello וה-Dead של OSPF ברשת Ethernet?', 'Hello 10, Dead 40'], ['opri', 'מה ה-priority של OSPF כברירת מחדל, ומה אומר 0?', '1. עם 0 הנתב לעולם לא ייבחר ל-DR'], ['hsrp', 'מה ה-priority של HSRP כברירת מחדל?', '100'],
    ['hprempt', 'האם preempt פעיל ב-HSRP כברירת מחדל?', 'לא, צריך להפעיל אותו'], ['ps', 'מה מצב ה-violation של port-security כברירת מחדל?', 'shutdown (err-disabled)'], ['psmax', 'כמה כתובות MAC מותרות ב-port-security כברירת מחדל?', '1'], ['native', 'מה ה-native VLAN כברירת מחדל?', 'VLAN 1'],
    ['stdacl', 'אילו מספרים יש ל-ACL רגילה (standard)?', '1–99, 1300–1999'], ['extacl', 'אילו מספרים יש ל-ACL מורחבת (extended)?', '100–199, 2000–2699'], ['vlans', 'אילו מספרי VLAN הם הטווח הרגיל?', '1–1005'], ['macl', 'כמה ביטים יש בכתובת MAC?', '48'],
    ['v6', 'כמה ביטים יש בכתובת IPv6?', '128'], ['mtu', 'מה ה-MTU הרגיל ב-Ethernet?', '1500'], ['ch', 'אילו ערוצים ב-2.4GHz לא חופפים?', '1, 6, 11'], ['sev', 'מה שמות הרמות 0 ו-7 ב-Syslog?', '0 Emergency, 7 Debugging'], ['cost', 'איך מחשבים OSPF cost?', '100Mbps חלקי רוחב הפס של הממשק (מינימום 1)']] },
];
/* deck cards as {id, q, a}: template decks use the deck's question */
const cardsOf = D => D.c.map(x => D.q ? { id: D.id + ':' + x[0], q: D.q(x[0]), a: x[1] } : { id: D.id + ':' + x[0], q: x[1], a: x[2] });
const cardGet = () => { try { return JSON.parse(localStorage.getItem('netlab-cards')) || {} } catch (e) { return {} } };
const cardDay = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5) };
function cardMark(id, ok) {
  const o = cardGet(), box = ok ? Math.min(CARD_DAYS.length - 1, (o[id]?.[0] || 0) + 1) : 0;
  o[id] = [box, cardDay() + CARD_DAYS[box]];
  try { localStorage.setItem('netlab-cards', JSON.stringify(o)) } catch (e) {}
}
/* cards for a round: everything that is due, plus some new ones */
function cardRound(cards) {
  const o = cardGet(), t = cardDay();
  return shuffle(cards.filter(c => o[c.id] && o[c.id][1] <= t)).concat(shuffle(cards.filter(c => !o[c.id])).slice(0, CARD_NEW))
}
function cardHome(pane) {
  const o = cardGet(), t = cardDay(), all = CARD_DECKS.flatMap(cardsOf);
  const known = L => L.filter(c => o[c.id]?.[0] >= 3).length, due = L => L.filter(c => o[c.id] && o[c.id][1] <= t).length, fresh = L => L.filter(c => !o[c.id]).length;
  const row = (id, name, L) => `<button class="lx cdk" data-deck="${id}"><b><span>${lsTxt(name)}</span><i class="lv lmin">${known(L)}/${L.length}</i></b><span>${due(L) ? `${due(L)} לחזרה היום` : 'אין חזרות להיום'}${fresh(L) ? ` · ${fresh(L)} חדשות` : ''}</span></button>`;
  pane.innerHTML = `<p>כרטיסיות לדברים שצריך לזכור בעל פה. כרטיס שידעתם חוזר אחרי יום, 3 ימים, שבוע ועוד. כרטיס שטעיתם בו חוזר מיד.</p>
<div class="lprog"><div style="width:${Math.round(known(all) * 100 / all.length)}%"></div></div><p class="lprogt">יודעים היטב ${known(all)} מתוך ${all.length}</p>` + row('', 'כל הכרטיסיות', all) + CARD_DECKS.map(D => row(D.id, D.name, cardsOf(D))).join('');
  pane.querySelectorAll('[data-deck]').forEach(b => b.onclick = () => {
    const L = b.dataset.deck ? cardsOf(CARD_DECKS.find(D => D.id == b.dataset.deck)) : all, round = cardRound(L);
    /* nothing due: practise the deck anyway, without moving cards forward too early */
    cardShow(pane, { q: round.length ? round : shuffle(L).slice(0, 20), extra: !round.length, n: 0, ok: 0, seen: new Set() })
  })
}
function cardShow(pane, R) {
  const c = R.q[0];
  if (!c) {
    pane.innerHTML = `<div class="exres good"><b>✓</b><span>סיימתם את הסיבוב! ידעתם מיד ${R.ok} מתוך ${R.n} כרטיסיות.</span></div><div class="exnav"><button id="cdback" class="pri">לכל הכרטיסיות</button></div>`;
    pane.querySelector('#cdback').onclick = () => cardHome(pane);
    return
  }
  pane.innerHTML = `<div class="exbar"><button id="cdback">→ חזרה</button><span>נשארו ${R.q.length}</span></div>
<div class="cdf"><div class="cdq">${lsTxt(c.q)}</div><div class="cda" hidden>${lsTxt(c.a)}</div></div>
<div class="exnav cdn"><button id="cdshow" class="pri">הצגת התשובה</button><button id="cdno" hidden>לא ידעתי</button><button id="cdyes" class="pri" hidden>ידעתי ✓</button></div><p class="exnote">מקלדת: רווח = תשובה, 1 = לא ידעתי, 2 = ידעתי</p>`;
  const q = s => pane.querySelector(s);
  const open = () => { q('.cda').hidden = false; q('#cdshow').hidden = true; q('#cdno').hidden = q('#cdyes').hidden = false; q('#cdyes').focus() };
  const next = ok => {
    const first = !R.seen.has(c.id);
    if (first) { R.seen.add(c.id); R.n++; if (ok) R.ok++ }
    /* a card missed in this round only returns to box 1, it does not jump ahead */
    if (!ok || first && !R.extra) cardMark(c.id, ok);
    R.q.shift();
    if (!ok) R.q.splice(Math.min(3, R.q.length), 0, c);
    cardShow(pane, R)
  };
  q('#cdback').onclick = () => cardHome(pane);
  q('#cdshow').onclick = open;
  q('#cdno').onclick = () => next(false);
  q('#cdyes').onclick = () => next(true);
  q('#cdshow').focus();
  pane.onkeydown = e => {
    if (!pane.querySelector('.cdf')) return;
    const shown = !q('.cda').hidden;
    if (e.key == ' ' && !shown) { e.preventDefault(); open() }
    else if (shown && (e.key == '1' || e.key == '2')) { e.preventDefault(); next(e.key == '2') }
  }
}
learnTab('cards', 'כרטיסיות', cardHome);
