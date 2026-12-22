/* ===== more lessons and exercises =====
 * Lessons: interface errors, IPv6 (SLAAC / link-local / OSPFv3), SNMP + TFTP/FTP, AAA, wireless (theory only:
 * the simulator has no wireless), automation. Exercises: duplex mismatch, OSPFv3 + SLAAC, and a big summary lab.
 * Same formats as 51-lessons-data.js and 50-more-exercises.js. Lesson quiz questions also go into the practice exam. */
CATS.push('אלחוט ואוטומציה', 'סיכום');

LESSONS.push({
  id: 'errors', cat: 'יסודות', title: 'שגיאות בממשקים: speed, duplex ו-CRC', min: 5,
  sum: 'למה קישור לא עולה, למה הוא איטי, ומה אומרים המונים ב-show interfaces',
  parts: [
    '## Auto-negotiation',
    '- כששני הצדדים על auto (ברירת המחדל), הם מסכימים לבד על המהירות הגבוהה המשותפת ועל full duplex.',
    '- כשצד אחד מוגדר ביד (למשל `speed 100` ו-`duplex full`), ה-auto-negotiation שלו כבוי. הצד השני, שנשאר על auto, מזהה את המהירות לבד, אבל לא יודע מה ה-duplex, ולכן עובר ל-half duplex (במהירות 10/100).',
    '## שתי תקלות קלאסיות',
    [['תקלה', 'מה קורה', 'איך מזהים'],
     ['Speed mismatch: שני הצדדים קבועים במהירויות שונות', 'אין קישור בכלל', '`down/down` בשני הצדדים'],
     ['Duplex mismatch: צד אחד full והשני half', 'הקישור עולה, אבל איטי ומאבד חבילות', '`up/up`, ‏ping כמו `!!.!!`, שגיאות במונים']],
    '## המונים ב-show interfaces',
    [['מונה', 'מה זה אומר'],
     ['CRC', 'מסגרת הגיעה פגומה. ב-duplex mismatch זה בצד ה-full. גם כבל פגום או הפרעות חשמליות'],
     ['runts', 'מסגרת קצרה מ-64 בתים (בדרך כלל אחרי התנגשות)'],
     ['giants', 'מסגרת ארוכה מ-1518 בתים'],
     ['late collision', 'התנגשות אחרי 64 הבתים הראשונים. ב-duplex mismatch זה בצד ה-half'],
     ['input errors / output errors', 'סך כל השגיאות בכניסה / ביציאה']],
    '- CDP מזהה את הבעיה ומדפיס `%CDP-4-DUPLEX_MISMATCH` עם השם של המכשיר שבצד השני.',
    '## איך מתקנים',
    '- או ששני הצדדים על auto (`no speed`, `no duplex`), או ששניהם מוגדרים ביד לאותו ערך בדיוק.',
    '- אחרי התיקון: `clear counters`, מחכים קצת ובודקים שוב שהמונים לא עולים.'
  ],
  cmds: [['show interfaces g0/1', 'מהירות, duplex ומוני שגיאות של ממשק'], ['show interfaces status', 'בסוויץ\': כל הפורטים עם duplex ומהירות'], ['duplex full', 'קובע full duplex (ומכבה auto-negotiation)'], ['speed 100', 'קובע מהירות'], ['no duplex', 'מחזיר את ה-duplex ל-auto'], ['clear counters', 'מאפס את מוני השגיאות']],
  err: ['לקבוע `duplex full` רק בצד אחד ולהשאיר את השני על auto. הצד השני יעבור ל-half, וזה בדיוק duplex mismatch.', 'לבדוק מונים בלי `clear counters` לפני. אולי השגיאות ישנות.'],
  tip: 'שאלה נפוצה: late collisions = בצד ה-half duplex, ‏CRC ו-runts = בצד ה-full duplex.',
  quiz: [
    ['צד אחד מוגדר speed 100 ו-duplex full, והצד השני על auto. מה יקרה?', ['הצד השני יעבוד ב-100 ו-half duplex: duplex mismatch', 'שניהם יעבדו ב-100 ו-full duplex', 'הקישור לא יעלה'], 0, 'הצד שעל auto מזהה את המהירות, אבל לא את ה-duplex, ולכן עובר ל-half. התוצאה: mismatch.'],
    ['באיזה צד של duplex mismatch רואים late collisions?', ['בצד ה-half duplex', 'בצד ה-full duplex', 'בשני הצדדים באותה כמות'], 0, 'רק צד ב-half מזהה התנגשויות. הצד ב-full פשוט מקבל מסגרות פגומות (CRC, ‏runts).'],
    ['מה הסימן ל-speed mismatch?', ['הממשק down/down בשני הצדדים', 'הממשק up/up עם CRC', 'הפורט err-disabled'], 0, 'כשהמהירויות קבועות ושונות, אין קישור בכלל.']
  ],
  ex: ['duplex']
}, {
  id: 'ipv6b', cat: 'IPv6', title: 'IPv6: ‏SLAAC, ‏link-local ו-OSPFv3', min: 6,
  sum: 'סוגי כתובות, EUI-64, איך מחשב מקבל כתובת לבד ואיך OSPF עובד ב-IPv6',
  parts: [
    '## סוגי כתובות',
    [['סוג', 'טווח', 'למה'],
     ['Global unicast', '2000::/3', 'כתובת "רגילה" שמנותבת באינטרנט'],
     ['Link-local', 'FE80::/10', 'קיימת בכל ממשק IPv6, רק על הקישור עצמו. משמשת כשער וכשכנים ב-OSPFv3'],
     ['Unique local', 'FC00::/7', 'כמו כתובת פרטית ב-IPv4'],
     ['Multicast', 'FF00::/8', '`FF02::1` = כל המכשירים, `FF02::2` = כל הנתבים'],
     ['Loopback', '::1', 'המכשיר עצמו']],
    '## EUI-64',
    '- דרך לבנות לבד את 64 הביטים של ה-interface ID מכתובת ה-MAC: חוצים את ה-MAC לשניים, מכניסים `FFFE` באמצע והופכים את הביט השביעי.',
    '- דוגמה: ה-MAC `00A0.C900.0010` הופך ל-`2A0:C9FF:FE00:10`.',
    '- בנתב: `ipv6 address 2001:db8:1::/64 eui-64`.',
    '## SLAAC: מחשב שמקבל כתובת לבד',
    '- המחשב שולח Router Solicitation (RS), והנתב עונה ב-Router Advertisement (RA) עם ה-prefix. הנתב שולח RA רק אם מוגדר בו `ipv6 unicast-routing`.',
    '- המחשב בונה לבד את שאר הכתובת (EUI-64 או אקראי). השער שלו הוא כתובת ה-link-local של הנתב.',
    '- DHCPv6 stateless: הכתובת מ-SLAAC, ושאר המידע (כמו DNS) משרת DHCPv6. ‏DHCPv6 stateful: השרת נותן גם את הכתובת.',
    '## OSPFv3',
    '- מפעילים אותו על כל ממשק: `ipv6 ospf 1 area 0`. אין פקודות `network`.',
    '- גם ב-OSPFv3 ה-router-id הוא מספר של 32 ביט (כמו כתובת IPv4). בנתב בלי אף כתובת IPv4 חייבים להגדיר `router-id` ביד, אחרת אין שכנים.',
    '- השכנים מדברים בכתובות link-local, ולכן ב-`show ipv6 route` ה-next hop של OSPF הוא כתובת `FE80::`.',
    '## ניתוב סטטי',
    '- `ipv6 route ::/0 2001:db8:12::2` הוא default route.',
    '- next hop שהוא link-local דורש גם ממשק: `ipv6 route 2001:db8:3::/64 g0/1 FE80::2`.'
  ],
  cmds: [['ipv6 unicast-routing', 'הנתב מנתב IPv6 ושולח RA'], ['ipv6 address 2001:db8:1::/64 eui-64', 'כתובת עם interface ID מה-MAC'], ['ipv6 address fe80::1 link-local', 'קובע link-local ביד'], ['ipv6 router ospf 1', 'נכנסים להגדרות OSPFv3'], ['router-id 1.1.1.1', 'בתוך ipv6 router ospf: ה-router-id'], ['ipv6 ospf 1 area 0', 'על ממשק: מפעיל עליו OSPFv3'], ['show ipv6 interface brief', 'כתובות IPv6 לכל ממשק, כולל link-local'], ['show ipv6 route', 'טבלת הניתוב של IPv6'], ['show ipv6 ospf neighbor', 'השכנים ב-OSPFv3'], ['ipconfig /renew6', 'במחשב בסימולטור: מקבל כתובת ב-SLAAC']],
  err: ['לשכוח `ipv6 unicast-routing`. בלי זה הנתב לא מנתב IPv6 ולא שולח RA, אז SLAAC לא עובד.', 'OSPFv3 בנתב בלי IPv4 ובלי `router-id`: מופיעה ההודעה `%OSPFv3-4-NORTRID` ואין שכנים.', 'נתיב סטטי עם next hop של `FE80::` בלי לציין ממשק.'],
  tip: 'ב-show ipv6 route זה תקין שה-next hop של OSPF הוא כתובת link-local ולא כתובת global.',
  quiz: [
    ['מה המחשב משתמש בו כשער IPv6 כשהוא מקבל כתובת ב-SLAAC?', ['כתובת ה-link-local של הנתב', 'כתובת ה-global של הנתב', 'FF02::2'], 0, 'ה-RA נשלח מכתובת ה-link-local של הנתב, וזה השער של המחשב.'],
    ['איך מפעילים OSPFv3 על ממשק?', ['ipv6 ospf 1 area 0 בתוך הממשק', 'network 2001:db8::/64 area 0', 'router ospf 1 ואז ipv6 enable'], 0, 'ב-OSPFv3 אין network: מפעילים אותו ישירות על כל ממשק.'],
    ['למה ב-OSPFv3 צריך לפעמים router-id ידני?', ['כי בלי כתובת IPv4 אין ממה לבחור router-id', 'כי OSPFv3 לא תומך ב-loopback', 'כי ה-router-id הוא כתובת IPv6'], 0, 'ה-router-id הוא 32 ביט ונבחר מכתובות IPv4. בנתב IPv6 בלבד צריך להגדיר אותו ביד.']
  ],
  ex: ['ospfv3', 'ipv6']
}, {
  id: 'mgmt2', cat: 'שירותי IP', title: 'ניהול רשת: SNMP, ‏TFTP ו-FTP', min: 5,
  sum: 'איך מנטרים ציוד מרחוק, ואיך מגבים קונפיגורציה ומעדכנים IOS',
  parts: [
    'בסימולטור הפקודות של השיעור הזה לא מבוצעות, אבל הנושאים חשובים למבחן.',
    '## SNMP',
    '- יש Manager (מערכת הניטור, NMS) ו-Agent (תוכנה בנתב או בסוויץ\'). המידע מאורגן ב-MIB, וכל נתון מזוהה ב-OID.',
    '- ה-Manager שולח Get/Set ל-agent ב-UDP 161. ה-agent שולח Trap או Inform ל-manager ב-UDP 162 (על Inform מקבלים אישור, על Trap לא).',
    [['גרסה', 'אבטחה'],
     ['SNMPv1 / v2c', 'community string, נשלח כטקסט גלוי'],
     ['SNMPv3', 'שם משתמש, אימות והצפנה (authPriv)']],
    '## TFTP ו-FTP',
    [['', 'TFTP', 'FTP'],
     ['פרוטוקול', 'UDP 69', 'TCP 20 (נתונים), 21 (פקודות)'],
     ['שם משתמש וסיסמה', 'אין', 'יש'],
     ['שימוש נפוץ', 'גיבוי קונפיגורציה, העתקת IOS ברשת פנימית', 'העברת קבצים עם אימות']],
    '## גיבוי ועדכון IOS',
    '- `copy running-config tftp:` מגבה את הקונפיגורציה לשרת TFTP.',
    '- `copy tftp: flash:` מעתיק קובץ IOS חדש לזיכרון ה-flash. אחרי זה `boot system flash:<file>` ו-`reload`.',
    '- `show flash:` מראה מה יש ב-flash וכמה מקום נשאר.'
  ],
  cmds: [['snmp-server community NetLab ro', 'SNMPv2c לקריאה בלבד'], ['snmp-server host 192.168.1.100 version 2c NetLab', 'לאן לשלוח traps'], ['copy running-config tftp:', 'גיבוי הקונפיגורציה לשרת TFTP'], ['copy tftp: flash:', 'העתקת IOS חדש מהשרת'], ['show flash:', 'מה יש בזיכרון ה-flash']],
  err: ['לחשוב ש-SNMPv2c מאובטח. ה-community נשלח כטקסט גלוי, רק SNMPv3 מצפין.', 'להתבלבל בין 161 (בקשות ל-agent) ל-162 (traps למנהל).'],
  tip: 'לזכור פורטים: SNMP ‏UDP 161/162, ‏TFTP ‏UDP 69, ‏FTP ‏TCP 20/21, ‏Syslog ‏UDP 514, ‏SSH ‏TCP 22, ‏Telnet ‏TCP 23.',
  quiz: [
    ['איזו גרסת SNMP מצפינה את המידע?', ['SNMPv3', 'SNMPv2c', 'SNMPv1'], 0, 'רק SNMPv3 תומך באימות ובהצפנה. v1 ו-v2c משתמשים ב-community string גלוי.'],
    ['מה ההבדל בין Trap ל-Inform?', ['על Inform המנהל שולח אישור, על Trap לא', 'Trap מוצפן ו-Inform לא', 'Inform נשלח מהמנהל ל-agent'], 0, 'שניהם נשלחים מה-agent למנהל ב-UDP 162. ‏Inform אמין יותר כי יש אישור.'],
    ['באיזה פרוטוקול TFTP עובד?', ['UDP 69', 'TCP 21', 'TCP 69'], 0, 'TFTP פשוט: ‏UDP 69 ובלי אימות.']
  ]
}, {
  id: 'aaa', cat: 'אבטחה', title: 'AAA: ‏RADIUS ו-TACACS+', min: 5,
  sum: 'מי נכנס, מה מותר לו, ומה הוא עשה. ושרת אחד שמנהל את כל המשתמשים',
  parts: [
    'בסימולטור הפקודות של השיעור הזה לא מבוצעות, אבל הנושא חשוב למבחן.',
    '## שלושת ה-A',
    [['A', 'שאלה', 'דוגמה'],
     ['Authentication', 'מי אתה?', 'שם משתמש וסיסמה'],
     ['Authorization', 'מה מותר לך?', 'רק פקודות show'],
     ['Accounting', 'מה עשית?', 'יומן של כל הפקודות והחיבורים']],
    '- במקום משתמש בכל נתב, שרת AAA אחד מחזיק את כל המשתמשים. מגדירים גם משתמש מקומי כגיבוי, למקרה שהשרת לא זמין.',
    '## RADIUS מול TACACS+',
    [['', 'RADIUS', 'TACACS+'],
     ['פותח על ידי', 'תקן פתוח', 'Cisco'],
     ['פרוטוקול', 'UDP 1812/1813', 'TCP 49'],
     ['הצפנה', 'רק הסיסמה', 'כל החבילה'],
     ['A-ים', 'Authentication ו-Authorization יחד', 'שלושתם בנפרד'],
     ['שימוש נפוץ', 'גישה לרשת (802.1X, ‏Wi-Fi)', 'ניהול ציוד (מי מתחבר לנתבים)']],
    '## 802.1X',
    '- אימות לפני שמכשיר מקבל גישה לרשת. שלושה תפקידים: Supplicant (המחשב), Authenticator (הסוויץ\' או ה-AP), ו-Authentication Server (שרת RADIUS).'
  ],
  cmds: [['aaa new-model', 'מפעיל AAA בנתב'], ['username admin secret Cisco123', 'משתמש מקומי לגיבוי'], ['aaa authentication login default group tacacs+ local', 'קודם שרת TACACS+, ואם הוא לא זמין, משתמש מקומי'], ['tacacs server TS1', 'מגדיר שרת TACACS+ (ואז address ipv4 ו-key)']],
  err: ['להגדיר AAA בלי `local` כגיבוי. אם השרת נופל, אי אפשר להתחבר לנתב.', 'לחשוב ש-RADIUS מצפין את כל החבילה. הוא מצפין רק את הסיסמה.'],
  tip: 'שאלה נפוצה: TACACS+ = ‏TCP 49 ומצפין הכל, ‏RADIUS = ‏UDP ומצפין רק סיסמה. ב-802.1X: supplicant, ‏authenticator, ‏authentication server.',
  quiz: [
    ['מה Authorization קובע?', ['מה מותר למשתמש לעשות', 'מי המשתמש', 'מה המשתמש עשה'], 0, 'Authentication = מי אתה, ‏Authorization = מה מותר לך, ‏Accounting = מה עשית.'],
    ['איזה פרוטוקול מצפין את כל החבילה?', ['TACACS+', 'RADIUS', 'שניהם'], 0, 'TACACS+ מצפין את כל גוף החבילה. ‏RADIUS מצפין רק את הסיסמה.'],
    ['ב-802.1X, מה התפקיד של הסוויץ\'?', ['Authenticator', 'Supplicant', 'Authentication Server'], 0, 'הסוויץ\' מעביר את הבקשה בין המחשב (supplicant) לשרת ה-RADIUS (authentication server).']
  ]
}, {
  id: 'wireless', cat: 'אלחוט ואוטומציה', title: 'אלחוט: תקנים, ערוצים, WLC ואבטחה', min: 6,
  sum: 'תיאוריה בלבד: איך Wi-Fi עובד, איך מנהלים הרבה APs ואיך מאבטחים',
  parts: [
    'בסימולטור אין אלחוט, אבל הנושא הוא חלק מהמבחן, אז הנה העיקר.',
    '## תקנים',
    [['תקן', 'שם', 'תדר'],
     ['802.11b / g', '', '2.4GHz'],
     ['802.11n', 'Wi-Fi 4', '2.4 / 5GHz'],
     ['802.11ac', 'Wi-Fi 5', '5GHz'],
     ['802.11ax', 'Wi-Fi 6 / 6E', '2.4 / 5 / 6GHz']],
    '## ערוצים',
    '- ב-2.4GHz יש רק שלושה ערוצים שלא חופפים: 1, 6 ו-11. ב-5GHz יש הרבה יותר ערוצים שלא חופפים.',
    '- APs שכנים שמים על ערוצים שלא חופפים, כדי שלא יפריעו זה לזה.',
    '## מושגים',
    '- SSID: שם הרשת. ‏BSS: ‏AP אחד והמכשירים שלו. ‏BSSID: ה-MAC של הרדיו ב-AP. ‏ESS: כמה APs עם אותו SSID, כך שאפשר לעבור ביניהם (roaming).',
    '## סוגי APs',
    '- Autonomous: כל AP מנוהל לבד.',
    '- Lightweight: כל ה-APs מנוהלים מ-WLC אחד דרך מנהרות CAPWAP (‏UDP 5246 לניהול, 5247 לנתונים). ה-AP מחובר לפורט access בסוויץ\' ומקבל חשמל ב-PoE.',
    '- Cloud-based: ניהול מהענן (למשל Meraki).',
    '## אבטחה',
    [['', 'הצפנה', 'הערה'],
     ['WEP', 'RC4', 'שבור, אסור להשתמש'],
     ['WPA', 'TKIP', 'ישן'],
     ['WPA2', 'AES (CCMP)', 'נפוץ מאוד'],
     ['WPA3', 'AES (GCMP), ‏SAE', 'החדש והמומלץ']],
    '- Personal = סיסמה משותפת (PSK). ‏Enterprise = כל משתמש עם שם וסיסמה משלו, דרך 802.1X ושרת RADIUS.'
  ],
  err: ['לחשוב שב-2.4GHz יש הרבה ערוצים שלא חופפים. יש רק 1, 6 ו-11.', 'לחשוב ש-WPA2-Personal משתמש ב-RADIUS. ‏Personal = סיסמה משותפת, ‏Enterprise = ‏RADIUS.'],
  tip: 'לזכור: CAPWAP = ‏UDP 5246 (control) ו-5247 (data), ו-WPA3 משתמש ב-SAE במקום PSK.',
  quiz: [
    ['אילו ערוצים ב-2.4GHz לא חופפים?', ['1, 6, 11', '1, 2, 3', '1, 7, 13'], 0, 'כל ערוץ ב-2.4GHz רחב 22MHz, ולכן רק 1, 6 ו-11 מספיק רחוקים זה מזה.'],
    ['איך Lightweight AP מקבל את ההגדרות שלו?', ['מה-WLC דרך CAPWAP', 'מהגדרה ידנית בכל AP', 'משרת DHCP בלבד'], 0, 'ה-WLC מנהל את כל ה-APs ממקום אחד דרך מנהרות CAPWAP.'],
    ['מה ההבדל בין WPA2-Personal ל-WPA2-Enterprise?', ['Personal = סיסמה משותפת, Enterprise = משתמש לכל אחד דרך 802.1X/RADIUS', 'Enterprise לא מוצפן', 'Personal עובד רק ב-5GHz'], 0, 'ב-Enterprise כל משתמש מזדהה לבד מול שרת RADIUS.']
  ]
}, {
  id: 'automation', cat: 'אלחוט ואוטומציה', title: 'אוטומציה: SDN, ‏REST API, ‏JSON ו-Ansible', min: 6,
  sum: 'איך מנהלים רשת גדולה עם תוכנה במקום להקליד פקודות בכל מכשיר',
  parts: [
    '## למה אוטומציה',
    '- פחות טעויות של הקלדה, אותן הגדרות בדיוק בכל המכשירים, ושינוי ב-100 מכשירים בבת אחת.',
    '## שלושת ה-planes',
    [['Plane', 'מה הוא עושה', 'דוגמאות'],
     ['Data plane', 'מעביר את התעבורה עצמה', 'העברת מסגרות וחבילות, NAT, ‏ACL'],
     ['Control plane', 'מחליט לאן להעביר', 'OSPF, ‏STP, ‏ARP'],
     ['Management plane', 'ניהול המכשיר', 'SSH, ‏SNMP, ‏Syslog']],
    '## SDN',
    '- Controller מרכזי מחזיק את ה-control plane, והמכשירים בעיקר מעבירים תעבורה.',
    '- Southbound API: מה-controller למכשירים (OpenFlow, ‏NETCONF, ‏RESTCONF). ‏Northbound API: מה-controller לאפליקציות (בדרך כלל REST).',
    '- Cisco Catalyst Center (לשעבר DNA Center) הוא controller כזה, עם רשת שמנוהלת לפי "כוונה" (intent-based).',
    '## REST API',
    [['פעולה (CRUD)', 'HTTP', 'קוד תשובה לדוגמה'],
     ['Create', 'POST', '201 Created'],
     ['Read', 'GET', '200 OK'],
     ['Update', 'PUT / PATCH', '200 OK'],
     ['Delete', 'DELETE', '204 No Content']],
    '- REST הוא stateless: כל בקשה עומדת בפני עצמה. עוד קודים: `401 Unauthorized`, `404 Not Found`.',
    '## JSON',
    '- פורמט נתונים של מפתח וערך: `{"hostname": "R1", "interfaces": ["g0/0", "g0/1"]}`. סוגריים מסולסלים = אובייקט, מרובעים = רשימה, ומחרוזות במירכאות כפולות.',
    '- פורמטים נוספים: XML ו-YAML.',
    '## כלי ניהול תצורה',
    [['כלי', 'Agent במכשיר?', 'שיטה', 'קבצים'],
     ['Ansible', 'לא (SSH)', 'Push', 'Playbooks ב-YAML'],
     ['Puppet', 'כן', 'Pull', 'Manifests'],
     ['Chef', 'כן', 'Pull', 'Recipes / Cookbooks']]
  ],
  err: ['להתבלבל בין Northbound (לאפליקציות) ל-Southbound (למכשירים).', 'לחשוב ש-Ansible צריך agent. הוא עובד דרך SSH, בלי agent.'],
  tip: 'שאלה נפוצה: איזה כלי agentless? Ansible. ואיזו פעולת HTTP יוצרת משאב? POST.',
  quiz: [
    ['איזה API מחבר בין ה-SDN controller לנתבים ולסוויצ\'ים?', ['Southbound', 'Northbound', 'Eastbound'], 0, 'Southbound = כלפי מטה, למכשירים. ‏Northbound = כלפי מעלה, לאפליקציות.'],
    ['איזו פעולת HTTP קוראת מידע ב-REST?', ['GET', 'POST', 'DELETE'], 0, 'GET = קריאה. ‏POST = יצירה, ‏PUT/PATCH = עדכון, ‏DELETE = מחיקה.'],
    ['איזה כלי עובד בלי agent במכשירים?', ['Ansible', 'Puppet', 'Chef'], 0, 'Ansible מתחבר ב-SSH ודוחף (push) את ההגדרות. ‏Puppet ו-Chef צריכים agent.']
  ]
});

