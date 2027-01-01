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

  /* Folded panels (committee, life members, enquiry forms): open when a link points at them */
  function openPanel(hash) {
    var el = hash && hash.length > 1 && document.getElementById(hash.slice(1));
    if (el && (el.matches('.fold') || el.matches('.signup'))) el.open = true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a) openPanel(a.getAttribute('href'));
  });
  window.addEventListener('hashchange', function () { openPanel(location.hash); });
  openPanel(location.hash);

  /* Enquiry forms (playing, juniors, Monthly Draw).
     ENQUIRY_URL is the web app address of scripts/enquiry_form.gs, which emails each one to the
     club Gmail (see README.md). While it's empty, the form opens the visitor's own email app with
     their answers filled in, so the forms work either way. */
  var ENQUIRY_URL = 'https://script.google.com/macros/s/AKfycbxJxP1ux0S87_DO9-l5EcbRjjaDl0KBMGHI_JwsFCeTejFJqbFw3BAUqJFgQb8sNQsL/exec';
  var CLUB_EMAIL = 'newbyhallcricketclub@gmail.com';
  Array.prototype.forEach.call(document.querySelectorAll('form.enquiry'), function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var out = f.querySelector('.form-status'), btn = f.querySelector('button[type="submit"]');
      var label = btn.textContent, fields = {}, lines = [];
      new FormData(f).forEach(function (v, k) {
        v = String(v).trim();
        if (k === 'website' || !v) return;
        fields[k] = v; lines.push(k + ': ' + v);
      });
      if (f.elements.website.value) return;
      function say(kind, msg) { out.className = 'form-status ' + kind; out.textContent = msg; }
      if (!ENQUIRY_URL || !window.fetch) {
        say('ok', 'Your email app should now open with this filled in. Press send there to finish. If nothing opens, email ' + CLUB_EMAIL + '.');
        location.href = 'mailto:' + CLUB_EMAIL + '?subject=' + encodeURIComponent('Website: ' + f.dataset.kind) +
          '&body=' + encodeURIComponent(lines.join('\r\n'));
        return;
      }
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(ENQUIRY_URL, { method: 'POST', credentials: 'omit', body: JSON.stringify({ kind: f.dataset.kind, fields: fields }) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error('not sent');
          f.reset();
          say('ok', 'Thank you. We’ve got your message and will be in touch.');
        })
        .catch(function () { say('err', 'Sorry, that didn’t send. Please email ' + CLUB_EMAIL + ' instead.'); })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });

  /* What's on: upcoming items from data/whats-on.json. Each one disappears after its last date. */
  var on = document.getElementById('whats-on');
  if (on && window.fetch) {
    fetch('data/whats-on.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (items) {
        var n = new Date(), pad = function (x) { return (x < 10 ? '0' : '') + x; };
        var today = n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate());
        items = items.filter(function (i) { return !i.until || i.until >= today; }).slice(0, 3);
        if (!items.length) return;
        document.getElementById('whats-on-list').innerHTML = items.map(function (i) {
          return '<li><span class="when">' + esc(i.when) + '</span><span class="what">' + esc(i.title) + '</span>' +
            '<span class="how">' + esc(i.detail) + (/^(#|https:\/\/)/.test(i.link || '') ? ' <a href="' + esc(i.link) + '">' + esc(i.linkText || 'Find out more') + '</a>' : '') + '</span></li>';
        }).join('');
        on.hidden = false;
      })
      .catch(function () { /* leave it hidden */ });
  }

  /* Latest Monthly Draw winners, as first name and initial: the same file the clubhouse screen uses,
     written by the socials bot once the results have been approved. */
  var win = document.getElementById('draw-winners');
  if (win && window.fetch) {
    fetch('https://raw.githubusercontent.com/newbyhallcricketclub/NHCC-Website/screen-data/week.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        d = d && d.draw;
        if (!d || !d.winners || !d.winners.length) return;
        win.innerHTML = '<p class="example-label">' + esc(d.month) + ' winners</p><ul class="prizes winners">' +
          d.winners.map(function (w) {
            return '<li><b>' + esc(w.prize) + '</b><span>' + esc(w.place) + '</span><span class="who">' + esc(w.name) + '</span></li>';
          }).join('') + '</ul>';
        win.hidden = false;
        document.getElementById('draw-example').hidden = true;
      })
      .catch(function () { /* the worked example stays */ });
  }

  /* Visitor numbers: Cloudflare Web Analytics, in the club's Cloudflare account. No cookies.
     Only counts the live site, and not people whose browser asks not to be tracked. */
  var STATS_TOKEN = 'aac16aa986e546b5b8760fc9e2d29081';
  if (/^(www\.)?newbyhallcricketclub\.com$/.test(location.hostname) &&
      !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
    var st = document.createElement('script');
    st.defer = true;
    st.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    st.setAttribute('data-cf-beacon', JSON.stringify({ token: STATS_TOKEN }));
    document.head.appendChild(st);
  }
})();
