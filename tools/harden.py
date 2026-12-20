#!/usr/bin/env python3
"""Keeps the pages within a strict Content-Security-Policy (security scan of 20 Dec 2026, JWC-SEC-2026-12-20-01):
nothing in a page runs or styles from inside the page itself, and nothing loads from another address except what
the policy names.

For every page (all .html outside .git, .github and tools):
  1. The Google Fonts lines go: the fonts are served from assets/fonts (the @font-face block at the top of
     assets/css/styles.css).
  2. Every style="..." attribute becomes a class, is-<6 characters of the style's md5>, with the same declarations
     (marked !important, as an inline style always won). The classes are written into the block between
     "INLINE STYLES" and "END INLINE STYLES" at the end of assets/css/styles.css. A class is never removed from
     that block, because scripts may use it (render.js uses is-a4e0a4, margin-top:18px).
  3. Every inline <script> (other than JSON-LD data, which never runs) moves to assets/js/inline-<md5>.js and the
     page loads it from there.
  4. A form posting to Formspree without Formspree's hidden spam trap (_gotcha) gets one; most forms have it already.

Safe to run again: a page already done is left as it is. tools/build_pages.py and tools/build_urls.py call it at
their end, before stamp_assets.py.
"""
import hashlib, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {'.git', '.github', 'tools', 'node_modules'}
CSS = os.path.join(ROOT, 'assets', 'css', 'styles.css')
START, END = '/* INLINE STYLES (tools/harden.py', '/* END INLINE STYLES */'

FONT_LINES = re.compile(r'[ \t]*<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"(?: crossorigin)?>\n'
                        r'|[ \t]*<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">\n')
TAG = re.compile(r'<[a-zA-Z][^<>]*?\sstyle="([^"]*)"[^<>]*>')
SCRIPT = re.compile(r'<script(?P<attrs>(?:\s+[^>]*)?)>(?P<body>.*?)</script>', re.S)
FORM = re.compile(r'(<form\b[^>]*action="https://formspree\.io/[^"]*"[^>]*>)')
TRAP = '<input type="text" name="_gotcha" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">'
# styles that scripts write into the page (render.js) are kept in the block even when no page has them
KNOWN = ['margin-top:18px']


def norm(style):
    return ';'.join(p.strip() for p in style.strip().strip(';').split(';') if p.strip())


def cls(style):
    return 'is-' + hashlib.md5(norm(style).encode()).hexdigest()[:6]


def css_rule(style):
    decl = ';'.join(d + ' !important' for d in norm(style).split(';'))
    return '.%s{%s}' % (cls(style), decl)


def depth_prefix(path):
    rel = os.path.relpath(os.path.dirname(path), ROOT)
    return '' if rel == '.' else '../' * (rel.count(os.sep) + 1)


def fix_page(path, styles):
    s = open(path, encoding='utf-8').read()
    o = s
    s = FONT_LINES.sub('', s)

    def tag(m):
        t = m.group(0)
        st = m.group(1)
        if not norm(st):
            return t.replace(' style="%s"' % st, '')
        styles.add(norm(st))
        c = cls(st)
        t = t.replace(' style="%s"' % st, '')
        if re.search(r'\sclass="', t):
            return re.sub(r'(\sclass=")([^"]*)"', lambda k: '%s%s %s"' % (k.group(1), k.group(2), c), t, count=1)
        return re.sub(r'^(<[a-zA-Z][^\s>/]*)', r'\1 class="%s"' % c, t)
    s = TAG.sub(tag, s)

    def script(m):
        attrs, body = m.group('attrs') or '', m.group('body')
        if 'src=' in attrs or 'application/ld+json' in attrs or not body.strip():
            return m.group(0)
        code = body.strip('\n') + '\n'
        name = 'inline-%s.js' % hashlib.md5(code.encode()).hexdigest()[:8]
        with open(os.path.join(ROOT, 'assets', 'js', name), 'w', encoding='utf-8') as f:
            f.write('/* moved out of a page by tools/harden.py, so the pages run no script from inside themselves */\n' + code)
        pre = '/' if '"/assets/' in s else depth_prefix(path)   # 404.html is served at any address: it uses /assets/
        return '<script%s src="%sassets/js/%s"></script>' % (attrs, pre, name)
    s = SCRIPT.sub(script, s)

    def form(m):   # only a form that has no spam trap of its own yet
        end = s.find('</form>', m.end())
        return m.group(1) if '_gotcha' in s[m.end():end if end > 0 else None] else m.group(1) + TRAP
    s = FORM.sub(form, s)
    if s != o:
        open(path, 'w', encoding='utf-8').write(s)
        return True
    return False


def write_block(styles):
    css = open(CSS, encoding='utf-8').read()
    have = set()
    if START in css:
        a = css.index(START)
        b = css.index(END, a) + len(END)
        have = set(re.findall(r'^\.is-[0-9a-f]{6}\{(.*)\}$', css[a:b], re.M))
        have = {';'.join(d.replace(' !important', '') for d in h.split(';')) for h in have}
        css = css[:a].rstrip('\n') + '\n' + css[b:].lstrip('\n')
    allst = sorted(have | styles | {norm(k) for k in KNOWN})
    block = (START + ': the pages\' former style attributes as classes; never remove one, scripts may use it) */\n'
             + '.hp-field{position:absolute !important;left:-10000px !important;width:1px;height:1px;overflow:hidden}\n'
             + '\n'.join(css_rule(st) for st in allst) + '\n' + END + '\n')
    css = css.rstrip('\n') + '\n\n' + block
    open(CSS, 'w', encoding='utf-8').write(css)
    return len(allst)


def main():
    styles, changed = set(), 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for n in files:
            if n.endswith('.html'):
                changed += fix_page(os.path.join(d, n), styles)
    n = write_block(styles)
    print('harden: %d pages changed, %d style classes' % (changed, n))


if __name__ == '__main__':
    main()
