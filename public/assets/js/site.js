(function () {
  // Header border on scroll
  var header = document.querySelector('.site-header');
  var onScroll = function () { header && header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', function () {
    var open = header.classList.toggle('nav-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Book a demo form
  var form = document.getElementById('demo-form');
  if (!form) return;
  var msg = document.getElementById('form-msg');
  var submit = form.querySelector('button[type="submit"]');

  function show(type, text) {
    msg.className = 'form-msg show ' + type;
    msg.textContent = text;
    msg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // No-JS fallback lands back here with ?sent=1 or ?error=1
  var q = new URLSearchParams(location.search);
  if (q.get('sent')) show('ok', 'Thanks. We’ve got your details and we’ll be in touch within one working day.');
  if (q.get('error')) show('err', 'Something went wrong sending your details. Please try again.');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    ['name', 'company', 'sites', 'email'].forEach(function (id) {
      var el = form.elements[id];
      var ok = el.checkValidity() && el.value.trim() !== '';
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) { show('err', 'Please fill in your name, company, number of sites and a valid email.'); bad.focus(); return; }

    submit.disabled = true; submit.textContent = 'Sending…';
    fetch(form.action, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          show('ok', 'Thanks. We’ve got your details and we’ll be in touch within one working day.');
        } else {
          show('err', (res.d && res.d.error) || 'Something went wrong sending your details. Please try again.');
        }
      })
      .catch(function () { show('err', 'We couldn’t reach the server. Check your connection and try again.'); })
      .finally(function () { submit.disabled = false; submit.textContent = 'Book a demo'; });
  });
})();
