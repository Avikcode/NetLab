#!/usr/bin/env python3
"""בונה את NetLab.html מקבצי המקור שבתיקייה src/.

  python3 build.py          בונה מחדש את NetLab.html
  python3 build.py --check  רק בודק ש-NetLab.html מעודכן (לא כותב כלום)
  python3 build.py --i18n-missing  מחרוזות עבריות שאין להן עדיין אנגלית (ראו i18n.py)

src/index.html  - שלד הדף (head, סרגל הכפתורים, svg)
src/styles.css  - העיצוב הבסיסי
src/js/NN-*.js  - הקוד (וגם NN-*.css: עיצוב שמוזרק במקומו בסדר). הקבצים מחוברים לפי סדר המספרים, וכולם רצים
                  באותו scope גלובלי (כמו שהיה בקובץ האחד), אז הסדר חשוב:
                  כל קובץ יכול לעטוף פונקציות מהקבצים שלפניו.
"""
import base64
import hashlib
import json
import i18n
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'NetLab.html'


def read(p):
    return p.read_text(encoding='utf-8').rstrip('\n')


W = i18n.Wrapper()


def csp(page):
    """page with the Content-Security-Policy of its own <script> (also used by tests/lang.py)"""
    a, z = page.index('<script>') + 8, page.rindex('</script>')
    h = base64.b64encode(hashlib.sha256(page[a:z].encode('utf-8')).digest()).decode()
    rule = ("default-src 'none'; script-src 'sha256-%s'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; "
            "img-src data: blob:; media-src data: blob:; connect-src https://api.github.com; base-uri 'none'; form-action 'none'") % h
    return re.sub(r'(http-equiv="Content-Security-Policy" content=")[^"]*', lambda m: m[1] + rule, page, count=1)


def part(p):
    # a .css file in src/js is injected at its place in the order, so it
    # overrides styles that earlier features injected
    if p.suffix == '.css':
        return 'document.head.insertAdjacentHTML(\'beforeend\', %s);' % json.dumps('<style>' + read(p) + '</style>', ensure_ascii=False)
    return W.js(read(p))


def build():
    global MISSING
    W.__init__()
    page = read(SRC / 'index.html')
    js = '\n'.join(part(p) for p in sorted((SRC / 'js').glob('*.*')) if p.suffix in ('.js', '.css'))
    table, MISSING = i18n.table(W, i18n.load(SRC / 'i18n' / 'en.json'), W.html_texts(page))
    if js.count('/*@@I18N@@*/') != 1:
        sys.exit('build: /*@@I18N@@*/ must appear exactly once (src/js/00-i18n.js)')
    js = js.replace('/*@@I18N@@*/', table)
    for mark, body in (('/*@@CSS@@*/', read(SRC / 'styles.css')), ('/*@@JS@@*/', js)):
        if page.count(mark) != 1:
            sys.exit(f'build: {mark} must appear exactly once in src/index.html')
        page = page.replace(mark, body)
    if page.count('@@CSP@@') != 1:
        sys.exit('build: @@CSP@@ must appear exactly once in src/index.html')
    return csp(page) + '\n'


def main():
    html = build()
    if '--i18n-missing' in sys.argv:
        print(json.dumps(MISSING, ensure_ascii=False, indent=0))
        return
    if '--check' in sys.argv:
        ok = OUT.exists() and OUT.read_text(encoding='utf-8') == html
        print('NetLab.html is up to date' if ok else 'NetLab.html is out of date: run python3 build.py')
        sys.exit(0 if ok else 1)
    OUT.write_text(html, encoding='utf-8')
    print(f'built {OUT.name} ({len(html.encode("utf-8")):,} bytes)' + (f', {len(MISSING)} strings without English' if MISSING else ''))


if __name__ == '__main__':
    main()
