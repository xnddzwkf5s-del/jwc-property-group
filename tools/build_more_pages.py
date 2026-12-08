#!/usr/bin/env python3
"""Build the agent, project, suburb and sold-results pages from data/listings.json.

Run by tools/build_property_pages.py, or on its own from the repo root.
"""
import html, json, os, re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, 'data', 'listings.json'), encoding='utf-8'))
SITE = DATA['site_url']
FORM = 'https://formspree.io/f/xjgaeynz'
HP = '<p class="hp" aria-hidden="true"><label>Leave this field empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></p>'
e = html.escape
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
money = lambda s: int(re.sub(r'[^\d]', '', s) or 0)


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
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;1,9..144,300&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{pre}assets/css/styles.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header solid">
  <div class="header-inner">
    <a class="logo" href="{pre}index.html" aria-label="JWC Property Group home">
      <img src="{pre}assets/img/logo.png" alt="JWC Property Group">
    </a>
    <nav class="nav" aria-label="Primary">
      <a href="{pre}buy.html"{cur('buy')}>Buy</a>
      <a href="{pre}lease.html"{cur('lease')}>Lease</a>
      <a href="{pre}sell.html"{cur('sell')}>Sell</a>
      <a href="{pre}projects.html"{cur('projects')}>Projects</a>
      <a href="{pre}team.html"{cur('team')}>Our Story</a>
      <a href="{pre}contact.html">Contact</a>
    </nav>
    <a class="header-cta" href="{pre}sell.html">Book an appraisal</a>
    <button class="menu-toggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>

<main id="main">
'''


def foot(pre):
    return f'''</main>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="{pre}assets/img/logo.png" alt="JWC Property Group">
        <p>A boutique real estate agency in South Yarra — sales, leasing and property management, delivered with honesty and care.</p>
      </div>
      <div class="footer">
        <h4>Explore</h4>
        <ul>
          <li><a href="{pre}buy.html">Properties for sale</a></li>
          <li><a href="{pre}lease.html">Properties for lease</a></li>
          <li><a href="{pre}sold.html">Sold results</a></li>
          <li><a href="{pre}projects.html">Projects</a></li>
          <li><a href="{pre}sell.html">Request an appraisal</a></li>
        </ul>
      </div>
      <div class="footer">
        <h4>Company</h4>
        <ul>
          <li><a href="{pre}team.html">Our story</a></li>
          <li><a href="{pre}team.html#team">Our team</a></li>
          <li><a href="{pre}contact.html">Contact</a></li>
          <li><a href="{pre}privacy.html">Privacy policy</a></li>
        </ul>
      </div>
      <div class="footer footer-contact">
        <h4>Visit</h4>
        <p>Shop 1, 209 Toorak Road<br>South Yarra VIC 3141<br>
        <a href="tel:0390288592">03 9028 8592</a><br>
        <a href="mailto:info@jwc.com.au">info@jwc.com.au</a></p>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> JWC Property Group Pty Ltd · ABN 19 616 974 086</span>
      <span><a href="{pre}privacy.html">Privacy</a> · <a href="https://maps.google.com/?q=209+Toorak+Road+South+Yarra+VIC" target="_blank" rel="noopener">Find us</a></span>
    </div>
  </div>
