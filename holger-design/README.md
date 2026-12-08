# Holger's design proposal (for comparison)

Two static pages prepared independently of the site on `main`, kept in this folder so nothing on `main` is touched.

- `index.html` — home page: search, six featured listings, appraisal form, sold results, projects, team, contact form
- `property.html` — a property page (101/82 Walpole Street, Kew) with an enquiry panel, agents' direct numbers and floor plan
- `images/` — 23 images captured from jwc.com.au at reduced size, for review only

## View it

```bash
git fetch origin design-holger
git checkout design-holger
cd holger-design
python3 -m http.server 4100
```

Then open http://localhost:4100

## Status

A design mock-up. Forms and search do not submit. The maps and the description, features and inspection times on the property page are placeholders. "Book inspection" buttons mark where inspection booking (Box+Dice) would connect.

## Suggested for the main site

1. A property page per listing, with the enquiry panel and agents' call buttons
2. "Book inspection" on listing cards and property pages
3. An appraisal form on the home page
4. Recent sold prices
