#!/usr/bin/env python3
"""Build one page per listing in properties/ from data/listings.json.

Run from the repo root:  python3 tools/build_property_pages.py
No dependencies beyond Python 3. Edit data/listings.json, run this, commit.
"""
import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, 'data', 'listings.json'), encoding='utf-8'))
BASE = DATA['photo_base']
FORM = 'https://formspree.io/f/xjgaeynz'
SITE = DATA['site_url']
HP = '<p class="hp" aria-hidden="true"><label>Leave this field empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></p>'
e = html.escape


def facts(p):
    out = [f"<span><b>{e(p['beds'])}</b> bed</span>"]
    if p['baths']: out.append(f"<span><b>{e(p['baths'])}</b> bath</span>")
    if p['cars']: out.append(f"<span><b>{e(p['cars'])}</b> car</span>")
    return ''.join(out)


def describe(paras):
    """Paragraphs as <p>; runs of short lines without a full stop become a list."""
    out, run = [], []
    def flush():
        if len(run) >= 2: out.append('<ul>' + ''.join(f'<li>{e(x)}</li>' for x in run) + '</ul>')
        else: out.extend(f'<p>{e(x)}</p>' for x in run)
        run.clear()
    for x in paras:
        if len(x) < 130 and not x.rstrip().endswith(('.', ':', '!', '?')): run.append(x)
        else:
            flush(); out.append(f'<p>{e(x)}</p>')
    flush()
    return out


def card(p):
    url = f"{p['kind']}-{p['id']}.html"
    tag = 'For sale' if p['kind'] == 'sale' else 'For lease'
    return f'''<article class="listing">
        <div class="listing-media"><a href="{url}"><img src="../assets/img/listings/{p['kind']}-{p['id']}.jpg" alt="{e(p['address'])}" loading="lazy"></a><span class="listing-tag">{tag}</span></div>
        <div class="listing-body">
          <p class="listing-price">{e(p['price'])}</p>
          <h3><a href="{url}">{e(p['address'])}</a></h3>
          <div class="meta">{facts(p)}</div>
          <div class="listing-actions"><a class="primary" href="{url}#enquire">Enquire</a><a href="{url}?intent=inspect#enquire">Book inspection</a></div>
        </div>
      </article>'''


