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
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    // На телефоне не пересчитывать пины, когда прячется/появляется адресная строка
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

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

  /* ---------- Копирование в буфер ---------- */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* запасной вариант ниже */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /* ---------- Плавный скролл ---------- */
  let lenis = null;
  let autoScrolling = false;
  let autoTimer = 0;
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
    // Пока страница едет к якорю, ховеры по пути не срабатывают
    autoScrolling = true;
    root.classList.add('is-autoscroll');
    clearTimeout(autoTimer);
    const done = () => { autoTimer = setTimeout(() => { autoScrolling = false; root.classList.remove('is-autoscroll'); }, 250); };
    if (lenis) lenis.scrollTo(el, { offset: -hdrH() + 1, duration: 1.4, onComplete: done });
    else { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); autoTimer = setTimeout(done, 1200); }
    setTimeout(done, 2200); // страховка
  }

  /* ---------- Меню ---------- */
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
      gsap.from($$('.menu__nav a, .menu__cta, .menu__ig', menu), { y: 24, opacity: 0, stagger: 0.04, duration: 0.5, ease: 'expo.out' });
    }
  }
  burger && burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));

  /* ---------- Якоря ---------- */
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

  /* ---------- Языки: выпадающий список ---------- */
  safe('lang', () => {
    const btn = $('.lang__btn');
    const list = $('#lang-list');
    if (!btn || !list) return;
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      list.hidden = !open;
      if (open && hasGsap && !reduce) gsap.fromTo(list, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'expo.out' });
    };
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(list.hidden); });
    if (fine) {
      const wrap = btn.closest('.lang');
      let t = 0;
      wrap.addEventListener('mouseenter', () => { clearTimeout(t); if (list.hidden) set(true); });
      wrap.addEventListener('mouseleave', () => { t = setTimeout(() => set(false), 180); });
    }
    document.addEventListener('click', (e) => { if (!list.hidden && !e.target.closest('.lang')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { set(false); btn.focus(); } });
    $$('[data-soon]', list).forEach((b) => b.addEventListener('click', () => { toast(b.dataset.soon); set(false); }));
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

  /* ---------- Шапка ---------- */
  safe('header', () => {
    const hdr = $('.hdr');
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      hdr.classList.toggle('is-solid', y > 40);
      const langOpen = $('.lang__btn') && $('.lang__btn').getAttribute('aria-expanded') === 'true';
      if (y > last + 4 && y > 400 && (!menu || menu.hidden) && !langOpen) hdr.classList.add('is-hidden');
      if (y < last - 4 || y < 400) hdr.classList.remove('is-hidden');
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  });

  /* ---------- Кнопки: прокрутка текста + заливка от точки входа курсора ---------- */
  safe('buttons', () => {
    $$('.btn').forEach((b) => {
      const text = b.textContent.trim();
      if (!text || b.querySelector('.btn__t')) return;
      Array.from(b.childNodes).forEach((n) => { if (n.nodeType === 3) n.remove(); });
      const outer = document.createElement('span');
      outer.className = 'btn__t';
      const inner = document.createElement('span');
      inner.textContent = text;
      inner.dataset.t = text;
      outer.appendChild(inner);
      b.appendChild(outer);
      // ::after дублирует текст для анимации — фиксируем доступное имя, чтобы скринридер не читал его дважды
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', text);
      const setOrigin = (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--x', (e.clientX - r.left) + 'px');
        b.style.setProperty('--y', (e.clientY - r.top) + 'px');
      };
      b.addEventListener('pointerenter', setOrigin);
      b.addEventListener('pointerleave', setOrigin);
    });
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
      .from('.hero__badge', { scale: 0, rotation: -60, duration: 1.1, ease: 'back.out(1.8)' }, 0.8);
  }
  function hidePreloader() {
    if (!preloader) { heroIntro(); return; }
    if (!hasGsap || reduce) { preloader.remove(); return; }
    gsap.to(preloader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut', onComplete: () => preloader.remove() });
    gsap.delayedCall(0.35, heroIntro);
  }
  safe('preloader', () => {
    if (!preloader) return;
    if (!hasGsap || reduce) { hidePreloader(); return; }
    preloader.style.animation = 'none'; // дальше управляет JS, CSS-страховка не нужна
    const count = $('.preloader__count', preloader);
    const chars = $$('.preloader__word > span', preloader);
    const svg = $('.preloader__line', preloader);
    const path = $('path', svg);
    // Толщина линии в экранных пикселях: 4–8px в зависимости от ширины слова
    const fitStroke = () => {
      const w = svg.getBoundingClientRect().width || 400;
      const px = Math.min(8, Math.max(4, w * 0.009));
      path.style.strokeWidth = (px * 400 / w).toFixed(2);
    };
    fitStroke();
    window.addEventListener('resize', fitStroke);

    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; }, { once: true });
    const fontsReady = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load('400 100px "Dela Gothic One"', 'ЛЁХА0123456789'), new Promise((r) => setTimeout(r, 900))])
      : Promise.resolve();

    let done = false;
    const finish = () => {
      if (done) return; done = true;
      window.removeEventListener('resize', fitStroke);
      // слово и линия уходят вверх; счётчик гаснет отдельно (он fixed — трансформ родителя сдвинул бы его)
      gsap.to([$('.preloader__word', preloader), svg], { y: -40, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.in' });
      gsap.to(count, { opacity: 0, duration: 0.4 });
      gsap.delayedCall(0.25, hidePreloader);
    };
    setTimeout(finish, 6000); // страховка, если что-то пошло не так

    fontsReady.catch(() => {}).then(() => {
      fitStroke();
      preloader.classList.add('is-go');
      const state = { v: 0 };
      const started = performance.now();
      gsap.timeline()
        .fromTo(chars, { yPercent: 105, y: 0 }, { yPercent: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0)
        .to(state, {
          v: 100, duration: 1.6, ease: 'power2.inOut',
          onUpdate: () => {
            count.textContent = Math.round(state.v);
            path.style.strokeDashoffset = (1.05 * (1 - state.v / 100)).toFixed(4);
          },
          onComplete: () => {
            const wait = () => (loaded || performance.now() - started > 3000) ? finish() : setTimeout(wait, 80);
            wait();
          }
        }, 0.25);
    });
  });

  /* ---------- Первый экран: капсула раскрывается, заголовок уезжает целиком ---------- */
  safe('hero-pin', () => {
    if (!hasGsap || reduce || !isDesktop()) return;
    root.classList.add('has-pin');
    const stage = $('.hero__stage');
    const media = $('.hero__media');
    // Сколько линии нужно проехать, чтобы полностью уйти за край экрана (без учёта текущего сдвига)
    const offLeft = (line) => {
      const r = $('.split', line).getBoundingClientRect();
      return -(r.right - gsap.getProperty(line, 'x') + 80);
    };
    const offRight = (line) => {
      const r = $('.split', line).getBoundingClientRect();
      return window.innerWidth - (r.left - gsap.getProperty(line, 'x')) + 80;
    };
    const l1 = $('.hero__line--1'), l2 = $('.hero__line--2'), l3 = $('.hero__line--3');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 2 }
    });
    tl.to(['.hero__kicker', '.hero__bottom'], { opacity: 0, y: -40, duration: 0.25 }, 0)
      .to('.hero__badge', { opacity: 0, duration: 0.15 }, 0)
      .to(stage, { width: () => window.innerWidth, height: () => window.innerHeight, top: '50%', duration: 1 }, 0)
      .fromTo(media, { borderRadius: () => stage.offsetWidth / 2 }, { borderRadius: 0, duration: 1 }, 0)
      .to(l1, { x: () => offLeft(l1), duration: 0.85 }, 0)
      .to(l2, { x: () => offRight(l2), duration: 0.85 }, 0)
      .to(l3, { x: () => offLeft(l3), duration: 0.85 }, 0)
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

  /* ---------- Появление заголовков: слова выезжают из-под маски ---------- */
  safe('reveal-headings', () => {
    if (!hasGsap || reduce) return;
    $$('.h2, .ribbon__h, .ftr__cta').forEach((h) => {
      if (h.closest('.hero')) return;
      const text = h.textContent.replace(/[ \t\n]+/g, ' ').trim();
      h.setAttribute('aria-label', text);
      h.textContent = '';
      const inners = [];
      text.split(' ').forEach((w, i, arr) => {
        const m = document.createElement('span');
        m.className = 'wm';
        m.setAttribute('aria-hidden', 'true');
        const s = document.createElement('span');
        s.className = 'wi';
        s.textContent = w;
        m.appendChild(s);
        h.appendChild(m);
        inners.push(s);
        if (i < arr.length - 1) h.appendChild(document.createTextNode(' '));
      });
      gsap.from(inners, {
        yPercent: 115, rotation: 7, transformOrigin: '0% 100%', duration: 1.15, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: h, start: 'top 88%' }
      });
    });
  });

  /* ---------- Почему со мной спокойно: строки появляются по одной ---------- */
  safe('reveal-why', () => {
    if (!hasGsap || reduce) return;
    $$('.why__row').forEach((row) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%' } });
      // h3 двигаем только через clip-path: у него CSS-переход на transform для ховера
      tl.from($('h3', row), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.1, ease: 'expo.out', clearProps: 'clipPath' })
        .from($('p', row), { y: 22, opacity: 0, duration: 0.8, ease: 'expo.out' }, 0.2);
    });
  });

  /* ---------- Стерильно и безопасно: пункт выезжает, кружок впрыгивает, ставится галочка ---------- */
  safe('reveal-safety', () => {
    if (!hasGsap || reduce) return;
    $$('.safe__item').forEach((item) => {
      const svg = $('.safe__check', item);
      const p = $('.safe__check path', item);
      const c = $('.safe__check circle', item);
      prepDraw(p);
      const tl = gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 86%' } });
      tl.from(item, { y: 50, opacity: 0, duration: 0.9, ease: 'expo.out' })
        .from(svg, { scale: 0.3, rotation: -120, transformOrigin: '50% 50%', duration: 0.9, ease: 'back.out(2)' }, 0.1)
        .to(c, { stroke: '#FF3B21', duration: 0.4 }, 0.35)
        .to(p, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' }, 0.45)
        .from($('h3', item), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1, ease: 'expo.out', clearProps: 'clipPath' }, 0.2)
        .from($('p', item), { y: 18, opacity: 0, duration: 0.7, ease: 'expo.out' }, 0.4);
    });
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
    if (words.length) gsap.to(words, { opacity: 1, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: '.about__big', start: 'top 78%', end: 'bottom 48%', scrub: true } });
  });

  /* ---------- Видео: играть только когда видно ---------- */
  safe('videos', () => {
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
    $$('video').forEach((v) => { if (!v.closest('dialog')) io.observe(v); });
  });

  /* ---------- Цветные работы: колонки едут с разной скоростью ---------- */
  safe('featured', () => {
    if (!hasGsap || reduce || !isDesktop()) return;
    $$('.feat__col').forEach((col) => {
      const k = Number(col.dataset.speed) || 0;
      gsap.fromTo(col, { y: () => k * 12 }, { y: () => -k * 12, ease: 'none', scrollTrigger: { trigger: '.feat', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    });
    $$('.feat__item').forEach((item) => {
      gsap.fromTo($('.feat__btn', item), { clipPath: 'inset(18% 18% 18% 18% round 22px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath',
        scrollTrigger: { trigger: item, start: 'top 88%' }
      });
    });
  });

  /* ---------- Остальные работы: горизонтальная лента ---------- */
  safe('works', () => {
    const viewport = $('.works__viewport');
    const track = $('.works__track');
    const bar = $('.works__progress span');
    if (!viewport || !track) return;
    // Лента едет вбок от вертикального скролла — на десктопе и на мобилке
    if (hasGsap && !reduce) {
      $('.ribbon').classList.add('is-pinned');
      const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.ribbon', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, refreshPriority: 1,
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

  /* ---------- Курсор (живёт в body, а при открытом окне — внутри него, чтобы не пропадал) ---------- */
  const cursorEl = $('.cursor');
  const cursorHome = (dlg) => { if (cursorEl && root.classList.contains('has-cursor')) (dlg || document.body).appendChild(cursorEl); };

  /* ---------- Общие правила для окон (лайтбокс, форма) ---------- */
  function wireDialog(dlg, onClose, closer) {
    const close = closer || (() => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', close));
    if (closer) dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.addEventListener('close', () => { if (lenis) lenis.start(); cursorHome(); if (onClose) onClose(); });
  }
  function openDialog(dlg) {
    if (typeof dlg.showModal !== 'function') return false;
    dlg.showModal();
    if (lenis) lenis.stop();
    cursorHome(dlg);
    return true;
  }

  /* ---------- Лайтбокс ---------- */
  safe('lightbox', () => {
    const dlg = $('#lb');
    if (!dlg) return;
    const stage = $('.lb__stage', dlg);
    const cap = $('.lb__cap', dlg);
    const items = $$('[data-lb]');
    let idx = 0;
    const show = (i) => {
      idx = (i + items.length) % items.length;
      const item = items[idx];
      const img = $('img', item);
      const vid = $('video', item);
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
      cap.textContent = item.dataset.cap || '';
      if (hasGsap && !reduce) gsap.fromTo(el, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
    };
    items.forEach((item, i) => item.addEventListener('click', () => { show(i); openDialog(dlg); }));
    $('.lb__prev', dlg).addEventListener('click', () => show(idx - 1));
    $('.lb__next', dlg).addEventListener('click', () => show(idx + 1));
    $('.lb__close', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    stage.addEventListener('click', (e) => { if (e.target === stage) dlg.close(); });
    wireDialog(dlg, () => { stage.textContent = ''; });
  });

  /* ---------- Модалка с формой записи ---------- */
  safe('modal', () => {
    const dlg = $('#book-modal');
    const form = $('#mform');
    if (!dlg || !form) return;
    const formBox = $('.modal__form', dlg);
    const done = $('.modal__done', dlg);
    const status = $('.mform__status', form);
    const TYPES = { idea: 'тату по моей идее', design: 'тату по одному из твоих дизайнов', freehand: 'фрихенд', gift: 'подарочный сертификат' };
    const title = $('#bm-title', dlg);
    const lead = $('.modal__lead', formBox);
    const ideaLabel = $('.mform__idea-label', form);
    const idea = form.elements.idea;
    const img = $('.modal__img', dlg);
    const note = $('.modal__note', dlg);
    const line = $('.modal__line path', dlg);
    const checkPath = $('.modal__check path', dlg);
    const box = $('.modal__box', dlg); // анимируем коробку, а не сам dialog — иначе курсор внутри него съезжает и обрезается
    const TEXT = {
      gift: { h: 'Подарочный сертификат', lead: 'Оставь контакт — расскажу, как оформить и оплатить сертификат.', label: 'Сумма и для кого ', ph: 'Например: 200€, для сестры', img: 'img/voucher.webp', note: 'тату в подарок' },
      freehand: { h: 'Хочу фрихенд', lead: 'Оставь контакт — обсудим идею и подберём дату сеанса.', label: 'Идея ', ph: 'Где и примерно какого размера', img: 'img/freehand-back.webp', note: 'рисунок по форме тела' },
      other: { h: 'Запись на\u00A0сеанс', lead: 'Оставь контакт — свяжусь, обсудим идею, стоимость и дату.', label: 'Идея ', ph: 'Что, где и примерно какого размера', img: 'img/works/oranges.webp', note: 'эскиз уже в цене' }
    };
    if (line) prepDraw(line);
    if (checkPath) prepDraw(checkPath);
    const anim = hasGsap && !reduce;
    // Окно «прилетает» с поворотом, линия маркера рисуется под заголовком
    const enter = () => {
      if (!anim) { if (line) line.style.strokeDashoffset = '0'; return; }
      gsap.timeline()
        .fromTo(box, { y: 70, rotation: -3, scale: 0.94, opacity: 0 }, { y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.75, ease: 'back.out(1.3)', clearProps: 'transform' })
        .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0)
        .fromTo(note, { scale: 0, rotation: -30 }, { scale: 1, rotation: -6, duration: 0.8, ease: 'back.out(2)' }, 0.35)
        .fromTo(title, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out' }, 0.15)
        .fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out' }, 0.4)
        .fromTo([lead, form], { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.08 }, 0.3);
    };
    const leave = () => {
      if (!dlg.open) return;
      if (!anim) { dlg.close(); return; }
      gsap.to(box, { y: 50, rotation: 2, scale: 0.96, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => dlg.close() });
    };
    const showDone = () => {
      formBox.hidden = true; done.hidden = false;
      if (anim) {
        gsap.timeline()
          .fromTo('.modal__check', { scale: 0.3, rotation: -120 }, { scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(2)', transformOrigin: '50% 50%' })
          .fromTo(checkPath, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out' }, 0.25);
      } else if (checkPath) checkPath.style.strokeDashoffset = '0';
    };

    $$('[data-modal]').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      if (menu && !menu.hidden) setMenu(false);
      const type = TYPES[b.dataset.modal] ? b.dataset.modal : 'idea';
      form.elements.mtype.value = type;
      const t = TEXT[type] || TEXT.other;
      title.textContent = t.h; lead.textContent = t.lead;
      ideaLabel.firstChild.textContent = t.label; idea.placeholder = t.ph;
      if (img.getAttribute('src') !== t.img) img.src = t.img;
      note.textContent = t.note;
      formBox.hidden = false; done.hidden = true; status.textContent = '';
      openDialog(dlg);
      enter();
    }));
    wireDialog(dlg, null, leave);

    const fieldOf = (el) => el.closest('.field, .check');
    const check = () => {
      let first = null;
      ['name', 'contact'].forEach((n) => {
        const el = form.elements[n];
        const bad = !el.value.trim();
        fieldOf(el).classList.toggle('is-error', bad);
        el.setAttribute('aria-invalid', String(bad));
        if (bad && !first) first = el;
      });
      const c = form.elements.consent;
      fieldOf(c).classList.toggle('is-error', !c.checked);
      if (!c.checked && !first) first = c;
      if (first) first.focus();
      return !first;
    };
    $$('input, textarea', form).forEach((el) => el.addEventListener('input', () => {
      const f = fieldOf(el);
      if (f && f.classList.contains('is-error')) { f.classList.remove('is-error'); el.removeAttribute('aria-invalid'); }
    }));

    const compose = () => {
      const d = new FormData(form);
      const idea = String(d.get('idea') || '').trim();
      return 'Привет, Лёха! Меня зовут ' + String(d.get('name')).trim() + '. Хочу ' + TYPES[d.get('mtype')] + '.' +
        (idea ? '\nИдея: ' + idea : '') + '\nКонтакт для связи: ' + String(d.get('contact')).trim();
    };
    const fallback = async (lead) => {
      const ok = await copyText(compose());
      status.textContent = lead + (ok ? ' Текст заявки скопирован — ' : ' ');
      const a = document.createElement('a');
      a.href = DIRECT; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = ok ? 'вставь его в Direct' : 'напиши в Direct';
      status.appendChild(a);
      status.appendChild(document.createTextNode('.'));
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';
      if (!check()) return;
      const endpoint = form.dataset.endpoint;
      if (!endpoint) { await fallback('Форма пока не подключена к обработчику.'); return; }
      const btn = $('.mform__submit', form);
      btn.disabled = true;
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form) });
        if (!res.ok) throw new Error(String(res.status));
        showDone();
        form.reset();
      } catch (err) {
        await fallback('Не получилось отправить заявку.');
      } finally { btn.disabled = false; }
    });
  });

  /* ---------- Фрихенд: параллакс ---------- */
  safe('free', () => {
    if (!hasGsap || reduce) return;
    gsap.fromTo('.free__img--b', { y: 90 }, { y: -70, ease: 'none', scrollTrigger: { trigger: '.free__media', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.free__img--a img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.free__media', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Почему я: картинка за курсором (только при реальном наведении) ---------- */
  safe('why', () => {
    const float = $('.why__float');
    const list = $('.why__list');
    if (!float || !list || !fine || !hasGsap || reduce) return;
    const img = $('img', float);
    $$('.why__row').forEach((r) => { const i = new Image(); i.src = r.dataset.img; });
    const xTo = gsap.quickTo(float, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(float, 'y', { duration: 0.5, ease: 'power3' });
    gsap.set(float, { scale: 0.6, autoAlpha: 0 });
    let shown = false;
    let cur = null;
    const pos = { x: 0, y: 0 };
    const show = (row) => {
      if (row !== cur) {
        cur = row;
        if (img.getAttribute('src') !== row.dataset.img) img.src = row.dataset.img;
        gsap.to(float, { rotation: gsap.utils.random(-7, 7), duration: 0.5, ease: 'expo.out' });
      }
      if (!shown) { shown = true; gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }); }
    };
    const hide = () => {
      if (!shown) return;
      shown = false; cur = null;
      gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.3, ease: 'power3.out', overwrite: 'auto' });
    };
    window.addEventListener('mousemove', (e) => {
      pos.x = e.clientX; pos.y = e.clientY;
      xTo(e.clientX + 28); yTo(e.clientY - 160);
      if (autoScrolling) { hide(); return; }
      const row = e.target.closest && e.target.closest('.why__row');
      row ? show(row) : hide();
    }, { passive: true });
    // Страница прокручивается под неподвижной мышью: проверяем, что под курсором
    window.addEventListener('scroll', () => {
      if (!shown) return;
      if (autoScrolling) { hide(); return; }
      const el = document.elementFromPoint(pos.x, pos.y);
      const row = el && el.closest('.why__row');
      row ? show(row) : hide();
    }, { passive: true });
    document.addEventListener('mouseleave', hide);
  });

  /* ---------- Как проходит: карточки стопкой ---------- */
  safe('process', () => {
    const pick = $('.cal__grid .is-pick path');
    if (!hasGsap || reduce) { if (pick) pick.style.strokeDashoffset = '0'; return; }
    // Шаг 1: сообщения в Direct появляются по очереди, в конце — «печатает…»
    const msgs = $$('.chat__m');
    if (msgs.length) {
      gsap.set(msgs, { opacity: 0, y: 18, scale: 0.94 });
      ScrollTrigger.create({
        trigger: '.pcard__chat', start: 'top 78%', once: true,
        onEnter: () => msgs.forEach((m, i) => gsap.to(m, {
          opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.6)', delay: i * 0.55,
          transformOrigin: m.classList.contains('is-me') ? '100% 100%' : '0% 100%'
        }))
      });
    }
    // Шаг 2: обводим дату маркером и заполняем полоску депозита
    if (pick) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.pcard__plan', start: 'top 72%', once: true } });
      tl.from('.cal__grid span', { opacity: 0, duration: 0.3, stagger: 0.012 })
        .to(pick, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, '-=0.1')
        .from('.cal__top .hand', { opacity: 0, rotation: -12, scale: 0.6, duration: 0.6, ease: 'back.out(2)' }, '<0.3')
        .from('.dep__a', { clipPath: 'inset(0 100% 0 0)', duration: 0.7, ease: 'expo.out' }, '<');
    }
    const cards = $$('.pcard');
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.to(card, { scale: 0.92, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 30%', scrub: true } });
    });
  });

  /* ---------- Отзывы: слайдер в стиле Google Maps ---------- */
  safe('reviews', () => {
    const track = $('.gslider__track');
    if (!track) return;
    const cards = $$('.grev', track);
    const prev = $('.gslider__prev');
    const next = $('.gslider__next');
    const bar = $('.gslider__bar span');
    const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = () => (cards[0] ? cards[0].getBoundingClientRect().width + gap() : track.clientWidth);
    const upd = () => {
      const max = track.scrollWidth - track.clientWidth;
      const vis = Math.min(1, track.clientWidth / track.scrollWidth);
      const p = max > 0 ? track.scrollLeft / max : 0;
      if (bar) { bar.style.width = (vis * 100) + '%'; bar.style.transform = 'translateX(' + (p * (1 / vis - 1) * 100) + '%)'; }
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft > max - 4;
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' });
    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', upd, { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });

    // Перетаскивание мышью (на тач-экранах — обычный свайп)
    let down = false, moved = false, sx = 0, sl = 0;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, a')) return;
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-drag'); }
      if (moved) track.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      // докручиваем до ближайшей карточки
      const s = step();
      const target = Math.round(track.scrollLeft / s) * s;
      track.classList.remove('is-drag');
      track.scrollTo({ left: target, behavior: reduce ? 'auto' : 'smooth' });
    });

    // «Ещё» — только у тех отзывов, что не влезли в 6 строк
    const checkMore = () => cards.forEach((c) => {
      const t = $('.grev__text', c), m = $('.grev__more', c);
      if (!t || !m || c.classList.contains('is-open')) return;
      m.hidden = t.scrollHeight <= t.clientHeight + 2;
    });
    cards.forEach((c) => {
      const m = $('.grev__more', c);
      if (!m) return;
      m.addEventListener('click', () => {
        const open = c.classList.toggle('is-open');
        m.textContent = open ? 'Свернуть' : 'Ещё';
        if (hasGsap) ScrollTrigger.refresh();
      });
    });
    window.addEventListener('resize', () => { checkMore(); upd(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { checkMore(); upd(); });
    checkMore(); upd();

    if (hasGsap && !reduce) {
      gsap.from(cards, { x: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: track, start: 'top 85%' } });
    }
  });

  /* ---------- Цены: счётчики и «наклейки» ---------- */
  safe('prices', () => {
    const items = $$('.flash__item');
    const ready = () => items.forEach((el) => el.classList.add('is-ready'));
    if (!hasGsap || reduce) { ready(); return; }
    // Ховер включается только после появления, чтобы CSS-переход не спорил с анимацией
    gsap.from(items, {
      y: 70, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.flash', start: 'top 82%' },
      onComplete: ready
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

  /* ---------- Новый год: таймер ---------- */
  safe('gift', () => {
    const deadline = new Date('2026-12-31T23:59:59+02:00').getTime();
    const cells = { d: $('[data-t="d"]'), h: $('[data-t="h"]'), m: $('[data-t="m"]'), s: $('[data-t="s"]') };
    const raffle = $('.gift__raffle');
    const pad = (n) => String(n).padStart(2, '0');
    let timer = 0;
    const tick = () => {
      const diff = deadline - Date.now();
      if (diff <= 0) { if (raffle) raffle.hidden = true; clearInterval(timer); return; }
      const s = Math.floor(diff / 1000);
      cells.d.textContent = pad(Math.floor(s / 86400));
      cells.h.textContent = pad(Math.floor((s % 86400) / 3600));
      cells.m.textContent = pad(Math.floor((s % 3600) / 60));
      cells.s.textContent = pad(s % 60);
    };
    timer = setInterval(tick, 1000);
    tick();
  });

  /* ---------- Форма записи внизу страницы: имя + телефон ---------- */
  safe('bform', () => {
    const form = $('#bform');
    if (!form) return;
    const status = $('.bform__status', form);
    const done = $('.bform__done');
    const digits = (v) => v.replace(/\D/g, '');
    const rules = {
      name: (v) => v.trim().length >= 2,
      phone: (v) => digits(v).length >= 9 && digits(v).length <= 15
    };
    const fieldOf = (el) => el.closest('.field, .check');
    const check = () => {
      let first = null;
      Object.keys(rules).forEach((n) => {
        const el = form.elements[n];
        const bad = !rules[n](el.value);
        fieldOf(el).classList.toggle('is-error', bad);
        el.setAttribute('aria-invalid', String(bad));
        if (bad && !first) first = el;
      });
      const c = form.elements.consent;
      fieldOf(c).classList.toggle('is-error', !c.checked);
      if (!c.checked && !first) first = c;
      if (first) first.focus();
      return !first;
    };
    // в поле телефона — только цифры, пробелы, +, скобки и дефис
    form.elements.phone.addEventListener('input', (e) => {
      const el = e.target;
      const v = el.value.replace(/[^\d+()\-\s]/g, '');
      if (v !== el.value) el.value = v;
    });
    $$('input', form).forEach((el) => el.addEventListener('input', () => {
      const f = fieldOf(el);
      if (f && f.classList.contains('is-error')) { f.classList.remove('is-error'); el.removeAttribute('aria-invalid'); }
    }));

    const showDone = () => {
      form.hidden = true;
      done.hidden = false;
      if (hasGsap && !reduce) {
        const parts = $$('.bform__check circle, .bform__check path', done);
        parts.forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1 2'; p.style.strokeDashoffset = '1.05'; });
        gsap.timeline()
          .from(done.children, { y: 20, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'expo.out' })
          .to(parts, { strokeDashoffset: 0, duration: 0.6, stagger: 0.2, ease: 'power2.inOut' }, 0.1);
      }
      if (hasGsap) ScrollTrigger.refresh();
    };
    const compose = () => 'Привет, Лёха! Меня зовут ' + form.elements.name.value.trim() +
      '. Хочу записаться на сеанс.\nТелефон: ' + form.elements.phone.value.trim();
    const fallback = async (lead) => {
      const ok = await copyText(compose());
      status.textContent = lead + (ok ? ' Текст заявки скопирован — ' : ' ');
      const a = document.createElement('a');
      a.href = DIRECT; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = ok ? 'вставь его в Direct' : 'напиши в Direct';
      status.appendChild(a);
      status.appendChild(document.createTextNode('.'));
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';
      if (!check()) return;
      const endpoint = form.dataset.endpoint;
      if (!endpoint) { await fallback('Форма пока не подключена к обработчику.'); return; }
      const btn = $('.bform__submit', form);
      btn.disabled = true;
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        showDone();
      } catch (err) {
        await fallback('Не получилось отправить заявку.');
      } finally { btn.disabled = false; }
    });
  });

  /* ---------- CTA посреди страницы: плашка выезжает при появлении ---------- */
  safe('cta', () => {
    if (!hasGsap || reduce) return;
    $$('.cta__box').forEach((box) => {
      gsap.fromTo(box, { clipPath: 'inset(0% 50% 0% 50% round 30px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 30px)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath',
        scrollTrigger: { trigger: box, start: 'top 85%', once: true }
      });
      gsap.from($$('.cta__t, .cta__note, .cta__btns', box), {
        y: 30, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'expo.out', delay: 0.45,
        scrollTrigger: { trigger: box, start: 'top 85%', once: true }
      });
    });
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
        gsap.to(l, { y: -k * 50, rotation: k * (dx > 0 ? -6 : 6), color: k > 0.6 ? '#FF3B21' : '#F2E8DC', duration: 0.6, ease: 'power3.out' });
      });
    });
    ftr.addEventListener('mouseleave', () => gsap.to(letters, { y: 0, rotation: 0, color: '#F2E8DC', duration: 0.9, ease: 'elastic.out(1, .5)' }));
  });

  /* ---------- Курсор ---------- */
  safe('cursor', () => {
    if (!fine || !hasGsap || reduce || !cursorEl) return;
    root.classList.add('has-cursor');
    const dot = $('.cursor__dot', cursorEl);
    const ring = $('.cursor__ring', cursorEl);
    const label = $('.cursor__label', cursorEl);
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.4, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.4, ease: 'power3' });
    window.addEventListener('mousemove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); cursorEl.classList.remove('is-hidden'); });
    document.addEventListener('mouseleave', () => { cursorEl.classList.add('is-hidden'); });
    document.addEventListener('mouseover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, label, summary');
      const inDialog = !!e.target.closest('dialog');
      cursorEl.classList.toggle('is-label', !!lab && !inDialog);
      cursorEl.classList.toggle('is-link', !(lab && !inDialog) && !!link);
      label.textContent = lab && !inDialog ? lab.dataset.cursor : '';
    });
  });

  /* ---------- Кнопка «наверх»: появляется после первого экрана, кольцо = прогресс страницы ---------- */
  safe('totop', () => {
    const btn = $('.totop');
    if (!btn) return;
    const ring = $('.totop__ring circle', btn);
    const upd = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      btn.classList.toggle('is-on', y > window.innerHeight * 0.8);
      if (ring) ring.style.strokeDashoffset = String(1 - (max > 0 ? Math.min(1, y / max) : 0));
    };
    window.addEventListener('scroll', upd, { passive: true });
    upd();
    btn.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0, { duration: 1.6 });
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Мобильная кнопка Instagram: после первого экрана, кроме блока записи ---------- */
  safe('mcta', () => {
    const btn = $('.igfab');
    if (!btn || !('IntersectionObserver' in window)) return;
    let heroIn = true, bookIn = false;
    const upd = () => btn.classList.toggle('is-on', !heroIn && !bookIn);
    new IntersectionObserver(([en]) => { heroIn = en.isIntersecting; upd(); }).observe($('.hero'));
    new IntersectionObserver(([en]) => { bookIn = en.isIntersecting; upd(); }, { threshold: 0.1 }).observe($('#book'));
  });

  /* ---------- Пересчёт после загрузки шрифтов и картинок ---------- */
  if (hasGsap) {
    // Пины считаются первыми, остальные триггеры — в порядке появления на странице,
    // иначе всё, что ниже закреплённой ленты, срабатывает раньше на её длину
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh());
    let w = window.innerWidth;
    window.addEventListener('resize', () => {
      if ((w > 900) !== (window.innerWidth > 900)) window.location.reload();
      w = window.innerWidth;
    });
  }
}