/* ---------- exercises ---------- */
EXS.push({
  id: 'duplex', cat: 'יסודות', lvl: 'בינוני', title: 'תיקון duplex mismatch',
  intro: 'PC1 ו-PC2 מתקשרים, אבל הרשת איטית וחלק מה-ping נכשל. מצאו את הבעיה בקישור בין הסוויצ\'ים ותקנו אותה.',
  about: 'כשצד אחד מוגדר duplex full והשני נשאר על auto, הצד שעל auto עובר ל-half duplex. הקישור עולה, אבל יש התנגשויות ושגיאות. בודקים עם show interfaces בשני הצדדים.',
  build() {
    const p1 = lnew('pc', 'PC1', 140, 380), s1 = lnew('sw', 'SW1', 360, 380), s2 = lnew('sw', 'SW2', 600, 380), p2 = lnew('pc', 'PC2', 820, 380);
    connect(p1, s1); connect(s1, s2); connect(p2, s2);
    hostSet(p1, '192.168.1.10', '255.255.255.0', '192.168.1.254'); hostSet(p2, '192.168.1.11', '255.255.255.0', '192.168.1.254');
    cfgRun(s1, 'en;conf t;int f0/2;duplex full;end')
  },
  steps: [
    ['אין duplex mismatch בקישור בין SW1 ל-SW2', () => !sameLink('SW1', 'SW2').some(dupBadL), 'show interfaces f0/2 ב-SW1 ו-show interfaces f0/1 ב-SW2: מה ה-duplex בכל צד?'],
    ['PC1 עושה ping ל-PC2 בלי לאבד חבילות', () => pingOk('PC1', 'PC2') && !dupLossy(byName('PC1'), ipOf('PC2')), 'או ששני הצדדים על auto (no duplex), או ששניהם duplex full'],
  ],
  sol: { 'SW2 (או: ב-SW1 על f0/2 no duplex)': ['enable', 'configure terminal', 'interface f0/1', 'duplex full', 'end'] }
}, {
  id: 'ospfv3', cat: 'IPv6', lvl: 'מתקדם', title: 'OSPFv3 ו-SLAAC',
  intro: 'לנתבים יש כתובות IPv6, אבל אין בהם IPv4 בכלל. מפעילים ניתוב IPv6 ו-OSPFv3, והמחשבים מקבלים כתובת לבד ב-SLAAC.',
  about: 'OSPFv3 מופעל על כל ממשק (ipv6 ospf 1 area 0). ה-router-id הוא מספר של 32 ביט, ובנתב בלי IPv4 חייבים להגדיר אותו ביד. ב-SLAAC המחשב לוקח את ה-prefix מהנתב ובונה לבד את הכתובת.',
  build() {
    const t = topoTwo();
    cfgRun(t.r1, 'en;conf t;int g0/0;ipv6 address 2001:db8:1::1/64;no shut;int g0/1;ipv6 address 2001:db8:12::1/64;no shut;end');
    cfgRun(t.r2, 'en;conf t;int g0/0;ipv6 address 2001:db8:12::2/64;no shut;int g0/1;ipv6 address 2001:db8:2::1/64;no shut;end');
    [t.p1, t.p2].forEach(p => { const f = iface(p, 0); f.ip = ''; f.mask = ''; p.gw = '' })
  },
  steps: [
    ['ipv6 unicast-routing בשני הנתבים', () => ['R1', 'R2'].every(n => byName(n).uni), 'ipv6 unicast-routing'],
    ['OSPFv3 עם router-id: ‏R1 = 1.1.1.1, ‏R2 = 2.2.2.2', () => byName('R1').o3rid == '1.1.1.1' && byName('R2').o3rid == '2.2.2.2', 'ipv6 router ospf 1 ← router-id 1.1.1.1'],
    ['כל הממשקים של הנתבים ב-OSPFv3 area 0', () => ['R1', 'R2'].every(n => [0, 1].every(p => byName(n).v6?.[p]?.area == '0')), 'בכל ממשק: ipv6 ospf 1 area 0'],
    ['R1 ו-R2 שכנים', () => nbr6(byName('R1')).length > 0, 'show ipv6 ospf neighbor: צריך לראות את השכן במצב FULL'],
    ['PC1 ו-PC2 קיבלו כתובת IPv6 ב-SLAAC', () => /^2001:db8:1:/i.test(byName('PC1').ip6 || '') && /^2001:db8:2:/i.test(byName('PC2').ip6 || ''), 'בשורת הפקודה של כל מחשב: ipconfig /renew6'],
    ['PC1 מצליח לעשות ping ל-PC2 ב-IPv6', () => !!byName('PC2').ip6 && ping6(byName('PC1'), byName('PC2').ip6), 'show ipv6 route ב-R1: צריך לראות שורת O לרשת 2001:DB8:2::/64'],
  ],
  sol: {
    R1: ['enable', 'configure terminal', 'ipv6 unicast-routing', 'ipv6 router ospf 1', 'router-id 1.1.1.1', 'exit', 'interface g0/0', 'ipv6 ospf 1 area 0', 'interface g0/1', 'ipv6 ospf 1 area 0', 'end'],
    R2: ['enable', 'configure terminal', 'ipv6 unicast-routing', 'ipv6 router ospf 1', 'router-id 2.2.2.2', 'exit', 'interface g0/0', 'ipv6 ospf 1 area 0', 'interface g0/1', 'ipv6 ospf 1 area 0', 'end'],
    PC1: ['ipconfig /renew6'], PC2: ['ipconfig /renew6']
  }
}, {
  id: 'capstone', cat: 'סיכום', lvl: 'מתקדם', title: 'מעבדת סיכום: רשת שלמה',
  intro: 'רשת קטנה של חברה: שני VLANים, ניתוב ביניהם, DHCP, ‏OSPF בין שני נתבים ויציאה לאינטרנט עם NAT. בונים הכל מההתחלה.',
  about: 'כאן מחברים את כל מה שלמדתם: VLAN ו-trunk, ‏router-on-a-stick, ‏DHCP, ‏OSPF עם default route, ו-PAT. ‏R2 הוא נתב הקצה שמחובר ל-ISP. אם נתקעים, כל שלב מופיע גם בתרגיל קטן משלו.',
  build() {
    const p1 = lnew('pc', 'PC1', 110, 300), p2 = lnew('pc', 'PC2', 110, 470), s = lnew('sw', 'SW1', 300, 385), r1 = lnew('rt', 'R1', 490, 385), r2 = lnew('rt', 'R2', 680, 385);
    connect(p1, s); connect(p2, s); connect(s, r1); connect(r1, r2);
    ispRouter(870, 385, false); connect(r2, byName('ISP'));
    cfgRun(r1, 'en;conf t;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;end');
    cfgRun(r2, 'en;conf t;int g0/0;ip address 10.0.0.2 255.255.255.252;no shut;int g0/1;ip address 203.0.113.1 255.255.255.248;no shut;end');
    [p1, p2].forEach(p => { p.dhcpOn = true; const f = iface(p, 0); f.ip = ''; f.mask = ''; p.gw = '' })
  },
  steps: [
    ['SW1: ‏PC1 ב-VLAN 10 ו-PC2 ב-VLAN 20', () => swp('SW1', 0).vlan == 10 && swp('SW1', 1).vlan == 20, 'vlan 10 ← vlan 20, ואז interface f0/1 ← switchport access vlan 10 (ו-f0/2 ל-VLAN 20)'],
    ['SW1: הפורט f0/3 לנתב במצב trunk', () => swp('SW1', 2).mode == 'trunk', 'interface f0/3 ← switchport mode trunk'],
    ['R1: תתי-ממשקים g0/0.10 (192.168.10.254) ו-g0/0.20 (192.168.20.254)', () => ['10', '20'].every(v => (byName('R1').sub || []).some(x => x.v == +v && x.ip == '192.168.' + v + '.254')), 'interface g0/0 ← no shutdown, ואז interface g0/0.10 ← encapsulation dot1Q 10 ← ip address 192.168.10.254 255.255.255.0'],
    ['R1: ‏DHCP לשני ה-VLANים, עם שער .254', () => ['10', '20'].every(v => (byName('R1').pools || []).some(p => p.net == '192.168.' + v + '.0' && p.gw == '192.168.' + v + '.254')), 'ip dhcp pool V10 ← network 192.168.10.0 255.255.255.0 ← default-router 192.168.10.254 (וכך גם ל-VLAN 20)'],
    ['PC1 ו-PC2 קיבלו כתובת ב-DHCP', () => [['PC1', '10'], ['PC2', '20']].every(([n, v]) => { const d = byName(n); if (!(d.if[0]?.ip || '').startsWith('192.168.' + v + '.')) dhcpRetry(d); return (d.if[0]?.ip || '').startsWith('192.168.' + v + '.') }), 'בשורת הפקודה של כל מחשב: ipconfig /renew'],
    ['R1 לומד default route מ-R2 דרך OSPF', () => ribOf(byName('R1')).some(e => e.net == '0.0.0.0' && /^O/.test(e.proto)), 'ב-R2: ip route 0.0.0.0 0.0.0.0 203.0.113.2, ואז router ospf 1 ← default-information originate. ‏OSPF בשני הנתבים עם כל הרשתות'],
    ['R2: ‏NAT overload על הכתובת של g0/1', () => /ip nat inside source list \S+ interface (g0\/1|GigabitEthernet0\/1) overload/.test(cfgOf('R2')), 'g0/0 ← ip nat inside, ‏g0/1 ← ip nat outside, ‏access-list 1 permit 192.168.0.0 0.0.255.255, ואז ip nat inside source list 1 interface g0/1 overload'],
    ['PC1 מצליח לעשות ping ל-PC2 ול-8.8.8.8', () => pingOk('PC1', 'PC2') && pingOk('PC1', '8.8.8.8'), 'show ip route ב-R1 וב-R2, ו-show ip nat translations ב-R2 אחרי ה-ping'],
  ],
  sol: {
    SW1: ['enable', 'configure terminal', 'vlan 10', 'vlan 20', 'exit', 'interface f0/1', 'switchport mode access', 'switchport access vlan 10', 'interface f0/2', 'switchport mode access', 'switchport access vlan 20', 'interface f0/3', 'switchport mode trunk', 'end'],
    R1: ['enable', 'configure terminal', 'interface g0/0', 'no shutdown', 'interface g0/0.10', 'encapsulation dot1Q 10', 'ip address 192.168.10.254 255.255.255.0', 'interface g0/0.20', 'encapsulation dot1Q 20', 'ip address 192.168.20.254 255.255.255.0', 'exit',
      'ip dhcp excluded-address 192.168.10.250 192.168.10.254', 'ip dhcp excluded-address 192.168.20.250 192.168.20.254',
      'ip dhcp pool V10', 'network 192.168.10.0 255.255.255.0', 'default-router 192.168.10.254', 'dns-server 8.8.8.8', 'exit',
      'ip dhcp pool V20', 'network 192.168.20.0 255.255.255.0', 'default-router 192.168.20.254', 'dns-server 8.8.8.8', 'exit',
      'router ospf 1', 'network 192.168.10.0 0.0.0.255 area 0', 'network 192.168.20.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'end'],
    R2: ['enable', 'configure terminal', 'ip route 0.0.0.0 0.0.0.0 203.0.113.2', 'router ospf 1', 'network 10.0.0.0 0.0.0.3 area 0', 'default-information originate', 'exit',
      'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'access-list 1 permit 192.168.0.0 0.0.255.255', 'ip nat inside source list 1 interface g0/1 overload', 'end'],
    PC1: ['ipconfig /renew'], PC2: ['ipconfig /renew']
  }
});
