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
    expandedTitles: {}
  };

  let searchUI = null;
  let toastTimer = null;

  // Індекс приміток КРК за ключем "<actId>:<clauseId>"
  const krkByTarget = {};
  (window.FRI_KRK_NOTES || []).forEach(function (note) {
    (note.targets || []).forEach(function (t) {
      if (!krkByTarget[t]) krkByTarget[t] = [];
      krkByTarget[t].push(note);
    });
  });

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

  function parseHash() {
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

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').hidden = true;
    document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'false');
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
          '<button type="button" class="nav-title-btn' + (isTitleActive ? ' active' : '') + '" data-title-toggle="' + t.id + '">' +
            '<span class="nav-title-num">' + esc(t.num) + '</span>' +
            '<span>' + esc(t.title) + '</span>' +
          '</button>' +
          '<ul class="nav-articles"' + (isExpanded ? '' : ' hidden') + '>' +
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
        '</div>'
      );
    });

    container.innerHTML = html;

    container.querySelectorAll('[data-title-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.getAttribute('data-title-toggle');
        state.expandedTitles[tid] = !state.expandedTitles[tid];
        window.location.hash = '#/codex/' + tid;
      });
    });

    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMobileDrawer);
    });
  }

  function renderActsSidebar(activeActId) {
    const container = document.getElementById('sidebar-content');
    const acts = Object.values(window.FRI_ACTS || {}).sort(function (a, b) {
      return (a.priority || 9) - (b.priority || 9) || a.shortTitle.localeCompare(b.shortTitle, 'uk');
    });

    let html = '<div class="sidebar-section-label">Першоджерела (' + acts.length + ' актів)</div>';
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
      a.addEventListener('click', closeMobileDrawer);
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

    const krkHtml = showKrkHere
      ? krkNotes.map(renderKrkNoteCard).join('')
      : '';

    const displayNum = clause.num || '§';
    const citePrefix = contextLabel + ' — ' + act.shortTitle + ', п. ' + (clause.num || clause.id).replace(/\.$/, '');

    return (
      '<div class="clause-row clause-level-' + level + '" id="' + domId + '" data-act="' + esc(act.id) + '" data-clause="' + esc(clause.id) + '">' +
        '<button type="button" class="clause-num-btn" data-copy-link="' + esc(permHash) + '" title="Клікніть, щоб скопіювати пряме посилання на пункт">' + esc(displayNum) + '</button>' +
        '<div class="clause-text-wrap">' +
          '<p class="clause-text">' +
            linkify(clause.text, baseHash) +
            '<span class="clause-actions">' +
              '<button type="button" class="clause-action-btn" data-copy-link="' + esc(permHash) + '">Посилання</button>' +
              '<button type="button" class="clause-action-btn" data-copy-cite="' + esc(citePrefix) + '" data-cite-text="' + esc(clause.text) + '" data-cite-hash="' + esc(permHash) + '">Цитата</button>' +
            '</span>' +
          '</p>' +
          footnotesHtml +
          krkHtml +
        '</div>' +
      '</div>'
    );
  }

  function wireClauseButtons(container) {
    container.querySelectorAll('[data-copy-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const hash = btn.getAttribute('data-copy-link');
        const fullUrl = window.location.href.split('#')[0] + hash;
        copyText(fullUrl, 'Пряме посилання на пункт скопійовано');
      });
    });

    container.querySelectorAll('[data-copy-cite]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const prefix = btn.getAttribute('data-copy-cite');
        const text = btn.getAttribute('data-cite-text');
        const hash = btn.getAttribute('data-cite-hash');
        const fullUrl = window.location.href.split('#')[0] + hash;
        const formatted = prefix + ': «' + text + '»\n' + fullUrl;
        copyText(formatted, 'Цитату з посиланням скопійовано');
      });
    });
  }

  // ---------- Views ----------
  function renderHome() {
    setActiveModeTab('codex');
    renderCodexSidebar(null, null);

    const actsCount = Object.keys(window.FRI_ACTS || {}).length;
    const titles = window.FRI_CODEX.titles;
    const articlesCount = titles.reduce(function (acc, t) { return acc + t.articles.length; }, 0);
    const krkCount = (window.FRI_KRK_NOTES || []).length;
    const cov = window.FRI_CODE.verifyCoverage();
    const covPct = cov.totalClauses ? Math.round((cov.coveredClauses / cov.totalClauses) * 100) : 0;
    const note = window.FRI_CODEX.meta.terminologyNote;

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<section class="hero-banner">' +
        '<div class="hero-eyebrow">Офіційна внутрішня нормативна база · ' + esc(window.FRI_CODEX.meta.updated) + '</div>' +
        '<h1 class="hero-title">Кодекс ФРІ</h1>' +
        '<p class="hero-desc">' + esc(window.FRI_CODEX.meta.subtitle) + '. Усі норми Статуту та підзаконних актів зведені поруч за змістовними блоками — зі збереженням 100% дослівного тексту та правозастосовних приміток Контрольно-ревізійної комісії.</p>' +
        '<div class="hero-actions">' +
          '<a href="#/codex/title-1/art-1-1" class="btn-primary">Почати з Розділу 1</a>' +
          '<a href="#/acts/statut" class="btn-secondary">Читати повний Статут ФРІ</a>' +
          '<button type="button" id="hero-search-btn" class="btn-secondary">Пошук по Кодексу</button>' +
        '</div>' +
        '<div class="hero-stats" data-coverage-ok="' + (cov.uncoveredCount === 0 && cov.missingRefs.length === 0) + '">' +
          '<span><strong>' + titles.length + '</strong> змістовних розділів</span>' +
          '<span><strong>' + articlesCount + '</strong> консолідованих статей</span>' +
          '<span><strong>' + actsCount + '</strong> першоджерел (PDF)</span>' +
          '<span><strong>' + cov.coveredClauses + '/' + cov.totalClauses + '</strong> норм (' + covPct + '%)</span>' +
          '<span><strong>' + krkCount + '</strong> приміток Контрольно-ревізійної комісії</span>' +
        '</div>' +
      '</section>' +

      '<div class="editorial-note">' +
        '<div class="editorial-note-title">ℹ ' + esc(note.title) + '</div>' +
        '<div>' + esc(note.text) + '</div>' +
      '</div>' +

      '<h2 class="section-heading">Розділи Кодексу (Titles)</h2>' +
      '<div class="titles-grid">' +
        titles.map(function (t) {
          return (
            '<a class="title-card" href="#/codex/' + t.id + '">' +
              '<div class="title-card-top">' +
                '<span class="title-card-badge">Розділ ' + esc(t.num) + '</span>' +
                '<span class="title-card-count">' + t.articles.length + ' ст.</span>' +
              '</div>' +
              '<h3 class="title-card-name">' + esc(t.title) + '</h3>' +
              '<p class="title-card-desc">' + esc(t.shortDesc) + '</p>' +
            '</a>'
          );
        }).join('') +
      '</div>'
    );

    document.getElementById('hero-search-btn').addEventListener('click', function () {
      if (searchUI) searchUI.openModal('');
    });

    renderRightToc([
      { id: '', label: 'Швидкий доступ' }
    ], [
      { label: 'Статут ФРІ (жовтень 2026)', href: '#/acts/statut', badge: 'Статут' },
      { label: 'Членські внески', href: '#/codex/title-2/art-2-3', badge: 'Розд. 2' },
      { label: 'Конференція ФРІ', href: '#/codex/title-3/art-3-1', badge: 'Розд. 3' },
      { label: 'Місцеві осередки', href: '#/codex/title-5/art-5-1', badge: 'Розд. 5' },
      { label: 'Практика та приписи Контрольно-ревізійної комісії', href: '#/krk', badge: 'Приписи' },
      { label: 'Глосарій термінів', href: '#/glossary', badge: 'Словник' }
    ]);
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
                '<span class="title-card-count">' + uniqActs.length + ' джер.</span>' +
              '</div>' +
              '<h3 class="title-card-name">' + esc(a.title) + '</h3>' +
              '<p class="title-card-desc">' + esc(a.summary) + '</p>' +
            '</a>'
          );
        }).join('') +
      '</div>'
    );

    renderRightToc([], title.articles.map(function (a) {
      return { label: a.num + ' ' + a.title, href: '#/codex/' + title.id + '/' + a.id };
    }));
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
              '<a class="source-badge ' + badgeCls + '" href="' + actSecHref + '" title="Відкрити у першоджерелі">' +
                esc(act.typeLabel) + ' · ' + esc(act.shortTitle) + (sec.num ? ' · розд. ' + esc(sec.num) : '') +
              '</a>' +
              (block.excerpt ? '<span class="excerpt-tag">Пов’язаний витяг</span>' : '') +
              '<h2 class="norm-block-heading">' + esc(headingText) + '</h2>' +
            '</div>' +
            '<div class="norm-block-links">' +
              '<a href="' + actSecHref + '">Першоджерело</a>' +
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
      noteHtml +
      toolbarHtml +
      blocksHtml +
      '<nav class="pager-nav" aria-label="Навігація між статтями">' +
        (prev
          ? '<a class="pager-link" href="#/codex/' + prev.title.id + '/' + prev.article.id + '"><span class="pager-dir">← Попередня</span><span class="pager-name">' + esc(prev.article.num + ' ' + prev.article.title) + '</span></a>'
          : '<div></div>') +
        (next
          ? '<a class="pager-link pager-link--next" href="#/codex/' + next.title.id + '/' + next.article.id + '"><span class="pager-dir">Наступна →</span><span class="pager-name">' + esc(next.article.num + ' ' + next.article.title) + '</span></a>'
          : '<div></div>') +
      '</nav>'
    );

    wireClauseButtons(main);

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

    const acts = Object.values(window.FRI_ACTS || {}).sort(function (a, b) {
      return (a.priority || 9) - (b.priority || 9) || a.shortTitle.localeCompare(b.shortTitle, 'uk');
    });

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><span>Першоджерела</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Повні офіційні тексти</div>' +
        '<h1 class="article-title">Першоджерела (' + acts.length + ' актів)</h1>' +
        '<p class="article-summary">Цілісні дослівні тексти всіх 20 документів ФРІ з метаданими затвердження та посиланнями на оригінальні PDF-файли.</p>' +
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

    setActiveModeTab('acts');
    renderActsSidebar(act.id);

    const baseHash = '#/acts/' + act.id;
    const isStatut = act.id === 'statut';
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
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Кодекс ФРІ</a><span class="breadcrumb-sep">/</span><a href="#/acts">Першоджерела</a><span class="breadcrumb-sep">/</span><span>' + esc(act.shortTitle) + '</span></nav>' +
      '<header class="article-header">' +
        '<div style="margin-bottom:8px"><span class="source-badge ' + badgeCls + '">' + esc(act.typeLabel) + (act.edition ? ' · ' + esc(act.edition) : '') + '</span></div>' +
        '<h1 class="article-title">' + esc(act.title) + '</h1>' +
        (act.officialTitle && act.officialTitle.toLowerCase() !== act.title.toLowerCase()
          ? '<p style="font-size:13px;color:var(--text-muted);margin:0 0 8px">Офіційна назва в PDF: <em>' + esc(act.officialTitle) + '</em></p>'
          : '') +
        '<p class="article-summary">' + esc(act.summary) + '</p>' +
      '</header>' +
      '<div class="act-meta-card">' +
        '<div class="act-meta-grid">' +
          '<div><div class="act-meta-label">Затверджено</div><div class="act-meta-val">' + esc(act.approvedBy || 'Не зазначено в PDF') + '</div></div>' +
          (act.enactedBy ? '<div><div class="act-meta-label">Введено в дію / Підписано</div><div class="act-meta-val">' + esc(act.enactedBy) + '</div></div>' : '') +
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
        '<div class="article-eyebrow">Правозастосовна практика (US Code Annotated)</div>' +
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

  // ---------- Right TOC & ScrollSpy ----------
  function renderRightToc(tocItems, sourceLinks) {
    const el = document.getElementById('toc-content');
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
    } else if (segs[0] === 'glossary') {
      renderGlossary();
    } else {
      renderHome();
    }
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
      const open = sidebar.classList.toggle('is-open');
      backdrop.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    closeBtn.addEventListener('click', closeMobileDrawer);
    backdrop.addEventListener('click', closeMobileDrawer);

    window.addEventListener('hashchange', route);
    route();
  });
})();
