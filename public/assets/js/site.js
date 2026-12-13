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

  // Waitlist form
  var form = document.getElementById('waitlist-form');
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
  if (q.get('sent')) show('ok', 'Thanks, you’re on the waitlist. We’ll be in touch before launch about your founding place.');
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
          show('ok', 'Thanks, you’re on the waitlist. We’ll be in touch before launch about your founding place.');
        } else {
          show('err', (res.d && res.d.error) || 'Something went wrong sending your details. Please try again.');
        }
      })
      .catch(function () { show('err', 'We couldn’t reach the server. Check your connection and try again.'); })
      .finally(function () { submit.disabled = false; submit.textContent = 'Join the waitlist'; });
  });
})();

/* ---------- Motion: reveals, count-ups, the opening phone, savings calculator ---------- */
(function () {
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = 'IntersectionObserver' in window;

  // Savings calculator (works with or without motion)
  document.querySelectorAll('.calc').forEach(function (box) {
    var input = box.querySelector('input[type=range]'), out = box.querySelector('output');
    var money = function (v) { return '£' + v.toLocaleString('en-GB'); };
    var update = function () {
      var n = parseInt(input.value, 10) || 1;
      out.textContent = n + (n === 1 ? ' site' : ' sites');
      // usual stack: list price for small groups, assumed negotiated discounts as groups grow
      var stack = 0;
      for (var k = 1; k <= n; k++) stack += k <= 9 ? 660 : k <= 24 ? 580 : 500;
      box.querySelector('[data-calc=stack]').textContent = money(stack);
      var founding = (box.querySelector('input[name=calc-price]:checked') || {}).value !== 'standard';
      var fp = 0;
      for (var i = 1; i <= n; i++) {
        var band = i <= 9 ? 249 : i <= 24 ? 219 : 179;
        fp += founding ? 149 : band;
      }
      box.querySelector('[data-calc=fp]').textContent = money(fp);
      box.querySelector('[data-calc=save]').textContent = money((stack - fp) * 12);
      var pct = (n - input.min) / (input.max - input.min) * 100;
      input.style.setProperty('--fill', pct + '%');
    };
    input.addEventListener('input', update);
    box.querySelectorAll('input[name=calc-price]').forEach(function (r) { r.addEventListener('change', update); });
    update();
  });

  if (still || !canObserve) return;

  // Count numbers up when they come into view
  var countRe = /^([£]?)(\d[\d,]*)(%|\+)?$/;
  function countUp(el) {
    var m = el.textContent.trim().match(countRe); if (!m) return;
    var target = parseInt(m[2].replace(/,/g, ''), 10), start = null, dur = Math.min(1600, 600 + target * 4);
    el.textContent = m[1] + '0' + (m[3] || '');
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = m[1] + Math.round(target * e).toLocaleString('en-GB') + (m[3] || '');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = Array.prototype.filter.call(
    document.querySelectorAll('.num strong, .stat-card .big, .dt .v'),
    function (el) { return countRe.test(el.textContent.trim()); });
  var countObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { countObs.unobserve(en.target); countUp(en.target); } });
  }, { threshold: 0.6 });
  counters.forEach(function (el) { countObs.observe(el); });

  // Fade sections and cards in as they scroll into view (only those below the fold, so nothing flashes)
  var sel = '.section-head, .tile, .fcard, .edge-card, .num, .plan, .compare-card, .browser, .wl-pair .phone, .faq details, .quote-card, .steps li, .form-card, .calc, .table-wrap, .group-intro, .split > div:first-child, .story > div:first-child';
  var revObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { revObs.unobserve(en.target); en.target.classList.add('in'); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  var fold = window.innerHeight;
  document.querySelectorAll(sel).forEach(function (el) {
    if (el.getBoundingClientRect().top < fold) return;
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(sel); });
    el.style.setProperty('--d', Math.min(sibs.indexOf(el), 5) * 90 + 'ms');
    el.classList.add('reveal'); revObs.observe(el);
  });

  // The opening phone ticks itself off
  var scr = document.querySelector('.hero .screen');
  if (scr) {
    var tasks = Array.prototype.slice.call(scr.querySelectorAll('.task'));
    var label = scr.querySelector('.progress-row span'), bar = scr.querySelector('.bar span'), note = scr.querySelector('.alert-note');
    if (tasks.length === 5 && label && bar && note) {
      var tickSvg = (tasks[0].querySelector('.tick.ok') || {}).innerHTML || '';
      var subs = tasks.map(function (t) { return t.querySelector('small').textContent; });
      var done = 0, freezer = tasks[4], fTick = freezer.querySelector('.tick');
      var setDone = function (n) { done = n; label.textContent = n + ' of 5 done'; bar.style.width = (n / 5 * 100) + '%'; };
      // start from an empty checklist
      tasks.slice(0, 4).forEach(function (t) { var k = t.querySelector('.tick'); k.className = 'tick'; k.innerHTML = ''; t.querySelector('small').textContent = 'Due by 08:00'; });
      freezer.classList.remove('alert'); fTick.className = 'tick'; fTick.textContent = ''; freezer.querySelector('small').textContent = 'Due by 08:00';
      note.classList.add('hide'); setDone(0);
      var tick = function (i) { var t = tasks[i], k = t.querySelector('.tick'); k.className = 'tick ok pop'; k.innerHTML = tickSvg; t.querySelector('small').textContent = subs[i]; setDone(done + 1); };
      var steps = [
        [700, function () { tick(0); }],
        [1500, function () { tick(1); }],
        [2400, function () { freezer.classList.add('alert'); fTick.className = 'tick bad pop'; fTick.textContent = '!'; freezer.querySelector('small').textContent = subs[4]; note.classList.remove('hide'); note.classList.add('show'); }],
        [3500, function () { tick(2); }],
        [4300, function () { tick(3); }]
      ];
      steps.forEach(function (s) { setTimeout(s[1], s[0]); });
    }
  }

  // Site squares on the stat card pop in one by one
  document.querySelectorAll('.sites').forEach(function (row) {
    Array.prototype.forEach.call(row.children, function (i, n) { i.style.setProperty('--i', n); });
    row.classList.add('anim');
  });
})();

