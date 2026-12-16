# NetLab

פתח את `NetLab.html` בדפדפן, או הפעל אותו עם Claude Code (ראה `CLAUDE.md`).

## מבנה הפרויקט
- `NetLab.html` – האפליקציה המוכנה (קובץ אחד, נפתח בדפדפן). **נוצר אוטומטית – לא לערוך ידנית.**
- `src/` – קוד המקור: `index.html` (שלד), `styles.css` (עיצוב), `js/` (קובץ לכל נושא, לפי סדר).
- `build.py` – מחבר את `src/` ל-`NetLab.html`: `python3 build.py`
- `tests/` – בדיקות בדפדפן אמיתי.
- `desktop/` – בניית אפליקציית Windows/Mac (אופציונלי).

## עבודה עם Claude Code
1. התקן את אפליקציית Claude לשולחן העבודה ופתח את לשונית **Code** (או התקן את ה-CLI: `curl -fsSL https://claude.ai/install.sh | bash`).
2. בחר את התיקייה הזאת (`NetLab`).
3. תכתוב לו בעברית מה אתה רוצה, למשל: "תעשה סרגל ציוד בצד עם אייקונים גדולים". הוא קורא את `CLAUDE.md` לבד.
4. בדיקות: `cd tests && ./run_all.sh` (דורש Python, `pip install playwright` ואז `playwright install chromium`).
