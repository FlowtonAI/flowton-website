/* Flowton landing page motion and interactions */
(() => {
  const doc = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  window.flowtonReady = true;
  doc.classList.add('js');
  if (reduced) doc.classList.add('reduced');

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => Math.round(n).toLocaleString('de-CH').replace(/[’']/g, '’');
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };
  let lenis = null;

  /* ---------- Split text helpers ---------- */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    text.split(/(\s+)/).forEach(part => {
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
      const word = document.createElement('span');
      word.style.display = 'inline-block';
      word.setAttribute('aria-hidden', 'true');
      [...part].forEach(c => {
        const ch = document.createElement('span');
        ch.className = 'char';
        ch.textContent = c;
        word.appendChild(ch);
      });
      el.appendChild(word);
    });
    el.appendChild(sr);
    return $$('.char', el);
  }
  function splitWords(el, cls = 'w') {
    const text = el.textContent.trim();
    el.textContent = '';
    const words = text.split(/\s+/);
    words.forEach((t, i) => {
      const outer = document.createElement('span');
      outer.style.display = 'inline-block';
      outer.style.overflow = 'hidden';
      outer.style.verticalAlign = 'top';
      outer.style.paddingBottom = '.08em';
      outer.style.marginBottom = '-.08em';
      const inner = document.createElement('span');
      inner.className = cls;
      inner.style.display = 'inline-block';
      inner.textContent = t;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return $$('.' + cls, el);
  }

  /* ---------- Calculator ---------- */
  const range = $('#hours');
  if (range) {
    const out = $('#hours-out'), chf = $('#chf'), days = $('#days'), live = $('#calc-live');
    let shown = 18000, liveTimer = 0;
    const update = e => {
      const h = +range.value;
      const target = h * 50 * 45;
      const d = Math.round(h * 45 / 8.4);
      range.style.setProperty('--fill', ((h - 1) / 39 * 100) + '%');
      range.setAttribute('aria-valuetext', h + ' Stunden pro Woche');
      out.textContent = h + ' Std.';
      days.textContent = d;
      if (live && e) {
        clearTimeout(liveTimer);
        liveTimer = setTimeout(() => { live.textContent = 'CHF ' + fmt(target) + ' pro Jahr, ' + d + ' Arbeitstage'; }, 500);
      }
      if (hasGsap && !reduced) {
        const o = { v: shown };
        gsap.to(o, { v: target, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: () => { chf.textContent = fmt(o.v); shown = o.v; } });
      } else { chf.textContent = fmt(target); shown = target; }
    };
    range.addEventListener('input', update);
    update();
  }

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('.menu-btn'), menu = $('#mobile-menu');
  if (menuBtn && menu) {
    const behind = [$('#main'), $('.footer'), $('.sticky-cta'), $('.skip')].filter(Boolean);
    const set = open => {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Menü schliessen' : 'Menü öffnen');
      menu.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      behind.forEach(el => { el.inert = open; });
      if (lenis) open ? lenis.stop() : lenis.start();
    };
    menuBtn.addEventListener('click', () => set(menuBtn.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { set(false); menuBtn.focus(); } });
    matchMedia('(min-width: 1081px)').addEventListener('change', e => { if (e.matches && !menu.hidden) set(false); });
  }

  /* ---------- Hero video: load after JS, smaller file on phones, pausable ---------- */
  const video = $('.hero-video'), vbtn = $('.video-toggle');
  if (video && vbtn && !(navigator.connection && navigator.connection.saveData)) {
    const vlabel = $('.video-toggle-label', vbtn);
    const setPlaying = playing => {
      vbtn.dataset.paused = String(!playing);
      vlabel.textContent = playing ? 'Video pausieren' : 'Video abspielen';
    };
    video.muted = true;
    video.src = matchMedia('(max-width: 820px)').matches ? video.dataset.srcSmall : video.dataset.src;
    vbtn.hidden = false;
    vbtn.addEventListener('click', () => {
      if (video.paused) { video.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
      else { video.pause(); setPlaying(false); }
    });
    if (reduced) { video.preload = 'metadata'; setPlaying(false); }
    else {
      video.preload = 'auto';
      setPlaying(true);
      const p = video.play();
      if (p && p.catch) p.catch(() => setPlaying(false));
    }
  }

  /* ---------- Sticky mobile CTA: between hero and contact ---------- */
  const sticky = $('.sticky-cta'), heroEl = $('.hero'), contactEl = $('.contact');
  if (sticky && heroEl && contactEl && 'IntersectionObserver' in window) {
    let heroOut = false, contactIn = false;
    const sync = () => sticky.classList.toggle('is-on', heroOut && !contactIn);
    new IntersectionObserver(([en]) => { heroOut = !en.isIntersecting; sync(); }).observe(heroEl);
    new IntersectionObserver(([en]) => { contactIn = en.isIntersecting; sync(); }, { rootMargin: '0px 0px -20% 0px' }).observe(contactEl);
  }

  /* ---------- FAQ: one open at a time ---------- */
  $$('.faq-list details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq-list details').forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ---------- Form (FormSubmit AJAX, mailto fallback) ---------- */
  const form = $('#lead-form');
  if (form) {
    const status = $('.form-status', form);
    const submitBtn = $('button[type="submit"]', form);
    const btn = $('span', submitBtn);
    let sending = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (sending) return;
      let ok = true;
      $$('[required]', form).forEach(inp => {
        const bad = !inp.value.trim() || (inp.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(inp.value));
        inp.closest('.field').classList.toggle('is-invalid', bad);
        inp.setAttribute('aria-invalid', String(bad));
        if (bad) inp.setAttribute('aria-describedby', 'form-status'); else inp.removeAttribute('aria-describedby');
        if (bad && ok) { inp.focus(); ok = false; }
      });
      if (!ok) { status.className = 'form-status err'; status.textContent = 'Bitte Name und eine gültige E-Mail angeben.'; return; }
      sending = true;
      submitBtn.disabled = true;
      btn.textContent = 'Wird gesendet …';
      status.className = 'form-status';
      status.textContent = '';
      try {
        const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || String(res.status));
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Danke! Wir melden uns persönlich, um einen Termin für Ihr Erstgespräch zu vereinbaren.';
        btn.textContent = 'Gesendet';
      } catch (err) {
        const d = new FormData(form);
        const body = [...d.entries()].filter(([k]) => !k.startsWith('_')).map(([k, v]) => k + ': ' + v).join('\n');
        status.className = 'form-status err';
        status.textContent = 'Senden hat nicht geklappt. Ihr E-Mail-Programm öffnet sich mit Ihrer Anfrage. Sonst schreiben Sie direkt an contact@flowton.ch.';
        btn.textContent = 'Erstgespräch anfragen';
        submitBtn.disabled = false;
        sending = false;
        location.href = 'mailto:contact@flowton.ch?subject=' + encodeURIComponent('Erstgespräch: Anfrage') + '&body=' + encodeURIComponent(body);
      }
    });
  }

  /* ---------- No GSAP or reduced motion: show everything ---------- */
  const loader = $('.loader');
  if (!hasGsap || reduced) {
    loader && loader.remove();
    document.body.classList.add('is-ready');
    $$('.reveal-up').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
    $$('.scrub .w').forEach(w => w.style.opacity = 1);
    // simple pain image swap without scroll animation
    painObserver();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: id === '#top' ? 0 : -20, duration: 1.4 });
      if (id !== '#top') history.replaceState(null, '', id);
      // move keyboard focus with the scroll (skip link, nav links)
      if (!target.hasAttribute('tabindex') && !target.matches('a, button, input, textarea, select, summary')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }));
  }

  /* ---------- Split headings ---------- */
  const heroChars = $$('.hero-title .split').map(splitChars);
  // gradient across the whole line: each letter shows its own slice
  const paintGrad = () => $$('.hero-title .grad').forEach(line => {
    const w = line.getBoundingClientRect().width, left = line.getBoundingClientRect().left;
    $$('.char', line).forEach(ch => {
      ch.style.backgroundSize = w + 'px 100%';
      ch.style.backgroundPosition = (left - ch.getBoundingClientRect().left) + 'px 0';
    });
  });
  paintGrad();
  document.fonts && document.fonts.ready.then(paintGrad);
  window.addEventListener('resize', paintGrad);
  $$('.split-words').forEach(h => {
    const words = splitWords(h);
    gsap.from(words, {
      yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: .05,
      scrollTrigger: { trigger: h, start: 'top 85%' }
    });
  });

  /* ---------- Preloader then hero intro ---------- */
  const seen = store.get('flowton-seen');
  const intro = gsap.timeline({ paused: true });
  intro
    .from(heroChars.flat(), { yPercent: 115, rotate: 6, duration: 1.3, ease: 'expo.out', stagger: .028 })
    .to('.hero .reveal-up', { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .09 }, '-=1')
    .from('.chip', { opacity: 0, y: 40, scale: .9, duration: 1.1, ease: 'expo.out', stagger: .12 }, '-=.9')
    .from('.hero-video', { scale: 1.3, duration: 2.4, ease: 'expo.out' }, 0)
    .add(() => document.body.classList.add('is-ready'), .2)
    .from('.hero-foot', { opacity: 0, duration: 1 }, '-=.6');

  if (loader && !seen) {
    document.body.classList.add('is-loading');
    if (lenis) lenis.stop();
    const num = $('.loader-num');
    const c = { v: 0 };
    gsap.timeline({
      onComplete: () => { loader.remove(); document.body.classList.remove('is-loading'); if (lenis) lenis.start(); store.set('flowton-seen', '1'); }
    })
      .to('.loader-mark img', { yPercent: -110, duration: .6, ease: 'expo.out' }, 0)
      .to(c, { v: 100, duration: .7, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(c.v); } }, 0)
      .to('.loader-line span', { width: '100%', duration: .7, ease: 'power2.inOut' }, 0)
      .to('.loader-mark img', { yPercent: -220, duration: .45, ease: 'expo.in' }, .7)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: .7, ease: 'expo.inOut' }, .8)
      .add(() => intro.play(), .95);
  } else {
    loader && loader.remove();
    intro.play();
  }

  /* ---------- Hero: scroll parallax and chip depth ---------- */
  gsap.to('.hero-video', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-inner', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  if (finePointer) {
    const chips = $$('.chip');
    window.addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      chips.forEach(ch => {
        const d = +ch.dataset.depth || .5;
        gsap.to(ch, { x: x * 40 * d, y: y * 30 * d, rotate: x * 4 * d, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
      });
    }, { passive: true });
  }
  gsap.to('.chip', { y: '+=10', duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: .5 } });

  /* ---------- Hide nav on scroll down, show on up ---------- */
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 'top -120',
    onUpdate: self => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 600)
  });
  // active link
  $$('.nav-links a').forEach(a => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('is-active', s.isActive) });
  });

  /* ---------- Scroll progress ---------- */
  gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  /* ---------- Marquee with scroll-velocity skew ---------- */
  const track = $('.marquee-track');
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    let skewTo = gsap.quickTo(track, 'skewX', { duration: .4, ease: 'power3' });
    ScrollTrigger.create({
      onUpdate: self => {
        const v = self.getVelocity();
        loop.timeScale(gsap.utils.clamp(-6, 6, 1 + v / 400) || 1);
        skewTo(gsap.utils.clamp(-12, 12, -v / 250));
      }
    });
    ScrollTrigger.addEventListener('scrollEnd', () => { gsap.to(loop, { timeScale: 1, duration: .8 }); skewTo(0); });
  }

  /* ---------- Pain: sticky image follows the list ---------- */
  painObserver();

  /* ---------- Generic reveals ---------- */
  $$('.lead, .calc-card, .promise, .g-card, .faq-list details, .checks li, .form, .path li, .creds, blockquote, .founder-name').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  gsap.from('.part', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .15, scrollTrigger: { trigger: '.split-grid', start: 'top 80%' } });
  gsap.from('.part li', { x: -20, opacity: 0, duration: .8, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: '.split-grid', start: 'top 70%' } });

  /* ---------- Services: pinned horizontal passage ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px)', () => {
    const pin = $('.services-pin'), tr = $('.services-track');
    const dist = () => tr.scrollWidth - innerWidth;
    const tween = gsap.to(tr, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.fromTo('.services-meter span', { scaleX: .25 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), scrub: true } });
    $$('.svc').forEach(card => {
      gsap.from($$('.svc-visual > *', card), {
        y: 60, opacity: 0, rotate: -3, duration: 1, ease: 'expo.out', stagger: .12,
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 75%' }
      });
      gsap.from($('.svc-num', card), {
        xPercent: 40, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 95%', end: 'left 40%', scrub: true }
      });
    });
  });
  mm.add('(max-width: 820px)', () => {
    $$('.svc').forEach(card => gsap.from(card, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 85%' } }));
  });

  /* ---------- Statement: word-by-word scrub, image parallax ---------- */
  const scrubWords = splitWords($('.scrub'));
  gsap.to(scrubWords, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.statement', start: 'top 70%', end: 'center 40%', scrub: true }
  });
  gsap.fromTo('.statement-bg img', { yPercent: -8, scale: 1.1 }, { yPercent: 8, scale: 1, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- Process: drawing line and steps ---------- */
  const path = $('.steps-line path');
  if (path) {
    gsap.fromTo(path, { strokeDasharray: 100, strokeDashoffset: 100 }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 60%', scrub: true }
    });
    path.setAttribute('pathLength', '100');
  }
  $$('.step').forEach(s => {
    ScrollTrigger.create({ trigger: s, start: 'top 65%', onEnter: () => s.classList.add('is-on'), onLeaveBack: () => s.classList.remove('is-on') });
    gsap.from(s, { x: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 85%' } });
  });

  /* ---------- Pricing: count-ups and tilt ---------- */
  $$('.count').forEach(el => {
    const to = +el.dataset.to, o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.v); } })
    });
  });
  gsap.from('.price', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.price-grid', start: 'top 85%' } });
  if (finePointer) {
    $$('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        gsap.to(card, { rotateY: x * 8, rotateX: -y * 8, transformPerspective: 900, duration: .6, ease: 'power3.out' });
      });
      card.addEventListener('pointerleave', () => gsap.to(card, { rotateY: 0, rotateX: 0, duration: .9, ease: 'expo.out' }));
    });
  }

  /* ---------- Guarantee stamp scale-in ---------- */
  gsap.from('.stamp', { scale: .6, rotate: -60, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.guarantee', start: 'top 75%' } });

  /* ---------- References: rows and floating preview ---------- */
  gsap.from('.ref', { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.ref-list', start: 'top 85%' } });
  if (finePointer) {
    const float = document.createElement('div');
    float.className = 'ref-float';
    float.setAttribute('aria-hidden', 'true');
    const fimg = document.createElement('img');
    fimg.alt = '';
    float.appendChild(fimg);
    document.body.appendChild(float);
    const fx = gsap.quickTo(float, 'x', { duration: .6, ease: 'power3' });
    const fy = gsap.quickTo(float, 'y', { duration: .6, ease: 'power3' });
    $$('.ref').forEach(r => {
      r.addEventListener('pointerenter', () => { fimg.src = $('.ref-img', r).src; gsap.to(float, { opacity: 1, scale: 1, duration: .5, ease: 'expo.out' }); });
      r.addEventListener('pointerleave', () => gsap.to(float, { opacity: 0, scale: .8, duration: .4, ease: 'power2.out' }));
      r.addEventListener('pointermove', e => { fx(e.clientX + 230); fy(e.clientY); gsap.to(float, { rotate: gsap.utils.clamp(-8, 8, e.movementX * .6), duration: .5 }); });
    });
  }

  /* ---------- Founder photo parallax ---------- */
  gsap.fromTo('.founder-photo img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.founder', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.founder-photo', { clipPath: 'inset(20% 20% 20% 20% round 28px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.founder', start: 'top 75%' } });

  /* ---------- Footer wordmark ---------- */
  gsap.from('.footer-word span', { yPercent: 60, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 90%' } });

  /* ---------- Magnetic buttons + glow follow ---------- */
  if (finePointer) {
    $$('.magnetic').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        btn.style.setProperty('--mx', x + 'px');
        btn.style.setProperty('--my', y + 'px');
        btn.style.setProperty('--bx', ((x - r.width / 2) * .25) + 'px');
        btn.style.setProperty('--by', ((y - r.height / 2) * .35) + 'px');
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--bx', '0px'); btn.style.setProperty('--by', '0px'); });
    });

    /* ---------- Cursor follower ---------- */
    doc.classList.add('has-cursor');
    const cursor = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
    const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
    const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    window.addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a, button, summary, input, textarea, label');
      cursor.classList.toggle('is-view', !!(t && t.dataset.cursor));
      cursor.classList.toggle('is-hover', !!t && !(t && t.dataset.cursor));
    });
    document.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, duration: .2 }));
    document.addEventListener('pointerenter', () => gsap.to(cursor, { opacity: 1, duration: .2 }));
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ---------- helpers ---------- */
  function painObserver() {
    const imgs = $$('.pain-img'), items = $$('.pain-item'), tag = $('.pain-tag-num');
    if (!items.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        items.forEach(i => i.classList.toggle('is-active', i === en.target));
        const idx = en.target.dataset.img;
        imgs.forEach(im => im.classList.toggle('is-active', im.dataset.pain === idx));
        if (tag) tag.textContent = $('.pain-num', en.target).textContent;
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    items.forEach(i => io.observe(i));
  }
})();
