/* Лёха — лендинг тату-мастера. GSAP + ScrollTrigger + Lenis. */
{
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const isDesktop = () => window.innerWidth > 900;
  const DIRECT = 'https://ig.me/m/weerdwavesurfer';

  if (reduce) root.classList.add('reduced');
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[' + name + ']', e); } };

  /* ---------- Тост ---------- */
  const toastEl = $('.toast');
  let toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2800);
  }

  /* ---------- Плавный скролл ---------- */
  let lenis = null;
  safe('lenis', () => {
    if (reduce || !hasGsap || !window.Lenis) return;
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  });

  const hdrH = () => parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 76;
  function scrollToTarget(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -hdrH() + 1, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- Меню, якоря, языки ---------- */
  const burger = $('.burger');
  const menu = $('#menu');
  function setMenu(open) {
    if (!menu || !burger) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open && hasGsap && !reduce) {
      gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'expo.out' });
      gsap.from($$('.menu__nav a', menu), { yPercent: 60, opacity: 0, stagger: 0.05, duration: 0.6, ease: 'expo.out', delay: 0.1 });
    }
  }
  burger && burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    if (menu && !menu.hidden) setMenu(false);
    scrollToTarget(id === '#top' ? document.body : el);
  });

  $$('[data-soon]').forEach((b) => b.addEventListener('click', () => toast(b.dataset.soon)));

  /* ---------- Шапка ---------- */
  safe('header', () => {
    const hdr = $('.hdr');
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      hdr.classList.toggle('is-solid', y > 40);
      const goingDown = y > last + 4;
      const goingUp = y < last - 4;
      if (goingDown && y > 400 && (!menu || menu.hidden)) hdr.classList.add('is-hidden');
      if (goingUp || y < 400) hdr.classList.remove('is-hidden');
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  });

  /* ---------- Разбивка текста ---------- */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch === ' ' ? ' ' : ch;
      el.appendChild(s);
    }
    el.setAttribute('aria-hidden', 'true');
  }
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  }
  // Для скринридеров h1 читается целиком через aria-label
  safe('split', () => {
    const h1 = $('.hero__title');
    if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    if (!reduce && hasGsap) {
      $$('.hero__line .split').forEach(splitChars);
      $$('[data-words]').forEach(splitWords);
    }
  });

  /* ---------- Прелоадер + интро первого экрана ---------- */
  const preloader = $('.preloader');
  function heroIntro() {
    if (!hasGsap || reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero__line .ch', { yPercent: 115, duration: 1.2, stagger: 0.035 }, 0)
      .from('.hero__media', { scale: 0.6, opacity: 0, duration: 1.4 }, 0.15)
      .from('.hero__kicker', { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.2, ease: 'expo.inOut' }, 0.2)
      .from(['.hero__lead', '.hero__ctas'], { y: 30, opacity: 0, duration: 1, stagger: 0.1 }, 0.5)
      .from(['.hero__sticker', '.hero__badge'], { scale: 0, rotation: -40, duration: 1, ease: 'back.out(1.8)', stagger: 0.12 }, 0.8);
  }
  function hidePreloader() {
    if (!preloader) { heroIntro(); return; }
    if (!hasGsap || reduce) { preloader.remove(); return; }
    gsap.to(preloader, {
      clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut',
      onComplete: () => preloader.remove()
    });
    gsap.delayedCall(0.35, heroIntro);
  }
  safe('preloader', () => {
    if (!preloader) return;
    if (!hasGsap || reduce) { hidePreloader(); return; }
    const count = $('.preloader__count', preloader);
    const path = $('.preloader__line path', preloader);
    path.setAttribute('pathLength', '1');
    gsap.set(path, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.from('.preloader__word', { yPercent: 40, opacity: 0, duration: 0.8, ease: 'expo.out' });
    const state = { v: 0 };
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; }, { once: true });
    const started = performance.now();
    gsap.to(state, {
      v: 100, duration: 1.5, ease: 'power2.inOut',
      onUpdate: () => {
        count.textContent = Math.round(state.v);
        gsap.set(path, { strokeDashoffset: 1 - state.v / 100 });
      },
      onComplete: () => {
        const wait = () => (loaded || performance.now() - started > 2600) ? hidePreloader() : setTimeout(wait, 80);
        wait();
      }
    });
  });

  /* ---------- Первый экран: капсула раскрывается в полный экран ---------- */
  safe('hero-pin', () => {
    if (!hasGsap || reduce || !isDesktop()) return;
    root.classList.add('has-pin');
    const stage = $('.hero__stage');
    const media = $('.hero__media');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', pin: true, scrub: 0.8, invalidateOnRefresh: true }
    });
    tl.to(['.hero__kicker', '.hero__bottom'], { opacity: 0, y: -40, duration: 0.25 }, 0)
      .to(['.hero__sticker', '.hero__badge'], { opacity: 0, duration: 0.15 }, 0)
      .to(stage, { width: () => window.innerWidth, height: () => window.innerHeight, top: '50%', duration: 1 }, 0)
      .fromTo(media, { borderRadius: () => stage.offsetWidth / 2 }, { borderRadius: 0, duration: 1 }, 0)
      .to('.hero__line--1', { x: () => -window.innerWidth * 0.55, duration: 1 }, 0)
      .to('.hero__line--2', { x: () => window.innerWidth * 0.55, duration: 1 }, 0)
      .to('.hero__line--3', { x: () => -window.innerWidth * 0.55, duration: 1 }, 0)
      .to('.hero__shade', { opacity: 0.5, duration: 0.5 }, 0.5)
      .to('.hero__statement', { opacity: 1, duration: 0.3 }, 0.72);
  });

  /* ---------- Ленты ---------- */
  safe('tapes', () => {
    const tapes = $$('.tape');
    if (!tapes.length || !hasGsap || reduce) return;
    const tweens = tapes.map((tape) => {
      const track = $('.tape__track', tape);
      const items = Array.from(track.children);
      let guard = 0;
      while (track.scrollWidth < tape.offsetWidth * 1.05 && guard++ < 10) items.forEach((n) => track.appendChild(n.cloneNode(true)));
      Array.from(track.children).forEach((n) => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      const dir = Number(tape.dataset.dir) || 1;
      return dir > 0
        ? gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 34, ease: 'none', repeat: -1 })
        : gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: 34, ease: 'none', repeat: -1 });
    });
    ScrollTrigger.create({
      trigger: '.tapes', start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = Math.min(Math.abs(self.getVelocity()) / 220, 7);
        const sign = self.direction;
        tweens.forEach((t) => {
          gsap.to(t, { timeScale: sign * (1 + v), duration: 0.2, overwrite: true });
          gsap.to(t, { timeScale: sign, duration: 1.2, delay: 0.25, overwrite: false });
        });
      }
    });
  });

  /* ---------- Рисование линий маркером ---------- */
  function prepDraw(path) {
    path.setAttribute('pathLength', '1');
    path.style.strokeDasharray = '1';
    path.style.strokeDashoffset = '1';
  }
  safe('draw', () => {
    if (!hasGsap || reduce) return;
    $$('.draw path').forEach((p) => {
      prepDraw(p);
      gsap.to(p, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: p.closest('figure, section, div'), start: 'top 75%' } });
    });
    const scrib = $('.free__scribble path');
    if (scrib) {
      prepDraw(scrib);
      gsap.to(scrib, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.free', start: 'top 85%', end: 'bottom 40%', scrub: 0.6 } });
    }
  });

  /* ---------- Обо мне ---------- */
  safe('about', () => {
    if (!hasGsap || reduce) return;
    gsap.fromTo('.about__img', { clipPath: 'inset(100% 0% 0% 0% round 26px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 26px)', duration: 1.4, ease: 'expo.out',
      scrollTrigger: { trigger: '.about__photo', start: 'top 80%' }
    });
    gsap.fromTo('.about__img img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.about__photo', start: 'top bottom', end: 'bottom top', scrub: true } });
    const words = $$('.about__big .w');
    if (words.length) {
      gsap.to(words, { opacity: 1, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: '.about__big', start: 'top 78%', end: 'bottom 48%', scrub: true } });
    }
  });

  /* ---------- Видео: играть только когда видно ---------- */
  safe('videos', () => {
    const vids = $$('video');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting && !reduce) {
          if (v.preload === 'none') v.preload = 'auto';
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } else if (!v.paused) v.pause();
      });
    }, { threshold: 0.2 });
    vids.forEach((v) => { if (!v.closest('dialog')) io.observe(v); });
  });

  /* ---------- Работы: горизонтальная лента ---------- */
  safe('works', () => {
    const viewport = $('.works__viewport');
    const track = $('.works__track');
    const bar = $('.works__progress span');
    if (!viewport || !track) return;

    if (hasGsap && !reduce && isDesktop()) {
      const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.works', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true,
          onUpdate: (self) => { if (bar) bar.style.transform = 'scaleX(' + self.progress + ')'; }
        }
      });
    } else {
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-label', 'Галерея работ, листается влево и вправо');
      const upd = () => {
        const max = viewport.scrollWidth - viewport.clientWidth;
        if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? viewport.scrollLeft / max : 0) + ')';
      };
      viewport.addEventListener('scroll', upd, { passive: true });
      upd();
      const step = (dir) => viewport.scrollBy({ left: dir * viewport.clientWidth * 0.75, behavior: reduce ? 'auto' : 'smooth' });
      $$('[data-works]').forEach((b) => b.addEventListener('click', () => step(b.dataset.works === 'next' ? 1 : -1)));
      viewport.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      });
    }
  });

  /* ---------- Лайтбокс ---------- */
  safe('lightbox', () => {
    const dlg = $('#lb');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const stage = $('.lb__stage', dlg);
    const cap = $('.lb__cap', dlg);
    const cards = $$('.works__track .card');
    let idx = 0;
    const show = (i) => {
      idx = (i + cards.length) % cards.length;
      const card = cards[idx];
      const img = $('img', card);
      const vid = $('video', card);
      stage.textContent = '';
      let el;
      if (vid) {
        el = document.createElement('video');
        el.src = vid.getAttribute('src');
        el.muted = true; el.loop = true; el.playsInline = true; el.autoplay = true; el.controls = true;
        el.setAttribute('aria-label', vid.getAttribute('aria-label') || '');
      } else {
        el = document.createElement('img');
        el.src = img.getAttribute('src');
        el.alt = img.alt;
      }
      stage.appendChild(el);
      cap.textContent = $('.card__cap', card).textContent;
      if (hasGsap && !reduce) gsap.fromTo(el, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
    };
    cards.forEach((card, i) => $('.card__btn', card).addEventListener('click', () => {
      show(i);
      dlg.showModal();
      if (lenis) lenis.stop();
    }));
    $('.lb__prev', dlg).addEventListener('click', () => show(idx - 1));
    $('.lb__next', dlg).addEventListener('click', () => show(idx + 1));
    $('.lb__close', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === stage) dlg.close(); });
    dlg.addEventListener('close', () => { stage.textContent = ''; if (lenis) lenis.start(); });
  });

  /* ---------- Фрихенд: параллакс ---------- */
  safe('free', () => {
    if (!hasGsap || reduce) return;
    gsap.fromTo('.free__img--b', { y: 90 }, { y: -70, ease: 'none', scrollTrigger: { trigger: '.free__media', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.free__img--a img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.free__media', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Почему я: картинка за курсором ---------- */
  safe('why', () => {
    const float = $('.why__float');
    const list = $('.why__list');
    if (!float || !list || !fine || !hasGsap || reduce) return;
    const img = $('img', float);
    $$('.why__row').forEach((r) => { const i = new Image(); i.src = r.dataset.img; });
    const xTo = gsap.quickTo(float, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(float, 'y', { duration: 0.5, ease: 'power3' });
    gsap.set(float, { scale: 0.6 });
    list.addEventListener('mousemove', (e) => { xTo(e.clientX + 28); yTo(e.clientY - 160); });
    $$('.why__row').forEach((row) => row.addEventListener('mouseenter', () => {
      if (img.getAttribute('src') !== row.dataset.img) img.src = row.dataset.img;
      gsap.to(float, { autoAlpha: 1, scale: 1, rotation: gsap.utils.random(-7, 7), duration: 0.5, ease: 'expo.out' });
    }));
    list.addEventListener('mouseleave', () => gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: 'power3.out' }));
  });

  /* ---------- Как проходит: карточки стопкой ---------- */
  safe('process', () => {
    if (!hasGsap || reduce) return;
    const cards = $$('.pcard');
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.to(card, {
        scale: 0.92, ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 30%', scrub: true }
      });
    });
  });

  /* ---------- Цены: счётчики и «наклейки» ---------- */
  safe('prices', () => {
    if (!hasGsap || reduce) return;
    $$('[data-count]').forEach((el) => {
      const to = Number(el.dataset.count);
      const o = { v: 0 };
      gsap.to(o, {
        v: to, duration: 1.4, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%' },
        onUpdate: () => { el.textContent = Math.round(o.v); }
      });
    });
    gsap.from('.flash__item', {
      y: 80, rotation: (i) => [8, -6, 10][i % 3], scale: 1.08, opacity: 0, duration: 1, ease: 'back.out(1.4)', stagger: 0.12,
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.flash', start: 'top 80%' }
    });
  });

  /* ---------- Вопросы: плавное раскрытие ---------- */
  safe('faq', () => {
    if (!hasGsap || reduce) return;
    $$('.faq__list details').forEach((d) => {
      const sum = $('summary', d);
      const body = $('.faq__a', d);
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) {
          gsap.to(body, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: () => { d.open = false; body.style.height = ''; ScrollTrigger.refresh(); } });
        } else {
          d.open = true;
          gsap.fromTo(body, { height: 0 }, { height: body.scrollHeight, duration: 0.55, ease: 'power3.out', onComplete: () => { body.style.height = ''; ScrollTrigger.refresh(); } });
        }
      });
    });
  });

  /* ---------- Новый год: таймер и наклон фото ---------- */
  safe('gift', () => {
    const deadline = new Date('2026-12-31T23:59:59+02:00').getTime();
    const cells = { d: $('[data-t="d"]'), h: $('[data-t="h"]'), m: $('[data-t="m"]'), s: $('[data-t="s"]') };
    const raffle = $('.gift__raffle');
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const diff = deadline - Date.now();
      if (diff <= 0) { if (raffle) raffle.hidden = true; clearInterval(timer); return; }
      const s = Math.floor(diff / 1000);
      cells.d.textContent = pad(Math.floor(s / 86400));
      cells.h.textContent = pad(Math.floor((s % 86400) / 3600));
      cells.m.textContent = pad(Math.floor((s % 3600) / 60));
      cells.s.textContent = pad(s % 60);
    };
    const timer = setInterval(tick, 1000);
    tick();

    const photo = $('.gift__photo');
    const tilt = $('.gift__tilt');
    if (photo && tilt && fine && hasGsap && !reduce) {
      photo.addEventListener('mousemove', (e) => {
        const r = photo.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(tilt, { rotationY: px * 18, rotationX: -py * 18, duration: 0.6, ease: 'power3.out' });
      });
      photo.addEventListener('mouseleave', () => gsap.to(tilt, { rotationY: 0, rotationX: 0, duration: 0.8, ease: 'elastic.out(1, .5)' }));
    }
  });

  /* ---------- Конструктор сообщения ---------- */
  safe('constructor', () => {
    const form = $('#cfg');
    if (!form) return;
    const msgEl = $('#msg');
    const estEl = $('#est');
    const estNote = $('#est-note');
    const hint = $('#hint');
    const ideaField = $('textarea[name="idea"]', form);
    const ideaLabel = ideaField.closest('label').querySelector('span');

    const SIZE = {
      small: { text: 'маленькая', est: 'от 90€', note: 'Точную цену назову по эскизу' },
      medium: { text: 'средняя, как в галерее', est: '200–350€', note: 'Примерно столько стоит работа как на фото' },
      big: { text: 'большой проект', est: '450€ / день', note: 'Full Day — 8 часов работы' }
    };
    const COLOR = { bw: 'чёрно-белая', color: 'цветная', any: 'на твой вкус' };
    const val = (name) => (form.querySelector('input[name="' + name + '"]:checked') || {}).value;

    function build() {
      const type = val('type');
      const idea = ideaField.value.trim().replace(/\s+/g, ' ');
      const isGift = type === 'gift';
      $$('[data-for="tattoo"]', form).forEach((f) => { f.hidden = isGift; });
      $$('[data-for="gift"]', form).forEach((f) => { f.hidden = !isGift; });
      ideaLabel.firstChild.textContent = isGift ? 'Пара слов о том, кому даришь ' : 'Пару слов об идее ';
      ideaField.placeholder = isGift ? 'Например: для сестры, давно мечтает о тату с котом' : 'Например: кит, который держит на спине маленький город';

      let text;
      if (isGift) {
        const sum = val('sum');
        const sumText = sum === '450' ? 'Full Day (450€)' : sum + '€';
        text = 'Привет, Лёха! Хочу подарочный сертификат на ' + sumText + '.' +
          (idea ? '\nО получателе: ' + idea : '') +
          '\nКак его оформить и оплатить?';
        estEl.textContent = sum + '€';
        estNote.textContent = 'Номинал сертификата';
      } else {
        const size = SIZE[val('size')] || SIZE.small;
        const place = val('place') === 'unknown' ? 'пока думаю — подскажешь?' : val('place');
        const color = COLOR[val('color')] || '';
        const intro = {
          idea: 'Хочу тату по своей идее' + (idea ? ': ' + idea : '') + '.',
          design: 'Хочу тату по одному из твоих дизайнов.' + (idea ? '\nПожелания: ' + idea : ''),
          freehand: 'Хочу фрихенд.' + (idea ? '\nИдея: ' + idea : '')
        }[type];
        const outro = {
          idea: 'Когда есть свободные даты?',
          design: 'Покажешь, какие эскизы есть сейчас?',
          freehand: 'Когда можно записаться?'
        }[type];
        text = 'Привет, Лёха! ' + intro +
          '\nРазмер: ' + size.text + '.' +
          '\nМесто: ' + place + (place.endsWith('?') ? '' : '.') +
          '\nЦвет: ' + color + '.' +
          '\n' + outro;
        estEl.textContent = size.est;
        estNote.textContent = size.note;
      }
      msgEl.textContent = text;
      return text;
    }

    let lastType = val('type');
    form.addEventListener('change', () => {
      build();
      const t = val('type');
      if (hasGsap && !reduce) gsap.fromTo(msgEl, { scale: 0.97, opacity: 0.6 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
      if (t !== lastType) { lastType = t; if (hasGsap) ScrollTrigger.refresh(); }
    });
    ideaField.addEventListener('input', build);
    build();

    async function copyText() {
      const text = build();
      try {
        await navigator.clipboard.writeText(text);
        hint.textContent = 'Текст скопирован — вставь его в сообщение в Direct.';
        return true;
      } catch (e) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          ta.remove();
          if (ok) { hint.textContent = 'Текст скопирован — вставь его в сообщение в Direct.'; return true; }
        } catch (e2) { /* ниже — ручной вариант */ }
        const range = document.createRange();
        range.selectNodeContents(msgEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        hint.textContent = 'Скопировать автоматически не получилось — текст выделен, скопируй его вручную.';
        return false;
      }
    }
    $('#copy').addEventListener('click', copyText);
    $('#send').addEventListener('click', () => { copyText(); });
    $('#send').setAttribute('href', DIRECT);

    // Кнопки «Хочу фрихенд», «Заказать сертификат» и т. п. выбирают вариант в конструкторе
    $$('[data-prefill]').forEach((a) => a.addEventListener('click', () => {
      const input = form.querySelector('input[name="type"][value="' + a.dataset.prefill + '"]');
      if (input) { input.checked = true; form.dispatchEvent(new Event('change')); }
    }));
  });

  /* ---------- Футер: буквы тянутся к курсору ---------- */
  safe('footer', () => {
    const big = $('.ftr__big');
    if (!big || !hasGsap || reduce) return;
    const letters = $$('span', big);
    gsap.from(letters, { yPercent: 100, duration: 1.2, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: big, start: 'top 95%' } });
    if (!fine) return;
    const ftr = $('.ftr');
    ftr.addEventListener('mousemove', (e) => {
      letters.forEach((l) => {
        const r = l.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const k = Math.max(0, 1 - Math.abs(dx) / (window.innerWidth * 0.3));
        gsap.to(l, { y: -k * 70, rotation: k * (dx > 0 ? -6 : 6), color: k > 0.6 ? '#FF3B21' : '#F2E8DC', duration: 0.6, ease: 'power3.out' });
      });
    });
    ftr.addEventListener('mouseleave', () => gsap.to(letters, { y: 0, rotation: 0, color: '#F2E8DC', duration: 0.9, ease: 'elastic.out(1, .5)' }));
  });

  /* ---------- Магнитные кнопки ---------- */
  safe('magnetic', () => {
    if (!fine || !hasGsap || reduce) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.5, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, .4)' }));
    });
  });

  /* ---------- Курсор ---------- */
  safe('cursor', () => {
    if (!fine || !hasGsap || reduce) return;
    const cur = $('.cursor');
    if (!cur) return;
    root.classList.add('has-cursor');
    const dot = $('.cursor__dot', cur);
    const ring = $('.cursor__ring', cur);
    const label = $('.cursor__label', cur);
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.4, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.4, ease: 'power3' });
    window.addEventListener('mousemove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); cur.style.opacity = '1'; });
    document.addEventListener('mouseleave', () => { cur.style.opacity = '0'; });
    document.addEventListener('mouseover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, label, summary');
      cur.classList.toggle('is-label', !!lab);
      cur.classList.toggle('is-link', !lab && !!link);
      label.textContent = lab ? lab.dataset.cursor : '';
    });
  });

  /* ---------- Мобильная кнопка записи ---------- */
  safe('mcta', () => {
    const btn = $('.mcta');
    if (!btn || !('IntersectionObserver' in window)) return;
    let heroIn = true, bookIn = false;
    const upd = () => btn.classList.toggle('is-on', !heroIn && !bookIn);
    new IntersectionObserver(([en]) => { heroIn = en.isIntersecting; upd(); }).observe($('.hero'));
    new IntersectionObserver(([en]) => { bookIn = en.isIntersecting; upd(); }, { threshold: 0.1 }).observe($('#book'));
  });

  /* ---------- Пересчёт после загрузки шрифтов и картинок ---------- */
  if (hasGsap) {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
    let w = window.innerWidth;
    window.addEventListener('resize', () => {
      // Смена режима (десктоп ↔ мобайл) требует перестроить пины
      if ((w > 900) !== (window.innerWidth > 900)) window.location.reload();
      w = window.innerWidth;
    });
  }
}
