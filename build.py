#!/usr/bin/env python3
"""בונה את NetLab.html מקבצי המקור שבתיקייה src/.

  python3 build.py          בונה מחדש את NetLab.html
  python3 build.py --check  רק בודק ש-NetLab.html מעודכן (לא כותב כלום)

src/index.html  - שלד הדף (head, סרגל הכפתורים, svg)
src/styles.css  - העיצוב הבסיסי
src/js/NN-*.js  - הקוד (וגם NN-*.css: עיצוב שמוזרק במקומו בסדר). הקבצים מחוברים לפי סדר המספרים, וכולם רצים
                  באותו scope גלובלי (כמו שהיה בקובץ האחד), אז הסדר חשוב:
                  כל קובץ יכול לעטוף פונקציות מהקבצים שלפניו.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'NetLab.html'


def read(p):
    return p.read_text(encoding='utf-8').rstrip('\n')


def part(p):
    # a .css file in src/js is injected at its place in the order, so it
    # overrides styles that earlier features injected
    if p.suffix == '.css':
        return 'document.head.insertAdjacentHTML(\'beforeend\', %s);' % json.dumps('<style>' + read(p) + '</style>', ensure_ascii=False)
    return read(p)


def build():
    page = read(SRC / 'index.html')
    js = '\n'.join(part(p) for p in sorted((SRC / 'js').glob('*.*')) if p.suffix in ('.js', '.css'))
    for mark, body in (('/*@@CSS@@*/', read(SRC / 'styles.css')), ('/*@@JS@@*/', js)):
        if page.count(mark) != 1:
            sys.exit(f'build: {mark} must appear exactly once in src/index.html')
        page = page.replace(mark, body)
    return page + '\n'


def main():
    html = build()
    if '--check' in sys.argv:
        ok = OUT.exists() and OUT.read_text(encoding='utf-8') == html
        print('NetLab.html is up to date' if ok else 'NetLab.html is out of date: run python3 build.py')
        sys.exit(0 if ok else 1)
    OUT.write_text(html, encoding='utf-8')
    print(f'built {OUT.name} ({len(html.encode("utf-8")):,} bytes)')


if __name__ == '__main__':
    main()
