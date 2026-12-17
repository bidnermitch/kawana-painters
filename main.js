/* Headland Painting — site interactions */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal, .reveal-img');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Statement: words light up as you scroll ---------- */
  var statement = $('#statement');
  var words = [];
  if (statement) {
    var text = statement.textContent.trim().split(/\s+/);
    statement.setAttribute('aria-label', statement.textContent.trim());
    statement.innerHTML = text.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    words = $$('.w', statement);
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menu-btn');
  var menu = $('#mobile-menu');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) { menu.hidden = false; requestAnimationFrame(function () { document.body.classList.add('menu-open'); }); }
    else { document.body.classList.remove('menu-open'); menu.hidden = true; }
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Horizontal showcase ---------- */
  var showcase = $('#work');
  var track = $('#showcase-track');
  var wideQuery = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  var pinned = false;
  function setupShowcase() {
    pinned = wideQuery.matches && !reduceMotion;
    showcase.classList.toggle('native', !pinned);
    if (pinned) {
      var distance = Math.max(0, track.scrollWidth - window.innerWidth);
      showcase.style.height = (window.innerHeight + distance) + 'px';
      showcase.dataset.distance = distance;
    } else {
      showcase.style.height = '';
      track.style.transform = '';
    }
  }

  /* ---------- Scroll-driven effects ---------- */
  var header = $('#header');
  var bar = $('#progress-bar');
  var mobileBar = $('#mobile-bar');
  var timeline = $('#timeline');
  var steps = timeline ? $$('li', timeline) : [];
  var parallaxEls = reduceMotion ? [] : $$('.parallax');
  var quoteSection = $('#quote');
  var navLinks = $$('#nav a');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  var lastY = window.scrollY;
  var ticking = false;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function update() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;
    var docH = document.documentElement.scrollHeight - vh;

    // Progress bar
    bar.style.transform = 'scaleX(' + (docH > 0 ? y / docH : 0) + ')';

    // Header: solid once scrolled; hides on scroll down, returns on scroll up
    header.classList.toggle('scrolled', y > 20);
    var menuOpen = document.body.classList.contains('menu-open');
    header.classList.toggle('hide', !menuOpen && y > 600 && y > lastY + 4);
    if (y < lastY - 4 || y < 600) header.classList.remove('hide');
    lastY = y;

    // Mobile action bar: show after the hero, hide over the quote form
    var q = quoteSection.getBoundingClientRect();
    mobileBar.classList.toggle('show', y > vh * 0.7 && !(q.top < vh && q.bottom > 0));

    // Statement word highlight
    if (words.length) {
      var r = statement.getBoundingClientRect();
      var p = reduceMotion ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      var count = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < count);
    }

    // Showcase horizontal translate
    if (pinned) {
      var s = showcase.getBoundingClientRect();
      var dist = +showcase.dataset.distance || 0;
      var prog = clamp(-s.top / Math.max(1, s.height - vh), 0, 1);
      track.style.transform = 'translate3d(' + (-prog * dist) + 'px,0,0)';
    }

    // Timeline fill
    if (timeline) {
      var t = timeline.getBoundingClientRect();
      var fill = clamp((vh * 0.6 - t.top) / t.height, 0, 1);
      timeline.style.setProperty('--fill', fill);
      steps.forEach(function (li) { li.classList.toggle('lit', li.getBoundingClientRect().top < vh * 0.6); });
    }

    // Parallax images
    parallaxEls.forEach(function (img) {
      var box = img.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > vh) return;
      var speed = parseFloat(img.dataset.speed) || 0.08;
      var offset = (box.top + box.height / 2 - vh / 2) * -speed;
      img.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    });

    // Active nav link
    var current = -1;
    sections.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top < vh * 0.4) current = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });
  }

  function requestUpdate() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', function () { setupShowcase(); requestUpdate(); });
  window.addEventListener('load', function () { setupShowcase(); requestUpdate(); });
  setupShowcase();
  update();

  /* ---------- Magnetic primary button (desktop) ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.magnetic').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var b = btn.getBoundingClientRect();
        var x = (e.clientX - b.left - b.width / 2) * 0.18;
        var yy = (e.clientY - b.top - b.height / 2) * 0.3;
        btn.style.transform = 'translate(' + x + 'px,' + yy + 'px)';
      });
      btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------- Multi-step quote form (emailed via FormSubmit) ---------- */
  var form = $('#quote-form');
  var stepEls = $$('.step[data-step]', form).filter(function (s) { return s.dataset.step !== 'done'; });
  var doneEl = $('.step-done', form);
  var nextBtn = $('#btn-next');
  var backBtn = $('#btn-back');
  var countEl = $('#step-count');
  var progressEl = $('#form-progress');
  var statusEl = $('#form-status');
  var current = 0;
  var ENDPOINT = 'https://formsubmit.co/ajax/1b77a66d49fc02cffa45a9dcbca10930';

  function showStep(i, focus) {
    stepEls.forEach(function (s, n) { s.hidden = n !== i; s.classList.toggle('is-active', n === i); });
    current = i;
    countEl.textContent = 'Step ' + (i + 1) + ' of ' + stepEls.length;
    progressEl.style.width = ((i + 1) / stepEls.length * 100) + '%';
    backBtn.hidden = i === 0;
    nextBtn.firstChild.textContent = i === stepEls.length - 1 ? 'Send enquiry ' : 'Continue ';
    statusEl.textContent = ''; statusEl.className = 'form-status';
    if (focus) {
      var first = $('input:not([type=hidden]), select, textarea', stepEls[i]);
      if (first) first.focus({ preventScroll: true });
      var top = form.getBoundingClientRect().top;
      if (top < 80) window.scrollBy({ top: top - 100, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  function validate(step) {
    var ok = true;
    var radios = $$('input[type=radio][required]', step);
    if (radios.length) {
      var name = radios[0].name;
      var picked = $('input[name="' + name + '"]:checked', step);
      var group = radios[0].closest('.choices');
      group.classList.toggle('invalid', !picked);
      if (!picked) ok = false;
    }
    $$('input[required]:not([type=radio])', step).forEach(function (input) {
      var valid = input.value.trim().length > 0;
      if (input.type === 'tel') valid = input.value.replace(/\D/g, '').length >= 8;
      input.closest('.field').classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    var email = $('input[type=email]', step);
    if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      email.closest('.field').classList.add('invalid'); ok = false;
    }
    if (!ok) {
      statusEl.className = 'form-status err';
      statusEl.textContent = radios.length && !$('input[name="job"]:checked', form)
        ? 'Please choose what you would like painted.'
        : 'Please check the highlighted fields.';
      var bad = $('.invalid input', step) || $('.choices.invalid input', step);
      if (bad) bad.focus();
    }
    return ok;
  }

  $$('input, select, textarea', form).forEach(function (el) {
    el.addEventListener('input', function () {
      var f = el.closest('.field'); if (f) f.classList.remove('invalid');
      var c = el.closest('.choices'); if (c) c.classList.remove('invalid');
      if (statusEl.classList.contains('err')) { statusEl.textContent = ''; statusEl.className = 'form-status'; }
    });
  });

  // Picking a project type moves straight on after a beat
  $$('input[name="job"]', form).forEach(function (r) {
    r.addEventListener('change', function () { $('.choices', form).classList.remove('invalid'); });
  });

  function finish(uncertain) {
    form.reset();
    stepEls.forEach(function (s) { s.hidden = true; });
    statusEl.textContent = ''; statusEl.className = 'form-status';
    if (uncertain) {
      $('h4', doneEl).textContent = 'Thanks, your enquiry is on its way.';
      $('p', doneEl).textContent = "If you haven't heard from us within one business day, please call 0477 845 942.";
    }
    doneEl.hidden = false;
    form.classList.add('done');
    doneEl.setAttribute('tabindex', '-1');
    doneEl.focus();
  }

  backBtn.addEventListener('click', function () { if (current > 0) showStep(current - 1, true); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate(stepEls[current])) return;
    if (current < stepEls.length - 1) { showStep(current + 1, true); return; }

    var f = new FormData(form);
    if (f.get('_honey')) return; // a spam bot filled the hidden field

    nextBtn.disabled = true;
    nextBtn.firstChild.textContent = 'Sending… ';

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: 'New quote request: ' + f.get('job') + ', ' + f.get('suburb'),
        _template: 'table',
        _replyto: f.get('email') || undefined,
        Name: f.get('name'),
        Phone: f.get('phone'),
        Email: f.get('email') || '(not given)',
        Suburb: f.get('suburb'),
        'Project type': f.get('job'),
        'Property type': f.get('property'),
        Timing: f.get('timing'),
        'Project details': f.get('details') || '(none given)'
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (String(data.success) !== 'true') throw new Error(data.message || 'Send failed');
        finish(false);
      })
      .catch(function () {
        // FormSubmit often delivers the email even when its reply is slow or unclear,
        // so don't tell the customer it failed. Show the thank-you with a call fallback.
        finish(true);
      })
      .finally(function () {
        nextBtn.disabled = false;
        if (!form.classList.contains('done')) nextBtn.firstChild.textContent = 'Send enquiry ';
      });
  });

  showStep(0, false);
})();
