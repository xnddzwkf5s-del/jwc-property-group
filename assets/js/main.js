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

  const reveal = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveal.length) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveal.forEach(function (el) { io.observe(el); });
  } else {
    reveal.forEach(function (el) { el.classList.add('in'); });
  }

  // Listing filters: button category + free-text search
  const filterRoot = document.querySelector('[data-listings]');
  if (filterRoot) {
    const items = Array.from(filterRoot.querySelectorAll('[data-listing]'));
    const buttons = Array.from(document.querySelectorAll('[data-filter]'));
    const search = document.getElementById('listing-search');
    const empty = document.querySelector('.empty-state');
    let active = 'all';

    function apply() {
      const q = (search && search.value || '').trim().toLowerCase();
      let shown = 0;
      items.forEach(function (item) {
        const cat = item.getAttribute('data-category') || '';
        const text = (item.getAttribute('data-address') || item.textContent).toLowerCase();
        const okCat = active === 'all' || cat.split(' ').indexOf(active) !== -1;
        const okText = !q || text.indexOf(q) !== -1;
        const show = okCat && okText;
        item.style.display = show ? '' : 'none';
        if (show) shown++;
      });
      if (empty) empty.style.display = shown ? 'none' : 'block';
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        active = btn.getAttribute('data-filter') || 'all';
        apply();
      });
    });
    if (search) search.addEventListener('input', apply);
  }

  // Prefill contact message from ?property=
  const msg = document.getElementById('message');
  const params = new URLSearchParams(window.location.search);
  const property = params.get('property');
  if (msg && property && !msg.value) {
    msg.value = 'I would like more information about ' + property + '.';
  }

  // Property pages: clicking a small photo shows it large
  const gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    const lead = gallery.querySelector('[data-lead]');
    gallery.querySelectorAll('button[data-src]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = btn.getAttribute('data-src');
        const thumb = btn.querySelector('img');
        btn.setAttribute('data-src', lead.src);
        thumb.src = lead.src;
        lead.src = next;
      });
    });
  }

  // "Book inspection": tick the inspection box on the enquiry form
  function wantInspection() {
    const box = document.querySelector('input[data-intent="inspect"]');
    if (!box) return;
    box.checked = true;
    const first = document.getElementById('first');
    if (first) first.focus({ preventScroll: true });
  }
  if (params.get('intent') === 'inspect') wantInspection();
  document.querySelectorAll('[data-inspect]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      wantInspection();
      const target = document.getElementById('enquire');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Photo viewer: full-screen, with arrow keys
  if (gallery && gallery.getAttribute('data-photos')) {
    let photos = [];
    try { photos = JSON.parse(gallery.getAttribute('data-photos')); } catch (err) { photos = []; }
    if (photos.length) {
      const v = document.createElement('div');
      v.className = 'viewer'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Photo viewer');
      v.innerHTML = '<button type="button" class="v-close" aria-label="Close photos">&times;</button><button type="button" class="v-prev" aria-label="Previous photo">&larr;</button><img alt=""><button type="button" class="v-next" aria-label="Next photo">&rarr;</button><span class="v-count"></span>';
      document.body.appendChild(v);
      const big = v.querySelector('img'), count = v.querySelector('.v-count');
      let at = 0, opener = null;
      function show(i) { at = (i + photos.length) % photos.length; big.src = photos[at]; count.textContent = (at + 1) + ' / ' + photos.length; }
      function open(i, from) { opener = from || null; show(i); v.classList.add('open'); v.querySelector('.v-close').focus(); }
      function close() { v.classList.remove('open'); if (opener) opener.focus(); }
      v.querySelector('.v-close').addEventListener('click', close);
      v.querySelector('.v-prev').addEventListener('click', function () { show(at - 1); });
      v.querySelector('.v-next').addEventListener('click', function () { show(at + 1); });
      v.addEventListener('click', function (ev) { if (ev.target === v) close(); });
      document.addEventListener('keydown', function (ev) {
        if (!v.classList.contains('open')) return;
        if (ev.key === 'Escape') close();
        if (ev.key === 'ArrowLeft') show(at - 1);
        if (ev.key === 'ArrowRight') show(at + 1);
      });
      const all = gallery.querySelector('[data-view-all]');
      if (all) all.addEventListener('click', function () { open(0, all); });
      const leadBox = gallery.querySelector('.lead');
      if (leadBox) leadBox.addEventListener('click', function () {
        const cur = leadBox.querySelector('img').src; const i = photos.indexOf(cur);
        open(i < 0 ? 0 : i, all);
      });
    }
  }

  // Forms: send in the background and confirm on the page.
  // If that fails for any reason, the form is posted the ordinary way.
  document.querySelectorAll('form[action*="formspree.io"]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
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
          const p = document.createElement('p'); p.textContent = thanks.replace(/^Thank you\.\s*/, '') + ' For anything urgent, call 03 9028 8592.';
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
  });

  // Bedrooms and price filters on the buy and lease pages
  const bedsSel = document.getElementById('filter-beds'), priceSel = document.getElementById('filter-price');
  if (bedsSel && priceSel) {
    const cards = Array.from(document.querySelectorAll('[data-listing][data-beds]'));
    const emptyMsg = document.querySelector('.empty-state');
    function extra() {
      const minBeds = parseInt(bedsSel.value, 10) || 0, maxPrice = parseInt(priceSel.value, 10) || 0;
      cards.forEach(function (c) {
        const beds = parseInt(c.getAttribute('data-beds'), 10) || 0, price = parseInt(c.getAttribute('data-price'), 10) || 0;
        const ok = beds >= minBeds && (!maxPrice || (price > 0 && price <= maxPrice));
        if (ok) c.removeAttribute('data-hide-extra'); else c.setAttribute('data-hide-extra', '');
      });
      recount();
    }
    function recount() {
      const shown = cards.filter(function (c) { return !c.hasAttribute('data-hide-extra') && c.style.display !== 'none'; }).length;
      if (emptyMsg) emptyMsg.style.display = shown ? 'none' : 'block';
    }
    bedsSel.addEventListener('change', extra); priceSel.addEventListener('change', extra);
    document.querySelectorAll('[data-filter]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(recount, 0); }); });
    const box = document.getElementById('listing-search');
    if (box) box.addEventListener('input', function () { setTimeout(recount, 0); });
  }

  // Sold results page: suburb and published-price filters
  const soldList = document.querySelector('[data-sold-list]');
  if (soldList) {
    const rows = Array.from(soldList.querySelectorAll('[data-sold]'));
    const sub = document.getElementById('sold-suburb'), priced = document.getElementById('sold-priced');
    const out = document.getElementById('sold-count'), none = document.getElementById('sold-empty');
    function soldApply() {
      let n = 0;
      rows.forEach(function (r) {
        const ok = (!sub.value || r.getAttribute('data-suburb') === sub.value) && (!priced.checked || r.getAttribute('data-priced') === '1');
        r.hidden = !ok; if (ok) n++;
      });
      out.textContent = n + (n === 1 ? ' result' : ' results');
      none.style.display = n ? 'none' : 'block';
    }
    const want = params.get('suburb');
    if (want) Array.from(sub.options).forEach(function (o) { if (o.value === want) sub.value = want; });
    sub.addEventListener('change', soldApply); priced.addEventListener('change', soldApply);
    soldApply();
  }
})();
