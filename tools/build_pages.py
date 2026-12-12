#!/usr/bin/env python3
"""Build the agent, project and "Selling in ..." pages.

Run from the repo root:  python3 tools/build_pages.py
Python 3 only, no dependencies. This is a convenience for the three sets of
near-identical pages below; the site itself has no build step and every page
here is plain HTML that can also be edited by hand.

  agents/    one page per team member that has "profileUrl" in the data
  projects/  one page per project in data/site.json
  suburbs/   one page per suburb with eight or more sold results

Listings, sold results and figures on these pages are NOT written into the
HTML. They are drawn in the browser from window.JWC (assets/js/data.js), the
same as the rest of the site, so they follow the live data.
"""
import html, json, os, re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_DATA = json.load(open(os.path.join(ROOT, 'data', 'site.json'), encoding='utf-8'))
DATA = json.load(open(os.path.join(ROOT, 'assets', 'data', 'mock.json'), encoding='utf-8'))
SITE = SITE_DATA['site_url']
FORM = 'https://formspree.io/f/xjgaeynz'
HP = '<p class="hp" aria-hidden="true"><label>Leave this field empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></p>'
e = html.escape
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def head(title, desc, pre, path, current='', image='assets/img/hero.jpg'):
    cur = lambda k: ' aria-current="page"' if k == current else ''
    return f'''<!DOCTYPE html>
<html lang="en-AU">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc[:158])}">
  <link rel="canonical" href="{SITE}{path}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc[:158])}">
  <meta property="og:image" content="{SITE}{image}">
  <link rel="icon" type="image/png" href="{pre}assets/img/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&amp;family=Manrope:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{pre}assets/css/styles.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="header-inner">
    <a class="logo" href="{pre}index.html" aria-label="JWC Property Group home">
      <img src="{pre}assets/img/logo-navy.png" alt="JWC" width="266" height="88"><span class="logo-word">Property Group</span>
    </a>
    <nav class="nav" aria-label="Primary">
      <a href="{pre}buy.html"{cur('buy')}>Buy</a>
      <a href="{pre}sell.html"{cur('sell')}>Sell</a>
      <a href="{pre}sold.html"{cur('sold')}>Sold</a>
      <a href="{pre}lease.html"{cur('lease')}>Lease</a>
      <a href="{pre}projects.html"{cur('projects')}>Projects</a>
      <a href="{pre}team.html"{cur('team')}>Team</a>
      <a href="{pre}contact.html"{cur('contact')}>Contact</a>
      <a class="nav-extra" href="{pre}sell.html">Free appraisal</a>
      <a class="nav-extra" href="tel:0390288592">Call 03 9028 8592</a>
    </nav>
    <div class="header-actions">
      <a class="header-tel" href="tel:0390288592">03 9028 8592</a>
      <a class="header-cta" href="{pre}sell.html">Free appraisal</a>
    </div>
    <button class="menu-toggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>

<main id="main">
'''


