<div dir="rtl">

[English](README.md) · **עברית**

# 🌐 NetLab

**סימולטור רשתות בעברית ללימוד CCNA**: בונים רשת, מקלידים פקודות כמו בסיסקו אמיתי, ולומדים צעד אחר צעד.

> NetLab הוא פרויקט לימודי עצמאי ולא מסחרי. אין לו קשר לחברת Cisco Systems, והוא לא קיבל ממנה אישור או חסות.

![CCNA](https://img.shields.io/badge/CCNA-200--301-1BA0D7?style=flat-square)
![HTML](https://img.shields.io/badge/HTML%20%2B%20JS-single%20file-E34F26?style=flat-square)
![Mac](https://img.shields.io/badge/Mac-app-000000?style=flat-square&logo=apple)
![Windows](https://img.shields.io/badge/Windows-app-0078D6?style=flat-square)
![RTL](https://img.shields.io/badge/עברית-RTL-2fbf71?style=flat-square)

![NetLab: רשת, טרמינל IOS ופאנל מכשיר](docs/img/he-lab.png)

</div>

<div dir="rtl">

## ✨ מה יש בפנים

| | |
|---|---|
| 🖥️ **מעבדה** | מחשבים, מחשבים ניידים, מדפסות, שרתים, סוויצ'ים 2960, סוויצ'ים L3 3560/3650, נתבים 1941/2901/2911/4321/4331. גוררים, מחברים בכבלים, ומתחילים להגדיר. |
| ⌨️ **CLI כמו בסיסקו** | מצבי `>` `#` `(config)`, קיצורים (`sh ip int br`), השלמה ב-Tab, עזרה ב-`?`, הודעות שגיאה אמיתיות, `show run`, `copy run start`. |
| 📦 **סימולציה** | רואים חבילה עוברת ברשת: ARP, MAC חדש בכל נתב, TTL ותג VLAN על Trunk. |
| 🎓 **למידה** | 29 שיעורים לפי נושאים, 35 תרגילים עם בדיקה אוטומטית וציון, מעבדת סיכום גדולה, 16 תקלות ב"מצא את התקלה" (וגם מצב קשה עם שתי תקלות), מבחן תרגול עם שעון ו-135 שאלות, מפת מוכנות לפי 6 תחומי המבחן, כרטיסיות חזרה, ומחשבון וחידון Subnetting. |
| 🧑‍🏫 **למורים** | הופכים כל מעבדה לתרגיל: מוסיפים משימות עם בדיקה אוטומטית ושולחים לתלמידים קישור אחד שנפתח בדפדפן. |
| 📋 **הדבקת הגדרות** | מדביקים `show running-config` ממכשיר אמיתי או מ-Packet Tracer, והנתב או הסוויץ' מוגדר לבד. |
| 🔗 **שיתוף** | שולחים מעבדה בקישור שנפתח בדפדפן או באפליקציה, או שומרים קובץ `.netlab` שנפתח בלחיצה כפולה. |
| 💾 **שמירה** | שמירה אוטומטית בדפדפן, ובאפליקציה גם לתיקייה שבוחרים. |

### נושאי CCNA שנתמכים

- **סוויצ'ים:** VLAN, Trunk ו-Native VLAN, DTP, STP / Rapid PVST+ (PortFast, BPDU Guard), EtherChannel (LACP/PAgP), Port Security, DHCP Snooping, DAI
- **ניתוב:** סטטי (כולל Floating ו-Default), OSPF (Areas, Stub/NSSA, Virtual link, DR/BDR, Cost, סוגי רשת, Redistribute, אימות), RIP, EIGRP, Router-on-a-stick, סוויץ' L3 עם SVI ופורטים מנותבים
- **ממשקים:** Speed ו-Duplex (Auto-negotiation, Duplex/Speed mismatch), מוני שגיאות (CRC, Runts, Collisions), `clear counters`
- **שירותי IP:** DHCP (שרת ו-Relay), DNS, NAT / PAT / Static NAT, HSRP, NTP, Syslog, CDP / LLDP
- **כל פקודות ה-CCNA:** יותר מ-1,300 פקודות עם תחביר, שגיאות ופלט `show` כמו ב-IOS
- **אבטחה:** ACL (Standard, Extended, עם שם, IPv6, עם פורטים ומונים), סיסמאות, SSH ו-Telnet בין מכשירים
- **IPv6:** כתובות, EUI-64, Link-local, נתיבים סטטיים (Next hop, ממשק, Floating), OSPFv3 (Router ID, שכנים, נתיבים), SLAAC במחשבים
- **שיעורי תיאוריה (בלי מעבדה):** SNMP, TFTP/FTP, AAA עם RADIUS ו-TACACS+, אלחוט (תקנים, ערוצים, WLC, WPA2/WPA3), אוטומציה (SDN, REST, JSON, Ansible)

</div>

<div dir="rtl">

## 🎓 למידה

<table>
<tr>
<td><img src="docs/img/he-lessons.png" alt="רשימת השיעורים"></td>
<td><img src="docs/img/he-lesson.png" alt="שיעור עם חידון"></td>
</tr>
<tr>
<td align="center">שיעורים לפי נושאים</td>
<td align="center">הסבר, פקודות, טעויות נפוצות וחידון</td>
</tr>
</table>

![תרגיל עם משימות ובדיקה](docs/img/he-exercise.png)

- **שיעורים:** מהבסיס (OSI, כתובות, Subnetting) ועד OSPF, NAT ו-IPv6. בכל שיעור יש טבלת פקודות, טעויות נפוצות, טיפ למבחן, חידון קצר וקישור לתרגיל.
- **תרגילים:** כל תרגיל בונה רשת מוכנה ונותן משימות. לוחצים "בדוק" ומקבלים ✓ או ✗ על כל משימה, עם רמז ופתרון מלא.
- **מצא את התקלה:** רשת שעבדה, ומישהו שינה בה דבר אחד. מוצאים ומתקנים עם `show`, `ping` וסימולציה. במצב קשה שינו שני דברים.
- **מבחן תרגול:** קצר (20 שאלות, 25 דקות) או מלא (50 שאלות, 60 דקות), עם שעון, סימון שאלות לבדיקה, ציון, פירוט לפי נושא והסבר לכל טעות.
- **מעבדת סיכום:** רשת אחת שמשלבת VLAN, Router-on-a-stick, DHCP, OSPF עם Default route ו-NAT.
- **Subnetting:** מחשבון וחידון שאלות.

> בכל התרגילים שער ברירת המחדל הוא הכתובת האחרונה ברשת (למשל `192.168.1.254`).

</div>

<div dir="rtl">

## 🚀 איך מתחילים

**לנסות אונליין, בלי להתקין כלום: [avikcode.github.io/NetLab](https://avikcode.github.io/NetLab/)**

**או הורדה מ[דף ה-Releases](https://github.com/Avikcode/NetLab/releases/latest):**

| איפה | קובץ | מה עושים |
|---|---|---|
| 🍎 **Mac** (Apple Silicon: ‏M1 ומעלה) | `NetLab-Mac.zip` | פותחים את ה-zip וגוררים את `NetLab.app` לתיקיית Applications. האפליקציה לא חתומה אצל Apple, אז בפעם הראשונה: קליק ימני ← **Open** ← **Open**. |
| 🪟 **Windows** (64 ביט) | `NetLab-Windows.zip` | פותחים את ה-zip ומריצים את `NetLab.exe`. אם מופיע SmartScreen: **More info** ← **Run anyway**. |
| 🌍 **דפדפן** (כל מחשב) | [פתיחת הקישור](https://avikcode.github.io/NetLab/) | עובד ב-Chrome, ‏Safari ו-Edge. אין מה להוריד, ותמיד בגרסה האחרונה. |
| 🌐 **שפה** | | עברית או אנגלית: ⚙ הגדרות ← שפה. בפעם הראשונה השפה נבחרת לפי הדפדפן. |

לבנות את האפליקציה לבד: `desktop/build.sh` (דורש Node.js), או `desktop/update-mac.sh` כדי להכניס גרסה חדשה לאפליקציה קיימת במק.

> 💡 את קובץ ה-HTML כדאי לשמור קודם בתיקייה ולפתוח מה-Finder או מהסייר בדפדפן, ולא ישירות מתוך וואטסאפ או טלגרם.

</div>

<div dir="rtl">

## 🛠️ פיתוח

הקוד נכתב בתיקייה `src/`, וסקריפט קטן מחבר אותו לקובץ HTML אחד:

```bash
python3 build.py          # בונה את NetLab.html מתוך src/
python3 build.py --check  # בודק ש-NetLab.html מעודכן
```

```
NetLab/
├── NetLab.html        ← האפליקציה המוכנה (נוצרת אוטומטית, לא עורכים ידנית)
├── build.py           ← מחבר את src/ לקובץ אחד
├── src/
│   ├── index.html     ← שלד הדף
│   ├── styles.css     ← עיצוב בסיסי
│   └── js/            ← קובץ לכל נושא, לפי סדר המספרים (NN-name.js / .css)
├── tests/             ← בדיקות בדפדפן אמיתי (Playwright)
├── desktop/           ← אפליקציית Mac / Windows (Electron)
└── docs/img/          ← תמונות ל-README
```

### בדיקות

```bash
pip install playwright && playwright install chromium
cd tests && ./run_all.sh
```

- `fz.py`: 500 פעולות אקראיות, חייב לעבור בלי שגיאות.
- `lay.py`: אין חפיפה בין שמות ופורטים.
- `learn3.py`: כל תרגיל נכשל לפני הפתרון ועובר אחריו.
- `lessons.py`: כל השיעורים, החידונים והקישורים לתרגילים.

### עבודה עם Claude Code

הפרויקט נבנה עם [Claude Code](https://claude.com/claude-code). הקובץ `CLAUDE.md` מסביר את המבנה ואת כללי העבודה (פלט כמו סיסקו אמיתי, הכל בעברית, בדיקה בדפדפן אחרי כל שינוי). פותחים את התיקייה ב-Claude Code וכותבים בעברית מה רוצים.

</div>

<div dir="rtl">

## 📌 מגבלות

- אין אלחוט. פקודות של VPN/GRE, QoS, BGP, שרתי AAA, 802.1X, MST ו-VTP נקלטות ומוצגות בהגדרות, אבל לא מדומות.
- אין פתיחה של קבצי `.pkt` מוצפנים של Packet Tracer.
- זה סימולטור ללימוד, לא אמולטור של IOS: הפקודות והפלט בנויים להיראות כמו בסיסקו, אבל לא כל פקודה קיימת.

## ⚖️ הבהרה

NetLab הוא פרויקט לימודי עצמאי ולא מסחרי שנבנה על ידי תלמיד CCNA. **אין לו קשר לחברת Cisco Systems, Inc., והוא לא קיבל ממנה אישור או חסות.**

Cisco, ‏CCNA, ‏Cisco IOS ו-Packet Tracer הם סימנים מסחריים או סימנים מסחריים רשומים של Cisco Systems, Inc. ו/או החברות הקשורות אליה בארה"ב ובמדינות אחרות. הם מוזכרים כאן רק כדי לתאר מה הסימולטור עוזר ללמוד. NetLab לא מכיל תוכנה, קוד, תמונות או קבצי IOS של סיסקו: כל ההתנהגות והפלט של הפקודות נכתבו מאפס כדי לחקות התנהגות שמתועדת בפומבי, לצורכי לימוד.

</div>
