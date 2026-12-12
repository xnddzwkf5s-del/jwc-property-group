#!/usr/bin/env python3
"""Puts a version on every stylesheet and script address in the site's pages: assets/css/styles.css becomes
assets/css/styles.css?v=<first 10 characters of the file's md5>.

Why: the server sends these files with "Cache-Control: max-age=2592000, public, immutable", so a browser keeps
its copy for 30 days and does not ask again. Without a version in the address, a browser that had the old
styles.css kept it after a change and showed the new pages with the old look (Holger's Safari, 13 Dec 2026, after
Design v2 went live). With the version, a changed file has a new address and is fetched at once; an unchanged
file keeps its address and stays cached.

Run after tools/build_pages.py and tools/build_urls.py (build_pages.py calls it at its end). Safe to run again:
an existing ?v= is replaced.
"""
import hashlib, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {'.git', '.github', 'tools', 'node_modules'}
REF = re.compile(r'''((?:href|src)=["'])((?:\.\./)*|/)?(assets/(?:css|js)/[A-Za-z0-9_.-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?(["'])''')


def version(rel):
    with open(os.path.join(ROOT, rel), 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()[:10]


def main():
    cache, pages, refs = {}, 0, 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for n in files:
            if not n.endswith('.html'):
                continue
            p = os.path.join(d, n)
            s = open(p, encoding='utf-8').read()

            def sub(m):
                nonlocal refs
                rel = m.group(3)
                if not os.path.exists(os.path.join(ROOT, rel)):
                    return m.group(0)
                if rel not in cache:
                    cache[rel] = version(rel)
                refs += 1
                return f'{m.group(1)}{m.group(2) or ""}{rel}?v={cache[rel]}{m.group(4)}'

            t = REF.sub(sub, s)
            if t != s:
                open(p, 'w', encoding='utf-8').write(t)
                pages += 1
    print(f'Stamped {refs} stylesheet and script addresses ({pages} pages changed): ' +
          ', '.join(f'{k}?v={v}' for k, v in sorted(cache.items())))


if __name__ == '__main__':
    main()
