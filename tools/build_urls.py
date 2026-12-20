#!/usr/bin/env python3
"""The production addresses: sitemap.xml, robots.txt, and the old jwc.com.au addresses kept working.

Run from the repo root, after tools/build_pages.py:  python3 tools/build_urls.py
Python 3 only, no dependencies.

Vincent's review of update 5, and his answer MRT-V-2026-12-11-48 (11 Dec 2026):

  SAME_PAGE               /inspections/, /currently-renting/ and /rental-provider/ (the live site's addresses, already
                          published and indexed) show the page itself, not a redirect: <name>/index.html is the same
                          page as <name>.html, written here from it. Both addresses work; the canonical tag, every
                          internal link and the sitemap use the /<name>/ form. Edit <name>.html; this keeps the copy.
  <old path>/index.html   the live site's other addresses (/lease/, /project/fareham/ ...), whose page has a new name:
                          the page itself is served there too (Vincent, MRT-V-2026-12-12-52), a copy of the new page with
                          its relative addresses adjusted to the folder; its canonical stays the new page's address, so
                          search engines file both under the one page. /search/ is the Buy page; an old search for sold
                          (?sold=1) or rentals (?show_in_rental=true) goes on to Sold or Lease.
  404.html                for an old address that is not a fixed page (a listing: /real-estate/property/<id>/...):
                          forwards a listing to listing.html?id=<id>, anything else offers the main pages. The web
                          server shows it only when told to (nginx: error_page 404 /404.html;)
  sitemap.xml, robots.txt the production domain (site_url in data/site.json)
"""
import html, json, os, posixpath, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_pages as bp   # head(), foot(), SITE, the data

ROOT = bp.ROOT
SITE = bp.SITE.rstrip('/') + '/'
e = html.escape

# the live site's addresses (its menus and pages, read 11 Dec 2026) -> the page that replaces each
REDIRECTS = {
    'lease/': 'lease.html',
    'appraisal/': 'sell.html',
    'projects/': 'projects.html',
    'projects/page/2/': 'projects.html',
    'contact/': 'contact.html',
    'our-story/': 'team.html',
    'privacy-policy/': 'privacy.html',
    'properties/': 'buy.html',
    'search/': 'buy.html',          # the query decides: see SEARCH_JS
}
for p in bp.SITE_DATA['projects']:
    REDIRECTS[f"project/{p['slug']}/"] = f"projects/{p['slug']}.html"

# the live site's addresses that keep their name: the page itself is served there (Vincent, MRT-V-2026-12-11-48)
SAME_PAGE = ['inspections', 'currently-renting', 'rental-provider']

# /search/?show_in_sale=true&sold=1 was the sold results, ?show_in_rental=true the rentals, otherwise for sale
SEARCH_JS = ("var q=new URLSearchParams(location.search);"
             "var t=q.get('sold')==='1'?'sold.html':q.get('show_in_rental')==='true'?'lease.html':'buy.html';")


REL = re.compile(r'((?:href|src|action)=")(?!https?:|//|/|#|mailto:|tel:|data:|javascript:)([^"]*)"')


def served_at(old, new):
    """The page <new> served at the old address <old> (a folder): its relative addresses re-aimed from the old folder,
    so the same files load; the canonical and og:url stay the new page's. /search/: the Buy page, and an old search for
    sold or rentals goes on to Sold or Lease."""
    page = open(os.path.join(ROOT, new), encoding='utf-8').read()
    here, there = posixpath.dirname(new), old.rstrip('/')

    def aim(m):
        url = m.group(2)
        path, sep, rest = re.match(r'([^?#]*)([?#]?)(.*)', url).groups()
        if not path:
            return m.group(0)
        target = posixpath.normpath(posixpath.join(here, path))
        rel = posixpath.relpath(target, there)
        if path.endswith('/') and not rel.endswith('/'):
            rel += '/'
        return f'{m.group(1)}{rel}{sep}{rest}"'
    page = REL.sub(aim, page)
    page = re.sub(r'srcset="([^"]*)"', lambda m: 'srcset="' + ', '.join(
        REL.sub(aim, f'src="{part.strip().split(" ")[0]}"')[5:-1] + (' ' + ' '.join(part.strip().split(' ')[1:]) if len(part.strip().split(' ')) > 1 else '')
        for part in m.group(1).split(',')) + '"', page)
    if old == 'search/':
        page = page.replace('<head>', '<head>\n<script>' + SEARCH_JS
                            + "if(t!=='buy.html')location.replace('/'+t+location.hash);</script>", 1)
    return page


