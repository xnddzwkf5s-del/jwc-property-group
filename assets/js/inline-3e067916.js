/* moved out of a page by tools/harden.py, so the pages run no script from inside themselves */
(function () {
  // an address of the old site: a listing goes to its page here, a known page to its new address
  var p = location.pathname.replace(/\/?$/, '/');
  var m = p.match(/^\/real-estate\/property\/(\d+)\//);
  if (m) { location.replace('/listing.html?id=' + m[1]); return; }
  var r = {"/lease/": "/lease.html", "/appraisal/": "/sell.html", "/projects/": "/projects.html", "/projects/page/2/": "/projects.html", "/contact/": "/contact.html", "/our-story/": "/team.html", "/privacy-policy/": "/privacy.html", "/properties/": "/buy.html", "/project/fareham/": "/projects/fareham.html", "/project/sth-bnk/": "/projects/sth-bnk.html", "/project/provenance/": "/projects/provenance.html", "/project/como-terraces/": "/projects/como-terraces.html", "/project/seafarers/": "/projects/seafarers.html", "/project/sapphire-by-the-gardens/": "/projects/sapphire-by-the-gardens.html", "/project/aspire-melbourne/": "/projects/aspire-melbourne.html", "/project/the-lansell-toorak/": "/projects/the-lansell-toorak.html"};
  if (r[p]) location.replace(r[p] + location.hash);
})();
