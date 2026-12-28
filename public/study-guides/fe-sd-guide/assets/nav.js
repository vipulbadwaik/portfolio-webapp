/* Engineering Handbook — Shared Navigation, Search, Progress & Theme */
(function () {
  'use strict';

  const THEME_KEY = 'hub-theme';
  const DONE_KEY = 'fe-sd-guide-done-v1';
  const CHECK_KEY = 'fe-sd-guide-checks-v1';
  const IS_PORTFOLIO = true;

  const isChapter = window.location.pathname.includes('/chapters/');
  const prefix = isChapter ? '../' : '';
  const data = window.FE_SD_GUIDE_DATA || { chapters: [], groups: [] };
  const currentSlug = document.body.dataset.chapter || '';

  const ICONS = {
    sun: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    grid: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    back: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    ext: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    book: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    menu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
  };

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.classList.add('theme-icon-btn');
      btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
      btn.title = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      btn.setAttribute('aria-label', btn.title);
    }
  }
  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(savedTheme);

  function getDone() {
    try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || '[]')); }
    catch { return new Set(); }
  }
  function saveDone(set) { localStorage.setItem(DONE_KEY, JSON.stringify([...set])); }

  function updateProgressUI() {
    const done = getDone();
    const total = data.chapters.length || 29;
    const count = done.size;
    const pct = Math.round((count / total) * 100);

    document.querySelectorAll('.js-done-count').forEach((n) => n.textContent = `${count}/${total}`);
    document.querySelectorAll('.js-done-pct').forEach((n) => n.textContent = `${pct}%`);
    document.querySelectorAll('.js-progress-fill').forEach((n) => n.style.width = `${pct}%`);

    document.querySelectorAll('.nav-link[data-slug]').forEach((a) => a.classList.toggle('done', done.has(a.dataset.slug)));
    document.querySelectorAll('.chapter-card[data-slug]').forEach((c) => {
      const isDone = done.has(c.dataset.slug);
      c.classList.toggle('done', isDone);
      const badge = c.querySelector('.cc-done');
      if (badge) badge.textContent = 'Completed';
    });
    const cb = document.getElementById('complete-chapter-btn');
    if (cb && currentSlug) {
      const isDone = done.has(currentSlug);
      cb.classList.toggle('done', isDone);
      cb.innerHTML = isDone ? `${ICONS.check}<span>Completed</span>` : `<span>Mark chapter complete</span>`;
    }
  }

  function cleanMetaIcons() {
    // Strip legacy emojis from pre-generated chapter pills & hero buttons cleanly
    document.querySelectorAll('.pill, .cc-meta span, .btn-secondary').forEach((el) => {
      const txt = el.textContent;
      if (!txt) return;
      const cleaned = txt.replace(/[⏱⚡🔍🏠📚📝]/g, '').replace(/\s+/g, ' ').trim();
      if (cleaned !== txt.trim() && el.children.length === 0) el.textContent = cleaned;
    });
    const menuBtn = document.getElementById('menu-btn');
    if (menuBtn) menuBtn.innerHTML = ICONS.menu;
    document.querySelectorAll('.search-trigger kbd').forEach((k) => { k.textContent = '⌘K'; });
  }

  function buildSidebar() {
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    sb.innerHTML = '';

    const prog = document.createElement('div');
    prog.className = 'sidebar-progress';
    prog.innerHTML = `
      <div class="sidebar-progress-top">
        <span>Study Progress</span>
        <span class="js-done-count">0/29</span>
      </div>
      <div class="progress-track"><div class="progress-fill js-progress-fill" style="width:0%"></div></div>
    `;
    sb.appendChild(prog);

    const util = document.createElement('div');
    util.className = 'nav-utility-group';
    const hubLink = document.createElement('a');
    hubLink.className = 'nav-link';
    hubLink.href = `${prefix}../index.html`;
    hubLink.innerHTML = `<span class="nav-num">${ICONS.back}</span><span>All Guides Hub</span>`;
    util.appendChild(hubLink);

    if (IS_PORTFOLIO) {
      const pLink = document.createElement('a');
      pLink.className = 'nav-link';
      pLink.href = '/';
      pLink.innerHTML = `<span class="nav-num">${ICONS.ext}</span><span>Back to Portfolio</span>`;
      util.appendChild(pLink);
    }

    const homeLink = document.createElement('a');
    homeLink.className = 'nav-link' + (!currentSlug ? ' active' : '');
    homeLink.href = `${prefix}index.html`;
    homeLink.innerHTML = `<span class="nav-num">${ICONS.grid}</span><span>Guide Overview</span>`;
    util.appendChild(homeLink);
    sb.appendChild(util);

    const grouped = {};
    data.chapters.forEach((ch) => {
      if (!grouped[ch.group]) grouped[ch.group] = [];
      grouped[ch.group].push(ch);
    });

    (data.groups || Object.keys(grouped)).forEach((g) => {
      const list = grouped[g];
      if (!list || !list.length) return;
      const lbl = document.createElement('div');
      lbl.className = 'nav-group-label';
      lbl.textContent = g;
      sb.appendChild(lbl);

      list.forEach((ch) => {
        const a = document.createElement('a');
        a.className = 'nav-link' + (ch.slug === currentSlug ? ' active' : '');
        a.href = `${prefix}chapters/${ch.file}`;
        a.dataset.slug = ch.slug;
        const numTxt = ch.num === 0 ? 'A' : String(ch.num).padStart(2, '0');
        a.innerHTML = `<span class="nav-num">${numTxt}</span><span>${ch.shortTitle}</span><span class="nav-check">${ICONS.check}</span>`;
        sb.appendChild(a);
      });
    });

    const active = sb.querySelector('.nav-link.active');
    if (active) active.scrollIntoView({ block: 'center' });
  }

  let searchModal, searchInput, searchResults, selIdx = 0, curHits = [];
  function ensureSearchModal() {
    if (searchModal) return;
    searchModal = document.createElement('div');
    searchModal.className = 'search-modal';
    searchModal.innerHTML = `
      <div class="search-panel">
        <div class="search-input-wrap">
          ${ICONS.search}
          <input class="search-input" type="text" placeholder="Search chapters, headings, diagrams…" />
          <kbd style="font-family:var(--mono);font-size:10.5px;padding:2px 6px;border-radius:5px;border:1px solid var(--border);color:var(--text-subtle);">ESC</kbd>
        </div>
        <div class="search-results"></div>
      </div>
    `;
    document.body.appendChild(searchModal);
    searchInput = searchModal.querySelector('.search-input');
    searchResults = searchModal.querySelector('.search-results');

    searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearch(); });
    searchInput.addEventListener('input', () => runSearch(searchInput.value));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = Math.min(curHits.length - 1, selIdx + 1); renderSel(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = Math.max(0, selIdx - 1); renderSel(); }
      else if (e.key === 'Enter' && curHits[selIdx]) { window.location.href = curHits[selIdx].href; }
      else if (e.key === 'Escape') closeSearch();
    });
  }

  const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hi = (t, q) => !q ? escHtml(t) : escHtml(t).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>');

  function renderSel() {
    searchResults.querySelectorAll('.search-hit').forEach((n, i) => n.classList.toggle('is-sel', i === selIdx));
    const active = searchResults.querySelector('.search-hit.is-sel');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function runSearch(rawQ) {
    const q = rawQ.trim().toLowerCase();
    curHits = []; selIdx = 0;
    if (!q) {
      data.chapters.forEach((ch) => {
        curHits.push({
          title: `${ch.num}. ${ch.shortTitle}`,
          sub: `${ch.group} · ${ch.readMin} min` + (ch.diagrams ? ` · ${ch.diagrams} diagrams` : ''),
          href: `${prefix}chapters/${ch.file}`
        });
      });
    } else {
      data.chapters.forEach((ch) => {
        const titleHit = ch.title.toLowerCase().includes(q) || ch.shortTitle.toLowerCase().includes(q);
        if (titleHit) curHits.push({ title: `${ch.num}. ${ch.title}`, sub: ch.group, href: `${prefix}chapters/${ch.file}` });
        (ch.headings || []).forEach((hd) => {
          if (hd.text.toLowerCase().includes(q)) curHits.push({ title: hd.text, sub: `Ch ${ch.num} · ${ch.shortTitle}`, href: `${prefix}chapters/${ch.file}#${hd.id}` });
        });
        if (!titleHit && ch.excerpt && ch.excerpt.toLowerCase().includes(q)) {
          const i = ch.excerpt.toLowerCase().indexOf(q);
          curHits.push({ title: `${ch.num}. ${ch.shortTitle}`, sub: '…' + ch.excerpt.slice(Math.max(0, i - 45), i + 95).trim() + '…', href: `${prefix}chapters/${ch.file}` });
        }
      });
    }
    searchResults.innerHTML = '';
    const shown = curHits.slice(0, 32);
    if (!shown.length) {
      searchResults.innerHTML = `<div class="search-empty">No matches for "${escHtml(rawQ)}".</div>`;
      return;
    }
    shown.forEach((hit, i) => {
      const a = document.createElement('a');
      a.className = 'search-hit' + (i === 0 ? ' is-sel' : '');
      a.href = hit.href;
      a.innerHTML = `<div class="search-hit-title">${hi(hit.title, q)}</div><div class="search-hit-sub">${hi(hit.sub, q)}</div>`;
      searchResults.appendChild(a);
    });
  }

  function openSearch() { ensureSearchModal(); searchModal.classList.add('open'); searchInput.value = ''; runSearch(''); setTimeout(() => searchInput.focus(), 20); }
  function closeSearch() { if (searchModal) searchModal.classList.remove('open'); }

  function bindCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-card, .schema-card')?.querySelector('pre');
        if (!pre) return;
        const txt = pre.innerText;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
        else {
          const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch {} ta.remove();
        }
        const orig = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = orig), 1400);
      });
    });
  }

  function bindCardSpotlight() {
    document.querySelectorAll('.chapter-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  function bindChecklists() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch {}
    document.querySelectorAll('input[data-check-id]').forEach((cb) => {
      const id = cb.dataset.checkId;
      cb.checked = !!saved[id];
      cb.addEventListener('change', () => { saved[id] = cb.checked; localStorage.setItem(CHECK_KEY, JSON.stringify(saved)); });
    });
  }

  function bindScroll() {
    const bar = document.getElementById('reading-progress');
    const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
    const targets = tocLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    function onScroll() {
      if (bar) {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        bar.style.width = max > 0 ? `${Math.min(100, (window.scrollY / max) * 100)}%` : '0%';
      }
      if (targets.length) {
        let cur = targets[0];
        for (const t of targets) { if (t.getBoundingClientRect().top <= 120) cur = t; }
        tocLinks.forEach((a) => a.classList.toggle('active', cur && a.getAttribute('href') === '#' + cur.id));
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function bindMobileMenu() {
    const btn = document.getElementById('menu-btn');
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    if (!btn || !sb) return;
    const toggle = (force) => {
      const open = force !== undefined ? force : !sb.classList.contains('open');
      sb.classList.toggle('open', open);
      if (bd) bd.classList.toggle('open', open);
    };
    btn.addEventListener('click', () => toggle());
    if (bd) bd.addEventListener('click', () => toggle(false));
  }

  function init() {
    cleanMetaIcons();
    buildSidebar();
    updateProgressUI();
    bindCopyButtons();
    bindCardSpotlight();
    bindChecklists();
    bindScroll();
    bindMobileMenu();

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn && themeBtn.parentNode) {
      const topHubLink = document.createElement('a');
      topHubLink.className = 'icon-btn';
      topHubLink.href = `${prefix}../index.html`;
      topHubLink.innerHTML = `${ICONS.back}<span>Hub</span>`;
      themeBtn.parentNode.insertBefore(topHubLink, themeBtn);
      themeBtn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }

    document.querySelectorAll('.js-open-search').forEach((b) => b.addEventListener('click', openSearch));

    const cb = document.getElementById('complete-chapter-btn');
    if (cb && currentSlug) {
      cb.addEventListener('click', () => {
        const done = getDone();
        if (done.has(currentSlug)) done.delete(currentSlug);
        else done.add(currentSlug);
        saveDone(done);
        updateProgressUI();
      });
    }

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(); }
      else if (e.key === 'Escape') closeSearch();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
