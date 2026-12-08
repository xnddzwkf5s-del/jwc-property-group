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
})();