def foot(pre, data=True):
    scripts = f'<script src="{pre}assets/js/data.js"></script>\n<script src="{pre}assets/js/render.js"></script>\n' if data else ''
    return f'''</main>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="{pre}assets/img/logo.png" alt="JWC Property Group" width="266" height="88">
        <p>Shop 1, 209 Toorak Road<br>South Yarra VIC 3141</p>
        <p><a href="tel:0390288592">03 9028 8592</a><br><a href="mailto:info@jwc.com.au">info@jwc.com.au</a></p>
      </div>
      <div class="footer">
        <h4>Buy</h4>
        <ul>
          <li><a href="{pre}buy.html">Properties for sale</a></li>
          <li><a href="{pre}inspections/">Open for inspection</a></li>
          <li><a href="{pre}projects.html">Current projects</a></li>
        </ul>
      </div>
      <div class="footer">
        <h4>Sell</h4>
        <ul>
          <li><a href="{pre}sell.html">Request an appraisal</a></li>
          <li><a href="{pre}sold.html">Sold properties</a></li>
        </ul>
      </div>
      <div class="footer">
        <h4>Lease</h4>
        <ul>
          <li><a href="{pre}lease.html">Properties for lease</a></li>
          <li><a href="{pre}rental-provider/">Lease my property</a></li>
          <li><a href="{pre}currently-renting/">Current renters</a></li>
        </ul>
      </div>
      <div class="footer">
        <h4>About</h4>
        <ul>
          <li><a href="{pre}team.html">Our team</a></li>
          <li><a href="{pre}contact.html">Contact us</a></li>
          <li><a href="{pre}privacy.html">Privacy policy</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> JWC Property Group Pty Ltd · ABN 19 616 974 086</span>
      <span class="footer-social"><a href="https://www.facebook.com/JWCPropertyGroup" target="_blank" rel="noopener">Facebook</a><a href="https://www.instagram.com/jwcpropertygroup/" target="_blank" rel="noopener">Instagram</a><a href="https://www.linkedin.com/company/jwc-property-group/" target="_blank" rel="noopener">LinkedIn</a><a href="https://www.youtube.com/@jwcpropertygroup1092" target="_blank" rel="noopener">YouTube</a><a href="https://maps.google.com/?q=209+Toorak+Road+South+Yarra+VIC" target="_blank" rel="noopener">Find us</a></span>
    </div>
  </div>
</footer>
{scripts}<script src="{pre}assets/js/main.js"></script>
</body>
</html>
'''


def form(subject, thanks, fields, button, intro=''):
    return f'''<form class="form-card" action="{FORM}" method="POST" data-thanks="{e(thanks)}">
          <input type="hidden" name="_subject" value="{e(subject)}">
          {HP}{intro}
          <div class="form-grid">{fields}</div>
          <div class="form-note">Prefer to talk? Call <a href="tel:0390288592" style="text-decoration:underline">03 9028 8592</a>.</div>
          <button class="btn btn-brass btn-block" type="submit" style="margin-top:18px">{button}</button>
        </form>'''


CONTACT_FIELDS = '''
            <div class="field"><label for="first">First name</label><input id="first" name="first_name" autocomplete="given-name" required></div>
            <div class="field"><label for="last">Last name</label><input id="last" name="last_name" autocomplete="family-name" required></div>
            <div class="field"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" required></div>
            <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>'''


def paras(text):
    xs = text if isinstance(text, list) else [x for x in re.split(r'\n\s*\n', text or '') if x.strip()]
    return ''.join(f'<p>{e(x)}</p>' for x in xs)


def fmt_phone(p):
    d = re.sub(r'\D', '', p or '')
    return f'{d[:4]} {d[4:7]} {d[7:]}' if len(d) == 10 else (p or '')


