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
```

## Publishing

Any commit to `main` is published automatically by GitHub Pages (branch `main`, folder `/`). No build step.

## Forms

Forms post to Formspree (`https://formspree.io/f/xjgaeynz`) — the same endpoint used by the previous JWC site. Submissions arrive by email. If a new Formspree form is created later, update the `action` attribute in `sell.html` and `contact.html`.

## Domain cutover (later step)

`jwc.com.au` currently uses GoDaddy nameservers and a WordPress host. The new site can go live by either:

1. Pointing `www` (CNAME) and the apex (A records) at GitHub Pages, or
2. Putting Cloudflare in front of GitHub Pages — the same pattern used for strayaco.com.au.

Do not change DNS until the new site has been reviewed and the old site's content is fully migrated.
