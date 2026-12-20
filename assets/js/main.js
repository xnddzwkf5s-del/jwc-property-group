(function () {
  const header = document.querySelector('.site-header');
  const isSolid = header && header.classList.contains('solid');

  function onScroll() {
    if (!header) return;
    if (isSolid) return;
    header.classList.toggle('scrolled', window.scrollY > 40);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      const open = document.body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Scroll-in animation. Exposed as window.JWCReveal so content rendered later
  // (listing cards, team, detail page) animates in the same way.
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  }
  window.JWCReveal = function (root) {
    const scope = root || document;
    const els = Array.from(scope.querySelectorAll('.reveal:not(.in)'));
    if (scope !== document && scope.classList && scope.classList.contains('reveal') && !scope.classList.contains('in')) els.push(scope);
    els.forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });
  };
  window.JWCReveal(document);

  const params = new URLSearchParams(window.location.search);

  // Listing filters. Cards are looked up each time, so this works on cards
  // rendered from the data as well as on static ones. Every filter combines (AND):
  //   category buttons   [data-filter]          reads data-category
  //   text search        #listing-search        reads data-address (or the card text)
  //   price range        #filter-price-min/max  reads data-price
  //   bedrooms, bathrooms #filter-beds, #filter-baths   read data-beds, data-baths
  //   property type      #filter-type           reads data-type
  const filterRoot = document.querySelector('[data-listings]');
  if (filterRoot) {
    const buttons = Array.from(document.querySelectorAll('[data-filter]'));
    const search = document.getElementById('listing-search');
    const empty = document.querySelector('.empty-state');
    const count = document.getElementById('listing-count');
    const priceMin = document.getElementById('filter-price-min');
    const priceMax = document.getElementById('filter-price-max');
    const beds = document.getElementById('filter-beds');
    const baths = document.getElementById('filter-baths');
    const type = document.getElementById('filter-type');
    const reset = document.getElementById('filter-reset');
    const noun = filterRoot.getAttribute('data-noun') || 'property|properties';
    let active = 'all';
    // a long list (sold results: data-page-size="24") shows that many, then "Show more"; a new search starts again from the top
    const pageSize = parseInt(filterRoot.getAttribute('data-page-size'), 10) || 0;
    let visible = pageSize;
    let more = null;
    if (pageSize) {
      more = document.createElement('div'); more.className = 'show-more'; more.hidden = true;
      more.innerHTML = '<button type="button" class="btn btn-outline"></button>';
      filterRoot.parentNode.insertBefore(more, filterRoot.nextSibling);
      more.querySelector('button').addEventListener('click', function () { visible += pageSize; apply(true); });
    }

    const num = function (el) { const v = el ? parseFloat(el.value) : NaN; return isNaN(v) ? 0 : v; };

    function apply(keepPage) {
      if (keepPage !== true) visible = pageSize;
      const items = Array.from(filterRoot.querySelectorAll('[data-listing]'));
      const q = (search && search.value || '').trim().toLowerCase();
      const lo = num(priceMin), hi = num(priceMax), minBeds = num(beds), minBaths = num(baths);
      const wantType = type ? type.value : '';
      let shown = 0;
      items.forEach(function (item) {
        const cat = item.getAttribute('data-category') || '';
        const text = (item.getAttribute('data-address') || item.textContent).toLowerCase();
        const price = parseFloat(item.getAttribute('data-price'));
        const okCat = active === 'all' || cat.split(' ').indexOf(active) !== -1;
        const okText = !q || text.indexOf(q) !== -1;
        // a card with no numeric price (for example "Expression of Interest") drops out once a price limit is set
        const okPrice = (!lo && !hi) || (!isNaN(price) && price >= lo && (!hi || price <= hi));
        const okBeds = !minBeds || (parseInt(item.getAttribute('data-beds'), 10) || 0) >= minBeds;
        const okBaths = !minBaths || (parseInt(item.getAttribute('data-baths'), 10) || 0) >= minBaths;
        const okType = !wantType || (item.getAttribute('data-type') || '') === wantType;
        const show = okCat && okText && okPrice && okBeds && okBaths && okType;
        if (show) shown++;
        item.style.display = show && (!pageSize || shown <= visible) ? '' : 'none';
      });
      if (more) {
        const left = shown - visible;
        more.hidden = left <= 0;
        if (left > 0) more.querySelector('button').textContent = 'Show ' + Math.min(left, pageSize) + ' more (' + left + ' not shown yet)';
      }
      if (empty) {
        const none = empty.getAttribute('data-none');
        if (none && !empty.hasAttribute('data-some')) empty.setAttribute('data-some', empty.innerHTML);
        if (none) { if (items.length) empty.innerHTML = empty.getAttribute('data-some'); else empty.textContent = none; }
        empty.style.display = shown ? 'none' : 'block';
      }
      if (count) {
        const words = noun.split('|');
        count.textContent = items.length ? shown + ' ' + (shown === 1 ? words[0] : words[1] || words[0]) : '';
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active'); btn.setAttribute('aria-pressed', 'true');
        active = btn.getAttribute('data-filter') || 'all';
        apply();
      });
    });
    [search, priceMin, priceMax].forEach(function (el) { if (el) el.addEventListener('input', apply); });
    [beds, baths, type].forEach(function (el) { if (el) el.addEventListener('change', apply); });
    if (reset) reset.addEventListener('click', function () {
      [search, priceMin, priceMax].forEach(function (el) { if (el) el.value = ''; });
      [beds, baths, type].forEach(function (el) { if (el) el.selectedIndex = 0; });
      const all = buttons.filter(function (b) { return b.getAttribute('data-filter') === 'all'; })[0];
      if (all) all.click(); else apply();
    });

    // sold.html?suburb=South%20Yarra (from the suburb pages) starts with that search
    // (values from the address are checked first: a place name of letters, spaces, hyphens and apostrophes, and
    // whole numbers for bedrooms and price; anything else is ignored — security scan, 20 Dec 2026)
    const want = (params.get('suburb') || params.get('q') || '').trim();
    if (want && search && /^[A-Za-z0-9][A-Za-z0-9' .,-]{0,59}$/.test(want)) search.value = want;
    // buy.html?q=Kew&beds=2&max=1000000 (from the search panel on the home page)
    const wantBeds = params.get('beds'), wantMax = params.get('max');
    if (wantBeds && beds && /^[0-9]{1,2}$/.test(wantBeds)) beds.value = wantBeds;
    if (wantMax && priceMax && /^[0-9]{1,9}$/.test(wantMax) && parseFloat(wantMax) > 0) priceMax.value = wantMax;

    document.addEventListener('jwc:rendered', function (ev) { if (ev.detail && ev.detail.container === filterRoot) apply(); });
    apply();
  }

  // Search panel on the home page: the tabs choose Buy, Lease or Sold; the form opens that page with the search applied
  const homeSearch = document.querySelector('[data-home-search]');
  if (homeSearch) {
    const tabs = Array.from(homeSearch.querySelectorAll('[data-search-tab]'));
    const maxSel = homeSearch.querySelector('[name="max"]'), bedSel = homeSearch.querySelector('[name="beds"]');
    const priceLabel = homeSearch.querySelector('[data-price-label]'), go = homeSearch.querySelector('[type="submit"]');
    const PRICES = {
      'buy.html': [['', 'Any'], ['500000', '$500,000'], ['750000', '$750,000'], ['1000000', '$1,000,000'], ['2000000', '$2,000,000'], ['3000000', '$3,000,000']],
      'lease.html': [['', 'Any'], ['500', '$500 a week'], ['650', '$650 a week'], ['800', '$800 a week'], ['1000', '$1,000 a week'], ['1500', '$1,500 a week']]
    };
    function choose(tab) {
      const page = tab.getAttribute('data-search-tab');
      tabs.forEach(function (t) { const on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      homeSearch.setAttribute('action', page);
      const sold = page === 'sold.html';
      [maxSel, bedSel].forEach(function (el) { if (el) { el.disabled = sold; if (sold) el.selectedIndex = 0; } });
      if (maxSel && PRICES[page]) {
        maxSel.innerHTML = '';
        PRICES[page].forEach(function (o) { const opt = document.createElement('option'); opt.value = o[0]; opt.textContent = o[1]; maxSel.appendChild(opt); });
      }
      if (priceLabel) priceLabel.textContent = page === 'lease.html' ? 'Rent up to' : 'Price up to';
      if (go) go.textContent = sold ? 'Search sold' : page === 'lease.html' ? 'Search rentals' : 'Search homes';
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { choose(t); }); });
    homeSearch.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const out = new URLSearchParams();
      Array.from(homeSearch.elements).forEach(function (el) { if (el.name && !el.disabled && el.value.trim()) out.set(el.name, el.value.trim()); });
      const qs = out.toString();
      window.location.href = homeSearch.getAttribute('action') + (qs ? '?' + qs : '');
    });
  }

  // Prefill contact message from ?property=
  const msg = document.getElementById('message');
  const property = (params.get('property') || '').slice(0, 200);
  if (msg && property && !msg.value) {
    msg.value = 'I would like more information about ' + property + '.';
  }

  // Forms: send in the background and confirm on the page.
  // Delegated, so it also covers the enquiry form rendered on the detail page.
  // Field names and the endpoint are untouched. If sending fails the visitor
  // sees an error with the office number and keeps what they typed.
  document.addEventListener('submit', function (ev) {
    const form = ev.target;
    if (!form || !form.action || form.action.indexOf('formspree.io') === -1) return;
    if (!window.fetch || !window.FormData) return;
    ev.preventDefault();
    form.setAttribute('aria-busy', 'true');
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('not sent');
        const thanks = form.getAttribute('data-thanks') || 'Thank you. Your message is with our team, and we will be in touch shortly.';
        const done = document.createElement('div');
        done.className = 'form-done'; done.setAttribute('role', 'status'); done.setAttribute('tabindex', '-1');
        const h = document.createElement('h3'); h.textContent = 'Thank you.';
        const p = document.createElement('p'); p.textContent = thanks.replace(/^Thank you\.\s*/, '') + (form.hasAttribute('data-thanks-only') ? '' : ' For anything urgent, call 03 9028 8592.');
        done.appendChild(h); done.appendChild(p);
        form.innerHTML = ''; form.appendChild(done); form.removeAttribute('aria-busy'); done.focus();
      })
      .catch(function () {
        form.removeAttribute('aria-busy');
        let err = form.querySelector('.form-error');
        if (!err) { err = document.createElement('p'); err.className = 'form-error'; err.setAttribute('role', 'alert'); form.appendChild(err); }
        err.textContent = 'Sorry, that did not send. Please try again, or call 03 9028 8592.';
      });
  });
})();
