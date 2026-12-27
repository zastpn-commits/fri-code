/**
 * Кодекс ФРІ — Головний модуль інтерфейсу, роутингу, консолідації норм та верифікації покриття.
 */
(function () {
  const esc = window.FRI_XREF.escapeHtml;
  const linkify = window.FRI_XREF.linkify;
  const sliceBlockClauses = window.FRI_SEARCH.sliceBlockClauses;

  const state = {
    sourceFilter: 'all', // 'all' | 'statut' | 'subordinate'
    showKrk: true,
    expandedTitles: {},
    historyTab: 'timeline', // 'timeline' | 'compare' | 'matrix'
    compareLeft: 'ed-2006',
    compareRight: 'ed-2026-10',
    showTextDiff: false,
    showDualPdf: false
  };

  let searchUI = null;
  let toastTimer = null;

  // Індекс приміток Контрольно-ревізійної комісії за ключем "<actId>:<clauseId>"
  const krkByTarget = {};
  (window.FRI_KRK_NOTES || []).forEach(function (note) {
    (note.targets || []).forEach(function (t) {
      if (!krkByTarget[t]) krkByTarget[t] = [];
      krkByTarget[t].push(note);
    });
  });

  // Індекс колізійних приміток (лише для підзаконних положень і приписів — ніколи для Статуту)
  const colByTarget = {};
  (window.FRI_COLLISION_NOTES || []).forEach(function (note) {
    (note.targets || []).forEach(function (t) {
      if (!colByTarget[t]) colByTarget[t] = [];
      colByTarget[t].push(note);
    });
  });

  // Індекс знеособленої практики стягнень за ключем "<actId>:<clauseId>"
  const sancByTarget = {};
  (window.FRI_SANCTION_NOTES || []).forEach(function (note) {
    (note.targets || []).forEach(function (t) {
      if (!sancByTarget[t]) sancByTarget[t] = [];
      sancByTarget[t].push(note);
    });
  });

  function renderSanctionNoteCard(note) {
    return (
      '<aside class="sanction-note-card">' +
        '<div class="sanction-note-head">' +
          '<span class="sanction-note-badge">Практика стягнень</span>' +
          '<span class="sanction-note-meta">' + esc(note.severity) + ' · ' + esc(note.freq) + '</span>' +
        '</div>' +
        '<div class="sanction-note-text">' + esc(note.text) + '</div>' +
      '</aside>'
    );
  }

  function renderCollisionNoteCard(note) {
    return (
      '<aside class="collision-note-card">' +
        '<div class="collision-note-head">Примітка щодо узгодження · ' + esc(note.title) + '</div>' +
        '<div>' + esc(note.text) + '</div>' +
      '</aside>'
    );
  }

  function renderPagerHtml(prevItem, nextItem, prevLabel, nextLabel) {
    return (
      '<nav class="pager-nav pager-nav--3col" aria-label="Навігація">' +
        (prevItem
          ? '<a class="pager-link" href="' + esc(prevItem.href) + '"><span class="pager-dir">← ' + esc(prevLabel) + '</span><span class="pager-name">' + esc(prevItem.name) + '</span></a>'
          : '<div></div>') +
        '<button type="button" class="pager-top-btn" data-scroll-top="1">↑ На початок</button>' +
        (nextItem
          ? '<a class="pager-link pager-link--next" href="' + esc(nextItem.href) + '"><span class="pager-dir">' + esc(nextLabel) + ' →</span><span class="pager-name">' + esc(nextItem.name) + '</span></a>'
          : '<div></div>') +
      '</nav>'
    );
  }

  function wireScrollTop(container) {
    container.querySelectorAll('[data-scroll-top]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  let isUsingViewTransition = false;
  let hasRenderedOnce = false;

  function animateMain(main) {
    if (isUsingViewTransition) return;
    main.classList.remove('is-animating');
    void main.offsetWidth;
    main.classList.add('is-animating');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg);
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('Не вдалося скопіювати');
    }
    document.body.removeChild(ta);
  }

  const USE_CLEAN_URL = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const BASE_PATH = (function () {
    const b = document.querySelector('base');
    if (b && b.getAttribute('href')) {
      const u = new URL(b.getAttribute('href'), window.location.origin);
      return u.pathname.replace(/\/+$/, '') + '/';
    }
    const p = window.location.pathname;
    if (p === '/fri-code' || p.indexOf('/fri-code/') === 0) return '/fri-code/';
    return '/';
  })();

  function toCleanUrl(hashOrPath) {
    let raw = String(hashOrPath || '');
    if (raw.indexOf('#/') === 0) raw = raw.slice(2);
    else if (raw.indexOf('#') === 0) raw = raw.slice(1);
    const sp = raw.split('?');
    const cleanPath = sp[0].replace(/^\/+|\/+$/g, '');
    const qs = sp[1] ? '?' + sp[1] : '';
    if (!USE_CLEAN_URL) return '#/' + cleanPath + qs;
    return BASE_PATH + cleanPath + qs;
  }
  window.FRI_CLEAN_URL = toCleanUrl;

  function navigateTo(hashOrPath, replace) {
    if (!USE_CLEAN_URL) {
      const h = hashOrPath.indexOf('#') === 0 ? hashOrPath : '#/' + hashOrPath.replace(/^\/+/, '');
      if (replace) window.location.replace(h);
      else window.location.hash = h;
      return;
    }
    const url = toCleanUrl(hashOrPath);
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    routeWithTransition();
  }

  function rewriteHashLinks(root) {
    if (!USE_CLEAN_URL || !root) return;
    root.querySelectorAll('a[href^="#/"]').forEach(function (a) {
      a.setAttribute('href', toCleanUrl(a.getAttribute('href')));
    });
  }

  function parseHash() {
    if (USE_CLEAN_URL) {
      if (window.location.hash && window.location.hash.indexOf('#/') === 0) {
        window.history.replaceState(null, '', toCleanUrl(window.location.hash));
      }
      let rel = window.location.pathname;
      if (rel.indexOf(BASE_PATH) === 0) rel = rel.slice(BASE_PATH.length);
      rel = rel.replace(/\/?index\.html$/i, '').replace(/^\/+|\/+$/g, '');
      const params = {};
      if (window.location.search && window.location.search.length > 1) {
        new URLSearchParams(window.location.search).forEach(function (val, key) {
          params[key] = val;
        });
      }
      const segs = rel ? rel.split('/') : [];
      return { segs: segs, params: params, rawHash: '#/' + rel + window.location.search };
    }
    const raw = (window.location.hash || '#/').slice(1);
    const parts = raw.split('?');
    const path = parts[0].replace(/^\/+|\/+$/g, '');
    const params = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        const pair = kv.split('=');
        if (pair[0]) params[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || '');
      });
    }
    const segs = path ? path.split('/') : [];
    return { segs: segs, params: params, rawHash: window.location.hash || '#/' };
  }

  function setActiveModeTab(mode) {
    document.querySelectorAll('.mode-tab').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mode') === mode);
    });
  }

  const SUPPORTS_UNTIL_FOUND = 'onbeforematch' in HTMLElement.prototype;
  const HIDDEN_COLLAPSED_ATTR = SUPPORTS_UNTIL_FOUND ? ' hidden="until-found"' : ' hidden';

  function setPageInert(isInert) {
    ['.site-header', '.mobile-only-bar', '#main-content', '.site-footer'].forEach(function (sel) {
      const el = document.querySelector(sel);
      if (el) el.inert = isInert;
    });
  }

  function openMobileDrawer() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('mobile-close-btn');
    sidebar.classList.add('is-open');
    sidebar.setAttribute('role', 'dialog');
    sidebar.setAttribute('aria-modal', 'true');
    backdrop.hidden = false;
    document.body.classList.add('drawer-open');
    setPageInert(true);
    menuBtn.setAttribute('aria-expanded', 'true');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeMobileDrawer(restoreFocus) {
    const sidebar = document.getElementById('sidebar');
    const wasOpen = sidebar.classList.contains('is-open');
    sidebar.classList.remove('is-open');
    sidebar.removeAttribute('role');
    sidebar.removeAttribute('aria-modal');
    document.getElementById('sidebar-backdrop').hidden = true;
    document.body.classList.remove('drawer-open');
    setPageInert(false);
    const menuBtn = document.getElementById('mobile-menu-btn');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (wasOpen && restoreFocus === true) menuBtn.focus();
  }

  // ---------- Sidebar Rendering ----------
  function renderCodexSidebar(activeTitleId, activeArticleId) {
    const container = document.getElementById('sidebar-content');
    let html = '<div class="sidebar-section-label">Розділи Кодексу (9)</div>';

    window.FRI_CODEX.titles.forEach(function (t) {
      const isExpanded = state.expandedTitles[t.id] || t.id === activeTitleId;
      const isTitleActive = t.id === activeTitleId && !activeArticleId;
      html += (
        '<div class="nav-title-group">' +
          '<button type="button" class="nav-title-btn' + (isTitleActive ? ' active' : '') + '" data-title-toggle="' + t.id + '" aria-expanded="' + String(!!isExpanded) + '">' +
            '<span class="nav-title-num">' + esc(t.num) + '</span>' +
            '<span>' + esc(t.title) + '</span>' +
          '</button>' +
          '<div class="nav-articles-wrap" data-title-wrap="' + t.id + '"' + (isExpanded ? '' : HIDDEN_COLLAPSED_ATTR) + '>' +
            '<ul class="nav-articles">' +
              t.articles.map(function (a) {
                const isActive = a.id === activeArticleId;
                return (
                  '<li><a class="nav-article-link' + (isActive ? ' active' : '') + '" href="#/codex/' + t.id + '/' + a.id + '">' +
                    '<span class="nav-article-num">' + esc(a.num) + '</span>' +
                    '<span>' + esc(a.title) + '</span>' +
                  '</a></li>'
                );
              }).join('') +
            '</ul>' +
          '</div>' +
        '</div>'
      );
    });

    container.innerHTML = html;

    container.querySelectorAll('[data-title-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.getAttribute('data-title-toggle');
        state.expandedTitles[tid] = !state.expandedTitles[tid];
        navigateTo('#/codex/' + tid);
      });
    });

    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMobileDrawer(false); });
    });
  }

  function renderActsSidebar(activeActId) {
    const container = document.getElementById('sidebar-content');
    const acts = Object.values(window.FRI_ACTS || {})
      .filter(function (a) { return a.id !== 'statut'; })
      .sort(function (a, b) {
        return (a.priority || 9) - (b.priority || 9) || a.shortTitle.localeCompare(b.shortTitle, 'uk');
      });

    let html = '<div class="sidebar-section-label">Положення і порядки (' + acts.length + ')</div>';
    html += acts.map(function (act) {
      const isActive = act.id === activeActId;
      return (
        '<a class="nav-act-link' + (isActive ? ' active' : '') + '" href="#/acts/' + act.id + '">' +
          '<span>' + esc(act.shortTitle) + '</span>' +
          '<span class="nav-act-meta">' + esc(act.typeLabel) + (act.date ? ' · ' + esc(act.date) : '') + '</span>' +
        '</a>'
      );
    }).join('');

    container.innerHTML = html;
    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMobileDrawer(false); });
    });
  }

  // ---------- Clause & KRK Rendering ----------
  function renderKrkNoteCard(note) {
    const isCodified = note.status !== 'active';
    return (
      '<aside class="krk-note-card' + (isCodified ? ' krk-note-card--codified' : '') + '">' +
        '<div class="krk-note-top">' +
          '<span class="krk-badge">' + esc(note.statusLabel) + '</span>' +
          '<span class="krk-note-title">' + esc(note.title) + '</span>' +
        '</div>' +
        '<p class="krk-note-body">' + esc(note.narrative) + '</p>' +
        '<div class="krk-note-links">' +
          '<span>Контрольно-ревізійна комісія від ' + esc(note.date) + '</span>' +
          '<a href="' + esc(note.decisionUrl) + '" target="_blank" rel="noopener">Рішення ' + esc(note.decisionNum) + ' ↗</a>' +
          '<a href="' + esc(note.protocolUrl) + '" target="_blank" rel="noopener">Протокол ' + esc(note.protocolNum) + ' ↗</a>' +
        '</div>' +
      '</aside>'
    );
  }

  function renderClauseRow(act, clause, contextLabel, baseHash) {
    const domId = 'cl-' + act.id + '-' + String(clause.id).replace(/[^a-zA-Z0-9_-]/g, '-');
    const level = Math.min(3, Math.max(1, clause.level || 1));
    const krkNotes = krkByTarget[act.id + ':' + clause.id] || [];
    const showKrkHere = state.showKrk && krkNotes.length > 0;
    const permHash = baseHash + (baseHash.indexOf('?') === -1 ? '?' : '&') + 'act=' + encodeURIComponent(act.id) + '&clause=' + encodeURIComponent(clause.id);

    const footnotesHtml = (clause.footnotes && clause.footnotes.length)
      ? '<div class="clause-footnotes">' + clause.footnotes.map(function (fn) {
          return '<div><span class="footnote-num">[' + esc(fn.num) + ']</span> ' + esc(fn.text) + '</div>';
        }).join('') + '</div>'
      : '';

    const colNotes = act.id !== 'statut' ? (colByTarget[act.id + ':' + clause.id] || []) : [];
    const colHtml = colNotes.length ? colNotes.map(renderCollisionNoteCard).join('') : '';

    const sancNotes = state.showKrk ? (sancByTarget[act.id + ':' + clause.id] || []) : [];
    const sancHtml = sancNotes.length ? sancNotes.map(renderSanctionNoteCard).join('') : '';

    const krkHtml = showKrkHere
      ? krkNotes.map(renderKrkNoteCard).join('')
      : '';

    const displayNum = clause.num || '§';
    const citePrefix = contextLabel + ' — ' + act.shortTitle + ', п. ' + (clause.num || clause.id).replace(/\.$/, '');

    return (
      '<div class="clause-row clause-level-' + level + '" id="' + domId + '" data-act="' + esc(act.id) + '" data-clause="' + esc(clause.id) + '">' +
        '<button type="button" class="clause-num-btn" data-copy-cite="' + esc(citePrefix) + '" data-cite-text="' + esc(clause.text) + '" data-cite-hash="' + esc(permHash) + '" title="Клікніть, щоб скопіювати цитату пункту">' + esc(displayNum) + '</button>' +
        '<div class="clause-text-wrap">' +
          '<p class="clause-text">' +
            linkify(clause.text, baseHash, String(clause.id || '').indexOf('g.') === 0) +
          '</p>' +
          footnotesHtml +
          colHtml +
          krkHtml +
          sancHtml +
        '</div>' +
      '</div>'
    );
  }

  function wireClauseButtons(container) {
    container.querySelectorAll('[data-copy-cite]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const prefix = btn.getAttribute('data-copy-cite');
        const text = btn.getAttribute('data-cite-text');
        const hash = btn.getAttribute('data-cite-hash');
        const fullUrl = USE_CLEAN_URL
          ? window.location.origin + toCleanUrl(hash)
          : window.location.href.split('#')[0] + hash;
        const formatted = prefix + ': «' + text + '»\n' + fullUrl;
        copyText(formatted, 'Цитату скопійовано');
      });
    });
  }

  // ---------- Views ----------
  function renderHome() {
    setActiveModeTab('codex');
    renderCodexSidebar(null, null);

    const titles = window.FRI_CODEX.titles;

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<section class="hero-banner">' +
        '<h1 class="hero-title">Кодекс ФРІ</h1>' +
        '<p class="hero-desc" style="margin-bottom:0">Консолідоване зібрання внутрішніх нормативних актів ВМГО «ФРІ». Усі норми Статуту та підзаконних актів зведені поруч за змістовними блоками — зі збереженням дослівного тексту та правозастосовних приміток Контрольно-ревізійної комісії.</p>' +
      '</section>' +

      '<h2 class="section-heading">Розділи Кодексу</h2>' +
      '<div class="titles-grid">' +
        titles.map(function (t) {
          return (
            '<a class="title-card" href="#/codex/' + t.id + '">' +
              '<div class="title-card-top">' +
                '<span class="title-card-badge">Розділ ' + esc(t.num) + '</span>' +
              '</div>' +
              '<h3 class="title-card-name">' + esc(t.title) + '</h3>' +
              '<p class="title-card-desc">' + esc(t.shortDesc) + '</p>' +
            '</a>'
          );
        }).join('') +
      '</div>'
    );
    animateMain(main);
  }

  function renderOverviewCard(ov, scopeLabel) {
    if (!ov) return '';
    const linksHtml = (ov.links && ov.links.length)
      ? '<div class="overview-links">' +
          '<span class="overview-links-label">Пов’язані норми:</span>' +
          ov.links.map(function (l) {
            return '<a class="overview-chip" href="' + esc(l.href) + '">' + esc(l.label) + ' →</a>';
          }).join('') +
        '</div>'
      : '';
    return (
      '<section class="overview-card" aria-label="Огляд ' + esc(scopeLabel) + '">' +
        '<div class="overview-grid">' +
          '<div>' +
            '<div class="overview-row-label">У чому сенс і що регулює</div>' +
            '<p class="overview-row-text">' + esc(ov.purpose) + '</p>' +
          '</div>' +
          '<div>' +
            '<div class="overview-row-label">Взаємодія з іншими розділами та функціями</div>' +
            '<p class="overview-row-text">' + esc(ov.interaction) + '</p>' +
          '</div>' +
        '</div>' +
        linksHtml +
      '</section>'
    );
  }

  function renderTitleOverview(titleId) {
    const title = window.FRI_CODEX.titles.find(function (t) { return t.id === titleId; });
    if (!title) return renderHome();

    state.expandedTitles[title.id] = true;
    setActiveModeTab('codex');
    renderCodexSidebar(title.id, null);

    const noteHtml = title.showTerminologyNote
      ? '<div class="editorial-note"><div class="editorial-note-title">ℹ ' + esc(window.FRI_CODEX.meta.terminologyNote.title) + '</div><div>' + esc(window.FRI_CODEX.meta.terminologyNote.text) + '</div></div>'
      : '';

    const ov = window.FRI_OVERVIEWS && window.FRI_OVERVIEWS.titles && window.FRI_OVERVIEWS.titles[title.id];

    const allTitles = window.FRI_CODEX.titles;
    const tIdx = allTitles.findIndex(function (t) { return t.id === title.id; });
    const prevT = tIdx > 0 ? allTitles[tIdx - 1] : null;
    const nextT = tIdx >= 0 && tIdx < allTitles.length - 1 ? allTitles[tIdx + 1] : null;

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Розділ ' + esc(title.num) + '</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Розділ ' + esc(title.num) + ' Кодексу ФРІ</div>' +
        '<h1 class="article-title">' + esc(title.title) + '</h1>' +
        '<p class="article-summary">' + esc(title.shortDesc) + '</p>' +
      '</header>' +
      renderOverviewCard(ov, 'розділу') +
      noteHtml +
      '<div class="titles-grid">' +
        title.articles.map(function (a) {
          const uniqActs = [];
          a.blocks.forEach(function (b) {
            const act = window.FRI_ACTS[b.actId];
            if (act && uniqActs.indexOf(act.shortTitle) === -1) uniqActs.push(act.shortTitle);
          });
          return (
            '<a class="title-card" href="#/codex/' + title.id + '/' + a.id + '">' +
              '<div class="title-card-top">' +
                '<span class="title-card-badge">' + esc(a.num) + '</span>' +
              '</div>' +
              '<h3 class="title-card-name">' + esc(a.title) + '</h3>' +
              '<p class="title-card-desc">' + esc(a.summary) + '</p>' +
            '</a>'
          );
        }).join('') +
      '</div>' +
      renderPagerHtml(
        prevT ? { href: '#/codex/' + prevT.id, name: 'Розділ ' + prevT.num + '. ' + prevT.title } : null,
        nextT ? { href: '#/codex/' + nextT.id, name: 'Розділ ' + nextT.num + '. ' + nextT.title } : null,
        'Попередній розділ',
        'Наступний розділ'
      )
    );
    wireScrollTop(main);
    animateMain(main);
  }

  function getFlatArticles() {
    const list = [];
    window.FRI_CODEX.titles.forEach(function (t) {
      t.articles.forEach(function (a) {
        list.push({ title: t, article: a });
      });
    });
    return list;
  }

  function renderArticle(titleId, articleId, params) {
    const title = window.FRI_CODEX.titles.find(function (t) { return t.id === titleId; });
    if (!title) return renderHome();
    const article = title.articles.find(function (a) { return a.id === articleId; });
    if (!article) return renderTitleOverview(titleId);

    state.expandedTitles[title.id] = true;
    setActiveModeTab('codex');
    renderCodexSidebar(title.id, article.id);

    const baseHash = '#/codex/' + title.id + '/' + article.id;
    const contextLabel = 'Кодекс ФРІ, Розділ ' + title.num + ' (' + article.num + ' ' + article.title + ')';

    // Перевіряємо, чи є в статті і Статут, і підзаконні акти
    const hasStatut = article.blocks.some(function (b) { return b.actId === 'statut'; });
    const hasSubordinate = article.blocks.some(function (b) { return b.actId !== 'statut'; });

    const filteredBlocks = article.blocks.filter(function (b) {
      if (state.sourceFilter === 'statut') return b.actId === 'statut';
      if (state.sourceFilter === 'subordinate') return b.actId !== 'statut';
      return true;
    });

    const tocItems = [];
    const sourceLinks = [];
    const seenSources = {};

    const blocksHtml = filteredBlocks.map(function (block, idx) {
      const act = window.FRI_ACTS[block.actId];
      if (!act) return '';
      const sec = act.sections.find(function (s) { return s.id === block.sectionId; });
      if (!sec) return '';

      if (!seenSources[act.id]) {
        seenSources[act.id] = true;
        sourceLinks.push({ label: act.shortTitle, href: '#/acts/' + act.id, pdf: act.pdfFile, isStatut: act.id === 'statut' });
      }

      const blockDomId = 'block-' + idx;
      const isStatut = act.id === 'statut';
      const headingText = block.heading || ((sec.num ? sec.num + '. ' : '') + sec.title);
      tocItems.push({ id: blockDomId, label: (isStatut ? 'Статут: ' : '') + headingText });

      const clauses = sliceBlockClauses(sec, block);
      const badgeCls = isStatut ? 'source-badge--statut' : 'source-badge--subordinate';
      const blockCls = isStatut ? 'norm-block--statut' : 'norm-block--subordinate';
      const actSecHref = '#/acts/' + act.id + '?section=' + encodeURIComponent(sec.id);

      return (
        '<section class="norm-block ' + blockCls + '" id="' + blockDomId + '">' +
          '<div class="norm-block-header">' +
            '<div class="norm-block-header-left">' +
              '<a class="source-badge ' + badgeCls + '" href="' + actSecHref + '" title="Відкрити повний текст акта">' +
                esc(act.typeLabel) + ' · ' + esc(act.shortTitle) + (sec.num ? ' · розд. ' + esc(sec.num) : '') +
              '</a>' +
              (block.excerpt ? '<span class="excerpt-tag">Пов’язаний витяг</span>' : '') +
              '<h2 class="norm-block-heading">' + esc(headingText) + '</h2>' +
            '</div>' +
            '<div class="norm-block-links">' +
              '<a href="' + actSecHref + '">Повний текст</a>' +
              '<a href="' + esc(act.pdfFile) + '" target="_blank" rel="noopener">PDF ↗</a>' +
            '</div>' +
          '</div>' +
          (block.note ? '<div class="norm-block-note">' + esc(block.note) + '</div>' : '') +
          '<div class="norm-block-body">' +
            clauses.map(function (c) { return renderClauseRow(act, c, contextLabel, baseHash); }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');

    // Prev / Next навігація
    const flat = getFlatArticles();
    const curIdx = flat.findIndex(function (x) { return x.article.id === article.id; });
    const prev = curIdx > 0 ? flat[curIdx - 1] : null;
    const next = curIdx >= 0 && curIdx < flat.length - 1 ? flat[curIdx + 1] : null;

    const noteHtml = title.showTerminologyNote
      ? '<div class="editorial-note"><div class="editorial-note-title">ℹ ' + esc(window.FRI_CODEX.meta.terminologyNote.title) + '</div><div>' + esc(window.FRI_CODEX.meta.terminologyNote.text) + '</div></div>'
      : '';

    const toolbarHtml = (
      '<div class="article-toolbar">' +
        '<div class="filter-pills">' +
          (hasStatut && hasSubordinate
            ? '<button type="button" class="filter-pill' + (state.sourceFilter === 'all' ? ' active' : '') + '" data-src-filter="all">Усі норми (' + article.blocks.length + ')</button>' +
              '<button type="button" class="filter-pill' + (state.sourceFilter === 'statut' ? ' active' : '') + '" data-src-filter="statut">Лише Статут</button>' +
              '<button type="button" class="filter-pill' + (state.sourceFilter === 'subordinate' ? ' active' : '') + '" data-src-filter="subordinate">Лише підзаконні</button>'
            : '<span style="font-size:12.5px;color:var(--text-muted)">Джерел у статті: ' + sourceLinks.length + '</span>') +
        '</div>' +
        '<label class="krk-toggle-label">' +
          '<input type="checkbox" id="krk-toggle"' + (state.showKrk ? ' checked' : '') + '>' +
          'Показувати примітки Контрольно-ревізійної комісії' +
        '</label>' +
      '</div>'
    );

    const ov = window.FRI_OVERVIEWS && window.FRI_OVERVIEWS.articles && window.FRI_OVERVIEWS.articles[article.id];

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs">' +
        '<a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span>' +
        '<a href="#/codex/' + title.id + '">Розділ ' + esc(title.num) + '. ' + esc(title.title) + '</a><span class="breadcrumb-sep">/</span>' +
        '<span>' + esc(article.num) + '</span>' +
      '</nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Розділ ' + esc(title.num) + ' · ' + esc(article.num) + '</div>' +
        '<h1 class="article-title">' + esc(article.title) + '</h1>' +
        '<p class="article-summary">' + esc(article.summary) + '</p>' +
      '</header>' +
      renderOverviewCard(ov, 'глави') +
      toolbarHtml +
      blocksHtml +
      renderPagerHtml(
        prev ? { href: '#/codex/' + prev.title.id + '/' + prev.article.id, name: prev.article.num + ' ' + prev.article.title } : null,
        next ? { href: '#/codex/' + next.title.id + '/' + next.article.id, name: next.article.num + ' ' + next.article.title } : null,
        'Попередня глава',
        'Наступна глава'
      )
    );

    wireClauseButtons(main);
    wireScrollTop(main);
    animateMain(main);
    rewriteHashLinks(document);
    document.title = article.num + ' ' + article.title + ' — Кодекс ФРІ';

    main.querySelectorAll('[data-src-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sourceFilter = btn.getAttribute('data-src-filter');
        renderArticle(titleId, articleId, {});
      });
    });

    const krkToggle = document.getElementById('krk-toggle');
    if (krkToggle) {
      krkToggle.addEventListener('change', function () {
        state.showKrk = krkToggle.checked;
        renderArticle(titleId, articleId, {});
      });
    }

    renderRightToc(tocItems, sourceLinks);
    scrollToTargetClause(params);
  }

  function renderActsList() {
    setActiveModeTab('acts');
    renderActsSidebar(null);

    const acts = Object.values(window.FRI_ACTS || {})
      .filter(function (a) { return a.id !== 'statut'; })
      .sort(function (a, b) {
        return (a.priority || 9) - (b.priority || 9) || a.shortTitle.localeCompare(b.shortTitle, 'uk');
      });

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Положення і порядки</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Повні офіційні тексти</div>' +
        '<h1 class="article-title">Положення і порядки (' + acts.length + ')</h1>' +
        '<p class="article-summary">Цілісні дослівні тексти всіх 20 підзаконних нормативних актів ВМГО «ФРІ» з метаданими затвердження та посиланнями на оригінальні PDF-файли.</p>' +
      '</header>' +
      '<div class="acts-grid">' +
        acts.map(function (act) {
          const badgeCls = act.id === 'statut' ? 'source-badge--statut' : 'source-badge--subordinate';
          return (
            '<div class="act-card">' +
              '<div><span class="source-badge ' + badgeCls + '">' + esc(act.typeLabel) + (act.date ? ' · ' + esc(act.date) : '') + '</span></div>' +
              '<h2 class="act-card-title"><a href="#/acts/' + act.id + '">' + esc(act.title) + '</a></h2>' +
              '<p class="act-card-summary">' + esc(act.summary) + '</p>' +
              '<div class="act-card-footer">' +
                '<a href="#/acts/' + act.id + '" style="font-weight:600">Читати текст →</a>' +
                '<a href="' + esc(act.pdfFile) + '" target="_blank" rel="noopener">Оригінал PDF ↗</a>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );

    renderRightToc([], []);
  }

  function renderActDetail(actId, params) {
    const act = (window.FRI_ACTS || {})[actId];
    if (!act) return renderActsList();

    const isStatut = act.id === 'statut';
    setActiveModeTab(isStatut ? 'statut' : 'acts');
    if (isStatut) renderCodexSidebar(null, null);
    else renderActsSidebar(act.id);

    const baseHash = '#/acts/' + act.id;
    const badgeCls = isStatut ? 'source-badge--statut' : 'source-badge--subordinate';
    const blockCls = isStatut ? 'norm-block--statut' : 'norm-block--subordinate';
    const tocItems = [];

    const sectionsHtml = act.sections.map(function (sec) {
      const secDomId = 'act-sec-' + sec.id;
      const heading = (sec.num ? sec.num + '. ' : '') + sec.title;
      tocItems.push({ id: secDomId, label: heading });

      return (
        '<section class="norm-block ' + blockCls + '" id="' + secDomId + '">' +
          '<div class="norm-block-header">' +
            '<div class="norm-block-header-left">' +
              '<h2 class="norm-block-heading">' + esc(heading) + '</h2>' +
            '</div>' +
          '</div>' +
          '<div class="norm-block-body">' +
            sec.clauses.map(function (c) { return renderClauseRow(act, c, act.shortTitle, baseHash); }).join('') +
          '</div>' +
        '</section>'
      );
    }).join('');

    const main = document.getElementById('main-content');
    const breadcrumbParent = isStatut
      ? ''
      : '<a href="#/acts">Положення і порядки</a><span class="breadcrumb-sep">/</span>';
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span>' + breadcrumbParent + '<span>' + esc(act.shortTitle) + '</span></nav>' +
      '<header class="article-header">' +
        '<div style="margin-bottom:8px"><span class="source-badge ' + badgeCls + '">' + esc(act.typeLabel) + (act.edition ? ' · ' + esc(act.edition) : '') + '</span></div>' +
        '<h1 class="article-title">' + esc(act.title) + '</h1>' +
        '<p class="article-summary">' + esc(act.summary) + '</p>' +
      '</header>' +
      '<div class="act-meta-card">' +
        '<div class="act-meta-grid">' +
          (act.approvedBy ? '<div><div class="act-meta-label">Затверджено</div><div class="act-meta-val">' + esc(act.approvedBy) + '</div></div>' : '') +
          (act.enactedBy ? '<div><div class="act-meta-label">Введено в дію</div><div class="act-meta-val">' + esc(act.enactedBy) + '</div></div>' : '') +
          (act.date ? '<div><div class="act-meta-label">Дата / Редакція</div><div class="act-meta-val">' + esc(act.date) + '</div></div>' : '') +
        '</div>' +
        '<div class="act-meta-actions">' +
          '<a class="btn-outline" href="' + esc(act.pdfFile) + '" target="_blank" rel="noopener">Відкрити оригінал PDF ↗</a>' +
          '<a class="btn-outline" href="' + esc(act.pdfFile) + '" download>Завантажити PDF ↓</a>' +
        '</div>' +
      '</div>' +
      (act.preamble ? '<div class="editorial-note">' + esc(act.preamble) + '</div>' : '') +
      sectionsHtml
    );

    wireClauseButtons(main);
    renderRightToc(tocItems, [{ label: 'Оригінал PDF', href: act.pdfFile, external: true }]);

    if (params.section) {
      const el = document.getElementById('act-sec-' + params.section);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      scrollToTargetClause(params);
    }
  }

  function renderKrkPage() {
    setActiveModeTab('krk');
    renderCodexSidebar(null, null);

    const notes = window.FRI_KRK_NOTES || [];
    const activeNotes = notes.filter(function (n) { return n.status === 'active'; });
    const codifiedNotes = notes.filter(function (n) { return n.status !== 'active'; });

    function renderList(list) {
      return list.map(function (n) {
        const targetLinks = (n.targets || []).map(function (t) {
          const p = t.split(':');
          const act = window.FRI_ACTS[p[0]];
          return '<a href="#/acts/' + p[0] + '?clause=' + encodeURIComponent(p[1]) + '">' + esc((act ? act.shortTitle : p[0]) + ', п. ' + p[1]) + '</a>';
        }).join(', ');
        return (
          '<div style="margin-bottom:14px">' +
            renderKrkNoteCard(n) +
            '<div style="font-size:12.5px;color:var(--text-muted);padding-left:14px;margin-top:-4px">Пов’язані норми: ' + targetLinks + '</div>' +
          '</div>'
        );
      }).join('');
    }

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Практика Контрольно-ревізійної комісії</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Правозастосовна практика</div>' +
        '<h1 class="article-title">Приписи та практика Контрольно-ревізійної комісії</h1>' +
        '<p class="article-summary">Системні безстрокові приписи Контрольно-ревізійної комісії ФРІ, які конкретизують застосування норм Статуту й положень. Ці примітки також відображаються безпосередньо під відповідними пунктами Кодексу.</p>' +
      '</header>' +
      '<h2 class="section-heading">Чинні безстрокові приписи (' + activeNotes.length + ')</h2>' +
      renderList(activeNotes) +
      '<h2 class="section-heading" style="margin-top:28px">Норми, закріплені у Статуті / рішеннях Сенату (' + codifiedNotes.length + ')</h2>' +
      renderList(codifiedNotes)
    );

    renderRightToc([], [
      { label: 'Реєстр приписів Контрольно-ревізійної комісії (Google Sheets)', href: 'https://docs.google.com/spreadsheets/d/1L1DXQMlmBlmPcGtzrluhHmrKllIBP7mfbJRI9G0WIzc/edit?usp=sharing', external: true }
    ]);
  }

  function renderHistoryPage() {
    setActiveModeTab('history');
    renderCodexSidebar(null, null);

    const H = window.FRI_STATUT_HISTORY;
    if (!H) return renderHome();

    const main = document.getElementById('main-content');
    const tabsHtml = (
      '<div class="history-subtabs">' +
        '<button type="button" class="filter-pill' + (state.historyTab === 'timeline' ? ' active' : '') + '" data-htab="timeline">Хронологія та сторітелінг (14 редакцій)</button>' +
        '<button type="button" class="filter-pill' + (state.historyTab === 'compare' ? ' active' : '') + '" data-htab="compare">Порівняти дві редакції та PDF</button>' +
        '<button type="button" class="filter-pill' + (state.historyTab === 'matrix' ? ' active' : '') + '" data-htab="matrix">Матриця еволюції інституцій</button>' +
      '</div>'
    );

    let bodyHtml = '';
    const tocItems = [];

    if (state.historyTab === 'timeline') {
      bodyHtml = H.eras.map(function (era) {
        const eds = H.editions.filter(function (e) { return e.era === era.id; });
        tocItems.push({ id: era.id, label: era.title });
        return (
          '<section class="era-section" id="' + era.id + '">' +
            '<div class="era-header">' +
              '<h2 class="era-title">' + esc(era.title) + '</h2>' +
              '<p class="era-desc">' + esc(era.desc) + '</p>' +
            '</div>' +
            '<div class="timeline-list">' +
              eds.map(function (ed) {
                const badgeCls = ed.isCurrent ? 'source-badge--statut' : 'source-badge--subordinate';
                return (
                  '<article class="edition-card' + (ed.isCurrent ? ' edition-card--current' : '') + '" id="' + ed.id + '">' +
                    '<div class="edition-top">' +
                      '<span class="source-badge ' + badgeCls + '">' + esc(ed.year) + ' · ' + esc(ed.dateLabel) + '</span>' +
                      '<span class="edition-meta">' + esc(ed.city) + ' · ' + ed.pages + ' стор. · ' + ed.sectionsCount + ' розд.</span>' +
                    '</div>' +
                    '<h3 class="edition-headline">' + esc(ed.headline) + '</h3>' +
                    '<p class="edition-story">' + esc(ed.story) + '</p>' +
                    '<ul class="edition-changes">' +
                      ed.keyChanges.map(function (ch) { return '<li>' + esc(ch) + '</li>'; }).join('') +
                    '</ul>' +
                    '<div class="edition-tags">' +
                      ed.tags.map(function (tg) { return '<span class="edition-tag">' + esc(tg) + '</span>'; }).join('') +
                    '</div>' +
                    '<div class="edition-meta" style="margin-bottom:10px">' +
                      '<strong>' + esc(ed.conference) + '</strong>' +
                      (ed.signatories ? ' · Підписанти: ' + esc(ed.signatories) : '') +
                    '</div>' +
                    '<div class="edition-actions">' +
                      '<a class="btn-outline" href="' + esc(ed.pdfFile) + '" target="_blank" rel="noopener">Відкрити PDF ↗</a>' +
                      '<a class="btn-outline" href="' + esc(ed.pdfFile) + '" download>Завантажити PDF ↓</a>' +
                      '<button type="button" class="btn-outline" data-compare-with="' + ed.id + '">Порівняти з чинним 2026</button>' +
                    '</div>' +
                  '</article>'
                );
              }).join('') +
            '</div>' +
          '</section>'
        );
      }).join('');
    } else if (state.historyTab === 'compare') {
      const leftEd = H.editions.find(function (e) { return e.id === state.compareLeft; }) || H.editions[0];
      const rightEd = H.editions.find(function (e) { return e.id === state.compareRight; }) || H.editions[H.editions.length - 1];

      const optionsHtml = function (selectedId) {
        return H.editions.map(function (e) {
          return '<option value="' + e.id + '"' + (e.id === selectedId ? ' selected' : '') + '>' + esc(e.year + ' — ' + e.dateLabel + ' (' + e.city + ')') + '</option>';
        }).join('');
      };

      bodyHtml = (
        '<div class="compare-controls">' +
          '<div class="compare-presets">' +
            H.presets.map(function (pr) {
              const active = pr.left === leftEd.id && pr.right === rightEd.id;
              return '<button type="button" class="filter-pill' + (active ? ' active' : '') + '" data-preset-l="' + pr.left + '" data-preset-r="' + pr.right + '">' + esc(pr.label) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="compare-selects">' +
            '<div class="compare-select-box">' +
              '<label for="cmp-left">Редакція А (старіша / базова)</label>' +
              '<select id="cmp-left">' + optionsHtml(leftEd.id) + '</select>' +
            '</div>' +
            '<div class="compare-select-box">' +
              '<label for="cmp-right">Редакція Б (новіша / для порівняння)</label>' +
              '<select id="cmp-right">' + optionsHtml(rightEd.id) + '</select>' +
            '</div>' +
          '</div>' +
          '<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">' +
            '<button type="button" class="btn-outline" id="toggle-text-diff">' + (state.showTextDiff ? 'Сховати текстове порівняння' : 'Текстове порівняння (diff)') + '</button>' +
            '<button type="button" class="btn-outline" id="toggle-dual-pdf">' + (state.showDualPdf ? 'Сховати вбудовані PDF' : 'Відкрити обидва PDF поруч у вікні') + '</button>' +
            '<a class="btn-outline" href="' + esc(leftEd.pdfFile) + '" target="_blank" rel="noopener">PDF А (' + esc(leftEd.year) + ') ↗</a>' +
            '<a class="btn-outline" href="' + esc(rightEd.pdfFile) + '" target="_blank" rel="noopener">PDF Б (' + esc(rightEd.year) + ') ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="compare-table-wrap">' +
          '<table class="compare-table">' +
            '<thead><tr>' +
              '<th style="width:22%">Параметр</th>' +
              '<th style="width:39%">' + esc(leftEd.year + ' (' + leftEd.dateLabel + ')') + '<br><span style="font-weight:400;font-size:12px">' + leftEd.pages + ' стор. · ' + leftEd.sectionsCount + ' розд. · ' + esc(leftEd.city) + '</span></th>' +
              '<th style="width:39%">' + esc(rightEd.year + ' (' + rightEd.dateLabel + ')') + '<br><span style="font-weight:400;font-size:12px">' + rightEd.pages + ' стор. · ' + rightEd.sectionsCount + ' розд. · ' + esc(rightEd.city) + '</span></th>' +
            '</tr></thead>' +
            '<tbody>' +
              H.compareFields.map(function (f) {
                const vL = leftEd.snapshot[f.key] || '—';
                const vR = rightEd.snapshot[f.key] || '—';
                const changed = vL !== vR;
                return (
                  '<tr class="' + (changed ? 'compare-row-changed' : '') + '">' +
                    '<td><strong>' + esc(f.label) + '</strong>' + (changed ? '<br><span class="compare-diff-badge">Змінено</span>' : '') + '</td>' +
                    '<td>' + esc(vL) + '</td>' +
                    '<td>' + esc(vR) + '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        (state.showTextDiff
          ? '<section class="diff-section"><h2 class="section-heading" style="margin-top:24px">Текстове порівняння редакцій (по пунктах і словах)</h2><div id="text-diff-root"></div></section>'
          : '') +
        (state.showDualPdf
          ? '<div class="dual-pdf-grid">' +
              '<div class="pdf-pane"><div class="pdf-pane-head"><span>' + esc(leftEd.year + ' · ' + leftEd.dateLabel) + '</span><a href="' + esc(leftEd.pdfFile) + '" target="_blank" rel="noopener">Нова вкладка ↗</a></div><iframe src="' + esc(leftEd.pdfFile) + '" title="PDF А"></iframe></div>' +
              '<div class="pdf-pane"><div class="pdf-pane-head"><span>' + esc(rightEd.year + ' · ' + rightEd.dateLabel) + '</span><a href="' + esc(rightEd.pdfFile) + '" target="_blank" rel="noopener">Нова вкладка ↗</a></div><iframe src="' + esc(rightEd.pdfFile) + '" title="PDF Б"></iframe></div>' +
            '</div>'
          : '')
      );
    } else {
      const milestones = ['ed-2006', 'ed-2015-03', 'ed-2017-10', 'ed-2019-03', 'ed-2022-09', 'ed-2025-01', 'ed-2026-10']
        .map(function (id) { return H.editions.find(function (e) { return e.id === id; }); })
        .filter(Boolean);

      bodyHtml = (
        '<p class="article-summary" style="margin-bottom:14px">Ключові 7 віх еволюції інституцій ФРІ за 20 років (горизонтальна прокрутка на вузьких екранах).</p>' +
        '<div class="compare-table-wrap">' +
          '<table class="compare-table">' +
            '<thead><tr><th>Інституція / параметр</th>' +
              milestones.map(function (m) {
                return '<th>' + esc(m.year) + '<br><a href="' + esc(m.pdfFile) + '" target="_blank" rel="noopener" style="font-size:11px">PDF ↗</a></th>';
              }).join('') +
            '</tr></thead>' +
            '<tbody>' +
              H.compareFields.map(function (f) {
                return '<tr><td><strong>' + esc(f.label) + '</strong></td>' +
                  milestones.map(function (m) { return '<td>' + esc(m.snapshot[f.key] || '—') + '</td>'; }).join('') +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>'
      );
    }

    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Історія Статуту</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">20 років конституційної еволюції · 2006–2026</div>' +
        '<h1 class="article-title">Історія Статуту ФРІ</h1>' +
        '<p class="article-summary">Як ФРІ пройшла шлях від 9-розділового Статуту 2006 року з колективним членством до сучасної демократичної архітектури з Сенатом, Наглядовою радою, КЕП і місцевими осередками. Усі 14 редакцій доступні для порівняння та роботи з оригінальними PDF.</p>' +
      '</header>' +
      tabsHtml +
      bodyHtml
    );

    main.querySelectorAll('[data-htab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.historyTab = btn.getAttribute('data-htab');
        renderHistoryPage();
      });
    });

    main.querySelectorAll('[data-compare-with]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.compareLeft = btn.getAttribute('data-compare-with');
        state.compareRight = 'ed-2026-10';
        state.historyTab = 'compare';
        renderHistoryPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    main.querySelectorAll('[data-preset-l]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.compareLeft = btn.getAttribute('data-preset-l');
        state.compareRight = btn.getAttribute('data-preset-r');
        renderHistoryPage();
      });
    });

    const selL = document.getElementById('cmp-left');
    const selR = document.getElementById('cmp-right');
    if (selL) selL.addEventListener('change', function () { state.compareLeft = selL.value; renderHistoryPage(); });
    if (selR) selR.addEventListener('change', function () { state.compareRight = selR.value; renderHistoryPage(); });

    const diffBtn = document.getElementById('toggle-text-diff');
    if (diffBtn) diffBtn.addEventListener('click', function () { state.showTextDiff = !state.showTextDiff; renderHistoryPage(); });

    const dualBtn = document.getElementById('toggle-dual-pdf');
    if (dualBtn) dualBtn.addEventListener('click', function () { state.showDualPdf = !state.showDualPdf; renderHistoryPage(); });

    if (state.historyTab === 'compare' && state.showTextDiff && window.FRI_STATUT_DIFF) {
      const diffRoot = document.getElementById('text-diff-root');
      if (diffRoot) {
        const leftEd = H.editions.find(function (e) { return e.id === state.compareLeft; }) || H.editions[0];
        const rightEd = H.editions.find(function (e) { return e.id === state.compareRight; }) || H.editions[H.editions.length - 1];
        window.FRI_STATUT_DIFF.renderDiff(diffRoot, leftEd, rightEd);
      }
    }

    renderRightToc(tocItems, [
      { label: 'Чинний Статут (жовтень 2026)', href: '#/acts/statut' },
      { label: 'Звід ФРІ (рекодифікація)', href: 'recodified/' }
    ]);
    rewriteHashLinks(document);
    document.title = 'Історія Статуту ФРІ (2006–2026) — Кодекс ФРІ';
  }

  function renderGlossary() {
    setActiveModeTab('glossary');
    renderCodexSidebar(null, null);

    const statutTerms = (window.FRI_ACTS.statut && window.FRI_ACTS.statut.glossary) || [];
    const extraTerms = window.FRI_CODEX.glossaryExtra || [];
    const note = window.FRI_CODEX.meta.terminologyNote;

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Глосарій</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Термінологія організації</div>' +
        '<h1 class="article-title">Глосарій Кодексу ФРІ</h1>' +
        '<p class="article-summary">Офіційні поняття зі Статуту ФРІ (жовтень 2026) та ключові терміни внутрішніх положень.</p>' +
      '</header>' +
      '<div class="editorial-note">' +
        '<div class="editorial-note-title">ℹ ' + esc(note.title) + '</div>' +
        '<div>' + esc(note.text) + '</div>' +
      '</div>' +
      '<h2 class="section-heading">Офіційні поняття Статуту ФРІ (' + statutTerms.length + ')</h2>' +
      '<div class="glossary-list" style="margin-bottom:28px">' +
        statutTerms.map(function (g) {
          return (
            '<div class="glossary-item">' +
              '<h3 class="glossary-term">' + esc(g.term) + '</h3>' +
              '<p class="glossary-def">' + esc(g.definition) + '</p>' +
              '<div class="glossary-src">Джерело: <a href="#/acts/statut">Статут ФРІ (2026)</a></div>' +
            '</div>'
          );
        }).join('') +
      '</div>' +
      '<h2 class="section-heading">Ключові терміни положень і Кодексу (' + extraTerms.length + ')</h2>' +
      '<div class="glossary-list">' +
        extraTerms.map(function (g) {
          return (
            '<div class="glossary-item">' +
              '<h3 class="glossary-term">' + esc(g.term) + '</h3>' +
              '<p class="glossary-def">' + esc(g.definition) + '</p>' +
              (g.link ? '<div class="glossary-src"><a href="' + g.link + '">Перейти до розділу Кодексу →</a></div>' : '') +
            '</div>'
          );
        }).join('') +
      '</div>'
    );

    renderRightToc([], []);
  }

  // ---------- Right TOC (optional) ----------
  function renderRightToc(tocItems, sourceLinks) {
    const el = document.getElementById('toc-content');
    if (!el) return;
    let html = '';

    if (tocItems && tocItems.length && tocItems[0].id) {
      html += '<h3 class="toc-heading">На цій сторінці</h3><ul class="toc-list">' +
        tocItems.map(function (item, idx) {
          return '<li><a class="toc-link' + (idx === 0 ? ' active' : '') + '" href="javascript:void(0)" data-scroll-to="' + esc(item.id) + '">' + esc(item.label) + '</a></li>';
        }).join('') +
      '</ul>';
    }

    if (sourceLinks && sourceLinks.length) {
      html += '<div class="toc-sources-box"><h3 class="toc-heading" style="margin-bottom:6px">Джерела та посилання</h3>' +
        sourceLinks.map(function (s) {
          const target = s.external ? ' target="_blank" rel="noopener"' : '';
          return (
            '<div class="toc-source-item">' +
              '<a href="' + esc(s.href) + '"' + target + '>' + esc(s.label) + (s.external ? ' ↗' : '') + '</a>' +
              (s.pdf ? '<a href="' + esc(s.pdf) + '" target="_blank" rel="noopener" style="font-size:11px;font-weight:700">PDF</a>' : '') +
            '</div>'
          );
        }).join('') +
      '</div>';
    }

    el.innerHTML = html;

    el.querySelectorAll('[data-scroll-to]').forEach(function (a) {
      a.addEventListener('click', function () {
        const target = document.getElementById(a.getAttribute('data-scroll-to'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function scrollToTargetClause(params) {
    if (!params || !params.clause) return;
    let target = null;
    if (params.act) {
      const domId = 'cl-' + params.act + '-' + String(params.clause).replace(/[^a-zA-Z0-9_-]/g, '-');
      target = document.getElementById(domId);
    }
    if (!target) {
      target = document.querySelector('[data-clause="' + CSS.escape(params.clause) + '"]');
    }
    if (target) {
      setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.add('is-highlighted');
        setTimeout(function () { target.classList.remove('is-highlighted'); }, 3500);
      }, 60);
    }
  }

  // ---------- Router ----------
  function route() {
    const { segs, params } = parseHash();
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (segs.length === 0) {
      renderHome();
    } else if (segs[0] === 'codex') {
      if (segs[2]) renderArticle(segs[1], segs[2], params);
      else if (segs[1]) renderTitleOverview(segs[1]);
      else renderHome();
    } else if (segs[0] === 'acts') {
      if (segs[1]) renderActDetail(segs[1], params);
      else renderActsList();
    } else if (segs[0] === 'krk') {
      renderKrkPage();
    } else if (segs[0] === 'history') {
      renderHistoryPage();
    } else if (segs[0] === 'glossary') {
      renderActDetail('statut', { section: 's0' });
    } else {
      renderHome();
    }
    rewriteHashLinks(document);
    hasRenderedOnce = true;
  }

  function routeWithTransition() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const main = document.getElementById('main-content');
    if (!hasRenderedOnce || prefersReduced || !document.startViewTransition) {
      isUsingViewTransition = false;
      route();
      if (hasRenderedOnce && main) main.focus({ preventScroll: true });
      return;
    }
    isUsingViewTransition = true;
    const transition = document.startViewTransition(function () {
      route();
    });
    transition.finished.finally(function () {
      isUsingViewTransition = false;
      if (main) main.focus({ preventScroll: true });
    });
  }

  // ---------- Coverage & Integrity Verification ----------
  window.FRI_CODE = {
    verifyCoverage: function () {
      const acts = window.FRI_ACTS || {};
      const covered = {};
      const missingRefs = [];

      window.FRI_CODEX.titles.forEach(function (t) {
        t.articles.forEach(function (a) {
          a.blocks.forEach(function (b) {
            const act = acts[b.actId];
            if (!act) {
              missingRefs.push('Missing act: ' + b.actId);
              return;
            }
            const sec = act.sections.find(function (s) { return s.id === b.sectionId; });
            if (!sec) {
              missingRefs.push('Missing section: ' + b.actId + ':' + b.sectionId);
              return;
            }
            const clauses = sliceBlockClauses(sec, b);
            if (!clauses.length) {
              missingRefs.push('Empty slice: ' + b.actId + ':' + b.sectionId + ' (' + b.fromClause + '..' + b.toClause + ')');
            }
            clauses.forEach(function (c) {
              covered[b.actId + ':' + b.sectionId + ':' + c.id] = true;
            });
          });
        });
      });

      const uncoveredClauses = [];
      let totalClauses = 0;
      Object.keys(acts).forEach(function (actId) {
        acts[actId].sections.forEach(function (sec) {
          sec.clauses.forEach(function (cl) {
            totalClauses++;
            if (!covered[actId + ':' + sec.id + ':' + cl.id]) {
              uncoveredClauses.push(actId + ':' + sec.id + ':' + cl.id);
            }
          });
        });
      });

      return {
        actsCount: Object.keys(acts).length,
        totalClauses: totalClauses,
        coveredClauses: totalClauses - uncoveredClauses.length,
        uncoveredCount: uncoveredClauses.length,
        uncoveredClauses: uncoveredClauses,
        missingRefs: missingRefs
      };
    }
  };

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', function () {
    searchUI = window.FRI_SEARCH.initUI();

    const menuBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('mobile-close-btn');
    const backdrop = document.getElementById('sidebar-backdrop');
    const sidebar = document.getElementById('sidebar');

    menuBtn.addEventListener('click', function () {
      if (sidebar.classList.contains('is-open')) closeMobileDrawer(true);
      else openMobileDrawer();
    });
    closeBtn.addEventListener('click', function () { closeMobileDrawer(true); });
    backdrop.addEventListener('click', function () { closeMobileDrawer(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('is-open')) {
        closeMobileDrawer(true);
      }
    });
    if (window.matchMedia) {
      const desktopMq = window.matchMedia('(min-width: 961px)');
      const onDesktop = function (ev) { if (ev.matches) closeMobileDrawer(false); };
      if (desktopMq.addEventListener) desktopMq.addEventListener('change', onDesktop);
    }

    // Sync state & ARIA when browser Ctrl+F auto-expands a hidden="until-found" sidebar group
    sidebar.addEventListener('beforematch', function (e) {
      const wrap = e.target && e.target.closest ? e.target.closest('[data-title-wrap]') : null;
      if (!wrap) return;
      const tid = wrap.getAttribute('data-title-wrap');
      if (tid) {
        state.expandedTitles[tid] = true;
        const btn = sidebar.querySelector('[data-title-toggle="' + CSS.escape(tid) + '"]');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }
    });

    if (USE_CLEAN_URL) {
      document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        const rawHref = a.getAttribute('href') || '';
        if (rawHref.indexOf('#/') === 0) {
          e.preventDefault();
          navigateTo(rawHref);
          return;
        }
        if (rawHref.indexOf('mailto:') === 0 || rawHref.indexOf('tel:') === 0 || rawHref.indexOf('#') === 0) return;
        let u;
        try { u = new URL(a.href); } catch (err) { return; }
        if (u.origin !== window.location.origin) return;
        if (u.pathname.indexOf(BASE_PATH) !== 0) return;
        const rel = u.pathname.slice(BASE_PATH.length);
        if (/^(?:recodified|pdfs|assets)(?:\/|$)/i.test(rel) || /\.pdf$/i.test(rel)) return;
        e.preventDefault();
        window.history.pushState(null, '', u.pathname + u.search);
        routeWithTransition();
      });
      window.addEventListener('popstate', routeWithTransition);
    }

    window.addEventListener('hashchange', routeWithTransition);
    if (!window.CSS || !CSS.supports('animation-timeline', 'scroll()')) {
      window.addEventListener('scroll', function () {
        const bar = document.getElementById('reading-progress');
        if (!bar) return;
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
        bar.style.transform = 'scaleX(' + ratio + ')';
      }, { passive: true });
    }
    route();
  });
})();
