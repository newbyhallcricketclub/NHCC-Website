/* Newby Hall Cricket Club - small scripts. The page works without them. */
(function () {
  'use strict';

  /* Mobile menu: close after choosing a link, tapping outside or pressing Escape */
  var menu = document.querySelector('.mnav');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) menu.removeAttribute('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu.removeAttribute('open'); });
  }

  /* Safeguarding panel: opens when someone follows a link to it */
  var sg = document.getElementById('safeguarding-panel');
  if (sg) {
    var openSg = function () { if (location.hash === '#safeguarding') sg.open = true; };
    document.addEventListener('click', function (e) { if (e.target.closest('a[href="#safeguarding"]')) sg.open = true; });
    window.addEventListener('hashchange', openSg);
    openSg();
  }

  /* Copy the club email address */
  var copyBtn = document.querySelector('.copy');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var addr = document.querySelector('.addr');
      function done() { copyBtn.textContent = 'Copied'; }
      function fallback() {
        var r = document.createRange(); r.selectNodeContents(addr);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { if (document.execCommand('copy')) done(); } catch (e) { /* address stays selected */ }
      }
      if (navigator.clipboard) navigator.clipboard.writeText(addr.textContent.trim()).then(done, fallback);
      else fallback();
    });
  }

  /* Fixtures and results feed.
     If data/matches.json exists (written by the club's Play-Cricket automation),
     show the next fixtures and latest results. If it doesn't, the Play-Cricket
     buttons are shown on their own. Format: see README.md. */
  var feed = document.getElementById('match-feed');
  if (feed && window.fetch) {
    fetch('data/matches.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data) renderFeed(feed, data); })
      .catch(function () { /* no feed yet */ });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function niceDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : ''; }

  function renderFeed(el, data) {
    var today = new Date().toISOString().slice(0, 10);
    var fixtures = (data.fixtures || []).filter(function (f) { return f.date >= today; }).slice(0, 4);
    var results = (data.results || []).slice(0, 4);
    if (!fixtures.length && !results.length) return;
    var html = '';
    if (fixtures.length) {
      html += '<div><h3>Next up</h3><ol>' + fixtures.map(function (f) {
        return '<li><span class="when">' + niceDate(f.date) + (f.time ? ', ' + esc(f.time) : '') + '</span>' +
          '<span class="what">' + esc(f.team) + (f.home ? ' v ' : ' at ') + esc(f.opponent) + '</span>' +
          (f.competition ? '<span class="how">' + esc(f.competition) + '</span>' : '') + '</li>';
      }).join('') + '</ol></div>';
    }
    if (results.length) {
      html += '<div><h3>Latest results</h3><ol>' + results.map(function (r) {
        var url = safeUrl(r.url);
        return '<li><span class="when">' + niceDate(r.date) + '</span>' +
          '<span class="what">' + esc(r.team) + ' v ' + esc(r.opponent) + '</span>' +
          '<span class="how">' + esc(r.summary) + (url ? ' · <a href="' + esc(url) + '" target="_blank" rel="noopener">Scorecard</a>' : '') + '</span></li>';
      }).join('') + '</ol></div>';
    }
    if (data.updated) {
      var u = new Date(data.updated);
      if (!isNaN(u)) html += '<p class="note updated">Updated ' + u.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + ' from Play-Cricket.</p>';
    }
    el.innerHTML = html;
    el.hidden = false;
  }

  /* Safeguarding form: sends in the background and shows a message on the page.
     Without JavaScript the form still posts normally. */
  var form = document.getElementById('safeguarding-form');
  if (form && window.fetch && window.FormData) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('action').indexOf('YOUR_FORM_ID') !== -1) {
        show('err', 'This form has not been switched on yet. Please call the NSPCC helpline on 0808 800 5000 or, in an emergency, 999.');
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('send failed');
          form.reset();
          show('ok', 'Thank you. Your message has been sent to our Club Safeguarding Officers, who will be in touch.');
        })
        .catch(function () {
          show('err', 'Sorry, your message could not be sent. Please try again, or call the NSPCC helpline on 0808 800 5000.');
        })
        .then(function () { btn.disabled = false; btn.textContent = 'Send message'; });
    });
    function show(kind, msg) { status.className = 'form-status ' + kind; status.textContent = msg; }
  }
})();
