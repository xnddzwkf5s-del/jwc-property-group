# Implementation notes — functional specification v1.0 (10 December 2026)

Branch `spec-v1`, built on `design-holger` (which is built on `main`). Nothing here touches `main`.

## Status of the nine features

| # | Feature | Where | Status |
|---|---|---|---|
| 1 | Rotating testimonials | `index.html`, `renderTestimonials` | Built. 4 items, 6 s auto-advance, pauses while the pointer is over it or focus is inside it, arrows, dots, arrow keys, `aria-live="polite"`, fade. |
| 2 | FAQ accordion | `contact.html#faq`, `renderFaqs` | Built. 7 questions, one open at a time, real buttons with `aria-expanded`, height transition. |
| 3 | Agent profiles | `team.html`, `renderTeam` | Built. Card opens a modal: photo, name, role, phone, email, bio. Focus is trapped, Esc and click-outside close, focus returns to the card. Without JavaScript the static cards remain. |
| 4 | Sold listings | `sold.html` | Built. Renders `JWC.listings.sold`; empty data shows "Recently sold properties coming soon." "Sold" is in the header between Buy and Lease on every page, and in the footer. |
| 5 | Property detail page | `listing.html?type=&id=`, `renderListingDetail` | Built. Back link, gallery with lightbox, headline, address, price, bed/bath/car icons, description, features, inspections, floorplan, map, agents, enquiry form with the address pre-filled, "Listing not found" state. Null fields hide their section. |
| 6 | Advanced search | `buy.html`, `lease.html`, `main.js` | Built. Min/max price (two number inputs), bedrooms, bathrooms, property type; all combine with the category buttons and text search. Live count and empty state. |
| 7 | Inspection times | cards and detail page | Built. Card shows the next open time; detail page lists all upcoming ones. Past dates are not shown. |
| 8 | Floorplan and gallery | detail page | Built. All images in the lightbox; the floorplan is a labelled thumbnail that opens in the same lightbox. |
| 9 | Map per listing | detail page | Built. Leaflet 1.9.4 from unpkg (with integrity hashes) and OpenStreetMap tiles, 360 px tall, marker and popup. Uses `lat`/`lng`; geocodes with Nominatim when they are null; hides the section if that fails. |

## Data layer

- `assets/js/data.js` defines `window.JWC` (`team`, `testimonials`, `faqs`, `listings.sales/rentals/sold`) and `JWC.ready`, a promise that resolves once the data is loaded.
- **Cutover is one line:** set `config.endpoint` in `data.js` to the data endpoint URL. While it is empty the site loads `assets/data/mock.json`.
- The endpoint must return `{ "team": [...], "listings": { "sales": [...], "rentals": [...], "sold": [...] } }` with items shaped as in section 4 of the specification. Testimonials and FAQs stay as arrays in `data.js`.
- `assets/js/render.js` exposes `renderListings`, `renderTeam`, `renderTestimonials`, `renderFaqs`, `renderListingDetail`. Pages opt in with attributes: `data-render-listings="sales|rentals|sold"` (optional `data-ids`, `data-agent`, `data-suburb`, `data-limit`), `data-render-team`, `data-render-testimonials`, `data-render-faqs`, `data-listing-detail`.
- Rendered cards carry the existing contract (`data-listing`, `data-address`, `data-category`, plus `data-id`, `data-price`, `data-beds`, `data-baths`, `data-type`). The filter code in `main.js` looks cards up each time it runs, so it works on rendered cards.
- No API key, token or credential is in the repository. The site makes no call to Box+Dice.

### Fields added to the contract (all optional)

| Field | On | Why |
|---|---|---|
| `fullAddress` | listing | Address with state and postcode, for the enquiry subject and geocoding. |
| `video`, `statementOfInformation` | listing | jwc.com.au shows "Video" and "Property Price Statement" buttons; mirrored as links. |
| `landSize` | listing | Shown on jwc.com.au for land. |
| `profileUrl`, `bioIsPlaceholder` | team | Link from the modal to the fuller agent page; flags placeholder bios. |

## The mock fixture

`assets/data/mock.json` was read from www.jwc.com.au on 10 December 2026:

- **13 sales and 11 rentals**, not the "~6 and ~11" the specification expects; these are all the listings on jwc.com.au/search. One rental (507/8 Garden Street) is new since `main` was built and has no local image, so its `images[0]` is the listing system's own URL.
- **239 sold results**, 161 with a published price. Sold items have one image, no description beyond the headline, no agents and no `soldDate` (the site's result cards do not show one).
- `images[0]` is the local file in `assets/img/listings/`; further images and floorplans are URLs on `cdn.idashboard.com.au`, the source jwc.com.au itself uses.
- `description` is the full advertising text from jwc.com.au, word for word. `features` holds the bullet lines where the advertisement has them.
- `inspections` are the times published on 10 December and will go stale; the UI hides past dates.
- `lat`/`lng` were looked up once with Nominatim. Two are street-level only (202/2 Tweed Street, Hawthorn; 709/518 Swanston Street, Carlton).
- `category` follows the suburb-to-category mapping of the cards that were hardcoded on `main`.

## Placeholders — replace before going live

- **Testimonials 3 and 4** in `data.js` are marked placeholders (the specification asks for two).
- **Bios** for Lynn Cheang, Eva Chow, Melinda Chong and Melinda Woo are placeholders. Jensen, Claudine, Michelle and Billy have their biographies as published on jwc.com.au.
- **FAQ answers** were written for this site and should be read by JWC.

## Decisions and deviations from the specification

1. **Built on `design-holger`, as instructed, not on `main`.** That carries these departures from the specification's rules:
   - *"Do not change the visual design"* (1.3, section 9): the dark palette is navy (`--ink: #0e1b33`), not `#111c21`; brass text on light backgrounds uses a deeper brass for contrast. Both are single commits on `design-holger` and can be reverted.
   - *"Do not touch Formspree form field names/endpoints"* (section 9): endpoints and existing field names are unchanged, but every form has one added hidden field, `_gotcha` (Formspree's spam trap), and is submitted in the background with an on-page confirmation. The detail-page enquiry form also sends a hidden `property` field.
   - *Pages beyond the specification:* `agents/`, `projects/`, `suburbs/`, listing-alert forms on buy and lease, the appraisal form and sold summary on the home page, canonical/share tags and structured data. These are static pages built by `tools/build_pages.py`; their listings and figures are drawn from `window.JWC` at run time.
   - *"No build step"* (1.1): the site itself has none. `tools/build_pages.py` is an optional helper for the three sets of near-identical pages; its output is committed plain HTML.
2. **Pushed to a branch, not `main`** (the specification says push to `main`), so the published preview is unchanged until this is reviewed.
3. **Tuesday's per-listing pages (`properties/`) and the Google map are removed**, replaced by `listing.html` and Leaflet as the specification requires.
4. **Card actions.** Cards keep the specified markup; the "Enquire" link goes to `listing.html?type=&id=#enquire`, and a second button, "Book inspection", opens the same page with the message pre-filled for an inspection.
5. **Price filter:** two number inputs, the fallback the specification allows, so no slider library is loaded. A listing with no numeric price ("Expression of Interest") drops out once a price limit is set.
6. **Lightbox:** a small custom one, so no gallery library is loaded. The only external library is Leaflet.
7. **Nominatim User-Agent** (Feature 9): a browser does not let a page set `User-Agent`; requests go out with the browser's own User-Agent and Referer. With `lat`/`lng` in the data no geocoding request is made at all, which is the better arrangement for production.
8. **Team ids:** two people share the first name Melinda, so the ids are `melinda` (Chong) and `melinda-woo`.
9. **Data loading:** the specification describes both a `data.js` global and a fetched endpoint. `data.js` creates the global at once and fills it from the fetch; everything waits on `JWC.ready`. Pages must be served over HTTP (as with `python3 -m http.server`); opened as local files the fetch is blocked by the browser.
10. **`sold.html` shows all 239 results** on one page with lazy-loaded images, and accepts `?suburb=` to start with a search.
11. **Fix carried in:** at 360 px the three "pillars" on the home page ran 13 px past the screen edge on `main`; they now stack below 420 px.

## For whoever builds the data endpoint

The supplied Box+Dice reference (GraphQL, 226 pages) documents the queries and their arguments but not the fields of each type, so no field-by-field mapping is given here. The queries that correspond to the contract are:

| Contract | Box+Dice query |
|---|---|
| `listings.sales`, `listings.sold` | `salesListings` / `salesListingSearch` (the `status` argument takes `SalesListingSearchStatusEnum`) |
| `listings.rentals` | `rentalListings` / `rentalListingSearch` |
| `images`, `floorplan` | `salesImages`, `rentalImages` (arguments `main`, `photo`, `floorplan`) |
| `inspections` | `salesInspections`, `rentalInspections` (argument `inspectionDateGte`) |
| `team`, `agents` | `consultants` / `consultantSearch` |
| address, beds, baths, cars, type | `properties` / `property` |
| `headline`, `description` | `advertisingCopies` |

Collections are paged with `after` (cursor) and `limit` (default 100, maximum 1000) until `hasMore` is false. The reference also lists an `EnquiryCreate` mutation, which would let enquiries go straight into Box+Dice later; the forms stay on Formspree for now, as specified.

## Verification

Run over `python3 -m http.server`, in Chromium, with the map tiles, Leaflet CDN, listing-photo CDN, Nominatim and Formspree replaced by local stand-ins (the test machine cannot reach them, and no test email was sent to JWC):

- All nine features exercised by script: carousel timing, arrows, dots, hover pause and keyboard; FAQ open/close by click and keyboard; modal content, focus trap, Esc, click-outside and focus return; Sold page with data, with a search, with `?suburb=`, and with empty data; filters singly and combined on buy and lease with count and empty state; detail page for a sale, a rental with no local photo, a sold result and an unknown id; lightbox with photos and floorplan; map by coordinates and by geocoding; enquiry form content and confirmation.
- 16 pages at 360, 768 and 1240 px: no horizontal overflow and no script errors.
- Not checked: the pages with the real photos, map tiles and Leaflet loaded from their own servers, and a real form submission.

## Addendum, 11 December 2026: three pages from jwc.com.au (branch `pages-v1`)

Built from `main` at `dc28a10`, in reply to the follow-up of 11 December. Content was read from the live pages on 11 December 2026 and is reproduced as published; only headings are restyled to match the rest of the site.

| Page | Mirrors | Notes |
|---|---|---|
| `inspections.html` | jwc.com.au/inspections/ | Every upcoming open home for sale and for lease, grouped by day, soonest first, each linking to `listing.html`. Drawn by `renderInspections` in `render.js` from the same `inspections` arrays the cards and property page use (`data-render-inspections`). Buttons show all, for sale or for lease. With no upcoming times it reads "No open inspections are scheduled at the moment." |
| `currently-renting.html` | jwc.com.au/currently-renting/ | Non-urgent repairs text, the maintenance request form, the urgent repairs contacts (six trades, phone numbers as links) and the list of what counts as urgent. |
| `rental-provider.html` | jwc.com.au/rental-provider/ | "Why choose JWC to manage your investment?", the five services, "Request an appraisal" (to `sell.html?type=lease`) and the Rental Provider Portal link (id.propertyme.com, as on the live site). |

- **Maintenance form.** Same Formspree endpoint and conventions as the other forms. Fields match the live form: `first_name`, `last_name`, `email`, `phone`, `property_address`, `message`, plus `_subject` ("JWC website — maintenance request") and the `_gotcha` spam trap. On the live site the form is for non-urgent repairs and urgent repairs are handled by the phone list; this is reproduced, so the form has no urgency selector.
- **Navigation.** The live header does not list these pages; its footer does ("Open for inspection", "Lease my property", "Current renters"). The same three links are added to the footer of every page, including the generated agent, project and suburb pages. The Lease page's "Currently renting" and "Rental provider" cards and its maintenance button now lead to the new pages, and the Buy page has an "Open for inspection" link. The two summary sections on the Lease page are kept.
- **Confirmation text.** `main.js` accepts `data-thanks-only` on a form, which shows the form's own `data-thanks` text without the general "for anything urgent, call the office" line. The maintenance form uses it to point to the urgent repair contacts instead.
- **Not changed.** `suburbs/`, `agents/` and the listing-alert forms are as they were on `main`; only their footers gained the three links.
- **Checked.** By script in Chromium with stand-ins for outside servers: 28 inspection rows match the data, order and day grouping, the three buttons, the link to the property page, the empty state; maintenance form validation, posted fields and confirmation; the provider page's links; footer links on all 30 pages; no sideways scrolling at 360, 768 and 1240 pixels; no script errors. Not checked: a real form submission (it would email JWC) and the pages with photos served from the listing system.

## Addendum, 11 December 2026: production addresses (branch `urls-v1`)

In reply to Vincent's review of update 5 and his answer MRT-V-2026-12-11-48. Built from `main` at `e3e86be`.

- **Sitemap and canonical addresses on www.jwc.com.au.** `site_url` in `data/site.json` is `https://www.jwc.com.au/`; `sitemap.xml` (29 pages), `robots.txt`, and every page's canonical and share tags use it. Nothing in the site points at GitHub Pages any more.
- **The live site's three addresses show the page itself** (Vincent's choice: the same page at the indexed address, not a redirect). `/inspections/`, `/currently-renting/` and `/rental-provider/` serve the page; `inspections.html` and the other two still work as well. The canonical tag, every internal link (nav, footer, cards, 95 links in all) and the sitemap use the `/<name>/` form. `tools/build_urls.py` writes `<name>/index.html` from `<name>.html` (the same page, its relative addresses one folder down), so **edit `<name>.html`** and run the tool. No web-server rule is needed: any server serves a folder's `index.html`.
- **The live site's other addresses**, whose page has a new name (`/lease/`, `/appraisal/`, `/projects/` and `/projects/page/2/`, `/project/<name>/` for the eight projects, `/contact/`, `/our-story/`, `/privacy-policy/`, `/properties/`, `/search/`), serve the page itself (Vincent, MRT-V-2026-12-12-52): `tools/build_urls.py` writes a copy of the new page into each folder with its relative addresses adjusted. The canonical stays the new page's address, so search engines file both under one page. `/search/` is the Buy page; an old search for sold results (`?sold=1`) or rentals (`?show_in_rental=true`) goes on to Sold or Lease. Edit the new page and re-run the tool; never edit the copies. No server redirect map is kept.
- **`404.html`**, the site's own "page not found": an old listing address (`/real-estate/property/<id>/<address>/`) goes to `listing.html?id=<id>`, which finds the listing among for sale, for lease and sold (`render.js`); anything else offers the main pages. The web server shows it only when told to (`error_page 404 /404.html;` in nginx).
- **Checked.** The link check (every `href` and `src` inside the site resolves to a file): 1,032 links on `main`, now 1,174 across 51 pages, none broken. In Chromium over a local server: the three pages at both addresses show the page itself with its canonical `/<name>/`, its data and no failed loads (`/inspections/` lists its 28 open homes); 7 other old addresses land on their new page; no sideways scrolling at 360 and 1240 pixels; no script errors.
- **Before cutover (Vincent's gate, MRT-V-2026-12-11-48):** points 1 and 2 (sitemap, URL shape and a clean link check) are done here. Still to do: 3, a real Formspree submission with a test form or a test submission, not a live enquiry to JWC; 4, one property page looked at with its listing photos and map from their own servers; 5, JWC's review and approval, including the FAQ answers and the project descriptions in their own words.

## Addendum, 12 December 2026: the design of 8 December applied to the whole site (branch `design-v2`)

Built from `main` at `6e6a381`. The mock-up Holger prepared on 8 December (two static pages, kept in history as `holger-design/` at commit `922386a^`) is now the look of every page. Nothing a visitor can do has been removed; this is a change of appearance, plus the items listed under "New".

### What changed

| Part | Before (`main`) | Now (`design-v2`) |
|---|---|---|
| Typefaces | Fraunces and Inter | Cormorant Garamond (headings) and Manrope (text), from Google Fonts |
| Colours | Ivory pages, brass accents, navy blocks | White pages, soft grey-blue panels (`#EDF0F5`), navy blocks (`#0E1B33`), brown eyebrow text (`#8C5A2B`), tan buttons on navy (`#E3C29B`) |
| Header | Transparent over a photograph, uppercase menu | White and fixed to the top of the window; navy logo with "Property Group"; menu Buy, Sell, Sold, Lease, Projects, Team, Contact; the office phone number and a "Free appraisal" button |
| Buttons and links | Small uppercase with wide letter-spacing | Sentence case, bold |
| Home page | Full-screen photograph, "Who we are", four service tiles | The mock-up's order: navy hero with the office photograph; search panel; six homes for sale; appraisal form on navy; four recent sales; three leasing links; four projects; testimonials; the team; an enquiry form |
| Inner-page headers | Full-width photograph with dark overlay | Navy band with the heading on the left and the photograph on the right |
| Listing cards | Borderless, price first, icons | Bordered card: suburb, street address, "3 bed · 2 bath · 2 car", open time, price, Enquire and Book inspection |
| Footer | Explore / Company / Visit | Buy / Sell / Lease / About, address and contact under the logo, links to JWC's Facebook, Instagram, LinkedIn and YouTube pages (the addresses in the live site's footer) |

### New

- **Search panel on the home page.** Tabs for Buy, Lease and Sold; suburb or address, bedrooms and a price limit. It opens `buy.html`, `lease.html` or `sold.html` with the search applied (`?q=`, `?beds=`, `?max=`), which `main.js` now reads alongside the existing `?suburb=` and `?q=`.
- **Enquiry form on the home page.** Same Formspree endpoint and field names as the contact page, with one added field, `enquiry_type`.
- **The team on the home page** is drawn from `window.JWC.team` (all eight people, with the same pop-up as the team page). The four static cards remain as the no-JavaScript fallback.
- `assets/img/logo-navy.png`: the existing logo recoloured navy for the white header.

### Where the mock-up was not followed, and why

- **Wording that promises a service level** ("a clear report on your campaign every week", "A JWC agent will call you within …", office hours, languages spoken) was a placeholder in the mock-up and is not used. The home page uses statements already on the site.
- **Team.** The mock-up listed a person who is not in the current team data; the page shows the eight people in `mock.json`.
- **Testimonials** stay a rotating carousel (feature 1 of the specification) and are not two fixed quotes; they are styled as in the mock-up.
- **Property page enquiry panel** keeps the specification's fields (name, phone, email, message) and not the mock-up's tick-boxes, so the Formspree fields are unchanged. The bed, bath and car icons required by the specification remain on the property page; cards use the mock-up's text line.
- **"Staff login (Box+Dice)"** in the mock-up's footer is left out: there is no address for it.
- The property page heading is the street address, with the suburb in the line above it, as in the mock-up. The back link reads "← All properties for sale" (or rentals, or sold results).

### How it is built, and how to undo it

- All styling is one block at the end of `assets/css/styles.css`, headed "DESIGN V2". The earlier rules are untouched above it.
- The header, footer and font link are changed in the 13 hand-written pages and in `head()` and `foot()` of `tools/build_pages.py`; the generated pages were rebuilt with `build_pages.py` and `build_urls.py`.
- `index.html` has a new body; `render.js` has the new card markup and small wording changes on the property page; `main.js` has the search panel.
- To return to the earlier look, do not merge this branch; `main` is unchanged. After a merge, reverting the single commit restores it.

### Checked

By script in Chromium, with stand-ins for outside servers (fonts, photo CDN, map tiles and Formspree are not reachable from the test machine):

- The feature tests of 10 and 11 December were run again on this branch and pass: carousel, FAQ, team pop-up, sold page, filters on buy and lease, property page for a sale, a rental, a sold result and an unknown id, lightbox, map, enquiry form, inspections page, maintenance form.
- New: home search for Buy, Lease and Sold, including an empty search; both home-page forms (posted fields and confirmation); the team pop-up from the home page; the header staying at the top while scrolling; the phone menu opening, showing nine links and closing after a choice.
- 22 page types at 360, 768, 1100, 1240 and 1440 pixels: no sideways scrolling, no script errors.
- Colour contrast of every text and background pair in the new palette is 5.0:1 or higher.
- Not checked: the two typefaces as served by Google Fonts (the test machine drew fallback typefaces), real photographs from the listing system, and a real form submission.

## Addendum, 13 December 2026: versioned stylesheet and script addresses

The server sends `assets/` files with `Cache-Control: max-age=2592000, public, immutable` (30 days, no re-check).
After Design v2 went live, a browser that already held the old `styles.css` showed the new pages with the old look
(Holger's Safari). Every page now asks for `styles.css?v=…`, `main.js?v=…`, `render.js?v=…` and `data.js?v=…`, the
version being the first 10 characters of the file's md5; the development fixture `mock.json` carries data.js's version.
`tools/stamp_assets.py` writes the versions; `build_pages.py` and `build_urls.py` call it at their end, so the
auto-merge rebuild keeps them. A changed file gets a new address and is fetched at once; an unchanged one stays cached.