</footer>
<script src="{pre}assets/js/main.js"></script>
</body>
</html>
'''


def bbc(s):
    out = [f"{s['beds']} bed"] if s['beds'] else []
    if s['baths']: out.append(f"{s['baths']} bath")
    if s['cars']: out.append(f"{s['cars']} car")
    return ' · '.join(out)


def card(p, pre):
    url = f"{pre}properties/{p['kind']}-{p['id']}.html"
    tag = 'For sale' if p['kind'] == 'sale' else 'For lease'
    return f'''<article class="listing">
        <div class="listing-media"><a href="{url}"><img src="{pre}assets/img/listings/{p['kind']}-{p['id']}.jpg" alt="{e(p['address'])}" loading="lazy"></a><span class="listing-tag">{tag}</span></div>
        <div class="listing-body">
          <p class="listing-price">{e(p['price'])}</p>
          <h3><a href="{url}">{e(p['address'])}</a></h3>
          <div class="meta"><span>{bbc(p)}</span></div>
          <div class="listing-actions"><a class="primary" href="{url}#enquire">Enquire</a><a href="{url}?intent=inspect#enquire">Book inspection</a></div>
        </div>
      </article>'''


def sold_item(s, extra=''):
    price = f"<b>{s['price']}</b>" if s['price'] else '<b class="withheld">Price withheld</b>'
    return f'''<div class="sold-item"{extra}><span class="tag">Sold · {e(s['suburb'])}</span>{price}<strong>{e(s['address'].rsplit(', ', 1)[0])}</strong><span class="meta">{bbc(s)}</span></div>'''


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


def paras(xs):
    return ''.join(f'<p>{e(x)}</p>' for x in xs)


def agents():
    out = os.path.join(ROOT, 'agents'); os.makedirs(out, exist_ok=True)
    for name, a in DATA['team'].items():
        first = name.split()[0]
        mine = [p for k in ('sale', 'rent') for p in DATA[k] if name in p['agents']]
        listings = f'''
<section class="section section-cream">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">On the market</span><h2>{e(first)}'s current listings.</h2></div><a class="btn btn-outline" href="../buy.html">All properties</a></div>
    <div class="listing-grid">
      {''.join(card(p, '../') for p in mine[:9])}
    </div>
  </div>
</section>''' if mine else ''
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
        <div class="prop-links" style="margin:22px 0 30px"><a class="btn btn-dark" href="tel:{a['tel'].replace(' ', '')}">Call {a['tel']}</a><a class="btn btn-outline" href="mailto:{a['email']}">Email {e(first)}</a></div>
        <div class="prop-desc">{paras(a['bio'])}</div>
      </div>
    </div>
  </div>
</section>
{listings}
<section class="section section-paper" id="enquire">
  <div class="container">
    <div class="split" style="align-items:start">
      <div class="split-copy"><span class="eyebrow">Get in touch</span><h2>Talk to {e(first)} directly.</h2><p>Whether you are ready to move or only weighing your options, a conversation costs nothing and commits you to nothing.</p></div>
      <div>{f}</div>
    </div>
  </div>
</section>
'''
        open(os.path.join(out, a['slug'] + '.html'), 'w', encoding='utf-8').write(
            head(f"{name} | {a['role']} | JWC Property Group", (a['bio'] or [name])[0], '../', f"agents/{a['slug']}.html", 'team', a['photo']) + body + foot('../'))
    return len(DATA['team'])


def projects():
    out = os.path.join(ROOT, 'projects'); os.makedirs(out, exist_ok=True)
    for p in DATA['projects']:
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
            head(f"{p['name']}, {p['suburb']} | Projects | JWC Property Group", (longp or [p['name']])[0], '../', f"projects/{p['slug']}.html", 'projects', p['image']) + body + foot('../'))
    return len(DATA['projects'])


def suburb_list():
    counts = {}
    for s in DATA['sold']: counts[s['suburb']] = counts.get(s['suburb'], 0) + 1
    return [k for k, v in sorted(counts.items(), key=lambda kv: -kv[1]) if v >= 8]


def suburbs():
    out = os.path.join(ROOT, 'suburbs'); os.makedirs(out, exist_ok=True)
    names = suburb_list()
    for sub in names:
        sold = [s for s in DATA['sold'] if s['suburb'] == sub]
        priced = [s for s in sold if s['price']]
        lo, hi = min(priced, key=lambda s: money(s['price'])), max(priced, key=lambda s: money(s['price']))
        current = [p for p in DATA['sale'] if p['suburb'] == sub]
        cur = f'''
<section class="section section-cream">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">For sale now</span><h2>On the market in {e(sub)}.</h2></div><a class="btn btn-outline" href="../buy.html">All properties for sale</a></div>
    <div class="listing-grid">
      {''.join(card(p, '../') for p in current[:6])}
    </div>
  </div>
</section>''' if current else ''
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
        <h2>{len(sold)} sales in {e(sub)} on our books.</h2>
        <p>Of these, {len(priced)} have a published price, from {lo['price']} to {hi['price']}. Each one is listed below, so you can see what homes like yours have achieved.</p>
        <p>An appraisal from a local specialist puts a current figure on your own property, with the comparable sales behind it. It costs nothing and commits you to nothing.</p>
        <p style="font-size:.9rem">Other areas: {others}</p>
      </div>
      <div id="enquire">{f}</div>
    </div>
  </div>
