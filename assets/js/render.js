/* JWC Property Group — render functions.
 * Reads window.JWC (see data.js) and builds the listing cards, team, testimonials,
 * FAQs and the property detail page. Vanilla JS, no dependencies.
 * Leaflet is loaded from its CDN only on the detail page, only when a map is drawn.
 */
(function () {
  'use strict';

  var JWC = window.JWC;
  if (!JWC) return;

  var ICON_BED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6"/><path d="M3 18h18M6 10V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/></svg>';
  var ICON_BATH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3Z"/><path d="M6 12V6a2 2 0 0 1 4 0"/></svg>';
  var ICON_CAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16 2-6h10l2 6"/><path d="M4 16h16v3H4z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/></svg>';
  var ICON_PLAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v18H3z"/><path d="M3 10h7V3M14 21v-7h7M10 14v3"/></svg>';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var FORM = 'https://formspree.io/f/xjgaeynz';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function phone(p) {
    var d = String(p || '').replace(/\D/g, '');
    return d.length === 10 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7) : String(p || '');
  }
  function paragraphs(text) {
    return String(text || '').split(/\n\s*\n/).filter(Boolean).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }
  function reveal(root) {
    if (window.JWCReveal) window.JWCReveal(root);
    else (root || document).querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }
  function announce(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
  }

  /* ---------- dates and inspections ---------- */
  function parseDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function fmtDate(d) {
    var dt = parseDate(d);
    return dt ? DAYS[dt.getDay()] + ' ' + dt.getDate() + ' ' + MONTHS[dt.getMonth()] : '';
  }
  function fmtTime(t, withSuffix) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    if (!m) return t || '';
    var h = +m[1], suffix = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return h + ':' + m[2] + (withSuffix ? suffix : '');
  }
  function fmtRange(i) {
    var sameHalf = (parseInt(i.start, 10) >= 12) === (parseInt(i.end, 10) >= 12);
    return fmtTime(i.start, !sameHalf) + '–' + fmtTime(i.end, true);
  }
  /** Inspections from today onward, soonest first. */
  function upcoming(listing) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return (listing.inspections || []).filter(function (i) {
      var d = parseDate(i.date); return d && d >= today;
    }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
  }

  /* ---------- listing cards ---------- */
  function detailUrl(l) {
    return JWC.url('listing.html') + '?type=' + encodeURIComponent(l.type) + '&id=' + encodeURIComponent(l.id);
  }
  function metaHtml(l) {
    var out = '';
    if (l.beds) out += '<span>' + ICON_BED + ' ' + esc(l.beds) + '</span>';
    if (l.baths) out += '<span>' + ICON_BATH + ' ' + esc(l.baths) + '</span>';
    if (l.cars) out += '<span>' + ICON_CAR + ' ' + esc(l.cars) + '</span>';
    return out;
  }
  function tagText(l) {
    if (l.type === 'sold') return 'Sold' + (l.soldDate ? ' ' + fmtDate(l.soldDate) : '');
    return l.type === 'rental' ? (l.status === 'leased' ? 'Leased' : 'For lease') : 'For sale';
  }
  /** "3 bed · 2 bath · 2 car" */
  function metaText(l) {
    var bits = [];
    if (l.beds) bits.push(l.beds + ' bed');
    if (l.baths) bits.push(l.baths + ' bath');
    if (l.cars) bits.push(l.cars + ' car');
    return bits.join(' · ');
  }
  /** The address without its suburb, which the card shows on its own line. */
  function streetOf(l) {
    var tail = ', ' + (l.suburb || '');
    return l.suburb && l.address.slice(-tail.length) === tail ? l.address.slice(0, -tail.length) : l.address;
  }
  function cardHtml(l) {
    var url = detailUrl(l), next = upcoming(l)[0];
    var open = next ? '<p class="listing-open">Open ' + esc(fmtDate(next.date)) + ', ' + esc(fmtRange(next)) + '</p>' : '';
    var actions = l.type === 'sold'
      ? '<div class="listing-actions"><a href="' + url + '" aria-label="View ' + esc(l.address) + '">View details</a></div>'
      : '<div class="listing-actions"><a class="primary" href="' + url + '#enquire">Enquire</a><a href="' + url + '&amp;intent=inspect#enquire">Book inspection</a></div>';
    var meta = metaText(l);
    return '<article class="listing reveal" data-listing data-id="' + esc(l.id) + '"' +
      ' data-address="' + esc(l.address + ' ' + l.price) + '" data-category="' + esc(l.category || 'other') + '"' +
      ' data-price="' + (l.priceValue || '') + '" data-beds="' + (l.beds || 0) + '" data-baths="' + (l.baths || 0) + '" data-type="' + esc(l.propertyType || '') + '">' +
      '<div class="listing-media"><a href="' + url + '" tabindex="-1" aria-hidden="true"><img src="' + esc(JWC.url((l.images || [])[0])) + '" alt="" loading="lazy"></a>' +
      '<span class="listing-tag">' + esc(tagText(l)) + '</span></div>' +
      '<div class="listing-body">' + (l.suburb ? '<p class="listing-suburb">' + esc(l.suburb) + '</p>' : '') +
      '<h3><a href="' + url + '" title="' + esc(l.address) + '">' + esc(streetOf(l)) + '</a></h3>' +
      (meta ? '<p class="meta">' + esc(meta) + '</p>' : '') + open +
      '<p class="listing-price">' + esc(l.price) + '</p>' + actions + '</div></article>';
  }

  /**
   * renderListings(containerEl, type, options)
   * type: 'sales' | 'rentals' | 'sold' (also accepts 'sale' / 'rental').
   * options: { ids: [...], agent: 'jensen', suburb: 'South Yarra', exclude: id, limit: n }
   */
  function renderListings(container, type, options) {
    if (!container) return [];
    var o = options || {}, list = (JWC.listings[JWC.collection(type)] || []).slice();
    if (o.ids && o.ids.length) {
      var picked = o.ids.map(function (id) { return JWC.findListing(type, id); }).filter(Boolean);
      if (picked.length) list = picked;   // if none of the featured ids exist any more, show the newest
    }
    if (o.agent) list = list.filter(function (l) { return (l.agents || []).indexOf(o.agent) !== -1; });
    if (o.suburb) list = list.filter(function (l) { return l.suburb === o.suburb; });
    if (o.exclude) list = list.filter(function (l) { return String(l.id) !== String(o.exclude); });
    if (o.limit) list = list.slice(0, o.limit);
    // keep anything else in the container (the empty-state message); replace only the cards
    Array.prototype.forEach.call(container.querySelectorAll('[data-listing], noscript'), function (n) { n.parentNode.removeChild(n); });
    container.insertAdjacentHTML('afterbegin', list.map(cardHtml).join(''));
    container.setAttribute('data-rendered', String(list.length));
    reveal(container);
    announce('jwc:rendered', { container: container, type: type, count: list.length });
    return list;
  }

  /* ---------- sold summary (text rows, used on home, sell and suburb pages) ---------- */
  function renderSoldSummary(container, options) {
    if (!container) return;
    var o = options || {}, list = JWC.listings.sold.filter(function (l) { return l.priceValue; });
    if (o.suburb) list = list.filter(function (l) { return l.suburb === o.suburb; });
    list = list.slice(0, o.limit || 8);
    if (!list.length) { var sec = container.closest('section'); if (sec) sec.hidden = true; return; }
    container.innerHTML = list.map(function (l) {
      var bits = []; if (l.beds) bits.push(l.beds + ' bed'); if (l.baths) bits.push(l.baths + ' bath'); if (l.cars) bits.push(l.cars + ' car');
      return '<a class="sold-item" href="' + detailUrl(l) + '"><span class="tag">Sold · ' + esc(l.suburb) + '</span><b>' + esc(l.price) + '</b><strong>' +
        esc(l.address.replace(/,\s*[^,]+$/, '')) + '</strong><span class="meta">' + esc(bits.join(' · ')) + '</span></a>';
    }).join('');
  }
  /** Fills <span data-sold-stat="count|priced|low|high" data-suburb="…"> on the suburb pages. */
  function fillSoldStats() {
    document.querySelectorAll('[data-sold-stat]').forEach(function (el) {
      var sub = el.getAttribute('data-suburb'), all = JWC.listings.sold.filter(function (l) { return !sub || l.suburb === sub; });
      var priced = all.filter(function (l) { return l.priceValue; }).sort(function (a, b) { return a.priceValue - b.priceValue; });
      var v = { count: all.length, priced: priced.length, low: priced.length ? priced[0].price : '', high: priced.length ? priced[priced.length - 1].price : '' }[el.getAttribute('data-sold-stat')];
      if (v !== undefined && v !== '') el.textContent = v;
    });
  }

  /* ---------- team + profile modal ---------- */
  function personHtml(p) {
    var contact = '';
    if (p.phone) contact += '<a href="tel:' + esc(p.phone) + '">' + esc(phone(p.phone)) + '</a>';
    if (p.email) contact += '<a href="mailto:' + esc(p.email) + '">' + esc(p.email).replace('@', '@<wbr>') + '</a>';
    return '<div class="person reveal" data-person="' + esc(p.id) + '">' +
      '<div class="person-photo"><img src="' + esc(JWC.url(p.photo)) + '" alt="' + esc(p.name) + '" loading="lazy"></div>' +
      '<h3><button type="button" class="person-open" aria-haspopup="dialog">' + esc(p.name) + '</button></h3>' +
      '<p class="role">' + esc(p.role) + '</p><div class="contact">' + contact + '</div></div>';
  }
  function renderTeam(container, options) {
    if (!container || !JWC.team.length) return;   // no data: leave the static markup in place
    var o = options || {}, team = JWC.team;
    if (o.ids && o.ids.length) team = o.ids.map(JWC.findPerson).filter(Boolean);
    container.innerHTML = team.map(personHtml).join('');
    container.addEventListener('click', function (ev) {
      if (ev.target.closest('.contact a')) return;          // phone and email links keep working
      var card = ev.target.closest('[data-person]');
      if (card) openPerson(card.getAttribute('data-person'), card.querySelector('.person-open'));
    });
    reveal(container);
  }

  var modal = null, modalOpener = null;
  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    if (modalOpener) modalOpener.focus();
  }
  function openModal(html, label, opener) {
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'jwc-modal';
      modal.innerHTML = '<div class="jwc-modal-box" role="dialog" aria-modal="true" tabindex="-1"><button type="button" class="jwc-modal-close" aria-label="Close">&times;</button><div class="jwc-modal-body"></div></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (ev) { if (ev.target === modal || ev.target.closest('.jwc-modal-close')) closeModal(); });
      document.addEventListener('keydown', function (ev) {
        if (!modal.classList.contains('open')) return;
        if (ev.key === 'Escape') { closeModal(); return; }
        if (ev.key !== 'Tab') return;                        // keep focus inside the dialog
        var f = modal.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      });
    }
    modalOpener = opener || null;
    modal.querySelector('.jwc-modal-body').innerHTML = html;
    modal.querySelector('.jwc-modal-box').setAttribute('aria-label', label);
    modal.classList.add('open');
    document.body.classList.add('modal-open');
    modal.querySelector('.jwc-modal-close').focus();
  }
  function openPerson(id, opener) {
    var p = JWC.findPerson(id);
    if (!p) return;
    var contact = '';
    if (p.phone) contact += '<a class="btn btn-dark" href="tel:' + esc(p.phone) + '">Call ' + esc(phone(p.phone)) + '</a>';
    if (p.email) contact += '<a class="btn btn-outline" href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>';
    var more = p.profileUrl ? '<p class="person-more"><a href="' + esc(JWC.url(p.profileUrl)) + '">Full profile and current listings &rarr;</a></p>' : '';
    openModal('<div class="person-modal"><div class="person-modal-photo"><img src="' + esc(JWC.url(p.photo)) + '" alt="' + esc(p.name) + '"></div>' +
      '<div class="person-modal-text"><span class="eyebrow">' + esc(p.role) + '</span><h2>' + esc(p.name) + '</h2>' +
      '<div class="person-modal-contact">' + contact + '</div><div class="prop-desc">' + paragraphs(p.bio) + '</div>' + more + '</div></div>', p.name, opener);
  }

  /* ---------- testimonials carousel ---------- */
  function renderTestimonials(container) {
    var items = JWC.testimonials || [];
    if (!container || !items.length) return;
    var at = 0, timer = null, paused = false;
    container.classList.add('carousel');
    container.setAttribute('role', 'region');
    container.setAttribute('aria-roledescription', 'carousel');
    container.setAttribute('aria-label', 'Client testimonials');
    container.innerHTML =
      '<div class="carousel-stage" aria-live="polite">' + items.map(function (t, i) {
        return '<figure class="quote carousel-slide' + (i === 0 ? ' active' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + items.length + '"' + (i === 0 ? '' : ' aria-hidden="true"') + '>' +
          '<p>“' + esc(t.quote) + '”</p><cite><b>' + esc(t.name) + '</b>' + (t.detail ? ' · ' + esc(t.detail) : '') + '</cite></figure>';
      }).join('') + '</div>' +
      (items.length > 1 ? '<div class="carousel-nav"><button type="button" class="carousel-btn" data-dir="-1" aria-label="Previous testimonial">&larr;</button>' +
        '<div class="carousel-dots">' + items.map(function (t, i) {
          return '<button type="button" class="carousel-dot' + (i === 0 ? ' active' : '') + '" data-go="' + i + '" aria-label="Show testimonial ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
        }).join('') + '</div><button type="button" class="carousel-btn" data-dir="1" aria-label="Next testimonial">&rarr;</button></div>' : '');
    var slides = container.querySelectorAll('.carousel-slide'), dots = container.querySelectorAll('.carousel-dot');
    function go(i) {
      at = (i + items.length) % items.length;
      slides.forEach(function (s, n) { s.classList.toggle('active', n === at); if (n === at) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
      dots.forEach(function (d, n) { d.classList.toggle('active', n === at); if (n === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    function start() { stop(); if (items.length > 1 && !paused) timer = setInterval(function () { go(at + 1); }, 6000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    container.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-dir')) go(at + parseInt(b.getAttribute('data-dir'), 10));
      if (b.hasAttribute('data-go')) go(parseInt(b.getAttribute('data-go'), 10));
      start();
    });
    container.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { go(at - 1); start(); }
      if (ev.key === 'ArrowRight') { go(at + 1); start(); }
    });
    /* Paused while the pointer is over it or keyboard focus is inside it; resumes only when both have left */
    var hovered = false, focused = false;
    function sync() { paused = hovered || focused; if (paused) stop(); else start(); }
    container.addEventListener('mouseenter', function () { hovered = true; sync(); });
    container.addEventListener('mouseleave', function () { hovered = false; sync(); });
    container.addEventListener('focusin', function () { focused = true; sync(); });
    container.addEventListener('focusout', function (ev) { focused = container.contains(ev.relatedTarget); sync(); });
    start();
  }

  /* ---------- open-for-inspection list (inspections.html) ---------- */
  var LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /**
   * renderInspections(containerEl)
   * Every upcoming open home across sales and rentals, grouped by day, soonest first.
   * Reads the same `inspections` arrays the cards and the property page use.
   */
  function renderInspections(container) {
    if (!container) return;
    var rows = [];
    ['sales', 'rentals'].forEach(function (key) {
      (JWC.listings[key] || []).forEach(function (l) {
        upcoming(l).forEach(function (i) { rows.push({ l: l, i: i }); });
      });
    });
    rows.sort(function (a, b) { return (a.i.date + a.i.start + a.l.address).localeCompare(b.i.date + b.i.start + b.l.address); });
    var empty = container.querySelector('.empty-state');
    Array.prototype.forEach.call(container.querySelectorAll('.insp-day, noscript'), function (n) { n.parentNode.removeChild(n); });
    var html = '', day = null;
    rows.forEach(function (r) {
      if (r.i.date !== day) {
        if (day !== null) html += '</ul></section>';
        day = r.i.date;
        var dt = parseDate(day);
        html += '<section class="insp-day reveal" data-insp-day><h2>' + esc(LONG_DAYS[dt.getDay()] + ' ' + dt.getDate() + ' ' + LONG_MONTHS[dt.getMonth()]) + '</h2><ul class="insp-list">';
      }
      var l = r.l, url = detailUrl(l);
      html += '<li class="insp-row" data-insp data-insp-type="' + esc(l.type) + '">' +
        '<a class="insp-thumb" href="' + url + '" tabindex="-1" aria-hidden="true"><img src="' + esc(JWC.url((l.images || [])[0])) + '" alt="" loading="lazy"></a>' +
        '<p class="insp-time">' + esc(fmtRange(r.i)) + '</p>' +
        '<div class="insp-info"><h3><a href="' + url + '">' + esc(l.address) + '</a></h3>' +
        '<p class="insp-sub"><span class="insp-tag">' + esc(tagText(l)) + '</span>' + esc(l.price) + '</p>' +
        '<p class="meta">' + esc(metaText(l)) + '</p></div>' +
        '<a class="insp-link" href="' + url + '" aria-label="View ' + esc(l.address) + '">View property</a></li>';
    });
    if (day !== null) html += '</ul></section>';
    container.insertAdjacentHTML('afterbegin', html);
    container.setAttribute('data-rendered', String(rows.length));

    var scope = container.closest('[data-insp-scope]') || document;
    var buttons = Array.prototype.slice.call(scope.querySelectorAll('[data-insp-filter]'));
    var count = scope.querySelector('[data-insp-count]');
    function apply(which) {
      var shown = 0;
      container.querySelectorAll('[data-insp-day]').forEach(function (sec) {
        var any = false;
        sec.querySelectorAll('[data-insp]').forEach(function (li) {
          var ok = which === 'all' || li.getAttribute('data-insp-type') === which;
          li.hidden = !ok; if (ok) { any = true; shown++; }
        });
        sec.hidden = !any;
      });
      buttons.forEach(function (b) {
        var on = b.getAttribute('data-insp-filter') === which;
        b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (count) count.textContent = shown + (shown === 1 ? ' inspection' : ' inspections');
      if (empty) empty.style.display = shown ? 'none' : 'block';
    }
    if (!container.__inspWired) {
      container.__inspWired = true;
      buttons.forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('data-insp-filter')); }); });
    }
    apply('all');
    reveal(container);
    announce('jwc:rendered', { container: container, type: 'inspections', count: rows.length });
  }

  /* ---------- FAQ accordion ---------- */
  function renderFaqs(container) {
    var items = JWC.faqs || [];
    if (!container || !items.length) return;
    container.classList.add('faq');
    container.innerHTML = items.map(function (f, i) {
      return '<div class="faq-item"><h3><button type="button" class="faq-q" aria-expanded="false" aria-controls="faq-a-' + i + '" id="faq-q-' + i + '"><span>' + esc(f.q) + '</span><span class="faq-icon" aria-hidden="true"></span></button></h3>' +
        '<div class="faq-a" id="faq-a-' + i + '" role="region" aria-labelledby="faq-q-' + i + '"><div class="faq-a-inner"><p>' + esc(f.a) + '</p></div></div></div>';
    }).join('');
    var buttons = container.querySelectorAll('.faq-q');
    function set(btn, open) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.style.maxHeight = open ? panel.scrollHeight + 'px' : '0px';
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        buttons.forEach(function (b) { if (b !== btn) set(b, false); });   // one open at a time
        set(btn, open);
      });
    });
    window.addEventListener('resize', function () {
      buttons.forEach(function (b) { if (b.getAttribute('aria-expanded') === 'true') set(b, true); });
    });
  }

  /* ---------- lightbox ---------- */
  var viewer = null, viewerItems = [], viewerAt = 0, viewerOpener = null;
  function viewerShow(i) {
    viewerAt = (i + viewerItems.length) % viewerItems.length;
    var it = viewerItems[viewerAt], img = viewer.querySelector('img');
    img.src = it.src; img.alt = it.alt || '';
    viewer.classList.toggle('plan', !!it.plan);
    viewer.querySelector('.v-count').textContent = (it.plan ? 'Floorplan · ' : '') + (viewerAt + 1) + ' / ' + viewerItems.length;
    var many = viewerItems.length > 1;
    viewer.querySelector('.v-prev').hidden = !many; viewer.querySelector('.v-next').hidden = !many;
  }
  function viewerClose() { viewer.classList.remove('open'); if (viewerOpener) viewerOpener.focus(); }
  function openViewer(items, index, opener) {
    if (!items.length) return;
    if (!viewer) {
      viewer = document.createElement('div');
      viewer.className = 'viewer'; viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-modal', 'true'); viewer.setAttribute('aria-label', 'Photo viewer');
      viewer.innerHTML = '<button type="button" class="v-close" aria-label="Close photos">&times;</button><button type="button" class="v-prev" aria-label="Previous photo">&larr;</button><img alt=""><button type="button" class="v-next" aria-label="Next photo">&rarr;</button><span class="v-count"></span>';
      document.body.appendChild(viewer);
      viewer.querySelector('.v-close').addEventListener('click', viewerClose);
      viewer.querySelector('.v-prev').addEventListener('click', function () { viewerShow(viewerAt - 1); });
      viewer.querySelector('.v-next').addEventListener('click', function () { viewerShow(viewerAt + 1); });
      viewer.addEventListener('click', function (ev) { if (ev.target === viewer) viewerClose(); });
      document.addEventListener('keydown', function (ev) {
        if (!viewer.classList.contains('open')) return;
        if (ev.key === 'Escape') viewerClose();
        if (ev.key === 'ArrowLeft') viewerShow(viewerAt - 1);
        if (ev.key === 'ArrowRight') viewerShow(viewerAt + 1);
        if (ev.key === 'Tab') {
          var f = Array.prototype.filter.call(viewer.querySelectorAll('button'), function (b) { return !b.hidden; });
          var first = f[0], last = f[f.length - 1];
          if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
          else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
        }
      });
    }
    viewerItems = items; viewerOpener = opener || null;
    viewerShow(index || 0);
    viewer.classList.add('open');
    viewer.querySelector('.v-close').focus();
  }

  /* ---------- map (Leaflet + OpenStreetMap) ---------- */
  var leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise(function (resolve, reject) {
      var css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
      document.head.appendChild(css);
      var js = document.createElement('script');
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; js.crossOrigin = '';
      js.onload = function () { resolve(window.L); };
      js.onerror = function () { reject(new Error('Leaflet could not be loaded')); };
      document.head.appendChild(js);
    });
    return leafletPromise;
  }
  function geocode(address) {
    // A browser sets its own User-Agent and Referer; pages cannot override them.
    return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=au&q=' + encodeURIComponent(address), { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('geocode failed'); return r.json(); })
      .then(function (rows) {
        if (!rows || !rows.length) throw new Error('address not found');
        return [parseFloat(rows[0].lat), parseFloat(rows[0].lon)];
      });
  }
  function drawMap(section, listing) {
    var where = (typeof listing.lat === 'number' && typeof listing.lng === 'number')
      ? Promise.resolve([listing.lat, listing.lng])
      : geocode((listing.fullAddress || listing.address).replace(/^[\w-]+\//, '') + ', Australia');
    Promise.all([where, loadLeaflet()]).then(function (res) {
      var at = res[0], L = res[1], box = section.querySelector('.listing-map');
      section.hidden = false;
      var map = L.map(box, { scrollWheelZoom: false }).setView(at, 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      // a drawn marker, so no marker image files are needed
      L.circleMarker(at, { radius: 9, weight: 3, color: '#ffffff', fillColor: '#b28a52', fillOpacity: 1 }).addTo(map).bindPopup(esc(listing.address)).openPopup();
      section.setAttribute('data-map', 'ready');
    }).catch(function () { section.hidden = true; section.setAttribute('data-map', 'unavailable'); });
  }

  /* ---------- property detail page ---------- */
  function backFor(type) {
    return type === 'rental' ? ['lease.html', 'rentals'] : type === 'sold' ? ['sold.html', 'sold results'] : ['buy.html', 'properties for sale'];
  }
  function renderListingDetail(container) {
    container = container || document.querySelector('[data-listing-detail]');
    if (!container) return;
    var params = new URLSearchParams(window.location.search);
    var type = params.get('type') || 'sale', id = params.get('id');
    if (['sale', 'rental', 'sold'].indexOf(type) === -1) type = 'sale';
    var l = id ? JWC.findListing(type, id) : null;
    // an old jwc.com.au listing address carries only the id (404.html): look in for sale, for lease and sold
    if (!l && id && !params.get('type')) {
      ['rental', 'sold'].some(function (t) { l = JWC.findListing(t, id); if (l) type = t; return !!l; });
    }
    var back = backFor(type);

    if (!l) {
      container.innerHTML = '<section class="prop-top section-paper notfound"><div class="container"><span class="eyebrow">Listing not found</span>' +
        '<h1>We could not find that property.</h1><p>It may have been sold, leased or withdrawn. Our current listings are a click away.</p>' +
        '<div class="cta-actions"><a class="btn btn-dark" href="' + JWC.url('buy.html') + '">Properties for sale</a><a class="btn btn-outline" href="' + JWC.url('lease.html') + '">Properties for lease</a></div></div></section>';
      document.title = 'Listing not found | JWC Property Group';
      return;
    }

    var sale = l.type === 'sale', sold = l.type === 'sold';
    var kind = sold ? 'Sold' : sale ? 'For sale' : 'For lease';
    document.title = l.address + ' | ' + kind + ' | JWC Property Group';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', (l.headline + '. ' + l.price + '.').slice(0, 158));

    // gallery
    var images = (l.images || []).map(function (src, i) { return { src: JWC.url(src), alt: l.address + ', photo ' + (i + 1) }; });
    var items = images.slice();
    if (l.floorplan) items.push({ src: JWC.url(l.floorplan), alt: 'Floorplan of ' + l.address, plan: true });
    var gallery = '';
    if (images.length) {
      var thumbs = images.slice(1, 5).map(function (im, i) {
        return '<button type="button" data-open="' + (i + 1) + '" aria-label="Open photo ' + (i + 2) + '"><img src="' + esc(im.src.replace('/1200.jpg', '/800.jpg')) + '" alt="" loading="lazy"></button>';
      }).join('');
      gallery = '<div class="gallery' + (images.length === 1 ? ' single' : '') + '" data-gallery>' +
        '<button type="button" class="lead" data-open="0" aria-label="Open photo 1"><img src="' + esc(images[0].src) + '" alt="' + esc(l.address) + '"></button>' + thumbs +
        (images.length > 1 ? '<button type="button" class="view-all" data-open="0">View all ' + images.length + ' photos</button>' : '') + '</div>';
    }

    // facts
    var facts = '';
    if (l.beds) facts += '<span>' + ICON_BED + ' <b>' + esc(l.beds) + '</b> bed</span>';
    if (l.baths) facts += '<span>' + ICON_BATH + ' <b>' + esc(l.baths) + '</b> bath</span>';
    if (l.cars) facts += '<span>' + ICON_CAR + ' <b>' + esc(l.cars) + '</b> car</span>';
    if (l.landSize) facts += '<span>Land <b>' + esc(l.landSize) + '</b></span>';
    if (l.furnished) facts += '<span><b>' + (l.furnished === 'fully' ? 'Fully' : 'Partly') + '</b> furnished</span>';

    // inspections
    var insp = upcoming(l), inspHtml = '';
    if (insp.length) {
      inspHtml = '<div class="inspect-times" id="inspect"><h2>Open for inspection</h2><ul>' + insp.map(function (i) {
        return '<li><strong>' + esc(fmtDate(i.date)) + '</strong><span>' + esc(fmtRange(i)) + '</span></li>';
      }).join('') + '</ul>' + (sold ? '' : '<a class="btn btn-outline" href="#enquire" data-inspect>Book a private inspection</a>') + '</div>';
    } else if (!sold) {
      inspHtml = '<div class="inspect-box" id="inspect"><div><strong>Inspect this property</strong><span>No open times are scheduled right now. Tell us when suits and we will arrange a private inspection.</span></div><a class="btn btn-dark" href="#enquire" data-inspect>Book an inspection</a></div>';
    }

    var features = (l.features || []).length ? '<h2 class="prop-sub">Key features</h2><ul class="feature-list">' + l.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '';
    var links = '';
    if (l.statementOfInformation) links += '<a class="btn btn-outline" href="' + esc(l.statementOfInformation) + '" target="_blank" rel="noopener">Statement of Information</a>';
    if (l.video) links += '<a class="btn btn-outline" href="' + esc(l.video) + '" target="_blank" rel="noopener">Watch the video</a>';
    var plan = l.floorplan ? '<div class="floorplan" id="floorplan"><h2>Floorplan</h2><button type="button" class="plan-thumb" data-open="' + images.length + '" aria-label="Open the floorplan">' +
      '<img src="' + esc(JWC.url(l.floorplan)) + '" alt="Floorplan of ' + esc(l.address) + '" loading="lazy"><span>' + ICON_PLAN + ' View floorplan</span></button></div>' : '';
    var map = '<div class="prop-map" data-map-section hidden><h2>Location</h2><div class="listing-map" role="application" aria-label="Map showing ' + esc(l.address) + '"></div></div>';

    // agents
    var people = (l.agents || []).map(JWC.findPerson).filter(Boolean);
    var agents = people.map(function (p) {
      var name = p.profileUrl ? '<a href="' + esc(JWC.url(p.profileUrl)) + '">' + esc(p.name) + '</a>' : esc(p.name);
      return '<div class="agent"><img src="' + esc(JWC.url(p.photo)) + '" alt="' + esc(p.name) + '" loading="lazy"><div class="who"><strong>' + name + '</strong><span>' + esc(p.role) + '</span>' +
        (p.email ? '<a class="agent-mail" href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>' : '') + '</div>' +
        (p.phone ? '<a class="tel" href="tel:' + esc(p.phone) + '">' + esc(phone(p.phone)) + '</a>' : '') + '</div>';
    }).join('');
    var names = people.map(function (p) { return p.name.split(' ')[0]; }).join(' or ') || 'our team';
    var wantsInspection = params.get('intent') === 'inspect';
    var message = (wantsInspection ? 'I would like to book an inspection of ' : 'I would like more information about ') + (l.fullAddress || l.address) + '.';

    // enquiry form: same endpoint and the same fields as contact.html
    var form = '<form class="form-card" action="' + FORM + '" method="POST" data-thanks="Thank you. Your enquiry is with ' + esc(names) + ', who will be in touch shortly.">' +
      '<p class="hp" aria-hidden="true"><label>Leave this field empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></p>' +
      '<input type="hidden" name="_subject" value="JWC website — ' + (sold ? 'sold property' : sale ? 'sale' : 'rental') + ' enquiry: ' + esc(l.fullAddress || l.address) + '">' +
      '<input type="hidden" name="property" value="' + esc(l.fullAddress || l.address) + '">' +
      '<h2>' + (sold ? 'Ask about this sale' : 'Enquire about this property') + '</h2>' +
      '<div class="form-grid">' +
      '<div class="field"><label for="first">First name</label><input id="first" name="first_name" autocomplete="given-name" required></div>' +
      '<div class="field"><label for="last">Last name</label><input id="last" name="last_name" autocomplete="family-name" required></div>' +
      '<div class="field"><label for="phone">Phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" required></div>' +
      '<div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>' +
      '<div class="field full"><label for="message">Message</label><textarea id="message" name="message" rows="4" required>' + esc(message) + '</textarea></div>' +
      '</div><button class="btn btn-brass btn-block" type="submit" style="margin-top:18px">Send enquiry</button>' + agents + '</form>';

    var suburbCta = sold ? 'Own something similar in ' + esc(l.suburb) + '?' : sale ? 'Own a home in ' + esc(l.suburb) + '?' : 'Own a rental in ' + esc(l.suburb) + '?';
    var ctaHead = sold ? 'The buyers who missed this one are still looking' : sale ? 'Buyers for this property may be buyers for yours' : 'Renters for this property may be renters for yours';
    var ctaText = sale || sold ? 'Every enquiry on a listing tells us who is looking in your area right now. Ask what yours would sell for.' : 'Every enquiry on a listing tells us who is looking in your area right now. Ask what yours would lease for.';
    var callFirst = people.filter(function (p) { return p.phone; })[0];

    container.innerHTML =
      '<section class="prop-top"><div class="container"><a class="crumb" href="' + JWC.url(back[0]) + '">&larr; All ' + back[1] + '</a>' + gallery + '</div></section>' +
      '<section class="section-sm section-paper"><div class="container"><div class="prop-layout">' +
      '<div class="prop-main"><span class="eyebrow">' + esc(kind) + (l.propertyType ? ' · ' + esc(l.propertyType.charAt(0).toUpperCase() + l.propertyType.slice(1)) : '') + ' · ' + esc(l.suburb) + '</span>' +
      '<h1>' + esc(streetOf(l)) + '</h1><p class="prop-price">' + esc(l.price) + '</p>' +
      (facts ? '<div class="prop-facts meta">' + facts + '</div>' : '') +
      (l.headline ? '<h2>' + esc(l.headline) + '</h2>' : '') +
      (l.description && l.description !== l.headline ? '<div class="prop-desc">' + paragraphs(l.description) + '</div>' : '') +
      features + (links ? '<div class="prop-links">' + links + '</div>' : '') + inspHtml + plan + map + '</div>' +
      '<aside class="enquiry" id="enquire">' + form + '</aside></div></div></section>' +
      '<section class="cta-band"><div class="container">' +
      '<span class="eyebrow">' + suburbCta + '</span><h2>' + ctaHead + '</h2><p>' + ctaText + '</p>' +
      '<div class="cta-actions"><a class="btn btn-brass" href="' + JWC.url('sell.html') + '">Book a free appraisal</a><a class="btn btn-outline-light" href="tel:0390288592">Call 03 9028 8592</a></div></div></section>' +
      (sold ? '' : '<section class="section section-paper"><div class="container"><div class="section-head"><div><h2>You may also like</h2></div>' +
        '<a class="btn btn-outline" href="' + JWC.url(back[0]) + '">All ' + back[1] + '</a></div><div class="listing-grid" data-similar></div></div></section>') +
      (sold ? '' : '<div class="prop-bar"><a class="btn btn-brass" href="#enquire">Enquire</a><a class="btn btn-outline-light" href="tel:' + (callFirst ? esc(callFirst.phone) : '0390288592') + '">Call the agent</a></div>');

    // gallery + floorplan → lightbox
    container.addEventListener('click', function (ev) {
      var opener = ev.target.closest('[data-open]');
      if (opener) { openViewer(items, parseInt(opener.getAttribute('data-open'), 10) || 0, opener); return; }
      var insp = ev.target.closest('[data-inspect]');
      if (insp) {
        var msg = document.getElementById('message');
        if (msg && msg.value.indexOf('book an inspection') === -1) msg.value = 'I would like to book an inspection of ' + (l.fullAddress || l.address) + '.';
      }
    });
    var lead = container.querySelector('.gallery .lead img');
    if (lead) lead.addEventListener('error', function () { var g = container.querySelector('.gallery'); if (g && images.length === 1) g.hidden = true; });

    var similar = container.querySelector('[data-similar]');
    if (similar) {
      var same = renderListings(similar, l.type, { suburb: l.suburb, exclude: l.id, limit: 3 });
      if (same.length < 3) renderListings(similar, l.type, { exclude: l.id, limit: 3 });
    }
    var mapSection = container.querySelector('[data-map-section]');
    if (mapSection) drawMap(mapSection, l);
    reveal(container);
    announce('jwc:detail', { listing: l });
    if (window.location.hash === '#enquire') { var e = document.getElementById('enquire'); if (e) e.scrollIntoView(); }
  }

  /* ---------- wire up whatever this page contains ---------- */
  function init() {
    document.querySelectorAll('[data-render-listings]').forEach(function (el) {
      var ids = (el.getAttribute('data-ids') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      renderListings(el, el.getAttribute('data-render-listings'), {
        ids: ids, agent: el.getAttribute('data-agent') || '', suburb: el.getAttribute('data-suburb') || '', limit: parseInt(el.getAttribute('data-limit'), 10) || 0
      });
      // a section that exists only to show these listings is hidden when there are none
      if (el.hasAttribute('data-hide-empty') && el.getAttribute('data-rendered') === '0') { var s = el.closest('section'); if (s) s.hidden = true; }
    });
    document.querySelectorAll('[data-render-sold-summary]').forEach(function (el) {
      renderSoldSummary(el, { suburb: el.getAttribute('data-suburb') || '', limit: parseInt(el.getAttribute('data-limit'), 10) || 8 });
    });
    fillSoldStats();
    document.querySelectorAll('[data-render-team]').forEach(function (el) { renderTeam(el); });
    document.querySelectorAll('[data-render-testimonials]').forEach(renderTestimonials);
    document.querySelectorAll('[data-render-faqs]').forEach(renderFaqs);
    document.querySelectorAll('[data-render-inspections]').forEach(renderInspections);
    if (document.querySelector('[data-listing-detail]')) renderListingDetail();
    announce('jwc:ready');
  }

  window.renderListings = renderListings;
  window.renderTeam = renderTeam;
  window.renderTestimonials = renderTestimonials;
  window.renderFaqs = renderFaqs;
  window.renderInspections = renderInspections;
  window.renderListingDetail = renderListingDetail;
  window.JWCRender = { listings: renderListings, team: renderTeam, testimonials: renderTestimonials, faqs: renderFaqs, inspections: renderInspections, detail: renderListingDetail, soldSummary: renderSoldSummary, openViewer: openViewer };

  function boot() { JWC.ready.then(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
