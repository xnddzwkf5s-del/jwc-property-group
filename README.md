# JWC Property Group — website

A refreshed static website for JWC Property Group, South Yarra.

- **Preview:** https://xnddzwkf5s-del.github.io/jwc-property-group/
- **Live domain:** https://www.jwc.com.au/ (still served by the existing WordPress site until cutover)
- **Repo:** https://github.com/xnddzwkf5s-del/jwc-property-group

## Editing this site on GitHub

You do not need to install anything. Every page is plain HTML, CSS and JavaScript.

1. Open the repo: https://github.com/xnddzwkf5s-del/jwc-property-group
2. Click the file you want to change (for example `index.html`).
3. Click the pencil icon (**Edit this file**).
4. Make your change, then click **Commit changes…** and commit to the `main` branch.
5. GitHub Pages rebuilds automatically — the preview updates in about a minute.

### Common edits

| I want to… | Edit this file |
|---|---|
| Change the homepage wording | `index.html` |
| Update sale listings | `buy.html` |
| Update rental listings | `lease.html` |
| Change team names, roles or contacts | `team.html` |
| Change office details or the contact form | `contact.html` |
| Update projects | `projects.html` |
| Change colours or typography | `assets/css/styles.css` |
| Add or replace a photo | upload to `assets/img/` (or `assets/img/listings/`) and point the `src` at it |

### Adding a property card

Copy an existing `<article class="listing">…</article>` block in `buy.html` or `lease.html` and change:

- the image filename (`assets/img/listings/sale-XXXXXXX.jpg` or `rent-XXXXXXX.jpg`)
- the price, address, bedroom/bathroom/car numbers
- the enquiry link (`contact.html?property=...`)

Keep the `data-category` value as one of: `south-yarra`, `inner-east`, `melbourne`, `other` — that is what the filter buttons use.

## The look

The design in use is the block headed "DESIGN V2" at the end of `assets/css/styles.css`: white pages, navy blocks, Cormorant Garamond headings and Manrope text. The rules above that block are the earlier look and are kept so the change can be undone. The header and footer are the same on every page; for the generated pages they come from `head()` and `foot()` in `tools/build_pages.py`. See the addendum of 12 December in `IMPLEMENTATION-NOTES.md`.

## Where the content comes from

Listings and team are **not** written into the pages. Every page reads them from one data object, `window.JWC`, defined in `assets/js/data.js`:

- While `config.endpoint` in `data.js` is empty, the data is `assets/data/mock.json` (a development fixture read from jwc.com.au).
- At cutover, set `config.endpoint` to the data endpoint that fronts Box+Dice. That one line is the whole switch.
- Testimonials and FAQs are authored copy and live in `data.js`.

`assets/js/render.js` turns the data into the listing cards (`buy.html`, `lease.html`, `sold.html`, home page), the property page (`listing.html?type=sale|rental|sold&id=…`), the team grid and profile pop-ups, the testimonial carousel and the FAQ. See `IMPLEMENTATION-NOTES.md` for the data shape, decisions and placeholders.

Because the data is fetched, preview the site through a local server (below), not by opening the files directly.

## Agent, project and suburb pages

Three sets of near-identical pages are produced by a small helper and committed as plain HTML:

```bash
python3 tools/build_pages.py
```

| Pages | Folder | Built from |
|---|---|---|
| Agent profiles (biography, contact form; listings drawn live) | `agents/` | team members with `profileUrl` in the data |
| Project pages (description, enquiry form) | `projects/` | `data/site.json` |
| "Selling in …" pages (figures, listings and sold results drawn live) | `suburbs/` | suburbs with eight or more sold results |

Python 3 is all it needs. The pages can also be edited by hand, but a rebuild overwrites hand edits.

### When the site moves to its own domain

The address used in canonical links, share previews, structured data and the sitemap is the GitHub Pages preview. To switch, change `site_url` in `data/site.json`, rebuild, and replace the old address in the hand-edited pages and `sitemap.xml`:

