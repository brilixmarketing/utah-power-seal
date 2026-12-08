(function(){

  // Umami click tracking: phone calls, email and Instagram clicks, tagged with
  // the part of the page they came from. Does nothing until Umami is loaded.
  function umamiTrack(name, data){ try { if (window.umami) window.umami.track(name, data); } catch(e){} }
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href'), name = null;
    if (href.indexOf('tel:') === 0) name = 'call-click';
    else if (href.indexOf('mailto:') === 0) name = 'email-click';
    else if (href.indexOf('instagram.com') > -1) name = 'instagram-click';
    else if (href.indexOf('facebook.com') > -1) name = 'facebook-click';
    if (!name) return;
    var spot = a.closest('[id], header, footer, .callbar, .side-card, .cta-band, .hero');
    var where = !spot ? 'page' : spot.classList.contains('callbar') ? 'call-bar' : spot.classList.contains('side-card') ? 'blog-sidebar' : spot.classList.contains('cta-band') ? 'blog-bottom' : spot.classList.contains('hero') ? 'hero' : (spot.id || spot.tagName.toLowerCase());
    umamiTrack(name, { where: where, page: location.pathname });
  }, true);
  document.querySelectorAll('#yr, .yr').forEach(function(el){ el.textContent = new Date().getFullYear(); });
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
})();