def not_found():
    page = bp.head('Page not found · JWC Property Group', 'The page you were looking for is not here.', '/', '404.html')
    page = page.replace('<link rel="canonical" href="' + SITE + '404.html">', '<meta name="robots" content="noindex">')
    redirects = json.dumps({'/' + k: '/' + v for k, v in REDIRECTS.items() if k != 'search/'})
    page += f'''<section class="page-hero">
  <div class="bg"><img src="/assets/img/facade.jpg" alt=""></div>
  <div class="page-hero-inner"><div class="container"><span class="eyebrow">Page not found</span><h1>This page is not here.</h1><p>It may have moved when our website was renewed.</p></div></div>
</section>
<section class="section section-paper">
  <div class="container">
    <div class="prose" id="not-found">
      <h3>The main pages</h3>
      <ul>
        <li><a href="/buy.html">Properties for sale</a></li>
        <li><a href="/lease.html">Properties for lease</a></li>
        <li><a href="/sold.html">Sold results</a></li>
        <li><a href="/inspections/">Open for inspection</a></li>
        <li><a href="/sell.html">Request an appraisal</a></li>
        <li><a href="/contact.html">Contact us</a>, or call <a href="tel:0390288592">03 9028 8592</a></li>
      </ul>
    </div>
  </div>
</section>
<script>
(function () {{
  // an address of the old site: a listing goes to its page here, a known page to its new address
  var p = location.pathname.replace(/\\/?$/, '/');
  var m = p.match(/^\\/real-estate\\/property\\/(\\d+)\\//);
  if (m) {{ location.replace('/listing.html?id=' + m[1]); return; }}
  var r = {redirects};
  if (r[p]) location.replace(r[p] + location.hash);
}})();
</script>
'''
    return page + bp.foot('/', data=False)


def same_page(name):
    """<name>.html gets the /<name>/ canonical; <name>/index.html is the same page one folder down (relative addresses
    given one more ../). The scripts find the site's root from their own address (data.js), so they work in both."""
    src = os.path.join(ROOT, name + '.html')
    page = open(src, encoding='utf-8').read()
    page = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{SITE}{name}/">', page)
    page = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{SITE}{name}/">', page)
    open(src, 'w', encoding='utf-8').write(page)
    down = re.sub(r'((?:href|src|action|srcset)=")(?!https?:|//|/|#|mailto:|tel:|data:|javascript:)([^"]*)"',
                  lambda m: f'{m.group(1)}../{m.group(2)}"', page)
    os.makedirs(os.path.join(ROOT, name), exist_ok=True)
    open(os.path.join(ROOT, name, 'index.html'), 'w', encoding='utf-8').write(down)


def pages():
    """The pages for the sitemap: every page of the site, not the listing page (its address takes an id), not 404."""
    out = ['']
    for top in sorted(os.listdir(ROOT)):
        if top.endswith('.html') and top not in ('index.html', 'listing.html', '404.html'):
            out.append(top[:-5] + '/' if top[:-5] in SAME_PAGE else top)
    for d in ('agents', 'projects', 'suburbs'):
        out += [f'{d}/{f}' for f in sorted(os.listdir(os.path.join(ROOT, d))) if f.endswith('.html') and f != 'index.html']
    return out


def main():
    for old, new in REDIRECTS.items():
        assert os.path.exists(os.path.join(ROOT, new)), f'{old} -> {new}: no such page'
        d = os.path.join(ROOT, old)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(served_at(old, new))
    open(os.path.join(ROOT, '404.html'), 'w', encoding='utf-8').write(not_found())
    for name in SAME_PAGE:
        same_page(name)
    urls = pages()
    open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{e(SITE + u)}</loc></url>\n' for u in urls) + '</urlset>\n')
    open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
    print(f'{len(SAME_PAGE)} pages also at /<name>/, {len(REDIRECTS)} old addresses serving their page, 404.html, sitemap.xml with {len(urls)} pages on {SITE}')
    # the pages written here (404.html above all) get the version in their stylesheet and script addresses too
    import harden
    harden.main()
    import stamp_assets
    stamp_assets.main()


if __name__ == '__main__':
    main()
