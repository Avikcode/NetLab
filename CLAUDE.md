# NetLab – סימולטור רשתות ל-CCNA (חלופה ל-Cisco Packet Tracer)

האפליקציה שמגיעה למשתמש היא קובץ אחד: `NetLab.html` (HTML + JS + SVG, בלי תלויות). הקוד עצמו נכתב בתיקייה `src/` ו-`python3 build.py` מחבר אותו ל-`NetLab.html`. הכל בעברית עם פריסת RTL.
המשתמש לומד CCNA, גר בתל אביב, ומדבר עברית. תענה לו בעברית, בפשטות, בלי ז'רגון מיותר. הוא לא מריץ טרמינל בעצמו.

## כללי עבודה (הוראות קבועות מהמשתמש)
1. **כל שינוי נכנס לקבצים ב-`src/`** (זה מקור האמת), ואז מריצים `python3 build.py` כדי לבנות מחדש את `NetLab.html`. לא לערוך את `NetLab.html` ישירות (השינוי יימחק בבנייה הבאה). אחרי כל שינוי לוודא שהקובץ נטען ב-`file://` ובלי שגיאות.
2. **לעבוד שלב אחר שלב ולבדוק בדפדפן אמיתי** לפני שממשיכים: `cd tests && ./run_all.sh` (Playwright + Chromium; `NETLAB_BROWSER=webkit ./run_all.sh` בודק על המנוע של Safari, ו-`firefox` על Firefox). לפחות `reg.py`, `fz.py` (500 פעולות אקראיות, חייב 0 page errors), `ft.py`, `lay.py` (אסור חפיפת שמות/פורטים).
3. **פקודות IOS ופלט חייבים להיראות כמו סיסקו אמיתי** (פורמט, הודעות שגיאה `% Invalid input detected at '^' marker.`, קיצורים כמו `sh ip int br`, `?` לפי מצב). **קיצור שהמשתמש מקליד מוצג בטרמינל בדיוק כמו שהוקלד** (`conf t` נשאר `conf t`); השלמה למילה מלאה רק ב-Tab (`tabDone` ב-`24-review-round.js`: משלים רק כשיש בדיוק מילה אחת מתאימה במצב הנוכחי, אחרת לא קורה כלום, כמו בסיסקו), ו-`?` מראה את האפשרויות. זה נעשה בשכבה `runEcho` (ב-`16-cli-abbrev-pingstats.js`, ראשונה ברשימת `run`) ששומרת את השורה והמצב המקוריים ב-`ECHO`, ו-`runCore` מציג אותם.
4. **ping מ-PC/שרת ל-IP של עצמו מצליח** (loopback). IP כפול בין מכשירים חוסם ping.
5. טקסט שמופיע למשתמש בעברית. שמות קבצים לשליחה: אותיות, ספרות, רווח, `. _ -` בלבד.
6. לא לממש פענוח קבצי `.pkt` מוצפנים (דורש מפתח של סיסקו). אין התחברות Apple/Google. אלחוט, VPN, QoS, BGP לא נתמכים.

