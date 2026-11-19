/* Newshadow 介绍页交互，无依赖。
   没有脚本时，所有内容与图形都直接可见。 */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var wideQuery = window.matchMedia ? window.matchMedia('(min-width: 960px)') : null;
  function reducedMotion() { return !!(motionQuery && motionQuery.matches); }
  function isWide() { return !wideQuery || wideQuery.matches; }
  function toArray(list) { return Array.prototype.slice.call(list); }
  function onChange(query, fn) {
    if (!query) return;
    if (query.addEventListener) query.addEventListener('change', fn);
    else if (query.addListener) query.addListener(fn);
  }

  /* 视图对照台：仅本页内存中的示例，不读取设备数据。无脚本也能切换图示。 */
  var radios = toArray(document.querySelectorAll('.lab-radio'));
  var stamp = document.getElementById('lab-stamp');
  var count = document.getElementById('lab-count');
  if (radios.length === 2 && stamp && count) {
    var marks = { a: 0, b: 0 };
    function activeSample() { return radios[0].checked ? 'a' : 'b'; }
    function showMarks() {
      var key = activeSample();
      var n = marks[key];
      var sheet = document.querySelector('.sample-' + key);
      if (sheet) sheet.setAttribute('data-count', n);
      count.textContent = n;
      stamp.textContent = n === 3 ? '清空标记' : '加一枚标记';
    }
    radios.forEach(function (radio) { radio.addEventListener('change', showMarks); });
    stamp.addEventListener('click', function () {
      var key = activeSample();
      marks[key] = (marks[key] + 1) % 4;
      showMarks();
    });
    document.querySelector('.stamp-area').hidden = false;
    document.querySelector('.stamp-hint').hidden = false;
    showMarks();
  }

  /* ---------- 顶栏与目录 ---------- */
  var topbar = document.querySelector('.topbar');
  var toc = document.getElementById('toc');
  var tocBtn = document.querySelector('.toc-btn');

  function tocOpen() { return !!tocBtn && tocBtn.getAttribute('aria-expanded') === 'true'; }
  function setToc(open, returnFocus) {
    if (!toc || !tocBtn) return;
    toc.classList.toggle('is-open', open);
    tocBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && returnFocus) tocBtn.focus();
  }
  if (toc && tocBtn) {
    tocBtn.addEventListener('click', function () { setToc(!tocOpen()); });
    toc.addEventListener('click', function (e) { if (e.target.closest('a')) setToc(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && tocOpen()) setToc(false, true);
    });
    document.addEventListener('click', function (e) {
      if (tocOpen() && !e.target.closest('.topbar')) setToc(false);
    });
    document.addEventListener('focusin', function (e) {
      if (tocOpen() && !e.target.closest('.topbar')) setToc(false);
    });
  }

  /* 当前章节高亮 */
  var tocLinks = toc ? toArray(toc.querySelectorAll('a[href^="#"]')) : [];
  if ('IntersectionObserver' in window && tocLinks.length) {
    var watched = tocLinks.map(function (a) { return document.getElementById(a.hash.slice(1)); }).filter(Boolean);
    var hero = document.getElementById('top');
    if (hero) watched.push(hero);
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        tocLinks.forEach(function (a) {
          if (a.hash === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    watched.forEach(function (el) { sectionObserver.observe(el); });
  }

  /* ---------- 图形描线与段落显现 ---------- */
  var reveals = toArray(document.querySelectorAll('.reveal'));
  var figs = toArray(document.querySelectorAll('.fig'));

  function playFig(fig) {
    fig.classList.add('is-in');
    window.setTimeout(function () { fig.classList.add('is-done'); }, reducedMotion() ? 0 : 3400);
  }
  function showEverything() {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    figs.forEach(function (f) { f.classList.add('is-in', 'is-done'); });
  }

  if (reducedMotion() || !('IntersectionObserver' in window)) {
    showEverything();
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        revealObserver.unobserve(el);
        if (el.classList.contains('fig')) {
          // 先让未描线的状态绘出一帧，过渡才会发生
          window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () { playFig(el); });
          });
        } else {
          el.classList.add('is-in');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });
    reveals.concat(figs).forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- 三层：滚动到哪一段，图中就点亮哪条轨道 ---------- */
  var storySvg = document.querySelector('.fig-story .fig-svg');
  var steps = toArray(document.querySelectorAll('.step[data-step]'));

  function setLayer(layer) {
    if (storySvg) storySvg.setAttribute('data-active', layer);
    steps.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-step') === layer); });
  }

  if (steps.length && 'IntersectionObserver' in window) {
    var stepObserver = new IntersectionObserver(function (entries) {
      if (!isWide()) return;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setLayer(entry.target.getAttribute('data-step'));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { stepObserver.observe(s); });
  }
  onChange(wideQuery, function () {
    if (!isWide()) { setLayer('all'); return; }
    // 回到宽屏时重新观察，让图立即与视口中央的那一段同步
    if (stepObserver) steps.forEach(function (s) { stepObserver.unobserve(s); stepObserver.observe(s); });
  });

  // 指针用户可以直接点图里的轨道，跳到对应说明
  if (storySvg) {
    storySvg.addEventListener('click', function (e) {
      var track = e.target.closest('.trk');
      if (!track) return;
      var layer = track.getAttribute('data-layer');
      var step = document.getElementById('step-' + layer);
      if (isWide()) setLayer(layer);
      if (step) step.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: isWide() ? 'center' : 'start' });
    });
  }

  /* ---------- 层间视差 ---------- */
  var depthEls = toArray(document.querySelectorAll('[data-depth]'));
  var ticking = false;

  function resetDepth() { depthEls.forEach(function (el) { el.style.transform = ''; }); }
  function update() {
    ticking = false;
    var vh = window.innerHeight;

    if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 4);

    if (reducedMotion()) { resetDepth(); return; }
    depthEls.forEach(function (el) {
      // 以没有位移的父元素为参照，避免位移影响测量
      var host = el.parentElement;
      if (!host) return;
      var r = host.getBoundingClientRect();
      if (r.bottom < -240 || r.top > vh + 240) return;
      var depth = parseFloat(el.getAttribute('data-depth')) || 0;
      var y = Math.max(-24, Math.min(24, ((r.top + r.height / 2) - vh / 2) * depth));
      el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  requestUpdate();

  onChange(motionQuery, function () {
    if (reducedMotion()) { showEverything(); resetDepth(); }
    else requestUpdate();
  });

  /* ---------- 公开接口查找 ---------- */
  var apiSearch = document.getElementById('api-search');
  var apiEntries = toArray(document.querySelectorAll('[data-api-entry]'));
  var apiGroups = toArray(document.querySelectorAll('[data-api-group]'));
  var apiFilters = document.querySelector('.api-filters');
  var filterButtons = apiFilters ? toArray(apiFilters.querySelectorAll('[data-api-filter]')) : [];
  var scope = 'all';
  var apiCount = document.getElementById('api-count');
  var apiClear = document.querySelector('.api-clear');
  var apiEmpty = document.querySelector('.api-empty');
  function filterApi() {
    var query = apiSearch.value.trim().toLowerCase();
    var matches = 0;
    apiEntries.forEach(function (entry) {
      var category = entry.closest('[data-api-group]').getAttribute('data-api-group');
      var match = (scope === 'all' || scope === category) && (!query || entry.textContent.toLowerCase().indexOf(query) !== -1);
      entry.hidden = !match;
      if (match) matches++;
    });
    apiGroups.forEach(function (group) {
      group.hidden = !toArray(group.querySelectorAll('[data-api-entry]')).some(function (entry) { return !entry.hidden; });
    });
    if (apiCount) apiCount.textContent = query || scope !== 'all' ? matches + ' 个匹配接口' : apiEntries.length + ' 个接口入口 · 展开查看签名与调用条件';
    if (apiClear) apiClear.hidden = !query;
    if (apiEmpty) apiEmpty.hidden = matches !== 0;
  }
  if (apiSearch) {
    apiSearch.addEventListener('input', filterApi);
    if (apiClear) apiClear.addEventListener('click', function () { apiSearch.value = ''; filterApi(); apiSearch.focus(); });
    filterButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        scope = button.getAttribute('data-api-filter');
        filterButtons.forEach(function (b) { b.setAttribute('aria-pressed', b === button ? 'true' : 'false'); });
        filterApi();
      });
    });
    if (filterButtons.length) apiFilters.hidden = false;
    filterApi();
  }

  /* ---------- 复制接入示例 ---------- */
  var copyButton = document.querySelector('[data-copy-code]');
  var copyFeedback = document.getElementById('copy-feedback');
  if (copyButton) copyButton.addEventListener('click', function () {
    var code = document.getElementById(copyButton.getAttribute('data-copy-code'));
    if (!code || !navigator.clipboard || !navigator.clipboard.writeText) {
      if (copyFeedback) copyFeedback.textContent = '当前浏览器无法直接复制，请手动选择示例代码。';
      return;
    }
    navigator.clipboard.writeText(code.textContent).then(function () {
      copyButton.textContent = '已复制';
      if (copyFeedback) copyFeedback.textContent = '接入示例已复制到剪贴板。';
    }).catch(function () {
      if (copyFeedback) copyFeedback.textContent = '复制未完成，请手动选择示例代码。';
    });
  });

  /* ---------- 年份 ---------- */
  toArray(document.querySelectorAll('[data-year]')).forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