</section>
{cur}
<section class="section section-paper" id="sold">
  <div class="container">
    <div class="section-head"><div><span class="eyebrow">Sold in {e(sub)}</span><h2>Results, not promises.</h2></div><p>Sale prices as published on jwc.com.au. Prices withheld at the vendor's request are marked.</p></div>
    <div class="sold-grid">
      {''.join(sold_item(s) for s in (priced + [s for s in sold if not s['price']])[:24])}
    </div>
    <div class="sold-cta">
      <p>See every {e(sub)} result, or ask what yours would sell for.</p>
      <div class="cta-actions" style="margin:0"><a class="btn btn-outline" href="../sold.html?suburb={quote(sub)}">All {e(sub)} results</a><a class="btn btn-dark" href="#enquire">Request a free appraisal</a></div>
    </div>
  </div>
</section>
'''
        open(os.path.join(out, slug(sub) + '.html'), 'w', encoding='utf-8').write(
            head(f"Selling in {sub} | Sold results and appraisals | JWC Property Group", f"{len(sold)} JWC sales in {sub}, with published prices from {lo['price']} to {hi['price']}. Request a free appraisal.", '../', f"suburbs/{slug(sub)}.html", 'sell', 'assets/img/sold.jpg') + body + foot('../'))
    return names


def sold_page():
    sold = DATA['sold']; names = suburb_list()
    subs = sorted({s['suburb'] for s in sold})
    opts = ''.join(f'<option value="{e(x)}">{e(x)}</option>' for x in subs)
    items = '\n      '.join(sold_item(s, f' data-sold data-suburb="{e(s["suburb"])}" data-priced="{1 if s["price"] else 0}"') for s in sold)
    areas = ' &middot; '.join(f'<a href="suburbs/{slug(n)}.html">Selling in {e(n)}</a>' for n in names)
    body = f'''<section class="page-hero">
  <div class="bg"><img src="assets/img/sold.jpg" alt=""></div>
  <div class="page-hero-inner"><div class="container">
    <span class="eyebrow">Sold by JWC</span>
    <h1>Sold results.</h1>
    <p>{len(sold)} sales, {sum(1 for s in sold if s['price'])} with a published price. Prices withheld at the vendor's request are marked.</p>
  </div></div>
</section>

<section class="section section-paper">
  <div class="container">
    <div class="filters">
      <label class="select-box" for="sold-suburb">Suburb <select id="sold-suburb"><option value="">All suburbs</option>{opts}</select></label>
      <label class="check-box"><input type="checkbox" id="sold-priced"> Only sales with a published price</label>
      <span class="filter-count" id="sold-count" role="status"></span>
    </div>
    <div class="sold-grid" data-sold-list>
      {items}
    </div>
    <p class="empty-state" id="sold-empty">No results match that filter.</p>
    <div class="sold-cta">
      <p>Own something similar? See what it would sell for now.</p>
      <a class="btn btn-dark" href="sell.html">Request a free appraisal</a>
    </div>
    <p style="margin-top:28px;font-size:.9rem;color:var(--muted)">{areas}</p>
  </div>
</section>
'''
    open(os.path.join(ROOT, 'sold.html'), 'w', encoding='utf-8').write(
        head('Sold results | JWC Property Group', f'{len(sold)} properties sold by JWC Property Group across South Yarra and Melbourne, with published sale prices.', '', 'sold.html', 'sell', 'assets/img/sold.jpg') + body + foot(''))


def main():
    a = agents(); p = projects(); s = suburbs(); sold_page()
    print(f'Built {a} agent pages, {p} project pages, {len(s)} suburb pages ({", ".join(s)}) and sold.html')


if __name__ == '__main__':
    main()
