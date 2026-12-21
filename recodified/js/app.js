/**
 * Єдиний Кодекс ФРІ (Проєкт повної рекодифікації) — роутер, пошук, реєстр колізій.
 */
(function () {
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatText(text) {
    const html = esc(text).replace(/#[0-9a-fA-F]{6}\b/g, function (hex) {
      return '<span class="hex-chip"><span class="hex-swatch" style="background:' + hex + '"></span><code>' + hex + '</code></span>';
    });

    const rawParas = html.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    const out = [];

    rawParas.forEach(function (para) {
      if (/(?:^|[\s:])(?:\(\d+\)|\d+\))\s+/.test(para) && /(?:[\s;:])(?:\(2\)|2\))\s+/.test(para)) {
        const parts = para.split(/(?=(?:^|[\s;:])(?:\(\d+\)|\d+\))\s+)/);
        const lead = parts[0].trim();
        const items = parts.slice(1).map(function (s) { return s.trim(); }).filter(Boolean);
        if (items.length >= 2) {
          if (lead && !/^(?:\(\d+\)|\d+\))/.test(lead)) out.push('<span class="clause-para">' + lead + '</span>');
          else if (lead) items.unshift(lead);
          out.push(
            '<span class="inline-list">' +
              items.map(function (it) {
                const m = it.match(/^(\(\d+\)|\d+\))\s+([\s\S]+)$/);
                if (m) return '<span class="inline-list-item"><span class="inline-list-num">' + m[1] + '</span><span>' + m[2] + '</span></span>';
                return '<span class="inline-list-item"><span>' + it + '</span></span>';
              }).join('') +
            '</span>'
          );
          return;
        }
      }

      if (para.length > 260 && para.indexOf(':') !== -1) {
        const cIdx = para.indexOf(':');
        const lead = para.slice(0, cIdx + 1).trim();
        const rest = para.slice(cIdx + 1).trim();
        const semiItems = rest.split(/;\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (semiItems.length >= 3 && lead.length < 260) {
          out.push('<span class="clause-para">' + lead + '</span>');
          out.push(
            '<span class="inline-list">' +
              semiItems.map(function (it, idx) {
                const suffix = idx < semiItems.length - 1 ? ';' : '';
                return '<span class="inline-list-item"><span class="inline-list-num">•</span><span>' + it + suffix + '</span></span>';
              }).join('') +
            '</span>'
          );
          return;
        }
      }

      out.push('<span class="clause-para">' + para + '</span>');
    });

    return out.join('');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(msg); });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(msg); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  function getBooks() {
    return (window.FRI_RECODIFIED_BOOKS || []).slice().sort(function (a, b) { return a.num - b.num; });
  }

  function getAllCollisions() {
    const out = [];
    getBooks().forEach(function (b) {
      b.articles.forEach(function (a) {
        (a.collisions || []).forEach(function (c) {
          out.push({ book: b, article: a, collision: c });
        });
      });
    });
    return out;
  }

  const expandedBooks = {};

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').hidden = true;
    document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'false');
  }

  function setActiveMode(mode) {
    document.querySelectorAll('.mode-tab[data-mode]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mode') === mode);
    });
  }

  function renderSidebar(activeBookId, activeArtId) {
    const container = document.getElementById('sidebar-content');
    const books = getBooks();
    let html = '<div class="sidebar-section-label">Книги Єдиного Кодексу (' + books.length + ')</div>';

    books.forEach(function (b) {
      const isExp = expandedBooks[b.id] || b.id === activeBookId;
      const isActive = b.id === activeBookId && !activeArtId;
      html += (
        '<div class="nav-title-group">' +
          '<button type="button" class="nav-title-btn' + (isActive ? ' active' : '') + '" data-book-toggle="' + b.id + '">' +
            '<span class="nav-title-num">' + esc(b.roman) + '</span>' +
            '<span>' + esc(b.title) + '</span>' +
          '</button>' +
          '<ul class="nav-articles"' + (isExp ? '' : ' hidden') + '>' +
            b.articles.map(function (a) {
              return (
                '<li><a class="nav-article-link' + (a.id === activeArtId ? ' active' : '') + '" href="#/' + b.id + '/' + a.id + '">' +
                  '<span class="nav-article-num">Ст. ' + a.num + '</span>' +
                  '<span>' + esc(a.title) + '</span>' +
                '</a></li>'
              );
            }).join('') +
          '</ul>' +
        '</div>'
      );
    });

    container.innerHTML = html;
    container.querySelectorAll('[data-book-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const bid = btn.getAttribute('data-book-toggle');
        expandedBooks[bid] = !expandedBooks[bid];
        window.location.hash = '#/' + bid;
      });
    });
    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMobileDrawer);
    });
  }

  function renderArticleCard(book, art, isSingle) {
    const baseHash = '#/' + book.id + '/' + art.id;
    const partsHtml = art.parts.map(function (p) {
      const pHash = baseHash + '?part=' + encodeURIComponent(p.num);
      const citePrefix = 'Єдиний Кодекс ФРІ (проєкт), Книга ' + book.roman + ', Ст. ' + art.num + ', ч. ' + p.num;
      return (
        '<div class="clause-row clause-level-1" id="art-' + art.num + '-p-' + p.num + '">' +
          '<button type="button" class="clause-num-btn" data-copy-link="' + esc(pHash) + '" title="Копіювати посилання">' + esc(p.num) + '.</button>' +
          '<div class="clause-text-wrap">' +
            '<p class="clause-text">' +
              formatText(p.text) +
              (p.tag ? '<span class="recod-part-tag">' + esc(p.tag) + '</span>' : '') +
              '<span class="clause-actions">' +
                '<button type="button" class="clause-action-btn" data-copy-link="' + esc(pHash) + '">Посилання</button>' +
                '<button type="button" class="clause-action-btn" data-copy-cite="' + esc(citePrefix) + '" data-cite-text="' + esc(p.text) + '" data-cite-hash="' + esc(pHash) + '">Цитата</button>' +
              '</span>' +
            '</p>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    const collisionsHtml = (art.collisions || []).map(function (c) {
      return (
        '<div class="collision-box">' +
          '<div><span class="collision-badge">Колізія / Узгодження</span><span class="collision-title">' + esc(c.title) + '</span></div>' +
          '<p class="collision-details">' + esc(c.details) + '</p>' +
          '<p class="collision-resolution"><strong>Узгодження:</strong> ' + esc(c.resolution) + '</p>' +
        '</div>'
      );
    }).join('');

    const sourcesHtml = (art.sources && art.sources.length)
      ? '<div class="sources-footer"><span class="sources-footer-label">Джерела норми:</span>' +
          art.sources.map(function (s) {
            return '<a class="source-chip" href="' + esc(s.href) + '">' + esc(s.label) + ' ↗</a>';
          }).join('') +
        '</div>'
      : '';

    return (
      '<article class="recod-article-card" id="' + art.id + '">' +
        '<div class="recod-article-head">' +
          '<div class="recod-article-num">Книга ' + esc(book.roman) + ' · Стаття ' + art.num + '</div>' +
          (isSingle
            ? '<h1 class="recod-article-title">' + esc(art.title) + '</h1>'
            : '<h2 class="recod-article-title"><a href="' + baseHash + '" style="color:inherit">' + esc(art.title) + '</a></h2>') +
          (art.overview ? '<p class="recod-article-overview">' + esc(art.overview) + '</p>' : '') +
        '</div>' +
        '<div class="recod-parts">' + partsHtml + '</div>' +
        collisionsHtml +
        sourcesHtml +
      '</article>'
    );
  }

  function wireCopy(container) {
    container.querySelectorAll('[data-copy-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        copyText(window.location.href.split('#')[0] + btn.getAttribute('data-copy-link'), 'Посилання скопійовано');
      });
    });
    container.querySelectorAll('[data-copy-cite]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const url = window.location.href.split('#')[0] + btn.getAttribute('data-cite-hash');
        copyText(btn.getAttribute('data-copy-cite') + ': «' + btn.getAttribute('data-cite-text') + '»\n' + url, 'Цитату скопійовано');
      });
    });
  }

  function renderHome() {
    setActiveMode('books');
    renderSidebar(null, null);

    const books = getBooks();
    const totalArts = books.reduce(function (s, b) { return s + b.articles.length; }, 0);
    const totalCol = getAllCollisions().length;

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<section class="hero-banner">' +
        '<div class="hero-eyebrow">Альтернативна версія · Повна рекодифікація</div>' +
        '<h1 class="hero-title">Єдиний Кодекс ФРІ</h1>' +
        '<p class="hero-desc">Гармонізований проєкт єдиного документа: усі 21 нормативний акт та чинні безстрокові приписи Контрольно-ревізійної комісії злиті в наскрізно пронумеровані статті без дублювань та із зафіксованими колізіями.</p>' +
        '<div class="hero-actions">' +
          '<a href="#/book-1" class="btn-primary">Читати з Книги I</a>' +
          '<a href="book.html" class="btn-secondary">Книжка PDF (друк / експорт) ↓</a>' +
          '<a href="#/collisions" class="btn-secondary">Реєстр колізій (' + totalCol + ')</a>' +
          '<a href="../" class="btn-secondary">Чинна база ↗</a>' +
        '</div>' +
        '<div class="hero-stats">' +
          '<span><strong>' + books.length + '</strong> Книг</span>' +
          '<span><strong>' + totalArts + '</strong> наскрізних статей</span>' +
          '<span><strong>21</strong> об’єднаний акт</span>' +
          '<span><strong>' + totalCol + '</strong> виявлених колізій і прогалин</span>' +
        '</div>' +
      '</section>' +
      '<h2 class="section-heading">Книги Єдиного Кодексу</h2>' +
      '<div class="titles-grid">' +
        books.map(function (b) {
          const first = b.articles[0].num;
          const last = b.articles[b.articles.length - 1].num;
          return (
            '<a class="title-card" href="#/' + b.id + '">' +
              '<div class="title-card-top">' +
                '<span class="title-card-badge">Книга ' + esc(b.roman) + '</span>' +
                '<span class="title-card-count">Ст. ' + first + '–' + last + '</span>' +
              '</div>' +
              '<h3 class="title-card-name">' + esc(b.title) + '</h3>' +
              '<p class="title-card-desc">' + esc(b.overview) + '</p>' +
            '</a>'
          );
        }).join('') +
      '</div>'
    );

    document.getElementById('toc-content').innerHTML =
      '<div class="toc-sources-box"><h3 class="toc-heading">Порівняння версій</h3>' +
      '<div class="toc-source-item"><a href="../">Чинна база (21 акт дослівно) ↗</a></div>' +
      '<div class="toc-source-item"><a href="../#/history">Історія Статуту (2006–2026) ↗</a></div>' +
      '<div class="toc-source-item"><a href="#/collisions">Реєстр колізій (' + totalCol + ')</a></div>' +
      '</div>';
  }

  function renderBook(bookId, artId, partNum) {
    const books = getBooks();
    const book = books.find(function (b) { return b.id === bookId; });
    if (!book) return renderHome();

    expandedBooks[book.id] = true;
    setActiveMode('books');
    renderSidebar(book.id, artId || null);

    const main = document.getElementById('main-content');
    const toc = document.getElementById('toc-content');

    if (artId) {
      const art = book.articles.find(function (a) { return a.id === artId; });
      if (!art) return renderBook(bookId, null);

      const flat = [];
      books.forEach(function (b) { b.articles.forEach(function (a) { flat.push({ book: b, art: a }); }); });
      const idx = flat.findIndex(function (x) { return x.art.id === art.id; });
      const prev = idx > 0 ? flat[idx - 1] : null;
      const next = idx < flat.length - 1 ? flat[idx + 1] : null;

      main.innerHTML = (
        '<nav class="breadcrumbs"><a href="#/">Єдиний Кодекс</a><span class="breadcrumb-sep">/</span><a href="#/' + book.id + '">Книга ' + esc(book.roman) + '. ' + esc(book.title) + '</a><span class="breadcrumb-sep">/</span><span>Ст. ' + art.num + '</span></nav>' +
        renderArticleCard(book, art, true) +
        '<nav class="pager-nav">' +
          (prev ? '<a class="pager-link" href="#/' + prev.book.id + '/' + prev.art.id + '"><span class="pager-dir">← Попередня</span><span class="pager-name">Ст. ' + prev.art.num + '. ' + esc(prev.art.title) + '</span></a>' : '<div></div>') +
          (next ? '<a class="pager-link pager-link--next" href="#/' + next.book.id + '/' + next.art.id + '"><span class="pager-dir">Наступна →</span><span class="pager-name">Ст. ' + next.art.num + '. ' + esc(next.art.title) + '</span></a>' : '<div></div>') +
        '</nav>'
      );
      wireCopy(main);

      toc.innerHTML =
        '<h3 class="toc-heading">Статті Книги ' + esc(book.roman) + '</h3><ul class="toc-list">' +
        book.articles.map(function (a) {
          return '<li><a class="toc-link' + (a.id === art.id ? ' active' : '') + '" href="#/' + book.id + '/' + a.id + '">Ст. ' + a.num + '. ' + esc(a.title) + '</a></li>';
        }).join('') + '</ul>';

      if (partNum) {
        const el = document.getElementById('art-' + art.num + '-p-' + partNum);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('is-highlighted');
          setTimeout(function () { el.classList.remove('is-highlighted'); }, 3000);
        }
      }
      return;
    }

    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Єдиний Кодекс</a><span class="breadcrumb-sep">/</span><span>Книга ' + esc(book.roman) + '</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Книга ' + esc(book.roman) + ' Єдиного Кодексу ФРІ</div>' +
        '<h1 class="article-title">' + esc(book.title) + '</h1>' +
      '</header>' +
      '<section class="overview-card">' +
        '<div class="overview-grid">' +
          '<div><div class="overview-row-label">У чому сенс і що регулює</div><p class="overview-row-text">' + esc(book.overview) + '</p></div>' +
          '<div><div class="overview-row-label">Взаємодія з іншими Книгами</div><p class="overview-row-text">' + esc(book.interaction) + '</p></div>' +
        '</div>' +
      '</section>' +
      book.articles.map(function (a) { return renderArticleCard(book, a, false); }).join('')
    );
    wireCopy(main);

    toc.innerHTML =
      '<h3 class="toc-heading">На цій сторінці</h3><ul class="toc-list">' +
      book.articles.map(function (a) {
        return '<li><a class="toc-link" href="#/' + book.id + '/' + a.id + '">Ст. ' + a.num + '. ' + esc(a.title) + '</a></li>';
      }).join('') + '</ul>';
  }

  function renderCollisions() {
    setActiveMode('collisions');
    renderSidebar(null, null);
    const items = getAllCollisions();

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Єдиний Кодекс</a><span class="breadcrumb-sep">/</span><span>Реєстр колізій</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Юридичний аудит 21 акта</div>' +
        '<h1 class="article-title">Виявлені колізії, прогалини та узгодження (' + items.length + ')</h1>' +
        '<p class="article-summary">Перелік усіх розбіжностей між Статутом 2026 року, старішими положеннями (2019–2023) та приписами Контрольно-ревізійної комісії, виявлених під час повної рекодифікації.</p>' +
      '</header>' +
      items.map(function (it) {
        return (
          '<div class="collision-box" style="margin:0 0 14px">' +
            '<div><span class="collision-badge">Ст. ' + it.article.num + '</span><span class="collision-title">' + esc(it.collision.title) + '</span></div>' +
            '<p class="collision-details">' + esc(it.collision.details) + '</p>' +
            '<p class="collision-resolution"><strong>Узгодження:</strong> ' + esc(it.collision.resolution) + '</p>' +
            '<div style="margin-top:6px;font-size:12px"><a href="#/' + it.book.id + '/' + it.article.id + '" style="font-weight:600">Перейти до Ст. ' + it.article.num + '. ' + esc(it.article.title) + ' →</a></div>' +
          '</div>'
        );
      }).join('')
    );
    document.getElementById('toc-content').innerHTML = '';
  }

  // Search
  function initSearch() {
    const modal = document.getElementById('search-modal');
    const trigger = document.getElementById('search-trigger');
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('search-clear-btn');
    const closeBtn = document.getElementById('search-close-btn');
    const meta = document.getElementById('search-meta');
    const results = document.getElementById('search-results');

    function run() {
      const q = input.value.trim().toLowerCase();
      clearBtn.hidden = !q;
      if (q.length < 2) {
        meta.textContent = 'Введіть щонайменше 2 символи для пошуку по 65 статтях.';
        results.innerHTML = '';
        return;
      }
      const hits = [];
      getBooks().forEach(function (b) {
        b.articles.forEach(function (a) {
          a.parts.forEach(function (p) {
            const hay = ('ст. ' + a.num + ' ' + a.title + ' ' + p.text + ' ' + (p.tag || '')).toLowerCase();
            if (hay.indexOf(q) !== -1) {
              hits.push({ book: b, art: a, part: p });
            }
          });
        });
      });
      meta.textContent = hits.length ? 'Знайдено збігів: ' + hits.length : 'Нічого не знайдено.';
      results.innerHTML = hits.slice(0, 50).map(function (h) {
        return (
          '<a class="search-result-item" href="#/' + h.book.id + '/' + h.art.id + '?part=' + h.part.num + '">' +
            '<div class="search-result-top">' +
              '<span class="source-badge source-badge--statut">Ст. ' + h.art.num + ', ч. ' + h.part.num + '</span>' +
              '<span class="search-result-loc">Книга ' + esc(h.book.roman) + ' · ' + esc(h.art.title) + '</span>' +
            '</div>' +
            '<div class="search-result-snippet">' + esc(h.part.text.slice(0, 240)) + (h.part.text.length > 240 ? '…' : '') + '</div>' +
          '</a>'
        );
      }).join('');
      results.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
    }

    function open() { modal.hidden = false; document.body.style.overflow = 'hidden'; input.focus(); run(); }
    function close() { modal.hidden = true; document.body.style.overflow = ''; }

    trigger.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    clearBtn.addEventListener('click', function () { input.value = ''; input.focus(); run(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    input.addEventListener('input', run);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) close();
      if (e.key === '/' && modal.hidden && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); open(); }
    });
  }

  function route() {
    const raw = (window.location.hash || '#/').slice(1);
    const sp = raw.split('?');
    const segs = sp[0].replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    let partNum = null;
    if (sp[1]) {
      sp[1].split('&').forEach(function (kv) {
        const p = kv.split('=');
        if (p[0] === 'part') partNum = decodeURIComponent(p[1] || '');
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (segs.length === 0) renderHome();
    else if (segs[0] === 'collisions') renderCollisions();
    else renderBook(segs[0], segs[1] || null, partNum);
  }

  document.addEventListener('DOMContentLoaded', function () {
    const cEl = document.getElementById('collisions-count');
    if (cEl) cEl.textContent = String(getAllCollisions().length);

    initSearch();
    const menuBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('mobile-close-btn');
    const backdrop = document.getElementById('sidebar-backdrop');
    const sidebar = document.getElementById('sidebar');
    menuBtn.addEventListener('click', function () {
      const open = sidebar.classList.toggle('is-open');
      backdrop.hidden = !open;
    });
    closeBtn.addEventListener('click', closeMobileDrawer);
    backdrop.addEventListener('click', closeMobileDrawer);

    window.addEventListener('hashchange', route);
    route();
  });
})();
