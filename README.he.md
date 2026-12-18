<div dir="rtl">

[English](README.md) · **עברית**

# 🌐 NetLab

**סימולטור רשתות בעברית ללימוד CCNA**: בונים רשת, מקלידים פקודות כמו בסיסקו אמיתי, ולומדים צעד אחר צעד.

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
| 🖥️ **מעבדה** | מחשבים, שרתים, סוויצ'ים 2960, סוויץ' L3 3650, נתבים 1941/2911/4321. גוררים, מחברים בכבלים, ומתחילים להגדיר. |
| ⌨️ **CLI כמו בסיסקו** | מצבי `>` `#` `(config)`, קיצורים (`sh ip int br`), השלמה ב-Tab, עזרה ב-`?`, הודעות שגיאה אמיתיות, `show run`, `copy run start`. |
| 📦 **סימולציה** | רואים חבילה עוברת ברשת: ARP, MAC חדש בכל נתב, TTL ותג VLAN על Trunk. |
| 🎓 **למידה** | 23 שיעורים לפי נושאים, 32 תרגילים עם בדיקה אוטומטית, "מצא את התקלה" ומחשבון וחידון Subnetting. |
| 🔗 **שיתוף** | שולחים מעבדה בקישור `netlab://`, או שומרים קובץ `.netlab` שנפתח בלחיצה כפולה. |
| 💾 **שמירה** | שמירה אוטומטית בדפדפן, ובאפליקציה גם לתיקייה שבוחרים. |

### נושאי CCNA שנתמכים

- **סוויצ'ים:** VLAN, Trunk ו-Native VLAN, DTP, STP / Rapid PVST+ (PortFast, BPDU Guard), EtherChannel (LACP/PAgP), Port Security, DHCP Snooping, DAI
- **ניתוב:** סטטי (כולל Floating ו-Default), OSPF (שכנים, DR/BDR, Cost, Areas, אימות), RIP, EIGRP, Router-on-a-stick, סוויץ' L3 עם SVI
- **שירותי IP:** DHCP (שרת ו-Relay), DNS, NAT / PAT / Static NAT, HSRP, NTP, Syslog, CDP / LLDP
- **אבטחה:** ACL (Standard, Extended, עם שם), סיסמאות, SSH ו-Telnet בין מכשירים
- **IPv6:** כתובות, ניתוב סטטי, OSPFv3 בסיסי, SLAAC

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
- **מצא את התקלה:** רשת שעבדה, ומישהו שינה בה דבר אחד. מוצאים ומתקנים עם `show`, `ping` וסימולציה.
- **Subnetting:** מחשבון וחידון שאלות.

> בכל התרגילים שער ברירת המחדל הוא הכתובת האחרונה ברשת (למשל `192.168.1.254`).

</div>

<div dir="rtl">

## 🚀 איך מתחילים

| איפה | מה עושים |
|---|---|
| 🌍 **דפדפן** (Mac / Windows / Linux) | מורידים את `NetLab.html` ופותחים אותו ב-Chrome, Edge או Safari. בלי התקנה. |
| 🌐 **שפה** | עברית או אנגלית: ⚙ הגדרות ← שפה. בפעם הראשונה השפה נבחרת לפי הדפדפן. |
| 🍎 **Mac** | אפליקציה (Electron). בונים עם `desktop/build.sh` (דורש Node.js), או מכניסים גרסה חדשה לאפליקציה קיימת עם `desktop/update-mac.sh`. |
| 🪟 **Windows** | אותה אפליקציה. `desktop/build.sh` בונה גם גרסת Windows. |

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

- אין אלחוט, VPN, QoS ו-BGP.
- אין פתיחה של קבצי `.pkt` מוצפנים של Packet Tracer.
- זה סימולטור ללימוד, לא אמולטור של IOS: הפקודות והפלט בנויים להיראות כמו בסיסקו, אבל לא כל פקודה קיימת.

</div>
