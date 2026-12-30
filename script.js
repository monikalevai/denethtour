/* ------------------------------------------------------------------
   SETTINGS
   Deneth's WhatsApp number: country code first, digits only.
   Every WhatsApp button uses this line. If the number ever changes,
   also update the footer and "telephone" in index.html.
------------------------------------------------------------------- */
const WHATSAPP_NUMBER = '94710811309';
const CAROUSEL_SECONDS = 3.5;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* WhatsApp links */
$$('[data-wa]').forEach(a => {
  a.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(a.dataset.wa)}`;
  a.target = '_blank';
  a.rel = 'noopener';
});

/* Header and mobile menu */
{
  const head = $('.site-header'), btn = $('.menu-btn'), float = $('.wa-float');
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    head.classList.toggle('solid', y > 60);
    if (Math.abs(y - last) > 6) {
      head.classList.toggle('away', y > last && y > innerHeight * .6);
      last = y;
    }
    const cta = $('.cta').getBoundingClientRect();
    float.classList.toggle('show', y > innerHeight * .8 && cta.top > innerHeight * .7);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  head.addEventListener('focusin', () => head.classList.remove('away'));

  const setMenu = open => {
    head.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    $('main').inert = $('.foot').inert = open;
  };
  btn.addEventListener('click', () => setMenu(!head.classList.contains('open')));
  $('#nav').addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && head.classList.contains('open')) { setMenu(false); btn.focus(); }
  });
  matchMedia('(min-width: 1041px)').addEventListener('change', () => setMenu(false));

  /* underline the section in view */
  const links = $$('.nav a[href^="#"]');
  const map = { home: 'home', tours: 'tours', 'seven-days': 'tours', custom: 'tours', transfers: 'transfers', vehicles: 'vehicles', about: 'about', contact: 'contact' };
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => {
      const on = a.hash === '#' + map[e.target.id];
      a.classList.toggle('here', on);
      on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    });
  }), { rootMargin: '-45% 0px -54%' });
  Object.keys(map).forEach(id => spy.observe(document.getElementById(id)));
}

/* Photo reveal */
{
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8%' });
  $$('.rv').forEach(el => io.observe(el));
}

/* Why choose us: benefits that come into view together open in a wave */
{
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--d', i * .38 + 's');
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -14%', threshold: .25 });
  $$('.why li').forEach(li => io.observe(li));
}

/* Vehicles drive in when their row comes into view */
{
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12%', threshold: .35 });
  $$('.fleet article').forEach(a => io.observe(a));
}

/* Seven days: photo and route follow the day being read */
{
  const days = $$('.day'), photos = $$('.stage figure'), segs = $$('.seg'), pins = $$('.pin');
  const stops = [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7, 0]]; /* pins lit per day */
  const show = n => {
    /* halfway through the tour, start loading the photos that come after it */
    if (n > 1) $$('.custom img, .transfers-photo img').forEach(i => i.loading = 'eager');
    days.forEach((d, i) => d.classList.toggle('on', i === n));
    photos.forEach((p, i) => p.classList.toggle('on', i === n));
    segs.forEach((s, i) => { s.classList.toggle('done', i < n); s.classList.toggle('now', i === n); });
    pins.forEach((p, i) => p.classList.toggle('now', stops[n].includes(i)));
  };
  show(0);
  let io;
  const wide = matchMedia('(min-width: 900px)');
  const watch = () => {
    io?.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && show(+e.target.dataset.day)),
      { rootMargin: wide.matches ? '-50% 0px -49%' : '-64% 0px -35%' });
    days.forEach(d => io.observe(d));
  };
  wide.addEventListener('change', watch);
  watch();
  /* load all stage photos once the section is near, so changes are instant */
  const near = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { $$('.stage img').forEach(i => i.loading = 'eager'); near.disconnect(); }
  }, { rootMargin: '600px' });
  near.observe($('.tour'));
}

/* Meet Deneth: 3D carousel */
{
  const box = $('.carousel'), track = $('.track', box), slides = $$('.slide', box), dots = $('.dots', box), pause = $('.pause', box);
  const n = slides.length;
  let at = 0, drag = 0, timer, hover = false, stopped = calm.matches, seen = false;

  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show photo ${i + 1} of ${n}`);
    b.onclick = () => go(i);
    dots.append(b);
  });

  /* d is the distance from the centre: 0 active, 1 next, -1 previous */
  const place = () => slides.forEach((s, i) => {
    let d = (((i - at + drag) % n) + n) % n;
    if (d > n / 2) d -= n;
    const a = Math.abs(d), k = Math.min(a, 1), far = Math.max(a - 1, 0), dir = Math.sign(d);
    const x = dir * (k * 70 + far * 40);
    s.style.transform = `translateX(${x}%) scale(${1 - k * .28 - Math.min(far, 1.5) * .16}) rotateY(${-dir * k * 24}deg)`;
    s.style.zIndex = Math.round(100 - a * 10);
    s.style.opacity = Math.max(0, Math.min(1, 2 - a)); /* only the two neighbours show */
    s.style.filter = `brightness(${1 - k * .42 - Math.min(far, 1) * .2})`;
  });
  const go = i => {
    at = ((i % n) + n) % n;
    drag = 0;
    place();
    slides.forEach((s, j) => s.setAttribute('aria-hidden', j !== at));
    [...dots.children].forEach((b, j) => j === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    run();
  };
  const run = () => {
    clearTimeout(timer);
    if (!stopped && !hover && seen && !document.hidden && !box.matches(':focus-within'))
      timer = setTimeout(() => go(at + 1), CAROUSEL_SECONDS * 1000);
  };
  const setPause = v => {
    stopped = v;
    pause.classList.toggle('paused', v);
    pause.setAttribute('aria-label', v ? 'Play slideshow' : 'Pause slideshow');
    run();
  };

  $('.prev', box).onclick = () => go(at - 1);
  $('.next', box).onclick = () => go(at + 1);
  pause.onclick = () => setPause(!stopped);
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
  });
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = true; run(); } });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hover = false; run(); } });
  box.addEventListener('focusin', run);
  box.addEventListener('focusout', () => setTimeout(run));
  document.addEventListener('visibilitychange', run);

  /* swipe and drag */
  let x0 = null, moved = 0;
  track.addEventListener('pointerdown', e => {
    if (e.button) return;
    x0 = e.clientX; moved = 0;
    clearTimeout(timer);
    track.setPointerCapture(e.pointerId);
    track.classList.add('drag');
  });
  track.addEventListener('pointermove', e => {
    if (x0 === null) return;
    moved = e.clientX - x0;
    drag = Math.max(-1, Math.min(1, moved / (slides[0].offsetWidth * .8)));
    place();
  });
  const drop = e => {
    if (x0 === null) return;
    x0 = null;
    track.classList.remove('drag');
    if (e.type === 'pointercancel') return go(at);
    if (Math.abs(moved) > 40) return go(at - Math.sign(moved));
    if (Math.abs(moved) < 6) { /* a tap on a side photo brings it forward */
      const r = track.getBoundingClientRect(), off = e.clientX - (r.left + r.width / 2), half = slides[0].offsetWidth / 2;
      if (Math.abs(off) > half) return go(at + Math.sign(off));
    }
    go(at);
  };
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);

  new IntersectionObserver(es => { seen = es[0].isIntersecting; run(); }, { threshold: .3 }).observe(track);
  setPause(stopped);
  go(0);
}
