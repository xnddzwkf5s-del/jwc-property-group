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

## Generated pages

One command rebuilds every generated page from `data/listings.json`:

```bash
python3 tools/build_property_pages.py
```

| Pages | Folder / file | Built from |
|---|---|---|
| One page per listing | `properties/` | `sale` and `rent` in the data file |
| Agent profiles (biography, current listings, contact form) | `agents/` | `team` |
| Project pages (description and enquiry form) | `projects/` | `projects` |
| "Selling in …" pages (sold results, current listings, appraisal form) | `suburbs/` | `sold`, for suburbs with eight or more sales |
| All sold results, with suburb filter | `sold.html` | `sold` |

Hand edits to generated pages are overwritten by the next rebuild; change the data file instead. Everything else (`index.html`, `buy.html`, `lease.html`, `sell.html`, `projects.html`, `team.html`, `contact.html`, `privacy.html`) is edited by hand as before.

### When the site moves to its own domain

The address used in canonical links, share previews, structured data and the sitemap is the GitHub Pages preview. To switch, change `site_url` in `data/listings.json`, rebuild, and replace the old address in the eight hand-edited pages and `sitemap.xml`:

```bash
grep -rl "xnddzwkf5s-del.github.io/jwc-property-group/" --include=*.html --include=*.xml . | xargs sed -i '' 's#https://xnddzwkf5s-del.github.io/jwc-property-group/#https://www.jwc.com.au/#g'
```

## Property pages

Every listing has its own page in `properties/` (for example `properties/sale-1428926.html`), with a photo gallery, the full description, an enquiry form and the agents' direct numbers. The cards on `index.html`, `buy.html` and `lease.html` link to them through **Enquire** and **Book inspection**.

The pages are generated from `data/listings.json`:

```bash
python3 tools/build_property_pages.py
```

To add or change a listing, edit its entry in `data/listings.json`, run the command, and commit both the data file and the rebuilt pages. Python 3 is all it needs. A page can also be edited by hand on GitHub like any other, but the next rebuild will overwrite hand edits.

- **Photos:** each card uses the local image in `assets/img/listings/`. The gallery photos and floor plans on the property pages load directly from the JWC listing system (`cdn.idashboard.com.au`), the same source the current jwc.com.au uses. If that source is unreachable the page falls back to the local image.
- **Inspections:** open times change weekly, so the pages take an inspection request through the enquiry form instead of listing dates. This is the place to connect Box+Dice or a live inspection feed later.
- **Sold results:** the "Recently sold" blocks on `index.html` and `sell.html` are plain HTML, copied from jwc.com.au on 8 December 2026. Update them by hand.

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
properties/         One page per listing (generated)
agents/             Agent profiles (generated)
projects/           Project pages (generated)
suburbs/            "Selling in …" pages (generated)
sold.html           All sold results (generated)
data/listings.json  Listing data for the property pages
tools/build_property_pages.py   Rebuilds all generated pages
tools/build_more_pages.py       (run by the above)
```

## Publishing

Any commit to `main` is published automatically by GitHub Pages (branch `main`, folder `/`). No build step.

## Forms

Every form is sent in the background and confirms on the page ("Thank you. …"); if that fails the visitor sees an error with the office number and their entries are kept. Each form has a hidden `_gotcha` field, which Formspree uses to discard submissions from bots. Formspree's free plan allows 50 submissions a month across all forms, so check which plan the account is on.

Forms post to Formspree (`https://formspree.io/f/xjgaeynz`) — the same endpoint used by the previous JWC site. Submissions arrive by email. If a new Formspree form is created later, update the `action` attribute in `sell.html`, `contact.html`, the appraisal form in `index.html`, and `FORM` in `tools/build_property_pages.py` (then rebuild).

## Domain cutover (later step)

`jwc.com.au` currently uses GoDaddy nameservers and a WordPress host. The new site can go live by either:

1. Pointing `www` (CNAME) and the apex (A records) at GitHub Pages, or
2. Putting Cloudflare in front of GitHub Pages — the same pattern used for strayaco.com.au.

Do not change DNS until the new site has been reviewed and the old site's content is fully migrated.