def agents():
    out = os.path.join(ROOT, 'agents'); os.makedirs(out, exist_ok=True); n = 0
    for a in DATA['team']:
        if not a.get('profileUrl'): continue
        name, first = a['name'], a['name'].split()[0]
        f = form(f'JWC website — message for {name}', f'Thank you. Your message is with {first}, who will be in touch shortly.',
                 CONTACT_FIELDS + '\n            <div class="field full"><label for="topic">I would like to talk about</label><select id="topic" name="topic"><option>Selling my property</option><option>Buying</option><option>Leasing out my property</option><option>Renting</option><option>Something else</option></select></div>\n            <div class="field full"><label for="note">Message (optional)</label><textarea id="note" name="message" rows="3"></textarea></div>',
                 f'Send to {e(first)}', f'<h2 class="form-title">Send {e(first)} a message</h2>')
        body = f'''<section class="prop-top section-paper" style="padding-bottom:90px">
  <div class="container">
    <a class="crumb" href="../team.html#team">&larr; Our team</a>
    <div class="agent-layout">
      <div class="agent-photo"><img src="../{a['photo']}" alt="{e(name)}"></div>
      <div class="prop-main">
        <span class="eyebrow">{e(a['role'])}</span>
        <h1>{e(name)}</h1>
        <div class="prop-links" style="margin:22px 0 30px"><a class="btn btn-dark" href="tel:{a['phone']}">Call {fmt_phone(a['phone'])}</a><a class="btn btn-outline" href="mailto:{a['email']}">Email {e(first)}</a></div>
        <div class="prop-desc">{paras(a['bio'])}</div>
      </div>
    </div>
  </div>
</section>

<section class="section section-cream">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">On the market</span><h2>{e(first)}'s current listings.</h2></div><a class="btn btn-outline" href="../buy.html">All properties</a></div>
    <div class="listing-grid" data-render-listings="sales" data-agent="{e(a['id'])}" data-limit="9"></div>
    <div class="listing-grid" data-render-listings="rentals" data-agent="{e(a['id'])}" data-limit="9" style="margin-top:40px"></div>
    <noscript><p>See our <a href="../buy.html">properties for sale</a> and <a href="../lease.html">for lease</a>.</p></noscript>
  </div>
</section>

<section class="section section-paper" id="enquire">
  <div class="container">
    <div class="split" style="align-items:start">
      <div class="split-copy"><span class="eyebrow">Get in touch</span><h2>Talk to {e(first)} directly.</h2><p>Whether you are ready to move or only weighing your options, a conversation costs nothing and commits you to nothing.</p></div>
      <div>{f}</div>
    </div>
  </div>
</section>
'''
        path = a['profileUrl']
        open(os.path.join(ROOT, path), 'w', encoding='utf-8').write(
            head(f"{name} | {a['role']} | JWC Property Group", re.split(r'\n\s*\n', a['bio'])[0], '../', path, 'team', a['photo']) + body + foot('../'))
        n += 1
    return n


def projects():
    out = os.path.join(ROOT, 'projects'); os.makedirs(out, exist_ok=True)
    for p in SITE_DATA['projects']:
        # leave out lines that carry a date already in the past
        desc = [x for x in p['description'] if not re.search(r'\b20(1\d|2[0-5])\b', x)]
        short = [x for x in desc if len(x) < 130 and not x.rstrip().endswith('.')]
        longp = [x for x in desc if x not in short]
        feats = '<ul>' + ''.join(f'<li>{e(x)}</li>' for x in short) + '</ul>' if short else ''
        f = form(f"JWC website — project enquiry: {p['name']}, {p['suburb']}", f"Thank you. We will send you the latest on {p['name']} shortly.",
                 CONTACT_FIELDS + '\n            <div class="field full"><label for="want">I would like</label><select id="want" name="request"><option>Floor plans and pricing</option><option>To visit the display or site</option><option>A call from an agent</option></select></div>',
                 'Request floor plans and pricing', f'<h2 class="form-title">Enquire about {e(p["name"])}</h2>')
        status = f" &middot; {e(p['status'])}" if p['status'] else ''
        body = f'''<section class="page-hero">
  <div class="bg"><img src="../{p['image']}" alt="{e(p['name'])}, {e(p['suburb'])}"></div>
  <div class="page-hero-inner"><div class="container">
    <span class="eyebrow">{e(p['suburb'])}{status}</span>
    <h1>{e(p['name'])}.</h1>
    <p>{e(p['address'])}</p>
  </div></div>
</section>

<section class="section section-paper">
  <div class="container">
    <a class="crumb" href="../projects.html">&larr; All projects</a>
    <div class="prop-layout">
      <div class="prop-main"><div class="prop-desc">{paras(longp)}{feats}</div></div>
      <aside class="enquiry" id="enquire">{f}</aside>
    </div>
  </div>
</section>
'''
        open(os.path.join(out, p['slug'] + '.html'), 'w', encoding='utf-8').write(
            head(f"{p['name']}, {p['suburb']} | Projects | JWC Property Group", (longp or [p['name']])[0], '../', f"projects/{p['slug']}.html", 'projects', p['image']) + body + foot('../', data=False))
    return len(SITE_DATA['projects'])


