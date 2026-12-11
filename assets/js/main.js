/* ============================================================
   Алексей & Наталья — 26.12.2026
   ============================================================ */
(function () {
  'use strict';

  var cfg = window.WEDDING || {};
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var body = document.body;
  var cover = $('#cover');
  var audio = $('#audio');
  var soundBtn = $('#soundBtn');
  var toastEl = $('#toast');
  var toastTimer = null;

  /* ---------- вспомогательное ---------- */

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(function () { toastEl.classList.add('is-visible'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      setTimeout(function () { toastEl.hidden = true; }, 380);
    }, 3400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  function plural(n, forms) {
    var abs = Math.abs(n) % 100;
    var last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  /* ---------- музыка ---------- */

  var audioFade = null;
  var userPaused = false;

  function setSoundUi(playing) {
    if (!soundBtn) return;
    soundBtn.classList.toggle('is-playing', playing);
    soundBtn.setAttribute('aria-pressed', String(playing));
    soundBtn.setAttribute('aria-label', playing ? 'Выключить музыку' : 'Включить музыку');
  }

  function fadeTo(target, ms) {
    if (!audio) return;
    clearInterval(audioFade);
    var start = audio.volume;
    var steps = Math.max(1, Math.round(ms / 60));
    var i = 0;
    audioFade = setInterval(function () {
      i += 1;
      var v = start + (target - start) * (i / steps);
      try { audio.volume = Math.max(0, Math.min(1, v)); } catch (e) {}
      if (i >= steps) { clearInterval(audioFade); }
    }, 60);
  }

  function playMusic() {
    if (!audio) return;
    userPaused = false;
    audio.volume = 0;
    var promise = audio.play();
    if (promise && typeof promise.then === 'function') {
      promise.then(function () {
        setSoundUi(true);
        fadeTo(0.55, 1800);
      }).catch(function () {
        setSoundUi(false);
      });
    }
  }

  if (soundBtn && audio) {
    soundBtn.addEventListener('click', function () {
      if (audio.paused) {
        playMusic();
      } else {
        userPaused = true;
        fadeTo(0, 400);
        setTimeout(function () { audio.pause(); }, 420);
        setSoundUi(false);
      }
    });
    audio.addEventListener('playing', function () {
      if (!userPaused) setSoundUi(true);
    });
    audio.addEventListener('pause', function () {
      if (!audio.ended) setSoundUi(false);
    });
  }

  /* ---------- открытие конверта ---------- */

  var opened = false;
  var leaving = false;
  var openingVideo = document.getElementById('openingVideo');

  function finishCover() {
    if (leaving) return;
    leaving = true;
    cover.classList.add('is-leaving');
    body.classList.add('is-opened');
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('scroll'));
    setTimeout(function () {
      cover.classList.add('is-gone');
      cover.setAttribute('aria-hidden', 'true');
      if ('inert' in cover) cover.inert = true;
      if (openingVideo) { try { openingVideo.pause(); } catch (e) {} }
    }, 900);
  }

  function openInvitation() {
    if (opened) return;
    opened = true;

    cover.classList.add('is-opening');
    body.classList.remove('is-locked');

    playMusic();

    if (!openingVideo) {
      setTimeout(finishCover, 600);
      return;
    }

    openingVideo.muted = true;
    try { openingVideo.currentTime = 0; } catch (e) {}
    var playing = openingVideo.play();
    if (playing && playing.catch) {
      playing.catch(function () { setTimeout(finishCover, 500); });
    }
    openingVideo.addEventListener('ended', finishCover, { once: true });
    openingVideo.addEventListener('pause', function () {
      if (openingVideo.duration && openingVideo.currentTime >= openingVideo.duration - 0.2) finishCover();
    });
    openingVideo.addEventListener('timeupdate', function () {
      if (openingVideo.duration && openingVideo.currentTime >= openingVideo.duration - 0.12) finishCover();
    });
    openingVideo.addEventListener('webkitendfullscreen', finishCover);
    openingVideo.addEventListener('error', function () { setTimeout(finishCover, 500); }, { once: true });
    setTimeout(function () { if (!leaving) finishCover(); }, 6500);
  }

  if (cover) {
    cover.addEventListener('click', function (e) {
      if (!(e.target.closest('#openInvite') || e.target === cover || e.target.closest('.cover__inner'))) return;
      if (opened) {
        if (!leaving && openingVideo && (openingVideo.ended || openingVideo.currentTime >= openingVideo.duration - 0.2)) finishCover();
        return;
      }
      openInvitation();
    });
    cover.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openInvitation();
      }
    });
  }

  if ('scrollRestoration' in history) {
    try { history.scrollRestoration = 'manual'; } catch (e) {}
  }
  if (body.classList.contains('is-locked')) window.scrollTo(0, 0);

  /* ---------- обратный отсчёт ---------- */

  var target = new Date(cfg.date || '2026-12-26T13:00:00+03:00');
  if (isNaN(target.getTime())) target = new Date('2026-12-26T10:00:00Z');

  var units = {
    days: ['день', 'дня', 'дней'],
    hours: ['час', 'часа', 'часов'],
    minutes: ['минута', 'минуты', 'минут'],
    seconds: ['секунда', 'секунды', 'секунд']
  };

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function tick() {
    var diff = target.getTime() - Date.now();
    var done = diff <= 0;
    if (done) diff = 0;
    var sec = Math.floor(diff / 1000);
    var values = {
      days: Math.floor(sec / 86400),
      hours: Math.floor((sec % 86400) / 3600),
      minutes: Math.floor((sec % 3600) / 60),
      seconds: sec % 60
    };
    Object.keys(values).forEach(function (key) {
      var numEl = $('[data-unit="' + key + '"]');
      var labelEl = $('[data-label="' + key + '"]');
      if (numEl) numEl.textContent = key === 'days' ? String(values[key]) : pad(values[key]);
      if (labelEl) labelEl.textContent = plural(values[key], units[key]);
    });
    if (done && !tick.finished) {
      tick.finished = true;
      var eyebrow = $('#countdown .eyebrow');
      if (eyebrow) eyebrow.textContent = 'Этот день наступил';
      clearInterval(tick.timer);
    }
  }
  tick();
  tick.timer = setInterval(tick, 1000);

  /* ---------- календарь ---------- */

  function buildCalendar() {
    var box = $('#calendar');
    if (!box) return;
    var year = 2026;
    var month = 11; // декабрь
    var marked = 26;
    var dow = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
    var monthNames = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
      'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

    var head = document.createElement('p');
    head.className = 'calendar__head';
    head.textContent = monthNames[month] + ' ' + year;

    var grid = document.createElement('div');
    grid.className = 'calendar__grid';
    grid.setAttribute('role', 'grid');

    dow.forEach(function (d) {
      var cell = document.createElement('span');
      cell.className = 'calendar__dow';
      cell.textContent = d;
      grid.appendChild(cell);
    });

    var first = new Date(year, month, 1);
    var offset = (first.getDay() + 6) % 7;
    var i;
    for (i = 0; i < offset; i += 1) {
      var empty = document.createElement('span');
      empty.className = 'calendar__day calendar__day--empty';
      grid.appendChild(empty);
    }

    var daysInMonth = new Date(year, month + 1, 0).getDate();
    for (i = 1; i <= daysInMonth; i += 1) {
      var day = document.createElement('span');
      day.className = 'calendar__day' + (i === marked ? ' calendar__day--marked' : '');
      day.textContent = i;
      day.setAttribute('role', 'gridcell');
      if (i === marked) day.setAttribute('aria-label', '26 декабря — день свадьбы');
      grid.appendChild(day);
    }

    box.appendChild(head);
    box.appendChild(grid);
  }
  buildCalendar();

  /* ---------- появление при скролле ---------- */

  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (el.dataset.delay || Math.min(i % 4, 3) * 0.06) + 's';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- параллакс ---------- */

  var bandImg = $('.band__media img');
  var heart = $('#scrollHeart');
  var progStage = $('#progStage');
  var progPath = $('#progPath');
  var progRunner = $('#progRunner');
  var parallaxTicking = false;

  function buildProgPath() {
    if (!progPath) return;
    var d = 'M 50 40';
    for (var y = 48; y <= 960; y += 8) {
      var t = (y - 40) / 920;
      var x = 50 + 7 * Math.sin(3 * Math.PI * t);
      d += ' L ' + x.toFixed(2) + ' ' + y;
    }
    progPath.setAttribute('d', d);
  }

  function updateProgram() {
    if (!progStage || !progPath || !progRunner) return;
    var rect = progStage.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    var p = (vh * 0.8 - rect.top) / (rect.height + vh * 0.6);
    p = Math.max(0, Math.min(1, p));
    var len = progPath.getTotalLength();
    if (!len) return;
    var pt = progPath.getPointAtLength(len * p);
    progRunner.style.left = pt.x + '%';
    progRunner.style.top = (pt.y / 10) + '%';
  }

  buildProgPath();

  function updateHeart() {
    if (!heart) return;
    var doc = document.documentElement;
    var max = Math.max(0, doc.scrollHeight - window.innerHeight);
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    heart.style.setProperty('--p', p.toFixed(4));
  }

  function parallax() {
    if (!bandImg) return;
    var rect = bandImg.parentElement.getBoundingClientRect();
    if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
    var progress = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
    var shift = Math.max(-46, Math.min(46, progress * -46));
    bandImg.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0) scale(1.04)';
  }

  function onScroll() {
    updateHeart();
    updateProgram();
    if (reduceMotion) return;
    if (parallaxTicking) return;
    parallaxTicking = true;
    requestAnimationFrame(function () {
      parallax();
      parallaxTicking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);

  /* ---------- карта ---------- */

  var mapToggle = $('#mapToggle');
  var mapBox = $('#mapBox');
  if (mapToggle && mapBox) {
    var mapLabel = mapToggle.querySelector('span');
    mapToggle.addEventListener('click', function () {
      var isOpen = mapBox.hidden;
      if (isOpen) {
        var frame = mapBox.querySelector('iframe');
        if (frame && !frame.src) frame.src = frame.dataset.src;
        mapBox.hidden = false;
      } else {
        mapBox.hidden = true;
      }
      mapToggle.setAttribute('aria-expanded', String(isOpen));
      if (mapLabel) mapLabel.textContent = isOpen ? 'Скрыть карту' : 'Показать карту';
      if (isOpen) {
        setTimeout(function () {
          mapBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        }, 80);
      }
      setTimeout(onScroll, 120);
    });
  }

  /* ---------- лайтбокс ---------- */

  var lb = $('#lightbox');
  var lbImage = $('#lbImage');
  var lbCaption = $('#lbCaption');
  var lbClose = $('#lbClose');
  var lbPrev = $('#lbPrev');
  var lbNext = $('#lbNext');
  var galleryItems = $$('[data-full]');
  var current = 0;
  var lastFocus = null;

  function renderLb(index) {
    current = (index + galleryItems.length) % galleryItems.length;
    var item = galleryItems[current];
    lbImage.src = item.dataset.full;
    lbImage.alt = $('img', item) ? $('img', item).alt : '';
    lbCaption.textContent = item.dataset.caption || '';
  }

  function openLb(index) {
    if (!lb) return;
    lastFocus = document.activeElement;
    renderLb(index);
    lb.hidden = false;
    body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLb() {
    if (!lb) return;
    lb.hidden = true;
    body.style.overflow = '';
    lbImage.src = '';
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  galleryItems.forEach(function (item, i) {
    item.addEventListener('click', function () { openLb(i); });
  });
  if (lb) {
    if (lbClose) lbClose.addEventListener('click', closeLb);
    if (lbPrev) lbPrev.addEventListener('click', function () { renderLb(current - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { renderLb(current + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLb();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') renderLb(current - 1);
      if (e.key === 'ArrowRight') renderLb(current + 1);
    });
    var touchX = null;
    lb.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) renderLb(current + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
  }

  /* ---------- поделиться ---------- */

  var shareBtn = $('#shareBtn');
  var shareModal = $('#shareModal');
  var shareText = $('#shareText');
  var shareLinkBox = $('#shareLinkBox');
  var shareLink = $('#shareLink');
  var shareActions = $('#shareActions');
  var shareNote = $('#shareNote');
  var shareCopy = $('#shareCopy');
  var shareWa = $('#shareWa');
  var shareTg = $('#shareTg');
  var shareMax = $('#shareMax');
  var shareNative = $('#shareNative');
  var shareFab = $('#shareFab');
  var shareClose = $('#shareClose');
  var shareUrl = '';
  var shareFocus = null;

  function openShare(url) {
    if (!shareModal) return;
    shareUrl = url || '';
    var local = !shareUrl;
    shareText.hidden = local;
    shareText.textContent = 'Скопируйте ссылку или отправьте её гостям.';
    shareLinkBox.hidden = local;
    shareActions.hidden = local;
    shareNote.hidden = !local;
    if (!local) {
      shareLink.value = shareUrl;
      var msg = 'Приглашаем вас на нашу свадьбу — 26 декабря 2026!';
      shareWa.href = 'https://wa.me/?text=' + encodeURIComponent(msg + ' ' + shareUrl);
      shareTg.href = 'https://t.me/share/url?url=' + encodeURIComponent(shareUrl) + '&text=' + encodeURIComponent(msg);
      if (shareMax) shareMax.href = 'https://max.ru/:share?text=' + encodeURIComponent(msg + ' ' + shareUrl);
      if (shareNative) shareNative.hidden = !navigator.share;
    }
    shareModal.hidden = false;
    body.style.overflow = 'hidden';
    shareFocus = document.activeElement;
    if (shareClose) shareClose.focus({ preventScroll: true });
  }

  function closeShare() {
    if (!shareModal || shareModal.hidden) return;
    shareModal.hidden = true;
    body.style.overflow = '';
    if (shareFocus) shareFocus.focus({ preventScroll: true });
  }

  function shareCurrentPage() {
    var url = window.location.href.split('#')[0].replace(/\/index\.html$/, '/');
    if (window.location.protocol === 'file:') {
      openShare('');
      return;
    }
    openShare(url);
  }
  if (shareBtn) shareBtn.addEventListener('click', shareCurrentPage);
  if (shareFab) shareFab.addEventListener('click', shareCurrentPage);

  if (shareNative) {
    shareNative.addEventListener('click', function () {
      if (!navigator.share) return;
      navigator.share({
        title: 'Алексей и Наталья — 26.12.2026',
        text: 'Приглашаем вас на нашу свадьбу!',
        url: shareUrl
      }).catch(function () {});
    });
  }

  if (shareModal) {
    shareModal.addEventListener('click', function (e) {
      if (e.target === shareModal) closeShare();
    });
    if (shareClose) shareClose.addEventListener('click', closeShare);
    document.addEventListener('keydown', function (e) {
      if (!shareModal.hidden && e.key === 'Escape') closeShare();
    });
    if (shareCopy) {
      shareCopy.addEventListener('click', function () {
        copyText(shareUrl).then(function () {
          toast('Ссылка скопирована');
        }).catch(function () {
          if (shareLink) { shareLink.focus(); shareLink.select(); }
          toast('Скопируйте ссылку вручную');
        });
      });
    }
  }

  /* ---------- плавный скролл ---------- */

  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var id = link.getAttribute('href');
      if (!id || id === '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- первичный запуск ---------- */

  onScroll();
})();
