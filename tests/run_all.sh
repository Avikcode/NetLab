#!/bin/bash
# מריץ את כל הבדיקות ומדפיס שורות שגיאה בלבד, פעם בעברית ופעם באנגלית.
# קודם מוודא ש-NetLab.html בנוי מהקוד העדכני שב-src/.
#   ./run_all.sh        שתי השפות
#   ./run_all.sh he     רק עברית
cd "$(dirname "$0")"
python3 ../build.py --check || exit 1
for L in ${1:-he en}; do
  T="$(mktemp -d)/NetLab-$L.html"; python3 lang.py $L "$T"; export NETLAB_HTML="$T"
  echo "##### $L"
  for t in reg fz ft lay pdu3 nsel sm mn dk st nt imp2 t1 t1b t2 t2b t3 t4 t4b t4c t5 t5b t5c t6c t6d t7c t8 t8b t9 t9b t10 learn3 lessons faults update tools12 langswitch dhcp2 vlanno liveports toolbar ospf_all portip safari ccna_all ccna_beh ccna_topics ccna_labs hints palette badip starthint modes native1 tabkey xss fixes161; do
    echo "=== $t"; timeout 300 ${PY:-python3} $t.py 2>&1 | grep -iE "error|traceback|overlaps|page errors|FAIL|^BAD" | tail -3
  done
done