## מבנה הקבצים
- `src/index.html` – שלד הדף (head, סרגל הכפתורים, svg). `/*@@CSS@@*/` ו-`/*@@JS@@*/` מוחלפים בבנייה.
- `src/styles.css` – העיצוב הבסיסי (עיצובים נוספים מוזרקים מתוך קבצי ה-JS של כל פיצ'ר).
- `src/js/NN-name.js` – הקוד, קובץ לכל נושא. `build.py` מחבר אותם **לפי סדר המספרים** לתוך `<script>` אחד, כך שכולם חולקים scope גלובלי אחד בדיוק כמו קודם. הסדר חשוב: כל קובץ עוטף פונקציות (`extra`, `run`, `config`, `draw`, `panel`...) מהקבצים שלפניו.
- פיצ'ר חדש = קובץ חדש עם המספר הבא, לפני `99-startup.js` (שמריץ את הציור הראשון).
- קובץ `NN-name.css` בתוך `src/js/` מוזרק כ-`<style>` במקומו בסדר (כך הוא גובר על עיצובים שקבצים קודמים הזריקו).
- **`42-ccna-extras.js`:** פקודות CCNA נוספות בפורמט סיסקו: `show ip interface brief` / `show ip interface` / `show interfaces X` / `show interfaces X switchport` / `show version` / `show running-config interface X` / `show ip ospf database` / `show flash|line|protocols|processes|license|controllers|crypto key mypubkey rsa|debugging`, `debug`/`undebug all`, ו-`show ip route` בסוויץ' L2 (Default gateway). **Loopback:** `interface loopback N` נשמר ב-`d.lo={N:{ip,mask,off,desc,area}}` ומופיע ב-`ips(d)` עם פורט `'loN'` (`isLo(p)`): ניתן לפינג, מפורסם ב-OSPF (כ-/32), RIP ו-EIGRP, ונבחר כ-router-id. גם: `username X privilege 15`, `ip ssh version 2`, `login block-for`, `security passwords min-length`, `access-class N in` ו-`privilege level 15` ב-vty (נאכפים ב-telnet/ssh: `vtyAllowed`, `loginMode`), `passive-interface default`, `ip address dhcp` בנתב, `mtu`/`ip mtu`, `ipv6 enable`/`link-local`/`autoconfig`, ובסוויץ' `switchport voice vlan`, `switchport mode dynamic desirable|auto` (DTP דרך `dtpSync`), `spanning-tree cost|port-priority` (משפיעים על STP), `port-security mac-address sticky`, `storm-control`, `udld`. Serial לא נתמך (הודעה מסבירה).
- **העיצוב:** `89-design.css` + `89-design.js`: צבעי ערכות (כהה ברירת מחדל דרך `data-theme="dark"` ב-`index.html`, משתני `--pc-f/--pc-s` וכו' לכל סוג מכשיר, `--t-*` לטרמינל), סרגל עליון (`#top`: לוגו, לשוניות עם כפתור ✎ לשינוי שם מעבדה, כפתורי אייקון עם מילה קטנה מתחת; האייקון ב-`ICONS` והמילה ב-`LABELS` לפי ה-id של הכפתור), סרגל ציוד `#palette` בתוך `#stage` (לחיצה או גרירה למסך; ✎ ליד "ציוד" או "התאמת סרגל" מאפשרים להסתיר/להחזיר ציוד, נשמר ב-`netlab-pal-hidden`). כפתורים מוסתרים בסרגל העליון (`netlab-hidden`) משוחזרים גם ב-`designTopBar`, כי חלק מהכפתורים נוצרים אחרי `08-toolbar-buttons.js`, צבעי מכשירים, כבל מקווקו כשפורט כבוי, אזורי VLAN (`.vz`, רק כשיש 2 VLANים ומעלה למחשבים/שרתים; השם `VLAN N` עובר לפינה שאין בה תווית פורט או שם התקן: `placeVlanNames`), מפה קטנה `#mini` (רק כשחלק מהמעבדה מחוץ לתצוגה), טרמינל צבעוני (`termLine`) וסיכום פורטים `#ports` בפאנל. במחשב: בחירת "הגדרת IP" ידני/DHCP (`ipModeUI`, `d.dhcpOn`): ב-DHCP השדות נעולים, כשאין שרת מקבלים 169.254.x.x (APIPA), ובכל פתיחה של המחשב מנסים שוב אוטומטית (`dhcpRetry`). נורות הפורטים עצמן (ירוק/כתום/אדום) מגיעות מ-`18-link-lights.js` ו-`35-pvst.js`.
- `python3 build.py --check` בודק ש-`NetLab.html` תואם ל-`src/` (רץ גם בתחילת `tests/run_all.sh`).

## ארכיטקטורה (מה צריך לדעת לפני עריכה)
- **מצב:** `S={d:[],l:[],n:1,t:[],view}`. התקן: `{id,t:'pc'|'sw'|'rt'|'sv',name,x,y,if:[],routes:[],sw:{port:{mode,vlan,off,err,ps,allowed,native,strust,atrust,...}},vlans,sub:[{p,v,ip,mask}],svi,ospf,onets,rip,eigrp,hosts,...}`. הערות `S.t`. קישור `{a,ap,b,bp}`. לשוניות מעבדות ב-localStorage (`netlab`, `netlab-tabs`, `netlab-theme`, ...).
- **רשת:** `peers(d,port,tag)` (שכנים ב-L2 לפי VLAN), `route(d,dst)` (מחזיר מכשיר היעד), `bestRoute/ribOf` (טבלת ניתוב אחת: static → AD, OSPF 110, RIP 120, EIGRP 90), `ips(d)`, `ping`, `arpChain`, `stpCalc(vlan)`, `learned(d)` (OSPF), `igpLearn(d,'rip'|'eigrp')`, `snoopBlock` (DHCP snooping), `resolve(d,name)`.
- **עכבר:** לחיצה על התקן פותחת את חלון הפקודות למטה; גרירה של התקן (או גרירת ציוד חדש מהסרגל) לא פותחת אותו ולא משנה את הבחירה (`drag.prev` ב-`06-actions.js`). במצב כבלים כל כבל הוא שתי לחיצות (התחלה וסוף), ולחיצה שנייה על אותו התקן מבטלת את ההתחלה.
- **CLI בשכבות:** הפונקציות `extra` (פקודות לפי נושא), `run` (עיבוד שורה שלמה: פילטרים `|`, telnet/SSH, ולידציה, ping), `config` (שורות running-config), `helpModes`, `helpOK`, `promptText` בנויות מפונקציית בסיס (`cmdCore`, `runCore`, `cfgCore`, ...) ועוד רשימת שכבות ב-**`src/js/90-layers.js`**. שכבה היא פונקציה עם שם לפי נושא, למשל `function cmdOspfDr(d, c, m, say, next)`. היא מטפלת במה שהיא מכירה, ואת השאר מעבירה הלאה עם `return next(d, c, m, say)`. **הסדר ברשימה הוא העדיפות:** השכבה הראשונה ברשימה מקבלת את הפקודה ראשונה. שכבה חדשה = פונקציה בקובץ של הנושא + שורה בראש הרשימה המתאימה ב-`90-layers.js`.
- **ולידציה:** `CMDS` (מערכי תבניות, `*` = טוקן כלשהו) ו-`NOOP` (פקודות שנבלעות בלי השפעה). **שים לב:** `runCiscoErrors` בולע כל פקודה שמתאימה ל-`NOOP` לפני `extra`, אז כדי לטפל בפקודה צריך להסיר אותה מ-`NOOP`.
- **עזרה `?`:** `helpModes(j)` (באיזה מצב הפקודה קיימת), `helpOK(j,d)` (איזה סוג מכשיר), `qhelp`.
- **מצבי CLI:** `modes[d.id]={m,p,...}` כש-`m` הוא `>` `#` `c` `i` `r` `d` `l` `a` `v`; `m.p` פורט, `m.range`, `m.s` תת-ממשק, `m.proto` ('ospf'|'rip'|'eigrp') ב-router mode, `m.ask` סיסמה, `m.xp` ping מורחב, `m.rs/m.rem` סשן telnet/ssh.
- **config:** `config(d)` בונה running-config; גם הוא עטוף בשכבות (כל בלוק מוסיף שורות).
- פונקציות ממשק (`draw`, `panel`, `out`, `ping`...) עדיין נעטפות בשיטה הישנה (`const draw0=draw;draw=function…`). פונקציות מוצהרות (`function x`) ניתנות להשמה מחדש; `const` לא (למשל `status`, `portOff`, `ips`, `area`).
- בדיקות: `tests/h.py` נותן `session(body)` ו-`R(device,'cmd;cmd')`; הלוג של מכשיר ב-`logs[d.id]`.

## מה כבר קיים (תקציר)
מכשירים: PC, שרת, נתבים 1941/2911/4321, סוויצ' 2960, L3 3650. VLAN/trunk/native/allowed, DTP, STP לכל VLAN (PortFast, BPDU Guard, errdisable + recovery), EtherChannel, Port-security, DHCP (שרת/relay) + DHCP Snooping + DAI (הגדרות), ARP, ACL (standard/extended/named), NAT/PAT/pool/static + טבלת translations, OSPF (DR/BDR, priority, cost לפי bandwidth, redistribute, default originate), RIP v1/v2, EIGRP, ניתוב סטטי מלא (AD, floating, Null0), HSRP, IPv6 בסיסי, NTP, syslog, SSH/Telnet בין מכשירים, CDP/LLDP, `| include/section/begin/exclude`, ping מורחב, ping לפי שם, `ip host`, סימולציה עם חבילות, ping מהיר, הערות טקסט, לשוניות, עיצוב כהה/בהיר, ייבוא/ייצוא.

## רעיונות לשלבים הבאים (לפי עדיפות)
1. **סידור קוד (המשך):** הפיצול ל-`src/` ורשימת השכבות ב-`90-layers.js` כבר נעשו. אפשר להמשיך: לפצל שכבות שמערבבות נושאים (למשל `cmdNatPoolOspfCost`), להעביר את עטיפות `draw`/`panel` לאותה שיטה, ולהוציא את הקוד החוזר (`done`, `cfg`) לפונקציות עזר. חובה שכל הבדיקות ימשיכו לעבור.
2. **עיצוב (המשך):** העיצוב החדש נבנה (`89-design.*`). רעיונות להמשך: פעימת תעבורה על כבלים בזמן פינג רגיל, אנימציה בהוספת מכשיר.
3. IPv6 מלא (OSPFv3, `ipv6 route`), LACP/PAgP מפורט, errdisable לסיבות נוספות, מעבר בין מכשירים ב-SSH בתוך סשן.

## בניית אפליקציית דסקטופ (אופציונלי)
`desktop/build.sh` (דורש Node.js). אפליקציות Mac לא חתומות; אחרי הורדה: `xattr -cr /Applications/NetLab.app` ואז `codesign --force --deep --sign - /Applications/NetLab.app`.