def page(p, others):
    sale = p['kind'] == 'sale'
    url = f"{p['kind']}-{p['id']}.html"
    back, back_label = ('../buy.html', 'All properties for sale') if sale else ('../lease.html#rentals', 'All properties for lease')
    local = f"../assets/img/listings/{p['kind']}-{p['id']}.jpg"
    ph = p['photos']
    lead = f"{BASE}/photos/{ph[0]}/1200.jpg" if ph else local
    thumbs = ''.join(f'<button type="button" data-src="{BASE}/photos/{i}/1200.jpg" aria-label="Show photo {n + 2}"><img src="{BASE}/photos/{i}/800.jpg" alt="" loading="lazy"></button>' for n, i in enumerate(ph[1:5]))
    body = describe(p['description'])
    first, rest = body[:3], body[3:]
    more = f'<details class="prop-more"><summary>Read the full description</summary>{"".join(rest)}</details>' if rest else ''
    links = []
    if p['statement_of_information']: links.append(f'<a class="btn btn-outline" href="{e(p["statement_of_information"])}" target="_blank" rel="noopener">Statement of Information</a>')
    if p['video']: links.append(f'<a class="btn btn-outline" href="{e(p["video"]).replace("/embed/", "/watch?v=")}" target="_blank" rel="noopener">Watch the video</a>')
    if p['floorplan']: links.append('<a class="btn btn-outline" href="#floorplan">Floor plan</a>')
    plan = f'<div class="floorplan" id="floorplan"><h2>Floor plan</h2><img src="{BASE}/floorplans/{p["floorplan"]}.jpg" alt="Floor plan of {e(p["address"])}" loading="lazy"></div>' if p['floorplan'] else ''
    land = f"<span>Land <b>{e(p['land'])}</b></span>" if p['land'] else ''
    checks = (['Statement of Information and price guide', 'Contract and Section 32', 'An inspection time', 'Similar properties'] if sale
              else ['An inspection time', 'How to apply', 'Similar rentals'])
    checks_html = ''.join(f'<label><input type="checkbox" name="requests" value="{e(c)}"{" data-intent=\"inspect\"" if "inspection" in c else ""}{" checked" if n == 0 else ""}> {e(c)}</label>' for n, c in enumerate(checks))
    extra = 'I also own a property and would like a free appraisal' if sale else 'I also have a property to lease out'
    agents = ''
    for name in p['agents']:
        a = DATA['team'].get(name)
        if not a: continue
        agents += f'''<div class="agent"><img src="../{a['photo']}" alt="{e(name)}" loading="lazy"><div class="who"><strong><a href="../agents/{a['slug']}.html">{e(name)}</a></strong><span>{e(a['role'])}</span></div><a class="tel" href="tel:{a['tel'].replace(' ', '')}">{a['tel']}</a></div>'''
    names = ' or '.join(n.split()[0] for n in p['agents'] if n in DATA['team']) or 'our team'
    sell_h = f"Own a home in {e(p['suburb'])}?" if sale else f"Own a rental in {e(p['suburb'])}?"
    sell_p = ('Every enquiry on this property tells us who is looking in your area right now. Ask what yours would sell for.' if sale
              else 'The people enquiring about this home are looking in your area now. Ask what yours would lease for.')
    similar = ''.join(card(o) for o in others)
    all_photos = json.dumps([f"{BASE}/photos/{i}/1200.jpg" for i in ph])
    view_all = f'<button type="button" class="view-all" data-view-all>View all {len(ph)} photos</button>' if len(ph) > 1 else ''
    where = quote(p['full_address'])
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'RealEstateListing', 'name': p['address'], 'description': p['headline'], 'url': SITE + 'properties/' + url, 'image': lead,
                     'about': {'@type': 'Apartment' if p['type'] == 'Apartment' else 'House', 'address': p['full_address'], 'numberOfBedrooms': p['beds'], 'numberOfBathroomsTotal': p['baths'] or None},
                     'provider': {'@type': 'RealEstateAgent', 'name': 'JWC Property Group', 'telephone': '+61 3 9028 8592', 'url': SITE}}, ensure_ascii=False)
    kind_word = 'For sale' if sale else 'For lease'
    title = f"{p['address']} | {kind_word} | JWC Property Group"
    meta = (p['headline'] + '. ' + p['type'] + ', ' + p['price'] + '.')[:155]
    return f'''<!DOCTYPE html>
<html lang="en-AU">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{e(title)}</title>
  <meta name="description" content="{e(meta)}">
  <link rel="canonical" href="{SITE}properties/{url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{e(p['address'])}">
  <meta property="og:description" content="{e(p['headline'])}">
  <meta property="og:image" content="{lead}">
  <link rel="icon" type="image/png" href="../assets/img/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;1,9..144,300&amp;family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/styles.css">
  <script type="application/ld+json">{ld}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header solid">
  <div class="header-inner">
    <a class="logo" href="../index.html" aria-label="JWC Property Group home">
      <img src="../assets/img/logo.png" alt="JWC Property Group">
    </a>
    <nav class="nav" aria-label="Primary">
      <a href="../buy.html"{' aria-current="page"' if sale else ''}>Buy</a>
      <a href="../lease.html"{'' if sale else ' aria-current="page"'}>Lease</a>
      <a href="../sell.html">Sell</a>
      <a href="../projects.html">Projects</a>
      <a href="../team.html">Our Story</a>
      <a href="../contact.html">Contact</a>
    </nav>
    <a class="header-cta" href="../sell.html">Book an appraisal</a>
    <button class="menu-toggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>

<main id="main">
<section class="prop-top">
  <div class="container">
    <a class="crumb" href="{back}">&larr; {back_label}</a>
    <div class="gallery" data-gallery data-photos='{all_photos}'>
      <div class="lead"><img src="{lead}" alt="{e(p['address'])}" data-lead onerror="this.onerror=null;this.src='{local}'"></div>
      {thumbs}
      {view_all}
    </div>
  </div>
</section>

<section class="section-sm section-paper">
  <div class="container">
    <div class="prop-layout">
      <div class="prop-main">
        <span class="eyebrow">{kind_word} &middot; {e(p['type'])} &middot; {e(p['suburb'])}</span>
        <h1>{e(p['address'])}</h1>
        <p class="prop-price">{e(p['price'])}</p>
        <div class="prop-facts">{facts(p)}{land}</div>
        <h2>{e(p['headline'])}</h2>
        <div class="prop-desc">{''.join(first)}{more}</div>
        <div class="prop-links">{''.join(links)}</div>
        <div class="inspect-box" id="inspect">
          <div><strong>Inspect this property</strong><span>Open times change from week to week. Tell us when suits and {e(names)} will confirm a time, including private inspections.</span></div>
          <a class="btn btn-dark" href="?intent=inspect#enquire" data-inspect>Book an inspection</a>
        </div>
        {plan}
        <div class="prop-map"><h2>Location</h2><iframe title="Map of {e(p['full_address'])}" src="https://www.google.com/maps?q={where}&output=embed" width="100%" height="360" style="border:0;display:block" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
      </div>
      <aside class="enquiry" id="enquire">
        <form class="form-card" action="{FORM}" method="POST" data-thanks="Thank you. Your enquiry is with {e(names)}, who will be in touch shortly.">
          {HP}
          <input type="hidden" name="_subject" value="JWC website — {'sale' if sale else 'rental'} enquiry: {e(p['full_address'])}">
          <input type="hidden" name="property" value="{e(p['full_address'])}">
          <h2>Enquire about this property</h2>
          <p class="enquiry-sub">Tick what you would like and we will send it through.</p>
          <div class="checks">{checks_html}</div>
          <div class="form-grid">
            <div class="field"><label for="first">First name</label><input id="first" name="first_name" autocomplete="given-name" required></div>
            <div class="field"><label for="last">Last name</label><input id="last" name="last_name" autocomplete="family-name" required></div>
            <div class="field"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" required></div>
            <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
            <div class="field full"><label for="note">Message (optional)</label><textarea id="note" name="message" rows="3"></textarea></div>
          </div>
          <div class="checks" style="margin:16px 0 0"><label><input type="checkbox" name="requests" value="{e(extra)}"> {e(extra)}</label></div>
          <button class="btn btn-brass btn-block" type="submit" style="margin-top:18px">Send enquiry</button>
          {agents}
        </form>
      </aside>
    </div>
  </div>
</section>

<section class="cta-band">
  <div class="bg"><img src="../assets/img/lease.jpg" alt="" loading="lazy"></div>
  <div class="container">
    <span class="eyebrow" style="justify-content:center">{'Thinking of selling?' if sale else 'Rental providers'}</span>
    <h2>{sell_h}</h2>
    <p>{sell_p}</p>
    <div class="cta-actions">
      <a class="btn btn-brass" href="../sell.html">Request a free appraisal</a>
      <a class="btn btn-outline-light" href="tel:0390288592">Call 03 9028 8592</a>
    </div>
  </div>
</section>

<section class="section section-paper">
  <div class="container">
    <div class="section-head">
      <div><span class="eyebrow">Keep looking</span><h2>You may also like.</h2></div>
      <a class="btn btn-outline" href="{back}">{back_label}</a>
    </div>
    <div class="listing-grid">
      {similar}
    </div>
  </div>
</section>
</main>

<div class="prop-bar"><a class="btn btn-brass" href="#enquire">Enquire</a><a class="btn btn-outline-light" href="tel:{DATA['team'][p['agents'][0]]['tel'].replace(' ', '') if p['agents'] and p['agents'][0] in DATA['team'] else '0390288592'}">Call the agent</a></div>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="../assets/img/logo.png" alt="JWC Property Group">
        <p>A boutique real estate agency in South Yarra — sales, leasing and property management, delivered with honesty and care.</p>
      </div>
      <div class="footer">
        <h4>Explore</h4>
        <ul>
          <li><a href="../buy.html">Properties for sale</a></li>
          <li><a href="../lease.html">Properties for lease</a></li>
          <li><a href="../sold.html">Sold results</a></li>
          <li><a href="../projects.html">Projects</a></li>
          <li><a href="../sell.html">Request an appraisal</a></li>
        </ul>
      </div>
      <div class="footer">
        <h4>Company</h4>
        <ul>
          <li><a href="../team.html">Our story</a></li>
          <li><a href="../team.html#team">Our team</a></li>
          <li><a href="../contact.html">Contact</a></li>
          <li><a href="../privacy.html">Privacy policy</a></li>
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
      <span><a href="../privacy.html">Privacy</a> · <a href="https://maps.google.com/?q=209+Toorak+Road+South+Yarra+VIC" target="_blank" rel="noopener">Find us</a></span>
    </div>
  </div>
</footer>
<script src="../assets/js/main.js"></script>
</body>
</html>
'''


def main():
    out_dir = os.path.join(ROOT, 'properties')
    os.makedirs(out_dir, exist_ok=True)
    n = 0
    for kind in ('sale', 'rent'):
        items = DATA[kind]
        for i, p in enumerate(items):
            same = [o for o in items if o['id'] != p['id'] and o['suburb'] == p['suburb']]
            rest = [o for o in items[i + 1:] + items[:i] if o not in same]
            others = (same + rest)[:3]
            with open(os.path.join(out_dir, f"{kind}-{p['id']}.html"), 'w', encoding='utf-8') as f:
                f.write(page(p, others))
            n += 1
    print(f'Built {n} property pages in properties/')
    import build_more_pages
    build_more_pages.main()


if __name__ == '__main__':
    main()
