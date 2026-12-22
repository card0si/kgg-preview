(function () {
  var hdr = document.querySelector('.hdr');
  var burger = document.querySelector('.burger');

  // Header turns solid once the page scrolls past the top
  var hasHero = !!document.querySelector('.hero,.phero');
  function onScroll() { hdr.classList.toggle('solid', !hasHero || window.scrollY > 24); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  if (burger) {
    burger.addEventListener('click', function () {
      var open = hdr.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hdr.classList.contains('open')) burger.click();
    });
  }

  // Fit the hero and the domain cards on the first screen (desktop). If the cards would
  // end below the fold, shrink the brand title step by step until they fit.
  var hero = document.querySelector('.hero'), doms = document.querySelector('.domains');
  var brand = hero && hero.querySelector('.brandname');
  function fit() {
    if (!hero || !doms || !brand) return;
    brand.style.fontSize = '';
    if (window.innerWidth < 901) return;
    var base = parseFloat(getComputedStyle(brand).fontSize), size = base;
    for (var i = 0; i < 12; i++) {
      var over = doms.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      if (over <= 0 || size <= 40) break;
      size = Math.max(40, size - Math.max(4, over / 2.2));
      brand.style.fontSize = size + 'px';
    }
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // Domain selector: the first panel starts open so the row never looks collapsed
  var domains = document.querySelectorAll('.domain');
  if (domains.length) {
    var box = domains[0].parentElement;
    domains[0].classList.add('on');
    domains.forEach(function (d) {
      d.addEventListener('mouseenter', function () { domains.forEach(function (x) { x.classList.toggle('on', x === d); }); });
      d.addEventListener('focus', function () { domains.forEach(function (x) { x.classList.toggle('on', x === d); }); });
    });
    box.addEventListener('mouseleave', function () { /* keep last hovered open */ });
  }

  // Contact form.
  // Until a Web3Forms access key is set below, submitting opens the visitor's email app with the
  // message filled in (nothing is claimed as "sent"). Once the key is set, messages are delivered
  // through Web3Forms and only a confirmed success redirects to /thanks/.
  var WEB3FORMS_KEY = 'YOUR_WEB3FORMS_ACCESS_KEY'; // TODO(owner): paste the Web3Forms access key here
  var CONTACT_EMAIL = 'contact@kentonglobalgroup.com';
  var LEAD_API = 'https://postal-public-frown.ngrok-free.dev'; // Kenton Global lead server (voice runner on Andrew's computer, public ngrok URL)
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Only a link on the lead server's own https origin becomes an href.
  function safeConfirmUrl(u) {
    if (typeof u !== 'string') return '';
    try { var x = new URL(u); return (x.origin === LEAD_API && x.pathname === '/lead/confirm') ? x.href : ''; } catch (e) { return ''; }
  }
  function confirmHtml(u) {
    var safe = safeConfirmUrl(u);
    var head = '<p><strong>Thanks, we got your message.</strong></p>';
    if (!safe) return head + '<p>A member of our team will reply to you soon.</p>';
    return head + '<p>One more step: confirm your email so we can reply to you.</p>' +
      '<p><a class="btn" id="confirm-email-link" href="' + esc(safe) + '" rel="noopener">Confirm my email</a></p>';
  }
  var form = document.querySelector('form.form');
  if (form) {
    var err = form.querySelector('.err'), ok = form.querySelector('.ok');
    var hasKey = WEB3FORMS_KEY && WEB3FORMS_KEY.indexOf('YOUR_') !== 0;
    function val(n) { var f = form.elements[n]; return f ? f.value.trim() : ''; }
    function showOk(html) { ok.innerHTML = html; ok.hidden = false; ok.focus(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      form.querySelectorAll('[required]').forEach(function (f) {
        var invalid = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute('aria-invalid', invalid);
        if (invalid) bad.push(f);
      });
      if (bad.length) {
        err.hidden = false;
        err.textContent = 'Add your ' + bad.map(function (f) { return f.dataset.name; }).join(', ') + ' so we can reply.';
        bad[0].focus();
        return;
      }
      err.hidden = true;
      if (form.elements.botcheck && form.elements.botcheck.checked) return; // honeypot
      var subject = 'Website enquiry: ' + val('topic') + (val('organization') ? ' (' + val('organization') + ')' : '');
      var body = 'Name: ' + val('name') + '\nBusiness: ' + (val('organization') || '-') + '\nEmail: ' + val('email') +
        '\nPhone: ' + (val('phone') || '-') + '\nNeeds: ' + val('topic') + '\n\n' + val('message');
      var mailto = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      var fallback = '<p><strong>Your email app should open with your message ready to send.</strong> Press send there to reach us.</p>' +
        '<p>If nothing opened, email <a href="' + mailto + '">' + CONTACT_EMAIL + '</a> or call <a href="tel:+18598881429">(859) 888-1429</a>.</p>';
      // S3 confirm link (audit 7 Dec 2026; Andrew yes 9:19 PM ET): post the lead to the Kenton Global lead server, then show the
      // returned confirm_url as a "Confirm my email" link. No customer email goes out until the visitor clicks it.
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Sending...';
      var payload = { name: val('name'), organization: val('organization'), email: val('email'), phone: val('phone'), topic: val('topic'), message: val('message') };
      if (form.elements.botcheck) payload.botcheck = form.elements.botcheck.checked ? 'on' : '';
      fetch(LEAD_API + '/lead', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
      }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); }).then(function (res) {
        var j = res.j || {};
        if (res.status === 200 && j.ok) {
          btn.textContent = 'Sent';
          showOk(confirmHtml(j.confirm_url));
          return;
        }
        throw new Error('not sent');
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Send message';
        err.hidden = false;
        err.innerHTML = 'Your message did not go through. Please email <a href="' + mailto + '">' + CONTACT_EMAIL + '</a> or call <a href="tel:+18598881429">(859) 888-1429</a>.';
      });
    });
  }

  // Google Analytics 4 loads on page load from the gtag snippet in each page's head, which defines window.gtag.
  // count the thank-you page as a conversion
  if (window.gtag && /\/thanks\/?$/.test(location.pathname)) window.gtag('event', 'generate_lead');

  // count taps/clicks on phone (tel:) links
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:" i]');
    if (a && window.gtag) window.gtag('event', 'phone_call_click');
  });

  // Work: cover flow. The track is a native scroller (swipe, trackpad, snap); this script tilts the covers by
  // their distance from the center, keeps tabs and captions in step, and runs the sketch-to-live build.
  // Replaces the "Work bookshelf" block in site.js (lines 138-304). Stays inside the file's outer function.
  (function () {
    var flow = document.querySelector('[data-flow]');
    if (!flow) return;
    var track = flow.querySelector('.flow-track'), slides = [].slice.call(track.children);
    var covers = slides.map(function (li) { return li.querySelector('.flow-cover'); });
    var tablist = flow.querySelector('.flow-tabs'), tabs = [].slice.call(tablist.children);
    var panels = [].slice.call(flow.querySelectorAll('.flow-panel'));
    var details = [].slice.call(flow.querySelectorAll('details'));
    var bar = flow.querySelector('input[type=range]'), skips = [].slice.call(flow.querySelectorAll('.flow-skip'));
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var active = +flow.dataset.start || 0, last = slides.length - 1;
    var target = -1, targetTimer = 0; // index being scrolled to by a click, so covers passed on the way don't flash up

    /* --- Build: p runs 0 (blank) to .55 (fully sketched) to 1 (live) --- */
    var DRAWN = 0.55, built = covers.map(function () { return 1; }), jobs = {}, ticking = false;
    covers.forEach(function (c) {
      var marks = c.querySelectorAll('.flow-sketch > *');
      [].forEach.call(marks, function (m, i) { m.style.setProperty('--i', (i / marks.length).toFixed(3)); });
    });
    function setBuilt(i, p) {
      built[i] = p;
      var s = Math.min(1, p / DRAWN), w = Math.max(0, (p - DRAWN) / (1 - DRAWN)), st = covers[i].style;
      st.setProperty('--s', s.toFixed(4)); st.setProperty('--wipe', w.toFixed(4)); st.setProperty('--beam', w > 0 && w < 1 ? 1 : 0);
      if (i === active) syncBar();
    }
    function syncBar() {
      var v = Math.round(built[active] * 100);
      bar.value = v;
      bar.style.setProperty('--p', v + '%');
      bar.setAttribute('aria-valuetext', v >= 100 ? 'Live' : v > DRAWN * 100 ? 'Going live' : 'Sketch');
    }
    function build(i, from, ms, delay) {
      setBuilt(i, from);
      jobs[i] = { from: from, ms: ms, start: performance.now() + (delay || 0) };
      if (!ticking) { ticking = true; requestAnimationFrame(tick); }
    }
    function tick(now) {
      Object.keys(jobs).forEach(function (i) {
        var j = jobs[i], t = Math.min(1, Math.max(0, (now - j.start) / j.ms));
        setBuilt(+i, j.from + (1 - j.from) * t);
        if (t >= 1) delete jobs[i];
      });
      ticking = Object.keys(jobs).length > 0;
      if (ticking) requestAnimationFrame(tick);
    }
    bar.addEventListener('input', function () { delete jobs[active]; setBuilt(active, bar.value / 100); });

    /* --- Tilt --- */
    function centerOf(i) { return slides[i].offsetLeft + slides[i].offsetWidth / 2 - track.clientWidth / 2; }
    function layout() {
      var step = slides[0].offsetWidth, w = covers[0].offsetWidth, x = track.scrollLeft, best = 0, bestD = Infinity;
      slides.forEach(function (li, i) {
        var d = (centerOf(i) - x) / step, far = Math.abs(d), a = Math.min(1, far), side = d < 0 ? -1 : 1;
        var shift = side * w * (a * 0.24 - Math.max(0, far - 1) * 0.25);
        covers[i].style.transform = far < 0.004 ? 'none' :
          'translateX(' + shift.toFixed(1) + 'px) perspective(' + (w * 2.2).toFixed(0) + 'px) translateZ(' + (-a * w * 0.32).toFixed(1) + 'px) rotateY(' + (-side * a * 54).toFixed(2) + 'deg)';
        covers[i].style.setProperty('--dim', (a * 0.3 + Math.min(1, Math.max(0, far - 1)) * 0.2).toFixed(3));
        li.style.zIndex = 100 - Math.round(far * 10);
        if (far < bestD) { bestD = far; best = i; }
      });
      if (target >= 0) { if (best === target && bestD < 0.02) target = -1; }
      else if (best !== active) select(best);
    }
    var queued = false;
    track.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; layout(); });
    }, { passive: true });

    /* --- Selection --- */
    function select(i) {
      active = i;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.classList.toggle('on', k === i); });
      covers.forEach(function (c, k) {
        c.tabIndex = k === i ? 0 : -1;
        if (k === i) slides[k].removeAttribute('aria-hidden'); else slides[k].setAttribute('aria-hidden', 'true');
      });
      skips[0].setAttribute('aria-disabled', i === 0);
      skips[1].setAttribute('aria-disabled', i === last);
      var t = tabs[i];
      tablist.scrollTo({ left: t.offsetLeft - (tablist.clientWidth - t.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
      syncBar();
    }
    function goTo(i) {
      i = Math.max(0, Math.min(last, i));
      target = i;
      clearTimeout(targetTimer);
      targetTimer = setTimeout(function () { target = -1; layout(); }, 1200);
      if (i !== active) select(i);
      track.scrollTo({ left: centerOf(i), behavior: calm.matches ? 'auto' : 'smooth' });
    }
    function release() { target = -1; clearTimeout(targetTimer); }
    ['wheel', 'touchstart'].forEach(function (n) { track.addEventListener(n, release, { passive: true }); });

    tabs.forEach(function (t, i) { t.addEventListener('click', function () { goTo(i); }); });
    tablist.addEventListener('keydown', function (e) {
      var to = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      to = (to + slides.length) % slides.length;
      goTo(to); tabs[to].focus({ preventScroll: true });
    });
    skips.forEach(function (b) { b.addEventListener('click', function () { goTo(active + (+b.dataset.step)); }); });

    /* --- Mouse: click a side cover to bring it forward, or drag to flick through. The center cover is a link. --- */
    var from = null, moved = false;
    covers.forEach(function (c, i) {
      c.addEventListener('click', function (e) {
        if (moved || i !== active) e.preventDefault();
        if (!moved && i !== active) goTo(i);
      });
    });
    track.addEventListener('pointerdown', function (e) {
      moved = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      release();
      from = { x: e.clientX, left: track.scrollLeft, v: 0, px: e.clientX };
    });
    window.addEventListener('pointermove', function (e) {
      if (!from) return;
      if (!moved && Math.abs(e.clientX - from.x) < 6) return;
      moved = true;
      flow.classList.add('drag');
      from.v = from.v * 0.6 + (e.clientX - from.px) * 0.4; from.px = e.clientX;
      track.scrollLeft = from.left - (e.clientX - from.x);
    });
    function drop() {
      if (!from) return;
      var v = from.v; from = null;
      if (!moved) return;
      var at = track.scrollLeft - v * 8, near = 0;
      slides.forEach(function (li, i) { if (Math.abs(centerOf(i) - at) < Math.abs(centerOf(near) - at)) near = i; });
      goTo(near);
      setTimeout(function () { flow.classList.remove('drag'); }, 500); // let the glide finish before snapping is back on
    }
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* --- "What's in it" stays open or closed as you move between projects --- */
    details.forEach(function (d) {
      d.querySelector('summary').addEventListener('click', function (e) {
        e.preventDefault();
        var open = !d.open;
        details.forEach(function (x) { x.open = open; });
      });
    });

    /* --- Start --- */
    flow.classList.add('ready');
    function recenter() { track.scrollTo({ left: centerOf(active), behavior: 'auto' }); layout(); }
    select(active);
    recenter();
    window.addEventListener('resize', function () { release(); recenter(); });
    window.addEventListener('load', recenter);

    // Once, when the covers come into view: the center page is drawn, goes live, and the rest follow outward.
    if (!calm.matches && 'IntersectionObserver' in window) {
      covers.forEach(function (c, i) { setBuilt(i, i === active ? 0 : DRAWN); });
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        var first = active;
        covers.forEach(function (c, i) {
          var img = c.querySelector('img');
          img.loading = 'eager';
          if (i === first) build(i, 0, 2600);
          else build(i, DRAWN, 900, 2100 + 260 * Math.abs(i - first));
        });
      }, { threshold: 0.3 });
      io.observe(track);
    }
  })();

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
