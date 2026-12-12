/* JWC Property Group — data layer.
 *
 * Everything on the site reads from the global `window.JWC`.
 * Listings and team come from ONE JSON source:
 *   - JWC.config.endpoint   the live data endpoint (the server-side proxy in
 *                           front of Box+Dice / iDashboard). Set this one line
 *                           at cutover.
 *   - assets/data/mock.json the development fixture, used while the endpoint
 *                           is empty. Same shape as the endpoint must return.
 * Testimonials and FAQs are authored copy and live in this file.
 *
 * No API key, token or credential belongs in this file or anywhere in the site.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  // Site root, worked out from this file's own address, so pages in
  // sub-folders (agents/, projects/, suburbs/) resolve the same paths.
  var base = script && script.src ? new URL('../../', script.src).href : './';

  var config = {
    endpoint: '' // e.g. 'https://example.com/jwc-data' — leave empty to use the mock fixture
  };

  var testimonials = [
    {
      quote: 'Claudine has been very helpful and kind and really put in a lot of effort to help me sell my home. She has gone above and beyond… I really appreciate all her effort and hard work.',
      name: 'Steven Lim',
      detail: 'Vendor'
    },
    {
      quote: 'Jensen has been an absolute joy to work with… He kept us updated with weekly reports, was straightforward and honest throughout. Even in a difficult market, he exceeded our expectations.',
      name: 'John Mila',
      detail: 'Vendor, South Yarra'
    },
    {
      quote: 'Placeholder testimonial. Replace this text with a real client quote before the site goes live.',
      name: 'Testimonial',
      detail: 'To be replaced',
      placeholder: true
    },
    {
      quote: 'Placeholder testimonial. Replace this text with a real client quote before the site goes live.',
      name: 'Testimonial',
      detail: 'To be replaced',
      placeholder: true
    }
  ];

  var faqs = [
    {
      q: 'How much is my property worth?',
      a: 'The honest answer depends on your property, its condition and what buyers are paying nearby right now. Request an appraisal and one of our agents will visit, walk through the home with you and give you a figure backed by recent comparable sales. There is no cost and no obligation.'
    },
    {
      q: 'What happens at an appraisal?',
      a: 'An agent meets you at the property, looks at its features and presentation, and talks through your plans and timing. You then receive a price range, the comparable sales behind it, and our suggestions on method of sale and preparation. Allow about half an hour.'
    },
    {
      q: 'How do I sell my property with JWC?',
      a: 'Start with a conversation. Once you are ready, we agree the price guide and method of sale with you, prepare the marketing, run the inspections and keep you informed with regular reports until the property is sold and settled.'
    },
    {
      q: 'How do I arrange an inspection?',
      a: 'Open-for-inspection times are shown on each property page. If none suit, use the enquiry form on that page or call the listing agent directly and we will arrange a private inspection at a time that works for you.'
    },
    {
      q: 'I own an investment property. What does property management include?',
      a: 'We find and screen applicants, prepare the lease and condition report, collect the rent, carry out routine inspections and arrange maintenance with your approval. You receive clear statements and one point of contact who knows your property.'
    },
    {
      q: 'How do I apply for a rental?',
      a: 'Inspect the property first, either at an open time or by appointment. After the inspection the leasing team will tell you how to apply and what supporting documents to include, such as identification, proof of income and rental history.'
    },
    {
      q: 'I rent through JWC. How do I report a repair?',
      a: 'Contact your property manager by phone or email with a short description and, if you can, a photo. For anything urgent that affects safety or could cause damage, such as a burst pipe or no power, please call the office straight away.'
    }
  ];

  var JWC = window.JWC = {
    base: base,
    config: config,
    team: [],
    testimonials: testimonials,
    faqs: faqs,
    listings: { sales: [], rentals: [], sold: [] },
    error: null
  };

  /** Turn a site-relative path from the data ("assets/img/…") into a usable URL on any page. */
  JWC.url = function (path) {
    if (!path) return '';
    return /^(https?:)?\/\//.test(path) || path.charAt(0) === '/' ? path : base + path;
  };

  /** Collection name for a listing type: sale → sales, rental → rentals, sold → sold. */
  JWC.collection = function (type) {
    return type === 'sale' || type === 'sales' ? 'sales' : type === 'rental' || type === 'rentals' ? 'rentals' : 'sold';
  };

  JWC.findListing = function (type, id) {
    var list = JWC.listings[JWC.collection(type)] || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return null;
  };

  JWC.findPerson = function (id) {
    for (var i = 0; i < JWC.team.length; i++) if (JWC.team[i].id === id) return JWC.team[i];
    return null;
  };

  /** Resolves when the data is loaded. Never rejects: on failure JWC.error is set and the lists stay empty. */
  // the fixture carries the same version as this script's own address (?v=...), because the server lets browsers
  // keep assets/ files for 30 days without asking again
  var stamp = script && script.src ? new URL(script.src).search : '';
  JWC.ready = fetch(config.endpoint || base + 'assets/data/mock.json' + stamp, { headers: { Accept: 'application/json' } })
    .then(function (res) {
      if (!res.ok) throw new Error('Data request failed: ' + res.status);
      return res.json();
    })
    .then(function (data) {
      var l = data.listings || {};
      JWC.team = data.team || [];
      JWC.listings = { sales: l.sales || [], rentals: l.rentals || [], sold: l.sold || [] };
      return JWC;
    })
    .catch(function (err) {
      JWC.error = err;
      if (window.console) console.error('JWC data could not be loaded.', err);
      return JWC;
    });
})();