/* ---------- Hero app tour: Checks, Rota, Training, Team pulse ---------- */
(function () {
  var tabs = document.querySelector('.hero-tabs'), art = document.querySelector('.hero-art');
  if (!tabs || !art) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var panes = art.querySelectorAll('.pane'), card = art.querySelector('.stat-card');
  var order = Array.prototype.map.call(tabs.querySelectorAll('button[data-pane]'), function (b) { return b.getAttribute('data-pane'); });
  var sq = function (cls) { return '<div class="sites">' + cls.map(function (c, i) { return '<i' + (c ? ' class="' + c + '"' : '') + ' style="--i:' + i + '"></i>'; }).join('') + '</div>'; };
  var cards = {
    checks: '<div class="label">Checklists completed today</div><div class="big tnum">92%</div>' + sq(['', '', '', '', '', 'w', 'e']) + '<div class="foot">7 sites · updated 07:42</div>',
    rota: '<div class="label">Labour this week</div><div class="big tnum">23.8%</div><div class="target"><span style="width:0"></span><i style="left:83%"></i></div><div class="foot">Target 25% · on track</div>',
    training: '<div class="label">Training up to date</div><div class="big tnum">96%</div>' + sq(['', '', '', '', '', '', 'w']) + '<div class="foot">Across 7 sites</div>',
    dashboard: '<div class="label">Sales this week</div><div class="big tnum">£48,920</div><div class="foot">Up 6% on last week · all channels</div>',
    labels: '<div class="label">Labels printed today</div><div class="big tnum">64</div><div class="foot">Use-by and allergens on every label</div>',
    pulse: '<div class="label">Team mood this week</div><div class="big tnum">7.9<small style="font-size:20px">/10</small></div><div class="foot">7 sites · anonymous check-ins</div>'
  };
  var current = 'checks', timer = null, stopped = false;
  function show(name, fromUser) {
    if (name === current) return;
    current = name;
    panes.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pane') === name); });
    tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-pane') === name ? 'true' : 'false'); });
    art.querySelectorAll('.ab-menu [data-pane]').forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-pane') === name); });
    var inner = card.firstElementChild;
    card.classList.add('swap');
    setTimeout(function () {
      inner.innerHTML = cards[name];
      card.classList.remove('swap');
      var bar = inner.querySelector('.target span');
      if (bar) setTimeout(function () { bar.style.width = '79%'; }, still ? 0 : 60);
      var rows = inner.querySelector('.sites'); if (rows && !still) rows.classList.add('anim');
    }, still ? 0 : 250);
    if (fromUser) { stopped = true; clearInterval(timer); }
  }
  tabs.hidden = false;
  tabs.addEventListener('click', function (e) { var b = e.target.closest('button[data-pane]'); if (b) show(b.getAttribute('data-pane'), true); });
  tabs.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var i = order.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
    var next = order[(i + order.length) % order.length]; show(next, true);
    tabs.querySelector('[data-pane="' + next + '"]').focus();
  });
  if (still) return;
  // let the checklist play out, then tour the other screens; pause while the pointer is over the phone
  var paused = false;
  art.addEventListener('mouseenter', function () { paused = true; });
  art.addEventListener('mouseleave', function () { paused = false; });
  setTimeout(function () {
    if (stopped) return;
    timer = setInterval(function () {
      if (paused || stopped || document.hidden) return;
      show(order[(order.indexOf(current) + 1) % order.length]);
    }, 4500);
  }, 6000);
})();

/* Product page mockup: the menu switches screens */
(function () {
  document.querySelectorAll('.product-browser').forEach(function (box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.ab-menu button[data-pane]'); if (!b) return;
      var name = b.getAttribute('data-pane');
      box.querySelectorAll('.ab-menu button[data-pane]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      box.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pane') === name); });
    });
  });
})();
