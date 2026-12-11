#!/usr/bin/env python3
"""The production addresses: sitemap.xml, robots.txt, and the old jwc.com.au addresses kept working.

Run from the repo root, after tools/build_pages.py:  python3 tools/build_urls.py
Python 3 only, no dependencies.

Vincent's review of update 5 (11 Dec 2026): the sitemap pointed at GitHub Pages, and the live site's addresses
(/inspections/, /lease/, /project/fareham/ ...) would all break, because the new site's pages are files such as
inspections.html. The site keeps its .html addresses, and every old address forwards to its new page:

  <old path>/index.html   a small forwarding page at each old address (works on any web server, no settings);
                          it keeps a #part of the address, and /search/?... goes to Buy, Lease or Sold as the
                          old search asked
  404.html                for an old address that is not a fixed page (a listing: /real-estate/property/<id>/...):
                          forwards a listing to listing.html?id=<id>, anything else offers the main pages. The web
                          server shows it only when told to (nginx: error_page 404 /404.html;)
  tools/redirects.nginx.conf   the same forwarding as permanent (301) redirects, for the web server if preferred;
                          then the forwarding pages above are never reached and do no harm
  sitemap.xml, robots.txt the production domain (site_url in data/site.json)
"""
import html, json, os, sys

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
    'inspections/': 'inspections.html',
    'rental-provider/': 'rental-provider.html',
    'currently-renting/': 'currently-renting.html',
    'our-story/': 'team.html',
    'privacy-policy/': 'privacy.html',
    'properties/': 'buy.html',
    'search/': 'buy.html',          # the query decides: see SEARCH_JS
}
for p in bp.SITE_DATA['projects']:
    REDIRECTS[f"project/{p['slug']}/"] = f"projects/{p['slug']}.html"

# /search/?show_in_sale=true&sold=1 was the sold results, ?show_in_rental=true the rentals, otherwise for sale
SEARCH_JS = ("var q=new URLSearchParams(location.search);"
             "var t=q.get('sold')==='1'?'sold.html':q.get('show_in_rental')==='true'?'lease.html':'buy.html';")


def stub(old, new):
    """A forwarding page at the old address. Root-relative links, so it works on www and on dev alike."""
    target = f"'/{new}'" if old != 'search/' else "'/'+t"
    pre = SEARCH_JS if old == 'search/' else ''
    return f'''<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>This page has moved · JWC Property Group</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{SITE}{new}">
<script>{pre}location.replace({target}+location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=/{new}"></noscript>
</head>
<body style="font-family:system-ui,sans-serif;padding:2rem">
<p>This page has moved: <a href="/{new}">continue to the new page</a>.</p>
</body>
</html>
'''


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
        <li><a href="/inspections.html">Open for inspection</a></li>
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


def nginx():
    lines = ['# Permanent redirects from the old jwc.com.au addresses (tools/build_urls.py writes this file).',
             '# Inside the server { } block of www.jwc.com.au. Optional: the forwarding pages in the site do the same.',
             '',
             'error_page 404 /404.html;',
             '',
             '# a listing of the old site: /real-estate/property/<id>/<address>/',
             'location ~ ^/real-estate/property/(\\d+)/ { return 301 /listing.html?id=$1; }',
             '',
             '# the old search: sold results, rentals, otherwise for sale',
             'location = /search/ {',
             '    if ($arg_sold = "1") { return 301 /sold.html; }',
             '    if ($arg_show_in_rental = "true") { return 301 /lease.html; }',
             '    return 301 /buy.html;',
             '}',
             '']
    for old, new in REDIRECTS.items():
        if old == 'search/':
            continue
        lines.append(f'location = /{old} {{ return 301 /{new}; }}')
        lines.append(f'location = /{old.rstrip("/")} {{ return 301 /{new}; }}')
    return '\n'.join(lines) + '\n'


def pages():
    """The pages for the sitemap: every page of the site, not the listing page (its address takes an id), not 404."""
    out = ['']
    for top in sorted(os.listdir(ROOT)):
        if top.endswith('.html') and top not in ('index.html', 'listing.html', '404.html'):
            out.append(top)
    for d in ('agents', 'projects', 'suburbs'):
        out += [f'{d}/{f}' for f in sorted(os.listdir(os.path.join(ROOT, d))) if f.endswith('.html') and f != 'index.html']
    return out


def main():
    for old, new in REDIRECTS.items():
        assert os.path.exists(os.path.join(ROOT, new)), f'{old} -> {new}: no such page'
        d = os.path.join(ROOT, old)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(stub(old, new))
    open(os.path.join(ROOT, '404.html'), 'w', encoding='utf-8').write(not_found())
    open(os.path.join(ROOT, 'tools', 'redirects.nginx.conf'), 'w', encoding='utf-8').write(nginx())
    urls = pages()
    open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{e(SITE + u)}</loc></url>\n' for u in urls) + '</urlset>\n')
    open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
    print(f'{len(REDIRECTS)} old addresses forwarded, 404.html, sitemap.xml with {len(urls)} pages on {SITE}')


if __name__ == '__main__':
    main()
