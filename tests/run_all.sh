#!/bin/bash
# מריץ את כל הבדיקות ומדפיס שורות שגיאה בלבד.
# קודם מוודא ש-NetLab.html בנוי מהקוד העדכני שב-src/.
cd "$(dirname "$0")"
python3 ../build.py --check || exit 1
for t in reg fz ft lay pdu3 nsel sm mn dk st nt imp2 t1 t1b t2 t2b t3 t4 t4b t4c t5 t5b t5c t6c t6d t7c t8 t8b t9 t9b t10; do
  echo "=== $t"; timeout 300 python3 $t.py 2>&1 | grep -iE "error|traceback|overlaps|page errors" | tail -3
done