def suburb_list():
    counts = {}
    for s in DATA['listings']['sold']: counts[s['suburb']] = counts.get(s['suburb'], 0) + 1
    return [k for k, v in sorted(counts.items(), key=lambda kv: -kv[1]) if v >= 8]


def suburbs():
    out = os.path.join(ROOT, 'suburbs'); os.makedirs(out, exist_ok=True)
    names = suburb_list()
    for sub in names:
        stat = lambda k: f'<span data-sold-stat="{k}" data-suburb="{e(sub)}"></span>'
        f = form(f'JWC website — appraisal request ({sub})', 'Thank you. Your appraisal request is with our team, and an agent will call you shortly.',
                 '\n            <div class="field full"><label for="address">Property address</label><input id="address" name="property_address" autocomplete="street-address" required></div>' + CONTACT_FIELDS +
                 '\n            <div class="field full"><label for="type">I am thinking of</label><select id="type" name="appraisal_type"><option>Selling</option><option>Leasing it out</option><option>Just curious about value</option></select></div>',
                 'Request my appraisal')
        others = ' &middot; '.join(f'<a href="{slug(n)}.html">{e(n)}</a>' for n in names if n != sub)
        body = f'''<section class="page-hero">
  <div class="bg"><img src="../assets/img/sold.jpg" alt=""></div>
  <div class="page-hero-inner"><div class="container">
    <span class="eyebrow">Sell with JWC</span>
    <h1>Selling in {e(sub)}.</h1>
    <p>What comparable homes have sold for, what is on the market now, and what yours could achieve.</p>
  </div></div>
</section>

<section class="section section-paper">
  <div class="container">
    <div class="split" style="align-items:start">
      <div class="split-copy">
        <span class="eyebrow">Our record in {e(sub)}</span>
        <h2>{stat('count')} sales in {e(sub)} on our books.</h2>
        <p>Of these, {stat('priced')} have a published price, from {stat('low')} to {stat('high')}. Recent results are listed below, so you can see what homes like yours have achieved.</p>
        <p>An appraisal from a local specialist puts a current figure on your own property, with the comparable sales behind it. It costs nothing and commits you to nothing.</p>
        <p style="font-size:.9rem">Other areas: {others}</p>
      </div>
      <div id="enquire">{f}</div>
    </div>
  </div>
</section>

<section class="section section-cream">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">For sale now</span><h2>On the market in {e(sub)}.</h2></div><a class="btn btn-outline" href="../buy.html">All properties for sale</a></div>
    <div class="listing-grid" data-render-listings="sales" data-suburb="{e(sub)}" data-limit="6" data-hide-empty></div>
  </div>
</section>

<section class="section section-paper" id="sold">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">Sold in {e(sub)}</span><h2>Results, not promises.</h2></div><p>Sale prices as published. Prices withheld at the vendor's request are not shown here.</p></div>
    <div class="sold-grid" data-render-sold-summary data-suburb="{e(sub)}" data-limit="24"></div>
    <div class="sold-cta">
      <p>See every {e(sub)} result, or ask what yours would sell for.</p>
      <div class="cta-actions" style="margin:0"><a class="btn btn-outline" href="../sold.html?suburb={quote(sub)}">All {e(sub)} results</a><a class="btn btn-dark" href="#enquire">Request a free appraisal</a></div>
    </div>
  </div>
</section>
'''
        open(os.path.join(out, slug(sub) + '.html'), 'w', encoding='utf-8').write(
            head(f"Selling in {sub} | Sold results and appraisals | JWC Property Group", f"JWC Property Group sold results in {sub}, what is on the market now, and a free appraisal of your own property.", '../', f"suburbs/{slug(sub)}.html", 'sell', 'assets/img/sold.jpg') + body + foot('../'))
    return names


def main():
    a = agents(); p = projects(); s = suburbs()
    print(f'Built {a} agent pages, {p} project pages and {len(s)} suburb pages ({", ".join(s)})')
    # every page's stylesheet and scripts get a version in their address (see stamp_assets.py)
    import stamp_assets
    stamp_assets.main()


if __name__ == '__main__':
    main()
