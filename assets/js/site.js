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

  // Tabs: any [data-tabs] block. Without JavaScript every panel is simply shown.
  document.documentElement.classList.add('js');
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var tabs = [].slice.call(root.querySelectorAll('[role=tab]')), list = root.querySelector('[role=tablist]');
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    list.hidden = false;
    panels.forEach(function (p, i) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', tabs[i].id); });
    function pick(i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { pick(i); }); });
    list.addEventListener('keydown', function (e) {
      var now = tabs.indexOf(document.activeElement), to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (now < 0 || to === undefined) return;
      e.preventDefault(); pick((to + tabs.length) % tabs.length, true);
    });
    // A link such as /digital-marketing/#chatgpt opens that tab
    function fromHash() {
      var i = panels.map(function (p) { return '#' + p.id; }).indexOf(location.hash);
      if (i >= 0) { pick(i); root.scrollIntoView(); }
    }
    pick(0); fromHash();
    window.addEventListener('hashchange', fromHash);
  });

  // Website sizes: lay the pages out when a row comes into view, and again on hover
  document.querySelectorAll('.glyph').forEach(function (gl) {
    function play() { gl.classList.remove('in'); void gl.getBoundingClientRect(); gl.classList.add('in'); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.6 });
      io.observe(gl);
    } else gl.classList.add('in');
    gl.addEventListener('mouseenter', function () { if (gl.classList.contains('in')) play(); });
  });

  // Prices used by the price builder and the contact form. Keep in step with the tables in the HTML.
  var PRICES = {
    site: { one: ['One-page website', 495], five: ['Five-page website', 1495], ten: ['Ten-page website', 2995] },
    care: { basic: ['Website management (Basic)', 49], plus: ['Website management (Plus)', 99] },
    gbp: { setup: 295, month: 149 },
    ads: { first: 399, next: 199, setup: 250, names: { google: 'Google Ads', meta: 'Facebook and Instagram ads', chatgpt: 'ChatGPT ads' } }
  };
  function money(v) { return '$' + v.toLocaleString('en-US'); }
  // Turns a choice into lines and totals: pick = { site, care, add: ['gbp', 'google', 'meta', 'chatgpt'] }
  function quote(pick) {
    var once = [], month = [], ads = 0;
    if (PRICES.site[pick.site]) once.push(PRICES.site[pick.site]);
    if (PRICES.care[pick.care]) month.push(PRICES.care[pick.care]);
    pick.add.forEach(function (k) {
      if (k === 'gbp') {
        once.push(['Google Business Profile setup', pick.site === 'five' || pick.site === 'ten' ? 0 : PRICES.gbp.setup]);
        month.push(['Google Business Profile', PRICES.gbp.month]);
      } else if (PRICES.ads.names[k]) {
        once.push([PRICES.ads.names[k] + ' setup', PRICES.ads.setup]);
        month.push([PRICES.ads.names[k], ads++ ? PRICES.ads.next : PRICES.ads.first]);
      }
    });
    function sum(a) { return a.reduce(function (t, x) { return t + x[1]; }, 0); }
    return { once: once, month: month, onceTotal: sum(once), monthTotal: sum(month) };
  }

  // Price builder (pricing page)
  var est = document.querySelector('[data-estimate]');
  if (est) {
    var runEst = function () {
      function v(n) { var c = est.querySelector('input[name=' + n + ']:checked'); return c ? c.value : ''; }
      var pick = { site: v('site'), care: v('care'), add: [].map.call(est.querySelectorAll('input[name=add]:checked'), function (c) { return c.value; }) };
      var q = quote(pick);
      est.querySelector('[data-once]').textContent = money(q.onceTotal);
      est.querySelector('[data-month]').textContent = money(q.monthTotal);
      var ul = est.querySelector('[data-lines]'); ul.textContent = '';
      q.once.map(function (x) { return [x[0], x[1] ? money(x[1]) : 'Included']; }).concat(q.month.map(function (x) { return [x[0], money(x[1]) + '/mo']; })).forEach(function (x) {
        var li = document.createElement('li');
        x.forEach(function (t) { var s = document.createElement('span'); s.textContent = t; li.appendChild(s); });
        ul.appendChild(li);
      });
      ul.hidden = !ul.children.length;
      // Upgrading from one page only makes sense with a five- or ten-page site. The credit is checked by hand, never deducted here.
      var up = est.elements.upgrade, bigger = pick.site === 'five' || pick.site === 'ten';
      up.disabled = !bigger; if (!bigger) up.checked = false;
      var url = '../contact/?' + ['site=' + pick.site, 'care=' + pick.care, 'add=' + pick.add.join('.')].concat(up.checked ? 'upgrade=1' : []).join('&');
      document.querySelectorAll('[data-send]').forEach(function (a) { a.href = url; });
    };
    est.addEventListener('change', runEst);
    runEst();
  }

  // Contact form: arriving from a price or package fills in the topic and a first draft of the message
  var cform = document.getElementById('contact-form');
  if (cform && location.search) {
    var qs = new URLSearchParams(location.search), want = quote({ site: qs.get('site'), care: qs.get('care'), add: (qs.get('add') || '').split('.') });
    var rows = want.once.concat(want.month.filter(function (m) { return !want.once.some(function (o) { return o[0].indexOf(m[0]) === 0; }); })).map(function (x) { return x[0].replace(/ setup$/, ''); });
    if (rows.length) {
      var totals = [want.onceTotal ? money(want.onceTotal) + ' one time' : '', want.monthTotal ? money(want.monthTotal) + ' a month' : ''].filter(Boolean).join(' and ');
      cform.elements.message.value = 'I\'m interested in: ' + rows.join(', ') + ' (' + totals + ').' + (qs.get('upgrade') ? '\n\nI\'m upgrading my one-page site. Please check the $495 credit.' : '') + '\n\nMy business: ';
      if (!qs.get('site')) cform.elements.topic.value = want.month.length && !qs.get('add') ? 'Website management' : 'Digital marketing';
      var note = cform.querySelector('.prefilled');
      note.textContent = 'Your choice so far: ' + rows.join(', ') + '. ' + totals.charAt(0).toUpperCase() + totals.slice(1) + '. We added it to your message below.';
      note.hidden = false;
    } else if (qs.get('topic') === 'consulting') {
      cform.elements.topic.value = 'Strategy or AI consulting';
      cform.elements.message.value = 'I\'d like to talk about strategy or AI consulting.\n\nMy business: ';
    }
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
      // Give up after 20 seconds so a sleeping lead server shows the email and phone fallback instead of hanging on "Sending..."
      var stop = window.AbortController ? new AbortController() : null, timer = stop && setTimeout(function () { stop.abort(); }, 20000);
      fetch(LEAD_API + '/lead', {
        signal: stop ? stop.signal : undefined, method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
      }).then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); }).then(function (res) {
        clearTimeout(timer);
        var j = res.j || {};
        if (res.status === 200 && j.ok) {
          btn.textContent = 'Sent';
          showOk(confirmHtml(j.confirm_url));
          if (window.gtag) window.gtag('event', 'generate_lead'); // a lead is only counted here, once the server confirms it; no personal data
          return;
        }
        throw new Error('not sent');
      }).catch(function () {
        clearTimeout(timer);
        if (window.gtag) window.gtag('event', 'lead_form_error');
        btn.disabled = false; btn.textContent = 'Send message';
        err.hidden = false;
        err.innerHTML = 'Your message did not go through. Please email <a href="' + mailto + '">' + CONTACT_EMAIL + '</a> or call <a href="tel:+18598881429">(859) 888-1429</a>.';
      });
    });
  }

  // Google Analytics 4 loads on page load from the gtag snippet in each page's head, which defines window.gtag.

  // count taps/clicks on phone (tel:) links
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:" i]');
    if (a && window.gtag) window.gtag('event', 'phone_call_click');
  });

  // count taps/clicks on Google Maps directions links
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="google.com/maps/dir"]');
    if (a && window.gtag) window.gtag('event', 'directions_click', { link_url: a.href });
  });

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