```bash
grep -rl "xnddzwkf5s-del.github.io/jwc-property-group/" --include=*.html --include=*.xml . | xargs sed -i '' 's#https://xnddzwkf5s-del.github.io/jwc-property-group/#https://www.jwc.com.au/#g'
```

## Local preview

```bash
cd /Users/pang/jwc-property-group
python3 -m http.server 4000
```

Then open http://localhost:4000

## Project structure

```
index.html          Home
buy.html            Properties for sale
lease.html          Rentals + tenant + rental provider information
sell.html           Appraisal request
projects.html       Off-the-plan developments
team.html           Our story and team
contact.html        Contact details, form and map
privacy.html        Privacy policy and website terms
assets/css/styles.css
assets/js/main.js
assets/img/         Photography, logo, team
assets/img/listings/ Property images
listing.html        Property page: one template for every listing
sold.html           Sold results
inspections.html    Open-for-inspection times, drawn from the data
currently-renting.html  Tenant information and the maintenance request form
rental-provider.html    Property management page for rental providers
assets/data/mock.json  Development data (same shape as the live endpoint)
assets/js/data.js   window.JWC: data source, testimonials, FAQs
assets/js/render.js Renders cards, team, carousel, FAQ, property page
agents/             Agent profiles (generated)
projects/           Project pages (generated)
suburbs/            "Selling in …" pages (generated)
data/site.json      Site address and project descriptions
tools/build_pages.py  Rebuilds agents/, projects/, suburbs/
IMPLEMENTATION-NOTES.md  Decisions, placeholders, data contract
```

## Publishing

Any commit to `main` is published automatically by GitHub Pages (branch `main`, folder `/`). No build step. A push to `main` also deploys https://dev.jwc.com.au/.

**Holger: push your work on any branch — it goes live on its own.** The `auto-merge-holger` workflow merges the branch into `main`, rebuilds the generated pages and deploys https://dev.jwc.com.au/ within a minute or two (a five-minute sweep catches branches created before 13 December 2026). If the merge conflicts, nothing is published and the workflow run goes red; resolve it on `main` as usual.

## Forms

Every form is sent in the background and confirms on the page ("Thank you. …"); if that fails the visitor sees an error with the office number and their entries are kept. Each form has a hidden `_gotcha` field, which Formspree uses to discard submissions from bots. Formspree's free plan allows 50 submissions a month across all forms, so check which plan the account is on.

Forms post to Formspree (`https://formspree.io/f/xjgaeynz`) — the same endpoint used by the previous JWC site. Submissions arrive by email. If a new Formspree form is created later, update the `action` attribute in `sell.html`, `contact.html`, the appraisal form in `index.html`, the maintenance form in `currently-renting.html`, `FORM` in `assets/js/render.js`, and `FORM` in `tools/build_pages.py` (then rebuild).

## Domain cutover (later step)

`jwc.com.au` currently uses GoDaddy nameservers and a WordPress host. The new site can go live by either:

1. Pointing `www` (CNAME) and the apex (A records) at GitHub Pages, or
2. Putting Cloudflare in front of GitHub Pages — the same pattern used for strayaco.com.au.

Do not change DNS until the new site has been reviewed and the old site's content is fully migrated.

## Security (OWASP ZAP baseline, 20 Dec 2026)

The pages load nothing from another address except listing photos (cdn.idashboard.com.au), map tiles and place
look-ups (OpenStreetMap), the office map (Google Maps, in a frame) and the forms (Formspree). Fonts are in
`assets/fonts`, Leaflet in `assets/vendor/leaflet`. No page has a `style="…"` attribute or a script inside it:
`tools/harden.py` turns them into classes and files (the build tools run it), so the site works under a strict
Content-Security-Policy sent by the web server. If you edit a page by hand and add a style attribute, run
`python3 tools/harden.py && python3 tools/stamp_assets.py` before committing.
