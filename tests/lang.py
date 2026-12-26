"""Copy of NetLab.html with a fixed language, for tests: python3 lang.py he|en OUT.html [IN.html]"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from build import csp
src = pathlib.Path(sys.argv[3] if len(sys.argv) > 3 else pathlib.Path(__file__).resolve().parent.parent / 'NetLab.html')
s = src.read_text(encoding='utf-8')
mark = "var LANG_FORCE = '';"
assert s.count(mark) == 1, 'LANG_FORCE not found'
pathlib.Path(sys.argv[2]).write_text(csp(s.replace(mark, "var LANG_FORCE = '%s';" % sys.argv[1])), encoding='utf-8')
