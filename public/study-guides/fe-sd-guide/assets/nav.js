/* HLD SDE-2 Study Guide — Shared Navigation, Search, Progress & Theme (Offline) */
(function () {
  'use strict';

  const THEME_KEY = 'fe-sd-guide-theme';
  const DONE_KEY = 'fe-sd-guide-done-v1';
  const CHECK_KEY = 'fe-sd-guide-checks-v1';

  const isChapter = window.location.pathname.includes('/chapters/');
  const prefix = isChapter ? '../' : '';
  const data = window.FE_SD_GUIDE_DATA || { chapters: [], groups: [] };
  const currentSlug = document.body.dataset.chapter || '';

  // Theme init
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = t === 'dark' ? '☀️ Light' : '🌙 Dark';
  }
  const savedTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  // Completed chapters
  function getDone() {
    try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || '[]')); }
    catch { return new Set(); }
  }
  function saveDone(set) {
    localStorage.setItem(DONE_KEY, JSON.stringify([...set]));
  }

  function updateProgressUI() {
    const done = getDone();
    const total = data.chapters.length || 30;
    const count = done.size;
    const pct = Math.round((count / total) * 100);

    document.querySelectorAll('.js-done-count').forEach((n) => n.textContent = `${count}/${total}`);
    document.querySelectorAll('.js-done-pct').forEach((n) => n.textContent = `${pct}%`);
    document.querySelectorAll('.js-progress-fill').forEach((n) => n.style.width = `${pct}%`);

    document.querySelectorAll('.nav-link[data-slug]').forEach((a) => {
      a.classList.toggle('done', done.has(a.dataset.slug));
    });
    document.querySelectorAll('.chapter-card[data-slug]').forEach((c) => {
      c.classList.toggle('done', done.has(c.dataset.slug));
    });
    const cb = document.getElementById('complete-chapter-btn');
    if (cb && currentSlug) {
      const isDone = done.has(currentSlug);
      cb.classList.toggle('done', isDone);
      cb.textContent = isDone ? '✓ Completed' : '○ Mark chapter complete';
    }
  }

  // Build Sidebar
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

    const hubLink = document.createElement('a');
    hubLink.className = 'nav-link';
    hubLink.href = `${prefix}../index.html`;
    hubLink.innerHTML = `<span class="nav-num">←</span><span>All Guides Hub</span>`;
    sb.appendChild(hubLink);

    const portfolioLink = document.createElement('a');
    portfolioLink.className = 'nav-link';
    portfolioLink.href = '/';
    portfolioLink.innerHTML = `<span class="nav-num">↗</span><span>Back to Portfolio</span>`;
    sb.appendChild(portfolioLink);

    const homeLink = document.createElement('a');
    homeLink.className = 'nav-link' + (!currentSlug ? ' active' : '');
    homeLink.href = `${prefix}index.html`;
    homeLink.innerHTML = `<span class="nav-num">🏠</span><span>Overview & Dashboard</span>`;
    sb.appendChild(homeLink);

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
        a.innerHTML = `<span class="nav-num">${String(ch.num).padStart(2, '0')}</span><span>${ch.shortTitle}</span><span class="nav-check">✓</span>`;
        sb.appendChild(a);
      });
    });

    // Scroll active link into view
    const active = sb.querySelector('.nav-link.active');
    if (active) active.scrollIntoView({ block: 'center' });
  }

  // Build Search Modal
  let searchModal, searchInput, searchResults, selIdx = 0, curHits = [];
  function ensureSearchModal() {
    if (searchModal) return;
    searchModal = document.createElement('div');
    searchModal.className = 'search-modal';
    searchModal.innerHTML = `
      <div class="search-panel">
        <div class="search-input-wrap">
          <span>🔍</span>
          <input class="search-input" type="text" placeholder="Search chapters, concepts, diagrams (e.g. Kafka, Redis, payment, rate limiter)..." />
          <kbd style="font-size:11px;padding:2px 6px;border-radius:5px;border:1px solid var(--border-strong);color:var(--text-subtle);">ESC</kbd>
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

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function hi(text, q) {
    if (!q) return escHtml(text);
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escHtml(text).replace(new RegExp(`(${safe})`, 'ig'), '<mark>$1</mark>');
  }

  function renderSel() {
    searchResults.querySelectorAll('.search-hit').forEach((n, i) => n.classList.toggle('is-sel', i === selIdx));
    const active = searchResults.querySelector('.search-hit.is-sel');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function runSearch(rawQ) {
    const q = rawQ.trim().toLowerCase();
    curHits = [];
    selIdx = 0;

    if (!q) {
      data.chapters.forEach((ch) => {
        curHits.push({
          title: `${ch.num}. ${ch.shortTitle}`,
          sub: `${ch.group} · ${ch.readMin} min read` + (ch.diagrams ? ` · ${ch.diagrams} diagrams` : ''),
          href: `${prefix}chapters/${ch.file}`
        });
      });
    } else {
      data.chapters.forEach((ch) => {
        const titleHit = ch.title.toLowerCase().includes(q) || ch.shortTitle.toLowerCase().includes(q);
        if (titleHit) {
          curHits.push({
            title: `${ch.num}. ${ch.title}`,
            sub: ch.group,
            href: `${prefix}chapters/${ch.file}`
          });
        }
        (ch.headings || []).forEach((hd) => {
          if (hd.text.toLowerCase().includes(q)) {
            curHits.push({
              title: hd.text,
              sub: `Ch ${ch.num}: ${ch.shortTitle}`,
              href: `${prefix}chapters/${ch.file}#${hd.id}`
            });
          }
        });
        if (!titleHit && ch.excerpt && ch.excerpt.toLowerCase().includes(q)) {
          const i = ch.excerpt.toLowerCase().indexOf(q);
          const snippet = '…' + ch.excerpt.slice(Math.max(0, i - 45), i + 95).trim() + '…';
          curHits.push({
            title: `${ch.num}. ${ch.shortTitle}`,
            sub: snippet,
            href: `${prefix}chapters/${ch.file}`
          });
        }
      });
    }

    searchResults.innerHTML = '';
    const shown = curHits.slice(0, 32);
    if (!shown.length) {
      searchResults.innerHTML = `<div class="search-empty">No matches for "${escHtml(rawQ)}". Try another keyword.</div>`;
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

  function openSearch() {
    ensureSearchModal();
    searchModal.classList.add('open');
    searchInput.value = '';
    runSearch('');
    setTimeout(() => searchInput.focus(), 20);
  }
  function closeSearch() {
    if (searchModal) searchModal.classList.remove('open');
  }

  // Copy code buttons
  function bindCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-card, .schema-card')?.querySelector('pre');
        if (!pre) return;
        const txt = pre.innerText;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(() => {});
        } else {
          const ta = document.createElement('textarea');
          ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch {}
          ta.remove();
        }
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = orig), 1400);
      });
    });
  }

  // Persist markdown checklist checkboxes
  function bindChecklists() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch {}
    document.querySelectorAll('input[data-check-id]').forEach((cb) => {
      const id = cb.dataset.checkId;
      cb.checked = !!saved[id];
      cb.addEventListener('change', () => {
        saved[id] = cb.checked;
        localStorage.setItem(CHECK_KEY, JSON.stringify(saved));
      });
    });
  }

  // Reading progress bar + Right TOC scrollspy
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
        for (const t of targets) {
          if (t.getBoundingClientRect().top <= 120) cur = t;
        }
        tocLinks.forEach((a) => a.classList.toggle('active', cur && a.getAttribute('href') === '#' + cur.id));
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Mobile sidebar drawer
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

  // Bind global controls & shortcuts
  function init() {
    buildSidebar();
    updateProgressUI();
    bindCopyButtons();
    bindChecklists();
    bindScroll();
    bindMobileMenu();

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn && themeBtn.parentNode) {
      const topHubLink = document.createElement('a');
      topHubLink.className = 'icon-btn';
      topHubLink.href = `${prefix}../index.html`;
      topHubLink.textContent = '← Hub';
      topHubLink.style.textDecoration = 'none';
      topHubLink.style.whiteSpace = 'nowrap';
      themeBtn.parentNode.insertBefore(topHubLink, themeBtn);
    }

    themeBtn?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });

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
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') {
        closeSearch();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
