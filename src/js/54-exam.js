/* ===== practice exam + exercise score =====
 * "מבחן" tab in the learning window: exam-style questions with a timer, one at a time, a review list,
 * a score at the end with a breakdown by topic and an explanation for every wrong answer.
 * The bank = EXAMQ (below) + every lesson quiz question (LESSONS, 51/57). A question: [text, options, right, why, topic];
 * right is an index, or an array of indexes for "choose 2". History: netlab-exam (last 10).
 * Exercises: the task card shows a percent score after "בדוק", the best score is kept in netlab-score. */
const EXAMQ = [
  ['באיזו שכבה במודל OSI נתב מקבל החלטות העברה?', ['Layer 3 (Network)', 'Layer 2 (Data Link)', 'Layer 4 (Transport)', 'Layer 1 (Physical)'], 0, 'נתב מחליט לפי כתובת IP, וזו שכבה 3 (Network). סוויץ\' רגיל עובד בשכבה 2 לפי MAC.', 'יסודות'],
  ['לפי מה סוויץ\' מחליט לאיזה פורט לשלוח מסגרת?', ['כתובת ה-MAC של היעד', 'כתובת ה-IP של היעד', 'מספר הפורט של TCP', 'כתובת ה-MAC של המקור'], 0, 'הסוויץ\' מחפש את ה-MAC של היעד בטבלת ה-MAC שלו. את ה-MAC של המקור הוא רק לומד (מוסיף לטבלה).', 'יסודות'],
  ['מה כתובת ה-broadcast של הרשת 192.168.10.64/26?', ['192.168.10.127', '192.168.10.128', '192.168.10.95', '192.168.10.255'], 0, '/26 = קפיצות של 64. הרשת 192.168.10.64 מגיעה עד 127, אז ה-broadcast הוא 192.168.10.127.', 'יסודות'],
  ['כמה כתובות שמישות למחשבים יש ברשת /27?', ['30', '32', '14', '62'], 0, '/27 משאיר 5 ביטים למחשבים: 2⁵ = 32, פחות כתובת הרשת וה-broadcast = 30.', 'יסודות'],
  ['איזו מהכתובות היא כתובת פרטית (RFC 1918)?', ['172.20.5.1', '172.32.1.1', '11.0.0.1', '192.169.1.1'], 0, 'הטווחים הפרטיים: 10.0.0.0/8, 172.16.0.0 עד 172.31.255.255 ו-192.168.0.0/16. ‏172.32 כבר מחוץ לטווח.', 'יסודות'],
  ['איזה פרוטוקול מבטיח הגעה ומתחיל חיבור עם three-way handshake?', ['TCP', 'UDP', 'ICMP', 'ARP'], 0, 'TCP הוא connection-oriented: ‏SYN, ‏SYN-ACK, ‏ACK, ומספרי רצף לכל מקטע. UDP שולח בלי חיבור ובלי אישורים.', 'יסודות'],
  ['מה תפקיד ARP?', ['למצוא כתובת MAC לפי כתובת IP ידועה', 'למצוא כתובת IP לפי שם', 'לחלק כתובות IP אוטומטית', 'לזהות לולאות בין סוויצ\'ים'], 0, 'ARP שואל ב-broadcast "למי יש את ה-IP הזה?" והבעלים עונה עם ה-MAC שלו. שם → IP זה DNS, וחלוקת כתובות זה DHCP.', 'יסודות'],
  ['מה הסימן הנפוץ ל-duplex mismatch בין שני צדדים של כבל?', ['הקישור up/up, אבל יש איבוד חבילות, ‏late collisions בצד ה-half ו-CRC בצד ה-full', 'הקישור down/down בשני הצדדים', 'הפורט עובר ל-err-disabled', 'המחשב מקבל כתובת 169.254.x.x'], 0, 'ב-duplex mismatch הקישור עולה, אבל התעבורה סובלת. צד אחד ב-half (כי הוא על auto מול צד קבוע) והשני ב-full.', 'יסודות'],
  ['שני צדדים של כבל הוגדרו speed 100 ו-speed 1000. מה יקרה?', ['הקישור לא יעלה (down/down)', 'הקישור יעלה במהירות 100', 'הקישור יעלה, עם CRC errors', 'הקישור יעבור ל-half duplex'], 0, 'כשהמהירות קבועה ושונה בשני הצדדים, אין קישור בכלל. אם צד אחד על auto, הוא מזהה את המהירות של הצד השני.', 'יסודות'],
  ['מה ה-VLAN שאליו שייכים כל הפורטים בסוויץ\' Cisco חדש?', ['VLAN 1', 'VLAN 0', 'VLAN 10', 'VLAN 1002'], 0, 'כל הפורטים מתחילים ב-VLAN 1, שהוא גם ה-native VLAN כברירת מחדל. מומלץ לא להשתמש בו למשתמשים.', 'סוויצ\'ים ו-VLAN'],
  ['איזה פרוטוקול מונע לולאות בשכבה 2?', ['STP', 'VTP', 'DTP', 'CDP'], 0, 'STP חוסם פורטים כדי שתהיה דרך אחת בלבד בין כל שני סוויצ\'ים. VTP מפיץ VLANים, ‏DTP מנהל trunk, ו-CDP מגלה שכנים.', 'סוויצ\'ים ו-VLAN'],
  ['איך נבחר ה-Root Bridge ב-STP?', ['ה-Bridge ID הנמוך ביותר (priority ואז MAC)', 'ה-MAC הגבוה ביותר', 'ה-priority הגבוה ביותר', 'הסוויץ\' עם הכי הרבה פורטים'], 0, 'נמוך מנצח: קודם priority (ברירת מחדל 32768 + מספר ה-VLAN), ואם יש שוויון, ה-MAC הנמוך.', 'סוויצ\'ים ו-VLAN'],
  ['על איזה פורט נכון להפעיל PortFast?', ['פורט access שמחובר למחשב או לשרת', 'trunk בין שני סוויצ\'ים', 'כל פורט שמחובר לנתב או לסוויץ\'', 'כל הפורטים בסוויץ\''], 0, 'PortFast מדלג על שלבי ההמתנה של STP, אז שמים אותו רק בפורט של מכשיר קצה. בפורט לסוויץ\' זה עלול ליצור לולאה.', 'סוויצ\'ים ו-VLAN'],
  ['אילו שני צירופים של מצבי DTP יוצרים trunk? (בחרו 2)', ['dynamic desirable מול dynamic auto', 'trunk מול dynamic auto', 'dynamic auto מול dynamic auto', 'access מול trunk'], [0, 1], 'צריך שלפחות צד אחד ייזום (desirable או trunk). ‏auto מול auto מחכים זה לזה ונשארים access.', 'סוויצ\'ים ו-VLAN'],
  ['איזה צירוף של מצבי LACP יוצר EtherChannel?', ['active מול passive', 'passive מול passive', 'on מול active', 'auto מול auto'], 0, 'ב-LACP לפחות צד אחד חייב להיות active. ‏passive מול passive לא יוצר כלום, ו-on לא מדבר LACP בכלל. ‏auto הוא מצב של PAgP.', 'סוויצ\'ים ו-VLAN'],
  ['איך נשלחות מסגרות של ה-native VLAN על trunk של 802.1Q?', ['בלי תג (untagged)', 'עם תג של VLAN 1', 'הן נזרקות', 'עם תג של ה-VLAN הגבוה ביותר'], 0, 'ה-native VLAN הוא היחיד שעובר בלי תג. לכן הוא חייב להיות זהה בשני צדי ה-trunk.', 'סוויצ\'ים ו-VLAN'],
  ['מה מצב ה-violation שבו port-security עובד כברירת מחדל?', ['shutdown', 'restrict', 'protect', 'בלי פעולה'], 0, 'ברירת המחדל היא shutdown: הפורט עובר ל-err-disabled. ‏restrict זורק ושולח הודעה, ו-protect רק זורק בשקט.', 'אבטחה'],
  ['מה ה-Administrative Distance של OSPF?', ['110', '90', '120', '1'], 0, 'connected = 0, ‏static = 1, ‏EIGRP = 90, ‏OSPF = 110, ‏RIP = 120. נמוך יותר = אמין יותר.', 'ניתוב'],
  ['לנתב יש נתיב OSPF ל-10.1.1.0/24 ונתיב static ל-10.1.0.0/16. לאן תלך חבילה ל-10.1.1.5?', ['לפי נתיב ה-OSPF, כי /24 ארוך יותר', 'לפי ה-static, כי ה-AD שלו נמוך יותר', 'לשניהם לסירוגין', 'החבילה תיזרק'], 0, 'קודם בוחרים את ההתאמה הארוכה ביותר (longest prefix match). ה-AD קובע רק בין נתיבים לאותה רשת בדיוק.', 'ניתוב'],
  ['מה המשמעות של ip route 0.0.0.0 0.0.0.0 10.0.0.2 130 כשיש גם נתיב OSPF ל-0.0.0.0/0?', ['זה נתיב גיבוי (floating) שנכנס רק כשנתיב ה-OSPF נעלם', 'הוא תמיד מנצח, כי static עדיף', 'שני הנתיבים יעבדו יחד', 'הפקודה לא חוקית'], 0, 'AD של 130 גבוה מ-110 של OSPF, אז הנתיב הזה מחכה בצד ונכנס רק כשה-OSPF נופל. זה floating static route.', 'ניתוב'],
  ['איזו פקודה יוצרת default route?', ['ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'ip route 255.255.255.255 0.0.0.0 203.0.113.1', 'ip default-gateway 203.0.113.1', 'ip route 0.0.0.0 255.255.255.255 203.0.113.1'], 0, 'default route = רשת 0.0.0.0 עם מסכה 0.0.0.0 (מתאים לכל כתובת). ‏ip default-gateway משמש סוויץ\' L2, לא נתב.', 'ניתוב'],
  ['מה חייב להיות זהה בין שני נתבים כדי שיהיו שכני OSPF? (בחרו 2)', ['מספר ה-area', 'ה-hello וה-dead timers', 'ה-router-id', 'מספר התהליך (process ID)'], [0, 1], 'area, ‏timers, רשת ומסכה ואימות חייבים להתאים. ה-process ID מקומי בלבד, וה-router-id חייב להיות שונה.', 'OSPF'],
  ['איך OSPF בוחר את ה-router-id כשלא הוגדר router-id ידני?', ['הכתובת הגבוהה ביותר של loopback, ואם אין, הכתובת הגבוהה ביותר של ממשק פעיל', 'הכתובת הנמוכה ביותר בנתב', 'כתובת ה-MAC של הנתב', 'מספר אקראי'], 0, 'הסדר: router-id ידני, loopback עם ה-IP הגבוה ביותר, ואז ממשק פעיל עם ה-IP הגבוה ביותר.', 'OSPF'],
  ['לנתב יש ip ospf priority 0 על ממשק. מה זה אומר?', ['הנתב לעולם לא ייבחר ל-DR או BDR ברשת הזאת', 'הנתב תמיד יהיה DR', 'OSPF כבוי בממשק', 'הנתב יהיה BDR'], 0, 'priority 0 = לא משתתף בבחירה. בין השאר, ה-priority הגבוה מנצח, ואם יש שוויון, ה-router-id הגבוה.', 'OSPF'],
  ['מה ה-wildcard mask של רשת /30?', ['0.0.0.3', '255.255.255.252', '0.0.0.4', '0.0.0.255'], 0, 'wildcard = ‏255.255.255.255 פחות המסכה: ‏255.255.255.255 − 255.255.255.252 = 0.0.0.3.', 'OSPF'],
  ['מה המחשבים מגדירים כשער ברירת מחדל כשיש HSRP?', ['את הכתובת הווירטואלית של קבוצת ה-HSRP', 'את הכתובת של הנתב ה-active', 'את שתי הכתובות של הנתבים', 'את הכתובת של ה-standby'], 0, 'זה כל הרעיון: כתובת וירטואלית אחת (כאן .254) שעוברת לנתב השני אם ה-active נופל. המחשבים לא צריכים לשנות כלום.', 'שירותי IP'],
  ['ב-NAT, מה זה inside local?', ['הכתובת הפרטית של מחשב ברשת הפנימית', 'הכתובת הציבורית שהמחשב מקבל אחרי התרגום', 'הכתובת של שרת באינטרנט', 'הכתובת של ממשק ה-outside'], 0, 'inside local = הכתובת המקורית (פרטית) של המחשב. ‏inside global = הכתובת הציבורית שאליה הוא מתורגם.', 'שירותי IP'],
  ['מה מאפשר PAT (NAT overload)?', ['להרבה מחשבים לצאת דרך כתובת ציבורית אחת, עם פורט שונה לכל חיבור', 'לתת לכל מחשב כתובת ציבורית משלו', 'להצפין את התעבורה לאינטרנט', 'לחסום תעבורה מהאינטרנט'], 0, 'PAT מבדיל בין החיבורים לפי מספר הפורט, ולכן כתובת ציבורית אחת מספיקה לכל הרשת.', 'שירותי IP'],
  ['מה הסדר הנכון של הודעות DHCP?', ['Discover, Offer, Request, Acknowledge', 'Request, Offer, Discover, Acknowledge', 'Discover, Request, Offer, Acknowledge', 'Offer, Discover, Acknowledge, Request'], 0, 'DORA: המחשב מחפש (Discover), השרת מציע (Offer), המחשב מבקש (Request), השרת מאשר (Acknowledge).', 'שירותי IP'],
  ['למה משמשת הפקודה ip helper-address?', ['להעביר בקשות DHCP (broadcast) לשרת DHCP ברשת אחרת', 'להגדיר שער ברירת מחדל לנתב', 'להגדיר שרת DNS לנתב', 'לעזור ל-OSPF למצוא שכנים'], 0, 'נתב לא מעביר broadcast. ‏ip helper-address על הממשק של רשת המחשבים הופך את הבקשה ל-unicast לשרת ה-DHCP.', 'שירותי IP'],
  ['ב-NTP, מה המשמעות של stratum נמוך יותר?', ['קרוב יותר למקור זמן מדויק', 'רחוק יותר ממקור הזמן', 'שעון פחות מדויק', 'שרת שלא מסונכרן'], 0, 'stratum 0 = שעון אטומי/GPS, ‏stratum 1 מחובר אליו ישירות, וכן הלאה. כל קפיצה מוסיפה 1.', 'שירותי IP'],
  ['באיזה פורט ובאיזה פרוטוקול מנהל רשת שולח בקשות SNMP לנתב (agent)?', ['UDP 161', 'TCP 161', 'UDP 162', 'TCP 23'], 0, 'בקשות (Get/Set) נשלחות ל-UDP 161 שב-agent. ‏Traps ו-Informs נשלחים מה-agent למנהל ב-UDP 162.', 'שירותי IP'],
  ['מה רמת החומרה (severity) 0 ב-Syslog?', ['Emergency', 'Debugging', 'Informational', 'Warning'], 0, '0 Emergency, ‏1 Alert, ‏2 Critical, ‏3 Error, ‏4 Warning, ‏5 Notification, ‏6 Informational, ‏7 Debugging.', 'שירותי IP'],
  ['מה נכון לגבי TFTP?', ['עובד ב-UDP 69 ובלי שם משתמש וסיסמה', 'עובד ב-TCP 21 עם שם משתמש וסיסמה', 'מצפין את הקבצים', 'עובד רק בתוך הנתב'], 0, 'TFTP פשוט מאוד: ‏UDP 69, בלי אימות. ‏FTP משתמש ב-TCP 20/21 ודורש שם משתמש וסיסמה.', 'שירותי IP'],
  ['איפה נכון לשים ACL רגילה (standard)?', ['קרוב ליעד', 'קרוב למקור', 'תמיד על ממשק ה-outside', 'על כל הממשקים'], 0, 'standard ACL בודקת רק את כתובת המקור, אז אם שמים אותה קרוב למקור היא תחסום יותר מדי. extended ACL שמים קרוב למקור.', 'אבטחה'],
  ['מה קורה לחבילה שלא מתאימה לאף שורה ב-ACL?', ['היא נזרקת (implicit deny any)', 'היא עוברת', 'היא נשלחת לנתב אחר', 'היא נשמרת בזיכרון'], 0, 'בסוף כל ACL יש deny any שלא רואים. לכן ACL עם deny בלבד חוסמת הכל.', 'אבטחה'],
  ['מה צריך להגדיר בנתב לפני crypto key generate rsa? (בחרו 2)', ['hostname שאינו ברירת המחדל', 'ip domain-name', 'enable password', 'service dhcp'], [0, 1], 'שם המפתח בנוי מה-hostname וה-domain name, לכן שניהם צריכים להיות מוגדרים. אחר כך: username ו-login local ב-vty.', 'אבטחה'],
  ['מה ההבדל העיקרי בין TACACS+ ל-RADIUS?', ['TACACS+ עובד ב-TCP 49 ומצפין את כל החבילה, ו-RADIUS עובד ב-UDP ומצפין רק את הסיסמה', 'RADIUS הוא של Cisco ו-TACACS+ הוא תקן פתוח', 'TACACS+ לא תומך ב-Authorization', 'אין ביניהם הבדל'], 0, 'TACACS+ (של Cisco) מפריד בין Authentication, ‏Authorization ו-Accounting ומצפין הכל. ‏RADIUS הוא תקן פתוח, ‏UDP 1812/1813.', 'אבטחה'],
  ['ב-DHCP Snooping, איזה פורט מגדירים trusted?', ['הפורט שמוביל לשרת ה-DHCP האמיתי', 'כל הפורטים של המחשבים', 'אף פורט', 'רק פורטים ב-VLAN 1'], 0, 'רק מפורט trusted מותר לקבל תשובות DHCP (Offer/Ack). כך מחשב שמתחזה לשרת DHCP נחסם.', 'אבטחה'],
  ['מה ה-prefix של כתובות link-local ב-IPv6?', ['FE80::/10', 'FF00::/8', '2000::/3', 'FC00::/7'], 0, 'FE80::/10 = link-local (רק על הקישור). ‏FF00::/8 = multicast, ‏2000::/3 = global unicast, ‏FC00::/7 = unique local.', 'IPv6'],
  ['מה EUI-64 עושה כדי לבנות את 64 הביטים של ה-interface ID?', ['מכניס FFFE באמצע כתובת ה-MAC והופך את הביט השביעי', 'מעתיק את כתובת ה-IPv4', 'בוחר מספר אקראי', 'משתמש במספר הפורט'], 0, 'MAC של 48 ביט מתפצל לשניים, FFFE באמצע (64 ביט), והביט השביעי מתהפך (U/L bit).', 'IPv6'],
  ['מה הכתיבה המקוצרת הנכונה של 2001:0db8:0000:0000:0000:0000:0000:0001?', ['2001:db8::1', '2001:db8:0::0:1::', '2001:db8::0001::', '21:db8::1'], 0, 'מורידים אפסים מובילים בכל קבוצה, ומחליפים רצף אחד של קבוצות אפס ב-:: (רק פעם אחת).', 'IPv6'],
  ['איך מחשב מקבל כתובת IPv6 ב-SLAAC?', ['לוקח את ה-prefix מה-Router Advertisement ובונה לבד את ה-interface ID', 'מקבל כתובת מלאה משרת DHCPv6', 'מעתיק את כתובת הנתב', 'מקבל כתובת רק ידנית'], 0, 'הנתב (עם ipv6 unicast-routing) שולח RA עם ה-prefix, והמחשב משלים לבד (EUI-64 או אקראי). השער הוא ה-link-local של הנתב.', 'IPv6'],
  ['ב-OSPFv3 על נתב שאין לו אף כתובת IPv4, מה צריך להגדיר?', ['router-id ידני תחת ipv6 router ospf', 'כלום, הוא ייקח router-id מכתובת ה-IPv6', 'network statement', 'ipv6 ospf priority 0'], 0, 'גם OSPFv3 משתמש ב-router-id של 32 ביט. בלי IPv4 אין ממה לבחור (%OSPFv3-4-NORTRID) ואין שכנים עד שמגדירים router-id.', 'IPv6'],
  ['אילו ערוצים ב-2.4GHz לא חופפים זה לזה?', ['1, 6, 11', '1, 2, 3', '1, 5, 9, 13', '36, 40, 44'], 0, 'ב-2.4GHz כל ערוץ רחב 22MHz, ולכן רק 1, 6 ו-11 לא חופפים. ‏36/40/44 הם ערוצים של 5GHz.', 'אלחוט ואוטומציה'],
  ['מה תפקיד WLC ברשת אלחוטית עם Lightweight APs?', ['ניהול מרכזי של כל ה-APs (הגדרות, ערוצים, אבטחה) דרך מנהרות CAPWAP', 'לתת חשמל ל-APs', 'להחליף את הנתב', 'להצפין את התעבורה הקווית'], 0, 'Lightweight AP לא מנוהל לבד: הוא מקבל את ההגדרות מה-WLC דרך CAPWAP. ‏PoE הוא מה שנותן להם חשמל.', 'אלחוט ואוטומציה'],
  ['בקשת REST עם HTTP GET משמשת בדרך כלל כדי:', ['לקרוא מידע', 'ליצור משאב חדש', 'למחוק משאב', 'לעדכן משאב קיים'], 0, 'CRUD ב-REST: ‏POST = יצירה, ‏GET = קריאה, ‏PUT/PATCH = עדכון, ‏DELETE = מחיקה.', 'אלחוט ואוטומציה'],
  ['ב-SDN, מה ה-Northbound API?', ['הממשק בין ה-Controller לאפליקציות שמעליו', 'הממשק בין ה-Controller לסוויצ\'ים ולנתבים', 'כבל הקונסול', 'פרוטוקול ניתוב'], 0, 'Northbound = כלפי מעלה, לאפליקציות (לרוב REST). ‏Southbound = כלפי מטה, למכשירים (למשל OpenFlow, ‏NETCONF).', 'אלחוט ואוטומציה'],
];

/* the whole bank: exam questions + lesson quizzes */
function examBank() {
  const fromLessons = (typeof LESSONS != 'undefined' ? LESSONS : []).flatMap(l => (l.quiz || []).map(([q, o, ok, why]) => [q, o, ok, why, l.cat]));
  return EXAMQ.concat(fromLessons)
}
const EXAM_HIST = () => { try { return JSON.parse(localStorage.getItem('netlab-exam')) || [] } catch (e) { return [] } };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
let EXAM = null;

function examStart(pane) {
  clearInterval(EXAM?.tm);
  EXAM = null;
  const h = EXAM_HIST(), bank = examBank(), cats = [...new Set(bank.map(q => q[4]))];
  const best = h.length ? Math.max(...h.map(x => x.pct)) : null;
  pane.innerHTML = `<p>מבחן תרגול בסגנון מבחן ה-CCNA: שאלה אחת בכל פעם, עם שעון. אפשר לדלג, לסמן שאלה לבדיקה ולחזור אליה. בסוף מקבלים ציון, פירוט לפי נושא והסבר לכל טעות.</p>
<p class="exnote">במאגר יש ${bank.length} שאלות. כדי להרגיש מוכנים למבחן, כוונו ל-85% ומעלה.</p>
<div class="exmodes"><button class="big" data-n="20" data-min="25"><b>מבחן קצר</b><span>20 שאלות · 25 דקות</span></button><button class="big" data-n="50" data-min="60"><b>מבחן מלא</b><span>50 שאלות · 60 דקות</span></button></div>
<label class="excat"><span>נושא:</span><select id="excat"><option value="">כל הנושאים</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
${h.length ? `<h4>מבחנים קודמים</h4><p class="exnote">הציון הטוב ביותר: <b>${best}%</b></p><div class="exhist">${h.slice(-5).reverse().map(x => `<div><span>${new Date(x.t).toLocaleDateString(LANG == 'en' ? 'en-GB' : 'he-IL')}</span><span>${x.n} שאלות</span><b class="${x.pct >= 85 ? 'good' : x.pct >= 70 ? 'mid' : 'bad'}">${x.pct}%</b></div>`).join('')}</div>` : ''}`;
  pane.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
    const cat = pane.querySelector('#excat').value;
    examRun(pane, bank.filter(q => !cat || q[4] == cat), +b.dataset.n, +b.dataset.min)
  })
}
/* start an exam with up to n random questions from pool; min = minutes for n questions */
function examRun(pane, pool, n0, min) {
  const n = Math.min(n0, pool.length);
  clearInterval(EXAM?.tm);
  EXAM = { q: shuffle(pool).slice(0, n).map(q => ({ q, order: shuffle(q[1].map((o, j) => j)), ans: [], mark: false })), i: 0, end: Date.now() + Math.max(1, Math.round(min * n / n0)) * 60000, pane };
  examShow()
}
function examShow() {
  const E = EXAM, pane = E?.pane;
  if (!E || !pane?.isConnected) return;
  const it = E.q[E.i], [q, opts, ok] = it.q, multi = Array.isArray(ok);
  pane.innerHTML = `<div class="exbar"><span>שאלה ${E.i + 1} מתוך ${E.q.length}</span><span id="extime" dir="ltr"></span></div>
<div class="exdots">${E.q.map((x, k) => `<button data-k="${k}" class="${k == E.i ? 'cur ' : ''}${x.ans.length ? 'ans ' : ''}${x.mark ? 'mark' : ''}" title="${k + 1}">${k + 1}</button>`).join('')}</div>
<div class="exq"><b>${lsTxt(q)}</b>${multi ? `<div class="exnote">בחרו ${ok.length} תשובות</div>` : ''}<div class="exo">${it.order.map(j => `<button data-o="${j}" class="${it.ans.includes(j) ? 'on' : ''}"><span>${lsTxt(opts[j])}</span></button>`).join('')}</div></div>
<div class="exnav"><button id="exprev" ${E.i ? '' : 'disabled'}>→ הקודמת</button><button id="exmark">${it.mark ? '★ מסומנת' : '☆ סמן לבדיקה'}</button>${E.i < E.q.length - 1 ? '<button id="exnext" class="pri">הבאה ←</button>' : ''}<button id="exend" class="${E.i == E.q.length - 1 ? 'pri' : ''}">סיום המבחן</button></div>`;
  pane.querySelectorAll('.exo button').forEach(b => b.onclick = () => {
    const j = +b.dataset.o;
    if (multi) it.ans = it.ans.includes(j) ? it.ans.filter(x => x != j) : it.ans.concat(j).slice(-ok.length);
    else it.ans = [j];
    examShow()
  });
  pane.querySelectorAll('.exdots button').forEach(b => b.onclick = () => { E.i = +b.dataset.k; examShow() });
  pane.querySelector('#exprev').onclick = () => { E.i--; examShow() };
  pane.querySelector('#exmark').onclick = () => { it.mark = !it.mark; examShow() };
  if (pane.querySelector('#exnext')) pane.querySelector('#exnext').onclick = () => { E.i++; examShow() };
  pane.querySelector('#exend').onclick = () => {
    const left = E.q.filter(x => !x.ans.length).length;
    const box = pane.querySelector('.exnav');
    if (left && !E.sure) { E.sure = 1; box.insertAdjacentHTML('afterend', `<div class="exwarn">יש ${left} שאלות בלי תשובה. ללחוץ שוב על "סיום המבחן" כדי לסיים בכל זאת.</div>`); return }
    examEnd()
  };
  examTick();
  clearInterval(E.tm);
  E.tm = setInterval(examTick, 1000)
}
function examTick() {
  const E = EXAM;
  if (!E || !E.pane.isConnected) { clearInterval(E?.tm); return }
  const s = Math.max(0, Math.round((E.end - Date.now()) / 1000)), el = E.pane.querySelector('#extime');
  if (el) { el.textContent = '⏱ ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); el.className = s < 120 ? 'low' : '' }
  if (!s) examEnd(true)
}
const examRight = it => { const ok = it.q[2]; return Array.isArray(ok) ? it.ans.length == ok.length && ok.every(j => it.ans.includes(j)) : it.ans[0] === ok };
function examEnd(timeout) {
  const E = EXAM;
  if (!E) return;
  clearInterval(E.tm);
  const good = E.q.filter(examRight).length, pct = Math.round(good * 100 / E.q.length), pane = E.pane;
  const h = EXAM_HIST(); h.push({ t: Date.now(), n: E.q.length, pct });
  domSave(E.q); // per CCNA domain, for the readiness map (60-readiness.js)
  try { localStorage.setItem('netlab-exam', JSON.stringify(h.slice(-10))) } catch (e) {}
  const by = {};
  E.q.forEach(it => { const c = it.q[4]; by[c] = by[c] || [0, 0]; by[c][1]++; if (examRight(it)) by[c][0]++ });
  const wrong = E.q.filter(it => !examRight(it));
  pane.innerHTML = `${timeout ? '<div class="exwarn">⏱ הזמן נגמר</div>' : ''}<div class="exres ${pct >= 85 ? 'good' : pct >= 70 ? 'mid' : 'bad'}"><b>${pct}%</b><span>${good} נכונות מתוך ${E.q.length}</span><span>${pct >= 85 ? 'מצוין! אתם מוכנים.' : pct >= 70 ? 'קרוב! חזרו על הנושאים החלשים ונסו שוב.' : 'צריך עוד תרגול. כדאי לחזור לשיעורים של הנושאים החלשים.'}</span></div>
<h4>לפי נושא</h4><div class="excats">${Object.entries(by).map(([c, [a, n]]) => `<div><span>${esc(c)}</span><div class="lprog"><div style="width:${Math.round(a * 100 / n)}%"></div></div><b>${a}/${n}</b></div>`).join('')}</div>
${wrong.length ? `<h4>התשובות שטעיתם בהן (${wrong.length})</h4>` + wrong.map(it => { const [q, o, ok, why] = it.q, R = [].concat(ok); return `<div class="exrev"><b>${lsTxt(q)}</b><div class="bad">התשובה שלכם: ${it.ans.length ? it.ans.map(j => lsTxt(o[j])).join(' · ') : 'אין תשובה'}</div><div class="good">התשובה הנכונה: ${R.map(j => lsTxt(o[j])).join(' · ')}</div><div>${lsTxt(why)}</div></div>` }).join('') : '<p>אין אף טעות. כל הכבוד! ✓</p>'}
<div class="exnav"><button id="exagain" class="pri">מבחן חדש</button></div>`;
  pane.querySelector('#exagain').onclick = () => examStart(pane);
  pane.scrollTop = 0;
  EXAM = null
}

/* the "מבחן" tab */
const learnOpen54 = learnOpen;
learnOpen = function (tab) {
  if (arranging || document.getElementById('learnbox')) return;
  const want = tab || ltab() || 'ls';
  learnOpen54(want == 'exam' ? 'ex' : want);
  const m = document.getElementById('learnbox');
  if (!m) return;
  const btn = document.createElement('button');
  btn.dataset.t = 'exam'; btn.textContent = 'מבחן';
  m.querySelector('.ltabs').append(btn);
  const pane = document.createElement('div');
  pane.className = 'lpane'; pane.dataset.p = 'exam';
  m.querySelector('.lbox').append(pane);
  const showExam = () => {
    m.querySelectorAll('.ltabs button').forEach(b => b.classList.toggle('on', b == btn));
    m.querySelectorAll('.lpane').forEach(p => p.hidden = p != pane);
    try { localStorage.setItem('netlab-learn-tab', 'exam') } catch (e) {}
  };
  btn.onclick = showExam;
  examStart(pane);
  pane.hidden = want != 'exam';
  if (want == 'exam') showExam();
  /* best exercise score on exercises that are not finished yet */
  const sc = SCORES();
  m.querySelectorAll('[data-ex]').forEach(b => {
    const v = sc[b.dataset.ex];
    if (v != null && v < 100 && !b.classList.contains('done')) b.querySelector('i.lv')?.insertAdjacentHTML('beforebegin', `<i class="lv lsc">${v}%</i>`)
  })
};

/* ---------- exercise score in percent ---------- */
const SCORES = () => { try { return JSON.parse(localStorage.getItem('netlab-score')) || {} } catch (e) { return {} } };
const taskUI54 = taskUI;
taskUI = function () {
  taskUI54.apply(this, arguments);
  const t = S.task, box = document.getElementById('task');
  if (!t || !box || t.kind != 'ex') return;
  const st = taskSteps();
  if (st.length && t.res.length == st.length) {
    const pct = Math.round(t.res.filter(x => x === true).length * 100 / st.length);
    box.querySelector('.tbtn')?.insertAdjacentHTML('beforebegin', `<div class="tscore ${pct == 100 ? 'good' : pct >= 50 ? 'mid' : 'bad'}">ציון: ${pct}%</div>`);
    if (t.scored !== pct) {
      t.scored = pct;
      const o = SCORES();
      if (!(o[t.id] >= pct)) { o[t.id] = pct; try { localStorage.setItem('netlab-score', JSON.stringify(o)) } catch (e) {} }
    }
  }
};
