/* Cookie notice + Google Analytics loader, shared by every page.
   Google Analytics does not load, and sets no cookies, until a visitor presses Accept.
   The choice is kept in this browser for 12 months and can be changed from "Cookie choices" in the footer. */
(function () {
  var GA_ID = 'G-3QBPQLQYBP';
  var KEY = 'kgg-cookie-choice', YEAR = 365 * 24 * 60 * 60 * 1000;
  var root = document.currentScript.src.replace(/assets\/js\/consent\.js.*$/, ''); // site root, so links work from any folder

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      return c && Date.now() - c.at < YEAR ? c.choice : null;
    } catch (e) { return null; }
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, at: Date.now() })); } catch (e) {}
  }

  function startAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  // This file is deferred and sits above site.js, so window.gtag exists before site.js counts anything.
  var choice = read();
  if (choice === 'accepted') startAnalytics();

  var box = document.createElement('section');
  box.className = 'consent';
  box.setAttribute('aria-label', 'Cookie choices');
  box.tabIndex = -1;
  box.hidden = !!choice;
  box.innerHTML = '<div class="consent-in"><p>We\'d like to use Google Analytics cookies to see which pages are useful. They stay off unless you accept. ' +
    '<a href="' + root + 'privacy/">Privacy policy</a></p>' +
    '<div class="consent-btns"><button class="btn" type="button" data-choice="accepted">Accept</button>' +
    '<button class="btn line" type="button" data-choice="declined">Decline</button></div></div>';
  var skip = document.querySelector('.skip');
  document.body.insertBefore(box, skip ? skip.nextSibling : document.body.firstChild);

  var opener = null;
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-choice]');
    if (!b) return;
    save(b.dataset.choice);
    if (b.dataset.choice === 'accepted') startAnalytics(); else stopAnalytics();
    box.hidden = true;
    if (opener) { opener.focus(); opener = null; }
  });

  // "Cookie choices" in the footer's legal links reopens the notice
  var legal = document.querySelector('.flegal');
  if (legal) {
    var again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Cookie choices';
    again.addEventListener('click', function () { opener = again; box.hidden = false; box.focus(); });
    legal.appendChild(again);
  }
})();
