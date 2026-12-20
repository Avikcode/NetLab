"""Hebrew / English for NetLab (used by build.py).

The code in src/ is written in Hebrew. At build time every JS string that
contains Hebrew is wrapped so it can be shown in English:

  'שלום'            ->  __t('שלום', 12)          (12 = index in the English table)
  `שלום ${x}`       ->  __T(13)`שלום ${x}`       (English: "Hello {}")
  {'מפתח': 1}       ->  {[__t('מפתח', 14)]: 1}

The English text lives in src/i18n/en.json: {"Hebrew text": "English text"}.
For a template literal the key is its text with every ${...} written as {},
and the English uses {} (in order) or {0} {1} (by position).
Static text in src/index.html is translated at start-up (key = trimmed text).

  python3 build.py --i18n-missing   lists strings that have no English yet
"""
import json
import re

HEB = re.compile(r'[֐-׿]')
ID = re.compile(r'[A-Za-z0-9_$\u0080-￿]')
# after one of these a "/" starts a regex, not a division
REGEX_AFTER_WORD = {'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await'}


def cook(raw):
    """JS string escapes -> text (enough for the strings in this project)."""
    out, i = [], 0
    while i < len(raw):
        c = raw[i]
        if c != '\\':
            out.append(c); i += 1; continue
        n = raw[i + 1]
        i += 2
        if n in 'nrtbfv0':
            out.append({'n': '\n', 'r': '\r', 't': '\t', 'b': '\b', 'f': '\f', 'v': '\v', '0': '\0'}[n])
        elif n == 'x':
            out.append(chr(int(raw[i:i + 2], 16))); i += 2
        elif n == 'u':
            if raw[i] == '{':
                j = raw.index('}', i); out.append(chr(int(raw[i + 1:j], 16))); i = j + 1
            else:
                out.append(chr(int(raw[i:i + 4], 16))); i += 4
        elif n == '\n':
            pass
        else:
            out.append(n)
    return ''.join(out)


class Wrapper:
    def __init__(self):
        self.keys = []      # index -> Hebrew key
        self.index = {}

    def key(self, text):
        if text not in self.index:
            self.index[text] = len(self.keys)
            self.keys.append(text)
        return self.index[text]

    # ------------------------------------------------------------------ JS
    def js(self, src):
        out, i = self._code(src, 0, False)
        return ''.join(out)

    def _code(self, s, i, in_template):
        """Copy code from i. In a ${...} stop at the matching }; returns (parts, index after)."""
        out = []
        depth = 0
        last = ''          # last significant token ('' = start)
        n = len(s)
        while i < n:
            c = s[i]
            if c in ' \t\r\n':
                out.append(c); i += 1; continue
            if s.startswith('//', i):
                j = s.find('\n', i); j = n if j < 0 else j
                out.append(s[i:j]); i = j; continue
            if s.startswith('/*', i):
                j = s.index('*/', i) + 2
                out.append(s[i:j]); i = j; continue
            if c in '\'"':
                j = i + 1
                while s[j] != c:
                    j += 2 if s[j] == '\\' else 1
                raw = s[i + 1:j]
                lit = s[i:j + 1]
                i = j + 1
                if HEB.search(raw):
                    k = self.key(cook(raw))
                    m = re.match(r'\s*', s[i:])
                    nxt = s[i + m.end():i + m.end() + 1]
                    if last in ('{', ',') and nxt == ':' and not s.startswith('::', i + m.end()):
                        lit = '[__t(%s, %d)]' % (lit, k)       # object key -> computed key
                    else:
                        lit = '__t(%s, %d)' % (lit, k)
                out.append(lit); last = 'str'; continue
            if c == '`':
                parts, i = self._template(s, i)
                out.extend(parts); last = 'str'; continue
            if c == '/' and (last == '' or (last not in ('id', 'num', 'str', ')', ']', '}') )):
                j = i + 1
                cls = False
                while True:
                    ch = s[j]
                    if ch == '\\':
                        j += 2; continue
                    if ch == '[':
                        cls = True
                    elif ch == ']':
                        cls = False
                    elif ch == '/' and not cls:
                        break
                    elif ch == '\n':
                        raise SyntaxError('i18n: unterminated regex near: ' + s[i:i + 60])
                    j += 1
                j += 1
                while j < n and s[j].isalpha():
                    j += 1
                out.append(s[i:j]); i = j; last = 'num'; continue
            if ID.match(c):
                j = i
                while j < n and ID.match(s[j]):
                    j += 1
                w = s[i:j]
                out.append(w); i = j
                last = 'op' if w in REGEX_AFTER_WORD else ('num' if c.isdigit() else 'id')
                continue
            if c == '{':
                depth += 1
            elif c == '}':
                if in_template and depth == 0:
                    return out, i
                depth -= 1
            out.append(c); i += 1
            last = c if c in '{,)]}(' else 'op'
            if c == '.' and i < n and s[i] == '.':
                last = 'op'
        if in_template:
            raise SyntaxError('i18n: unterminated ${')
        return out, i

    def _template(self, s, i):
        """s[i] == '`'. Returns (parts, index after the closing `)."""
        body = ['`']
        statics, cur = [], []
        j = i + 1
        while True:
            ch = s[j]
            if ch == '\\':
                body.append(s[j:j + 2]); cur.append(s[j:j + 2]); j += 2; continue
            if ch == '`':
                body.append('`'); j += 1; break
            if s.startswith('${', j):
                statics.append(''.join(cur)); cur = []
                inner, j = self._code(s, j + 2, True)
                body.append('${'); body.extend(inner); body.append('}')
                j += 1
                continue
            body.append(ch); cur.append(ch); j += 1
        statics.append(''.join(cur))
        if any(HEB.search(x) for x in statics):
            k = self.key('{}'.join(cook(x) for x in statics))
            return ['__T(%d)' % k] + body, j
        return body, j

    # ---------------------------------------------------------------- HTML
    def html_texts(self, page):
        """Hebrew text nodes and title/placeholder/aria-label values in the static page."""
        import html as H
        found = []
        body = re.sub(r'<(script|style)\b.*?</\1>', '', page, flags=re.S)
        for m in re.finditer(r'>([^<>]+)<', body):
            t = H.unescape(m.group(1)).strip()
            if HEB.search(t):
                found.append(t)
        for m in re.finditer(r'\b(?:title|placeholder|aria-label|content)="([^"]*)"', body):
            t = H.unescape(m.group(1)).strip()
            if HEB.search(t):
                found.append(t)
        return found


def load(path):
    try:
        return json.loads(path.read_text(encoding='utf-8'))
    except FileNotFoundError:
        return {}


def table(w, en, html_keys):
    """JS source for the English table and the page-text map."""
    arr = [en.get(k) for k in w.keys]
    page = {k: en[k] for k in html_keys if k in en}
    missing = [k for k in w.keys if k not in en] + [k for k in html_keys if k not in en]
    js = 'I18N_EN = %s;\nI18N_PAGE = %s;' % (json.dumps(arr, ensure_ascii=False, indent=0), json.dumps(page, ensure_ascii=False, indent=0))
    return js, missing
