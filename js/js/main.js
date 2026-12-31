/* =========================================================
   GetRoomVibe — interface behaviour
   (navigation, reveals, tilt, parallax, forms, checkout)
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Shared plan catalogue (mirrors server/server.js) ---------- */
  var PLANS = {
    starter: {
      name: 'Starter',
      price: 250,
      desc: 'For boutique properties ready to look premium online.',
      features: [
        'Up to 5 elegant pages',
        'Custom design tailored to your property',
        'Mobile-first responsive build',
        'Contact & enquiry forms',
        'Basic on-page SEO setup',
        '1 update round per month',
        'Email support within 48 hours'
      ]
    },
    professional: {
      name: 'Professional',
      price: 350,
      desc: 'For independent hotels that want direct bookings.',
      badge: 'Most popular',
      features: [
        'Up to 10 elegant pages',
        'Everything in Starter',
        'Direct booking engine integration',
        'Photo & content curation',
        'Advanced on-page SEO',
        'Google Analytics 4 setup',
        '2 update rounds per month',
        'Priority email support within 24 hours'
      ]
    },
    business: {
      name: 'Business',
      price: 400,
      desc: 'For resorts and hotels with more to showcase.',
      features: [
        'Unlimited pages',
        'Everything in Professional',
        'Two-language website setup',
        'Restaurant, spa & events pages',
        'Speed & Core Web Vitals optimisation',
        'Monthly performance report',
        '4 update rounds per month',
        'Dedicated account manager'
      ]
    },
    enterprise: {
      name: 'Enterprise',
      price: 600,
      desc: 'For hotel groups and multi-property brands.',
      features: [
        'Multi-property website architecture',
        'Everything in Business',
        'Up to 3 languages',
        'Custom integrations (PMS, CRM, channel manager)',
        'Conversion optimisation & A/B testing',
        'Ongoing SEO & content strategy',
        'Unlimited update rounds',
        'Priority support within 4 hours'
      ]
    }
  };
  window.GRV_PLANS = PLANS;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Header state ---------- */
  var header = $('.site-header');
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  /* ---------- Mobile menu ---------- */
  var toggle = $('.nav-toggle');
  var mobileMenu = $('.mobile-menu');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (mobileMenu) mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    $$('.mobile-menu .m-link').forEach(function (l, i) { l.style.transitionDelay = open ? (0.06 + i * 0.05) + 's' : '0s'; });
  }
  if (toggle) toggle.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  $$('.mobile-menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var prefix = el.getAttribute('data-prefix') || '';
    var decimals = (String(target).split('.')[1] || '').length;
    var duration = reduceMotion ? 0 : 1600;
    var start = null;
    if (!duration) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCount(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- Card spotlight (gold glow follows cursor) ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    $$('.card, .plan, .process-step').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* ---------- 3D tilt for portfolio mockups ---------- */
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach(function (el) {
      var card = el.closest('.work-card') || el;
      var raf = null;
      function move(e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          el.style.setProperty('--ry', (px * 11).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
          raf = null;
        });
      }
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Scroll parallax + mouse parallax ---------- */
  var parallaxEls = $$('[data-parallax]');
  var mouseEls = $$('[data-mouse]');
  if (!reduceMotion && (parallaxEls.length || mouseEls.length)) {
    var ticking = false;
    var mouseX = 0, mouseY = 0;
    function applyScroll() {
      var vh = window.innerHeight;
      parallaxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
        var offset = (r.top + r.height / 2 - vh / 2) * speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(applyScroll); }
    }, { passive: true });
    applyScroll();

    if (mouseEls.length && window.matchMedia('(hover: hover)').matches) {
      var mTick = false;
      window.addEventListener('pointermove', function (e) {
        mouseX = (e.clientX / window.innerWidth - 0.5);
        mouseY = (e.clientY / window.innerHeight - 0.5);
        if (mTick) return;
        mTick = true;
        requestAnimationFrame(function () {
          mouseEls.forEach(function (el) {
            var depth = parseFloat(el.getAttribute('data-mouse')) || 10;
            el.style.transform = 'translate3d(' + (-mouseX * depth).toFixed(1) + 'px,' + (-mouseY * depth).toFixed(1) + 'px,0)';
          });
          mTick = false;
        });
      }, { passive: true });
    }
  }

  /* ---------- FAQ: keep one item open at a time ---------- */
  $$('.faq-item').forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      $$('.faq-item').forEach(function (other) { if (other !== item) other.open = false; });
    });
  });

  /* ---------- Portfolio filters ---------- */
  var filterBtns = $$('.filter-btn');
  var workCards = $$('[data-category]');
  if (filterBtns.length && workCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        workCards.forEach(function (card) {
          var show = cat === 'all' || card.getAttribute('data-category') === cat;
          card.classList.toggle('is-hidden', !show);
          if (show) {
            card.classList.remove('is-in');
            void card.offsetWidth;
            card.classList.add('is-in');
          }
        });
      });
    });
  }

  /* ---------- Trial availability (from checkout configuration) ---------- */
  function loadConfig() {
    return fetch('/api/config', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('no config'); return r.json(); })
      .catch(function () { return { stripeEnabled: false, trialDays: 0 }; });
  }

  function applyTrialConfig(cfg) {
    var days = cfg && cfg.trialDays ? Number(cfg.trialDays) : 0;
    $$('[data-trial-note]').forEach(function (el) {
      if (days > 0) {
        var text = el.getAttribute('data-trial-text') || 'Every plan starts with a {days}-day free trial.';
        var strong = $('[data-trial-days]', el);
        if (strong) strong.textContent = String(days);
        else el.textContent = text.replace('{days}', days);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });
    $$('[data-trial-line]').forEach(function (el) { el.hidden = !(days > 0); });
    $$('[data-trial-days]').forEach(function (el) { if (days > 0) el.textContent = String(days); });
    document.documentElement.setAttribute('data-trial-days', String(days));
    return days;
  }

  var configPromise = loadConfig().then(function (cfg) {
    applyTrialConfig(cfg);
    return cfg;
  });

  /* ---------- Small helpers ---------- */
  function setError(field, message) {
    field.classList.add('has-error');
    var err = $('.field-error', field);
    if (err) err.textContent = message;
    var input = $('input, select, textarea', field);
    if (input) input.setAttribute('aria-invalid', 'true');
  }
  function clearError(field) {
    field.classList.remove('has-error');
    var input = $('input, select, textarea', field);
    if (input) input.removeAttribute('aria-invalid');
  }
  function validateField(input) {
    var field = input.closest('.field') || input.closest('.checkbox-field');
    if (!field) return true;
    clearError(field);
    var value = (input.value || '').trim();
    if (input.hasAttribute('required')) {
      if (input.type === 'checkbox' && !input.checked) { setError(field, 'Please tick this box to continue.'); return false; }
      if (input.type !== 'checkbox' && !value) { setError(field, 'This field is required.'); return false; }
    }
    if (input.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setError(field, 'Please enter a valid email address.'); return false;
    }
    if (input.type === 'tel' && value && !/^[+\d][\d\s().-]{5,20}$/.test(value)) {
      setError(field, 'Please enter a valid phone number.'); return false;
    }
    return true;
  }
  function bindValidation(form) {
    $$('input, select, textarea', form).forEach(function (input) {
      input.addEventListener('blur', function () { if (input.value || input.hasAttribute('required')) validateField(input); });
      input.addEventListener('input', function () {
        var field = input.closest('.field');
        if (field && field.classList.contains('has-error')) validateField(input);
      });
    });
  }
  function showStatus(form, message, type) {
    var box = $('.form-status', form);
    if (!box) return;
    box.textContent = message;
    box.classList.remove('is-error', 'is-info');
    if (type === 'error') box.classList.add('is-error');
    if (type === 'info') box.classList.add('is-info');
    box.classList.add('is-visible');
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }

  /* ---------- Contact form ---------- */
  var contactForm = $('#contact-form');
  if (contactForm) {
    bindValidation(contactForm);
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;
      $$('input, select, textarea', contactForm).forEach(function (input) { if (!validateField(input)) valid = false; });
      if (!valid) {
        showStatus(contactForm, 'Please check the highlighted fields and try again.', 'error');
        var firstErr = $('.has-error input, .has-error select, .has-error textarea', contactForm);
        if (firstErr) firstErr.focus();
        return;
      }
      var data = Object.fromEntries(new FormData(contactForm).entries());
      data.date = new Date().toISOString();
      var list = read('grv_messages') || [];
      list.push(data);
      store('grv_messages', list);
      showStatus(contactForm, 'Thank you, ' + (data.fullName || 'there') + '. Your message has been received. Our team replies within one business day.', 'ok');
      contactForm.reset();
    });
  }

  /* ---------- Registration form ---------- */
  var registerForm = $('#register-form');
  if (registerForm) {
    bindValidation(registerForm);
    var planSelect = $('#reg-plan');
    var params = new URLSearchParams(location.search);
    var wantedPlan = params.get('plan');
    if (wantedPlan && PLANS[wantedPlan] && planSelect) planSelect.value = wantedPlan;

    registerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;
      $$('input, select, textarea', registerForm).forEach(function (input) { if (!validateField(input)) valid = false; });
      if (!valid) {
        showStatus(registerForm, 'Please complete the highlighted fields.', 'error');
        var firstErr = $('.has-error input, .has-error select, .has-error textarea', registerForm);
        if (firstErr) firstErr.focus();
        return;
      }
      var data = Object.fromEntries(new FormData(registerForm).entries());
      data.createdAt = new Date().toISOString();
      store('grv_account', data);
      var btn = $('button[type="submit"]', registerForm);
      if (btn) { btn.disabled = true; btn.textContent = 'Creating your account…'; }
      showStatus(registerForm, 'Account created. Taking you to secure checkout…', 'ok');
      var plan = data.plan || 'professional';
      setTimeout(function () {
        window.location.href = 'checkout.html?plan=' + encodeURIComponent(plan);
      }, 650);
    });
  }

  /* ---------- Checkout page ---------- */
  var checkoutForm = $('#checkout-form');
  if (checkoutForm) {
    var qs = new URLSearchParams(location.search);
    var account = read('grv_account') || {};
    var currentPlan = (qs.get('plan') && PLANS[qs.get('plan')]) ? qs.get('plan') : (account.plan && PLANS[account.plan] ? account.plan : 'professional');

    var elName = $('#order-plan-name');
    var elDesc = $('#order-plan-desc');
    var elPrice = $('#order-plan-price');
    var elTotal = $('#order-total-amount');
    var elTrialLine = $('[data-trial-line]');
var trialDays = 0;
    var radios = $$('input[name="plan"]', checkoutForm);
    var noPlanBox = $('#checkout-empty');
    var checkoutBox = $('#checkout-body');

    function renderOrder() {
      var plan = PLANS[currentPlan];
      if (!plan) return;
      if (elName) elName.textContent = plan.name;
      if (elDesc) elDesc.textContent = plan.desc;
      if (elPrice) elPrice.innerHTML = money(plan.price) + '<small>per month, USD</small>';
      if (elTotal) {
        if (trialDays > 0) elTotal.innerHTML = '$0<small>today, then ' + money(plan.price) + '/mo</small>';
        else elTotal.innerHTML = money(plan.price) + '<small>/month</small>';
      }
      radios.forEach(function (r) { r.checked = r.value === currentPlan; });
      var url = new URL(location.href);
      url.searchParams.set('plan', currentPlan);
      url.searchParams.delete('status');
      history.replaceState(null, '', url.toString());
    }

    if (noPlanBox && checkoutBox) {
      if (qs.get('plan') && !PLANS[qs.get('plan')]) {
        noPlanBox.hidden = false;
        checkoutBox.hidden = true;
      } else {
        noPlanBox.hidden = true;
        checkoutBox.hidden = false;
      }
    }

    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        if (r.checked) { currentPlan = r.value; renderOrder(); }
      });
    });

    var emailInput = $('#co-email');
    var nameInput = $('#co-name');
    var briefInput = $('#co-brief');
    if (emailInput && account.email && !emailInput.value) emailInput.value = account.email;
    if (nameInput && account.fullName && !nameInput.value) nameInput.value = account.fullName;
    if (briefInput && account.brief && !briefInput.value) briefInput.value = account.brief;

    renderOrder();
    configPromise.then(function (cfg) {
      trialDays = cfg && cfg.trialDays ? Number(cfg.trialDays) : 0;
      renderOrder();
    });
    bindValidation(checkoutForm);

    var checkoutStatus = qs.get('status');
    if (checkoutStatus === 'success') {
      showStatus(checkoutForm, 'Payment received — thank you for choosing GetRoomVibe. A receipt is on its way to your email, and our studio will contact you within one business day to begin your project.', 'ok');
      var payBtnSuccess = $('#pay-btn');
      if (payBtnSuccess) { payBtnSuccess.disabled = true; payBtnSuccess.textContent = 'Subscription active'; }
    } else if (checkoutStatus === 'cancelled') {
      showStatus(checkoutForm, 'Checkout was cancelled and no payment was taken. You can confirm your plan again whenever you are ready.', 'info');
    }

    var payBtn = $('#pay-btn');
    checkoutForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;
      $$('input[required], select[required]', checkoutForm).forEach(function (input) { if (!validateField(input)) valid = false; });
      var terms = $('#co-terms');
      if (terms && !terms.checked) {
        showStatus(checkoutForm, 'Please accept the Terms and Privacy Policy to continue.', 'error');
        terms.focus();
        return;
      }
      if (!valid) {
        showStatus(checkoutForm, 'Please check the highlighted fields and try again.', 'error');
        var firstErr = $('.has-error input', checkoutForm);
        if (firstErr) firstErr.focus();
        return;
      }

      var payload = {
        plan: currentPlan,
        email: (emailInput && emailInput.value || '').trim(),
        name: (nameInput && nameInput.value || '').trim(),
        company: ($('#co-company') && $('#co-company').value || '').trim(),
        brief: (briefInput && briefInput.value || '').trim()
      };
      account.brief = payload.brief;
      store('grv_account', account);

      if (payBtn) { payBtn.disabled = true; payBtn.textContent = 'Connecting to secure checkout…'; }
      showStatus(checkoutForm, 'Opening Stripe secure checkout…', 'info');

      fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().then(function (body) { return { ok: r.ok, body: body }; }); })
        .then(function (res) {
          if (res.ok && res.body && res.body.url) {
            window.location.href = res.body.url;
            return;
          }
          throw new Error((res.body && res.body.error) || 'Checkout is not configured yet.');
        })
        .catch(function () {
          var orders = read('grv_orders') || [];
          orders.push({ plan: currentPlan, price: PLANS[currentPlan].price, email: payload.email, name: payload.name, company: payload.company, brief: payload.brief, date: new Date().toISOString(), status: 'awaiting_payment' });
          store('grv_orders', orders);
          showStatus(checkoutForm, 'Your order has been reserved. Online payment is not switched on yet, so our team will email you a secure payment link within one business day.', 'info');
          if (payBtn) { payBtn.disabled = false; payBtn.innerHTML = 'Start My Subscription'; }
        });
    });
  }

  /* ---------- Smooth-scroll for in-page anchors ---------- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- Installable app: register the service worker ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  window.GRV_CONFIG = configPromise;
})();
