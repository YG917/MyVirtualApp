/* All documentation stays in the HTML for direct links, screen readers and no-script use. */
function highlightExample(node) {
  const source = node.textContent;
  const pattern = /\/\/[^\n]*|"(?:\\.|[^"\\])*"|\b(?:class|final|import|package|void|protected|public|static|extends|int|boolean|return|if|super|try|finally|new|byte)\b|@\w+|\b[A-Z]\w*|\b\d+\b|\b\w+(?=\()/g;
  const fragment = document.createDocumentFragment();
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const token = match[0];
    const span = document.createElement('span');
    span.className = 't-' + (token.startsWith('//') ? 'comment'
      : /^["\d]/.test(token) ? 'value'
      : /^[A-Z]/.test(token) ? 'type'
      : source[match.index + token.length] === '(' ? 'method' : 'word');
    span.textContent = token;
    fragment.append(source.slice(last, match.index), span);
    last = match.index + token.length;
  }
  fragment.append(source.slice(last));
  node.replaceChildren(fragment);
}

(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const id = name => document.getElementById(name);
  const html = document.documentElement;
  const isDocs = Boolean(one('.directory'));
  const clean = text => text.toLowerCase().replace(/\s+/g, ' ').trim();
  const tokens = text => clean(text).split(' ').filter(Boolean);
  const includes = (text, words) => words.every(word => text.includes(word));
  const menu = one('.menu-toggle');
  const nav = id('nav');
  const navLinks = all('a[href^="#"]', nav);
  const sections = navLinks.map(link => id(link.hash.slice(1)));
  const bar = one('.topbar');

  function showMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!bar.contains(event.target)) showMenu(false);
  });

  let frame;
  function syncNav() {
    frame = null;
    let current = 0;
    const edge = bar.offsetHeight + Math.min(innerHeight * .25, 180);
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= edge) current = index;
    });
    if (scrollY > 0 && scrollY + innerHeight >= html.scrollHeight - 4) current = sections.length - 1;
    navLinks.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleNav() {
    if (!frame) frame = requestAnimationFrame(syncNav);
  }
  window.addEventListener('scroll', scheduleNav, { passive: true });
  window.addEventListener('resize', scheduleNav);
  window.addEventListener('resize', () => { if (innerWidth > 740) showMenu(false); });

  let hideNotice;
  function notice(text) {
    const box = id('notice');
    clearTimeout(hideNotice);
    box.textContent = text;
    box.classList.add('visible');
    hideNotice = setTimeout(() => box.classList.remove('visible'), 2200);
  }

  async function copy(text, fallback) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (!fallback) { notice('链接已定位到地址栏'); return; }
      const range = document.createRange();
      range.selectNodeContents(fallback);
      const selected = getSelection();
      selected.removeAllRanges();
      selected.addRange(range);
      let success = false;
      try { success = document.execCommand('copy'); } catch { /* Selection remains available. */ }
      if (!success) { notice('代码已选中'); return; }
      selected.removeAllRanges();
    }
    notice(fallback ? '已复制代码' : '已复制文档链接');
  }

  all('code.java').forEach(highlightExample);
  all('[data-copy]').forEach(button => {
    button.addEventListener('click', () => {
      const code = id(button.dataset.copy);
      copy(code.textContent, code);
    });
    button.classList.remove('js-only');
  });

  function setupDocs() {
    const tabs = all('[role="tab"]');
    const panels = all('.recipe');
    function selectStep(index) {
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === index ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === index));
        panels[i].hidden = i !== index;
      });
      scheduleNav();
    }
    const orientation = matchMedia('(max-width: 860px)');
    function syncAxis() {
      one('.steps').setAttribute('aria-orientation', orientation.matches ? 'horizontal' : 'vertical');
    }
    syncAxis();
    orientation.addEventListener('change', syncAxis);
    tabs.forEach((tab, i) => {
      const panel = panels[i];
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tab.addEventListener('click', () => {
        selectStep(i);
        history.replaceState(null, '', '#' + panel.id);
      });
      tab.addEventListener('keydown', event => {
        const next = orientation.matches ? 'ArrowRight' : 'ArrowDown';
        const prev = orientation.matches ? 'ArrowLeft' : 'ArrowUp';
        const idx = { [next]: (i + 1) % tabs.length, [prev]: (i + tabs.length - 1) % tabs.length,
          Home: 0, End: tabs.length - 1 }[event.key];
        if (idx === undefined) return;
        event.preventDefault();
        tabs[idx].focus();
        tabs[idx].click();
      });
    });
    selectStep(0);

    const buildCode = id('build-code');
    const windows = buildCode.textContent;
    const platforms = all('.platform button');
    platforms.forEach((button, index) => button.addEventListener('click', () => {
      buildCode.textContent = index === 0 ? windows : windows.replace('gradlew.bat', 'gradlew');
      platforms.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    }));

    const groups = all('.api-group');
    const filterButtons = all('[data-filter]');
    const methods = all('.api-item');
    const input = id('api-search');
    const indexText = new Map(methods.map(method =>
      [method, clean(method.closest('.api-group').dataset.group + ' ' + method.textContent)]
    ));
    let filter = '';
    function updateDirectory() {
      const words = tokens(input.value);
      let total = 0;
      let shown = 0;
      groups.forEach((group, index) => {
        let count = 0;
        for (const item of all('.api-item', group)) {
          item.hidden = !includes(indexText.get(item), words);
          if (!item.hidden) count++;
        }
        group.hidden = !count || Boolean(filter && filter !== group.dataset.group);
        one('span', filterButtons[index + 1]).textContent = count;
        total += count;
        if (!group.hidden) shown += count;
      });
      one('span', filterButtons[0]).textContent = total;
      for (const button of filterButtons) {
        button.setAttribute('aria-pressed', String(filter === button.dataset.filter));
      }
      one('.no-results').hidden = shown > 0;
      id('api-count').textContent = '显示 ' + shown + ' / ' + methods.length + ' 项';
      scheduleNav();
    }
    function clearFilters() {
      filter = '';
      input.value = '';
      updateDirectory();
    }
    input.addEventListener('input', updateDirectory);
    one('.no-results button').addEventListener('click', () => {
      clearFilters();
      input.focus();
    });
    filterButtons.forEach(button => button.addEventListener('click', () => {
      filter = button.dataset.filter;
      updateDirectory();
      if (id('api-directory').getBoundingClientRect().top < 0) id('api-directory').scrollIntoView();
    }));
    for (const link of all('.permalink')) {
      link.lastChild.textContent = '复制链接';
      link.addEventListener('click', event => {
        event.preventDefault();
        history.replaceState(null, '', link.hash);
        copy(link.href);
      });
    }
    updateDirectory();

    // Resolve old links as well as direct links into hidden steps and filtered results.
    function reveal(hash, scroll) {
      const target = id(hash.slice(1));
      if (!target) return;
      const step = target.closest('.recipe');
      const details = target.closest('details');
      if (step) selectStep(panels.indexOf(step));
      if (details) {
        if (details.hidden || details.closest('.api-group')?.hidden) clearFilters();
        details.open = true;
      }
      if (scroll) (step ? id('api') : details || target).scrollIntoView();
      scheduleNav();
    }
    window.addEventListener('hashchange', () => reveal(location.hash, true));
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey) {
        reveal(link.hash, link.hash === location.hash);
      }
    });
    return reveal;
  }

  const dialog = id('search-dialog');
  const search = id('global-search');
  const results = id('results');
  let reveal;
  function indexDocs(doc) {
    return all('.recipe, .api-item', doc).map(element => {
      const method = element.matches('.api-item');
      const title = one(method ? 'summary code' : 'h2', element).textContent.trim();
      const section = method ? one('summary span', element).textContent : '接入指南';
      return { anchor: element.id, title, section, text: clean(element.textContent + ' ' + section) };
    });
  }
  let entries = isDocs ? indexDocs(document) : null;

  function renderResults() {
    const words = tokens(search.value);
    if (!entries) return;
    const hits = entries.filter(entry => includes(entry.text, words));
    function score(entry) {
      const title = clean(entry.title);
      return words.reduce((n, word) => n + (title.startsWith(word) ? 3 : title.includes(word) ? 2 : 0), 0);
    }
    hits.sort((a, b) => score(b) - score(a));
    id('search-status').textContent = hits.length ? (words.length ? '找到 ' + hits.length + ' 项' : '浏览文档') : '没有匹配的文档';
    const fragment = document.createDocumentFragment();
    for (const entry of hits) {
      const link = document.createElement('a');
      link.href = (isDocs ? '' : 'docs.html') + '#' + entry.anchor;
      const label = document.createElement('span');
      label.textContent = entry.title;
      const detail = document.createElement('small');
      detail.textContent = entry.section;
      link.append(label, detail);
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        dialog.close();
        if (isDocs) {
          event.preventDefault();
          if (location.hash !== link.hash) history.pushState(null, '', link.hash);
          reveal(link.hash, true);
          const target = id(entry.anchor);
          (one('summary', target) || target).focus({ preventScroll: true });
        }
      });
      fragment.append(link);
    }
    results.replaceChildren(fragment);
    results.scrollTop = 0;
  }
  async function openSearch() {
    showMenu(false);
    if (!isDocs && location.protocol === 'file:') {
      location.href = 'docs.html#search';
      return;
    }
    search.value = '';
    dialog.showModal();
    search.focus();
    if (!entries) {
      id('search-status').textContent = '正在读取文档…';
      try {
        // Only load the reference on the overview page when search is actually used.
        const response = await fetch('docs.html');
        if (!response.ok) throw new Error('Unavailable');
        const content = new DOMParser().parseFromString(await response.text(), 'text/html');
        entries = indexDocs(content);
        if (!entries.length) throw new Error('Empty index');
      } catch {
        entries = null;
        id('search-status').textContent = '暂时无法读取文档';
        const link = document.createElement('a');
        link.href = 'docs.html';
        link.textContent = '打开文档';
        results.replaceChildren(link);
        return;
      }
    }
    renderResults();
  }
  one('.search-trigger').addEventListener('click', openSearch);
  one('button', dialog).addEventListener('click', () => dialog.close());
  search.addEventListener('input', renderResults);
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    const links = all('a', results);
    if (event.key === 'Enter' && event.target === search) {
      event.preventDefault();
      links[0]?.click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const index = links.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? links.length - 1 : index - 1);
      (links[next] || search).focus();
    }
  });
  for (const modal of all('dialog')) {
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) modal.close();
    });
  }
  document.addEventListener('keydown', event => {
    if (event.isComposing || one('dialog[open]')) return;
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
    const editing = event.target.matches('input, textarea, select, [contenteditable]');
    if (!editing && (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'))) {
      event.preventDefault();
      openSearch();
    }
  });
  html.classList.add('enhanced');
  all('.js-only:not(#demo *)').forEach(node => node.classList.remove('js-only'));
  if (isDocs) {
    reveal = setupDocs();
    reveal(location.hash, Boolean(location.hash));
    if (location.hash === '#search') {
      history.replaceState(null, '', '#api');
      openSearch();
    }
  } else {
    // Support bookmarks from the original single-page guide.
    function legacyDocs() {
      if (['#api', '#api-directory', '#api-search', '#host-code'].includes(location.hash)) {
        location.replace('docs.html' + location.hash);
      }
    }
    legacyDocs();
    window.addEventListener('hashchange', legacyDocs);
  }
  scheduleNav();
})();
