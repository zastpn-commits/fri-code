/**
 * Єдиний Кодекс ФРІ (Проєкт повної рекодифікації) — роутер, пошук, реєстр колізій.
 */
(function () {
  const USE_CLEAN_URL = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const BASE_PATH = (function () {
    const b = document.querySelector('base');
    if (b && b.getAttribute('href')) {
      const u = new URL(b.getAttribute('href'), window.location.origin);
      return u.pathname.replace(/\/+$/, '') + '/';
    }
    const p = window.location.pathname;
    if (p === '/fri-code/recodified' || p.indexOf('/fri-code/recodified/') === 0) return '/fri-code/recodified/';
    return '/';
  })();
  const PARENT_BASE = BASE_PATH.replace(/recodified\/$/, '');

  function toCleanUrl(hashOrPath) {
    let raw = String(hashOrPath || '');
    if (raw.indexOf('../#/') === 0) {
      raw = raw.slice(5);
      const sp = raw.split('?');
      return PARENT_BASE + sp[0].replace(/^\/+|\/+$/g, '') + (sp[1] ? '?' + sp[1] : '');
    }
    if (raw.indexOf('#/') === 0) raw = raw.slice(2);
    else if (raw.indexOf('#') === 0) raw = raw.slice(1);
    const sp = raw.split('?');
    const cleanPath = sp[0].replace(/^\/+|\/+$/g, '');
    const qs = sp[1] ? '?' + sp[1] : '';
    if (!USE_CLEAN_URL) return '#/' + cleanPath + qs;
    return BASE_PATH + cleanPath + qs;
  }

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
    root.querySelectorAll('a[href^="#/"], a[href^="../#/"]').forEach(function (a) {
      a.setAttribute('href', toCleanUrl(a.getAttribute('href')));
    });
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const ABBR_RE = /(?:^|[\s(«])(?:п|пп|ст|ч|розд|р|рр|м|с|смт|грн|тис|мін|макс|напр|зокр|див|ім|т|ін|д|о|в|вул|кв|обл|р-н|№|\d+|[А-ЯІЇЄҐA-Z])\.$/i;

  function splitSentences(para) {
    const sentences = [];
    let buf = '';
    const tokens = para.split(/(\s+)/);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (/^\s+$/.test(tok)) {
        const next = tokens[i + 1] || '';
        const prevTrim = buf.trim();
        const endsSentence = /[.!?»)"']$/.test(prevTrim) && /[.!?][»)"']*$/.test(prevTrim);
        const startsUpper = /^[«"'(]*[А-ЯІЇЄҐA-Z]/.test(next);
        if (endsSentence && startsUpper && !ABBR_RE.test(prevTrim)) {
          sentences.push(prevTrim);
          buf = '';
          continue;
        }
      }
      buf += tok;
    }
    if (buf.trim()) sentences.push(buf.trim());
    return sentences.length ? sentences : [para];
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
          if (lead && !/^(?:\(\d+\)|\d+\))/.test(lead)) {
            splitSentences(lead).forEach(function (sent) {
              out.push('<span class="clause-para">' + sent + '</span>');
            });
          } else if (lead) {
            items.unshift(lead);
          }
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
          splitSentences(lead).forEach(function (sent) {
            out.push('<span class="clause-para">' + sent + '</span>');
          });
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

      splitSentences(para).forEach(function (sent) {
        out.push('<span class="clause-para">' + sent + '</span>');
      });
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
    return (window.FRI_RECODIFIED_BOOKS || []).toSorted(function (a, b) { return a.num - b.num; });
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
  const SUPPORTS_UNTIL_FOUND = 'onbeforematch' in HTMLElement.prototype;
  const HIDDEN_COLLAPSED_ATTR = SUPPORTS_UNTIL_FOUND ? ' hidden="until-found"' : ' hidden';

  let activeScrollspyCleanup = null;
  function clearScrollspy() {
    if (typeof activeScrollspyCleanup === 'function') {
      activeScrollspyCleanup();
      activeScrollspyCleanup = null;
    }
  }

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

  function setActiveMode(mode) {
    document.querySelectorAll('.mode-tab[data-mode]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-mode') === mode);
    });
  }

  function renderSidebar(activeBookId, activeArtId) {
    const container = document.getElementById('sidebar-content');
    const books = getBooks();
    let html = '<div class="sidebar-section-label">Книги Зводу ФРІ (' + books.length + ')</div>';

    books.forEach(function (b) {
      const isExp = expandedBooks[b.id] || b.id === activeBookId;
      const isActive = b.id === activeBookId && !activeArtId;
      html += (
        '<div class="nav-title-group">' +
          '<button type="button" class="nav-title-btn' + (isActive ? ' active' : '') + '" data-book-toggle="' + b.id + '" aria-expanded="' + String(!!isExp) + '">' +
            '<span class="nav-title-num">' + esc(b.roman) + '</span>' +
            '<span>' + esc(b.title) + '</span>' +
          '</button>' +
          '<div class="nav-articles-wrap" data-book-wrap="' + b.id + '"' + (isExp ? '' : HIDDEN_COLLAPSED_ATTR) + '>' +
            '<ul class="nav-articles">' +
              b.articles.map(function (a) {
                return (
                  '<li><a class="nav-article-link' + (a.id === activeArtId ? ' active' : '') + '" data-spy-art="' + esc(a.id) + '" href="#/' + b.id + '/' + a.id + '">' +
                    '<span class="nav-article-num">Ст. ' + a.num + '</span>' +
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
    container.querySelectorAll('[data-book-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const bid = btn.getAttribute('data-book-toggle');
        expandedBooks[bid] = !expandedBooks[bid];
        navigateTo('#/' + bid);
      });
    });
    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMobileDrawer(false); });
    });
  }

  function renderOrganDuties(art, isSingle) {
    const duties = window.FRI_ORGAN_DUTIES && window.FRI_ORGAN_DUTIES[art.id];
    if (!duties || !duties.groups || !duties.groups.length) return '';

    const groupsHtml = duties.groups.map(function (g) {
      const itemsHtml = g.items.map(function (it) {
        const refsHtml = (it.refs && it.refs.length)
          ? ' <span class="organ-duties-refs">' + it.refs.map(function (r) {
              return '<a class="organ-duties-ref" href="' + esc(r.href) + '">' + esc(r.label) + ' ↗</a>';
            }).join('') + '</span>'
          : '';
        return '<li>' + esc(it.text) + refsHtml + '</li>';
      }).join('');

      return (
        '<div class="organ-duties-group organ-duties-group--' + esc(g.key || 'own') + '">' +
          '<h4 class="organ-duties-group-title">' + esc(g.title) + '</h4>' +
          '<ul class="organ-duties-list">' + itemsHtml + '</ul>' +
        '</div>'
      );
    }).join('');

    const inner = (
      '<div class="organ-duties-body">' +
        '<p class="organ-duties-sub">' + esc(duties.subtitle) + '</p>' +
        '<div class="organ-duties-grid">' + groupsHtml + '</div>' +
      '</div>'
    );

    if (isSingle) {
      return (
        '<section class="organ-duties-box" aria-label="Карта обов’язків за всіма документами ФРІ">' +
          '<div class="organ-duties-head">' +
            '<span class="organ-duties-badge">Гайд для ролі</span>' +
            '<h3 class="organ-duties-title">' + esc(duties.roleTitle) + ': що робити за всіма документами ФРІ</h3>' +
          '</div>' +
          inner +
        '</section>'
      );
    }

    return (
      '<details class="organ-duties-details">' +
        '<summary class="organ-duties-summary">' +
          '<span class="organ-duties-badge">Гайд</span>' +
          '<span>Повна карта обов’язків, погоджень і звітування за всіма документами ФРІ (' + duties.groups.length + ' блоків)</span>' +
        '</summary>' +
        inner +
      '</details>'
    );
  }

  function renderHandbookLinkNote(art) {
    const duties = window.FRI_ORGAN_DUTIES && window.FRI_ORGAN_DUTIES[art.id];
    if (!duties) return '';
    return (
      '<div class="organ-duties-link-note">' +
        '<div class="organ-duties-link-text">' +
          '<span class="organ-duties-badge">Гайд</span>' +
          '<span>Зведена карта обов’язків, погоджень і звітування: <strong>' + esc(duties.roleTitle) + '</strong></span>' +
        '</div>' +
        '<a class="organ-duties-link-btn" href="#/handbooks/' + art.id + '">Відкрити гайд →</a>' +
      '</div>'
    );
  }

  function renderArticleCard(book, art, isSingle) {
    const baseHash = '#/' + book.id + '/' + art.id;
    const partsHtml = art.parts.map(function (p) {
      const pHash = baseHash + '?part=' + encodeURIComponent(p.num);
      const citePrefix = 'Звід ФРІ (проєкт), Книга ' + book.roman + ', Ст. ' + art.num + ', ч. ' + p.num;
      return (
        '<div class="clause-row clause-level-1" id="art-' + art.num + '-p-' + p.num + '">' +
          '<button type="button" class="clause-num-btn" data-copy-cite="' + esc(citePrefix) + '" data-cite-text="' + esc(p.text) + '" data-cite-hash="' + esc(pHash) + '" title="Клікніть, щоб скопіювати цитату">' + esc(p.num) + '.</button>' +
          '<div class="clause-text-wrap">' +
            '<p class="clause-text">' +
              formatText(p.text) +
              (p.tag ? '<span class="recod-part-tag">' + esc(p.tag) + '</span>' : '') +
            '</p>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    const sourcesHtml = (art.sources && art.sources.length)
      ? '<div class="recod-sources-top"><span class="recod-sources-top-label">Джерела:</span>' +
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
          sourcesHtml +
        '</div>' +
        '<div class="recod-parts">' + partsHtml + '</div>' +
        renderHandbookLinkNote(art) +
      '</article>'
    );
  }

  function wireCopy(container) {
    container.querySelectorAll('[data-copy-cite]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const hash = btn.getAttribute('data-cite-hash');
        const url = USE_CLEAN_URL
          ? window.location.origin + toCleanUrl(hash)
          : window.location.href.split('#')[0] + hash;
        copyText(btn.getAttribute('data-copy-cite') + ': «' + btn.getAttribute('data-cite-text') + '»\n' + url, 'Цитату скопійовано');
      });
    });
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

  function renderHome() {
    setActiveMode('books');
    renderSidebar(null, null);
    document.title = 'Звід ФРІ — Проєкт повної рекодифікації';

    const books = getBooks();

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<section class="hero-banner">' +
        '<h1 class="hero-title">Звід ФРІ</h1>' +
        '<p class="hero-desc" style="margin-bottom:0">Гармонізований проєкт єдиного документа ВМГО «ФРІ»: усі внутрішні нормативні акти та чинні безстрокові приписи Контрольно-ревізійної комісії зведені в наскрізно пронумеровані статті без дублювань.</p>' +
      '</section>' +
      '<h2 class="section-heading">Книги Зводу ФРІ</h2>' +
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
    animateMain(main);
  }

  const HANDBOOK_GROUPS = [
    { key: 'national', label: 'Національний провід', ids: ['st-25', 'st-26', 'st-27', 'st-28', 'st-29', 'st-31'] },
    { key: 'services', label: 'Служби ФРІ', ids: ['st-39', 'st-40', 'st-41', 'st-42', 'st-43', 'st-44', 'st-52'] },
    { key: 'local', label: 'Місцеві проводи', ids: ['st-33', 'st-34', 'st-35', 'st-36'] },
    { key: 'others', label: 'Інші ролі', ids: [] }
  ];

  function getHandbookCategory(artId) {
    for (let i = 0; i < HANDBOOK_GROUPS.length - 1; i++) {
      if (HANDBOOK_GROUPS[i].ids.indexOf(artId) !== -1) return HANDBOOK_GROUPS[i].key;
    }
    return 'others';
  }

  function getAllHandbooks() {
    const dutiesMap = window.FRI_ORGAN_DUTIES || {};
    const buckets = {};
    HANDBOOK_GROUPS.forEach(function (g) { buckets[g.key] = []; });
    getBooks().forEach(function (b) {
      b.articles.forEach(function (a) {
        if (dutiesMap[a.id]) {
          const cat = getHandbookCategory(a.id);
          buckets[cat].push({
            book: b,
            article: a,
            duties: dutiesMap[a.id],
            category: cat
          });
        }
      });
    });
    let out = [];
    HANDBOOK_GROUPS.forEach(function (g) { out = out.concat(buckets[g.key]); });
    return out;
  }

  function renderHandbooksSidebar(activeArtId) {
    const container = document.getElementById('sidebar-content');
    const items = getAllHandbooks();

    const html = HANDBOOK_GROUPS.map(function (g, idx) {
      const list = items.filter(function (it) { return it.category === g.key; });
      if (!list.length) return '';
      return (
        (idx > 0 ? '<div style="height:12px"></div>' : '') +
        '<div class="sidebar-section-label">' + esc(g.label) + ' (' + list.length + ')</div>' +
        list.map(function (it) {
          const isActive = it.article.id === activeArtId;
          return (
            '<a class="nav-act-link' + (isActive ? ' active' : '') + '" href="#/handbooks/' + it.article.id + '">' +
              '<span>' + esc(it.duties.roleTitle) + '</span>' +
              '<span class="nav-act-meta">Книга ' + esc(it.book.roman) + ' · Ст. ' + it.article.num + '</span>' +
            '</a>'
          );
        }).join('')
      );
    }).join('');

    container.innerHTML = html;
    container.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { closeMobileDrawer(false); });
    });
  }

  function renderHandbooksList() {
    setActiveMode('handbooks');
    renderHandbooksSidebar(null);
    document.title = 'Гайди для органів і ролей — Звід ФРІ';

    const items = getAllHandbooks();

    function renderCards(list) {
      return (
        '<div class="acts-grid">' +
          list.map(function (it) {
            return (
              '<div class="act-card">' +
                '<div><span class="source-badge source-badge--subordinate">Книга ' + esc(it.book.roman) + ' · Ст. ' + it.article.num + '</span></div>' +
                '<h2 class="act-card-title"><a href="#/handbooks/' + it.article.id + '">' + esc(it.duties.roleTitle) + '</a></h2>' +
                '<p class="act-card-summary">' + esc(it.duties.subtitle) + '</p>' +
                '<div class="act-card-footer">' +
                  '<a href="#/handbooks/' + it.article.id + '" style="font-weight:600">Відкрити гайд →</a>' +
                  '<a href="#/' + it.book.id + '/' + it.article.id + '">Стаття ' + it.article.num + ' Зводу ↗</a>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    }

    const sectionsHtml = HANDBOOK_GROUPS.map(function (g, idx) {
      const list = items.filter(function (it) { return it.category === g.key; });
      if (!list.length) return '';
      return (
        '<h2 class="section-heading"' + (idx > 0 ? ' style="margin-top:28px"' : '') + '>' + esc(g.label) + ' (' + list.length + ')</h2>' +
        renderCards(list)
      );
    }).join('');

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Звід ФРІ</a><span class="breadcrumb-sep">/</span><span>Гайди для органів і ролей</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Зведені карти обов’язків</div>' +
        '<h1 class="article-title">Гайди для органів і ролей (' + items.length + ')</h1>' +
        '<p class="article-summary">Практичні чеклісти для кожної посади, колегіального органу та команди: що робити самостійно, що з ким погоджувати, коли і кому звітувати, які є обмеження та типові порушення з практики стягнень.</p>' +
      '</header>' +
      sectionsHtml
    );
    animateMain(main);
  }

  function renderHandbookDetail(artId) {
    const items = getAllHandbooks();
    const idx = items.findIndex(function (x) { return x.article.id === artId; });
    if (idx < 0) return renderHandbooksList();

    const cur = items[idx];
    const prev = idx > 0 ? items[idx - 1] : null;
    const next = idx < items.length - 1 ? items[idx + 1] : null;

    setActiveMode('handbooks');
    renderHandbooksSidebar(cur.article.id);
    document.title = cur.duties.roleTitle + ' — Гайди для органів і ролей — Звід ФРІ';

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs">' +
        '<a href="#/">Звід ФРІ</a><span class="breadcrumb-sep">/</span>' +
        '<a href="#/handbooks">Гайди для органів і ролей</a><span class="breadcrumb-sep">/</span>' +
        '<span>' + esc(cur.duties.roleTitle) + '</span>' +
      '</nav>' +
      '<header class="article-header">' +
        '<div style="margin-bottom:8px"><span class="source-badge source-badge--subordinate">Книга ' + esc(cur.book.roman) + ' · Стаття ' + cur.article.num + '</span></div>' +
        '<h1 class="article-title">' + esc(cur.duties.roleTitle) + '</h1>' +
        '<p class="article-summary">' + esc(cur.duties.subtitle) + '</p>' +
        '<div class="act-meta-actions" style="margin-top:12px">' +
          '<a class="btn-outline" href="#/' + cur.book.id + '/' + cur.article.id + '">Читати статтю ' + cur.article.num + ' «' + esc(cur.article.title) + '» →</a>' +
          '<a class="btn-outline" href="#/handbooks">Усі гайди (' + items.length + ')</a>' +
        '</div>' +
      '</header>' +
      '<div class="recod-article-card" style="border-top:none">' +
        renderOrganDuties(cur.article, true) +
      '</div>' +
      renderPagerHtml(
        prev ? { href: '#/handbooks/' + prev.article.id, name: prev.duties.roleTitle } : null,
        next ? { href: '#/handbooks/' + next.article.id, name: next.duties.roleTitle } : null,
        'Попередній гайд',
        'Наступний гайд'
      )
    );
    wireScrollTop(main);
    animateMain(main);
  }

  function renderCalendarSidebar() {
    const cal = window.FRI_CALENDAR;
    const container = document.getElementById('sidebar-content');
    if (!cal || !cal.groups) return;
    let html = '<div class="sidebar-section-label">Розділи календаря</div><nav class="scrollspy-nav" aria-label="Розділи календаря">';
    html += cal.groups.map(function (g) {
      const href = USE_CLEAN_URL ? ('calendar#cal-' + esc(g.id)) : ('#cal-' + esc(g.id));
      return (
        '<a class="nav-act-link" href="' + href + '" data-cal-jump="' + esc(g.id) + '">' +
          '<span>' + esc(g.title) + '</span>' +
          '<span class="nav-act-meta">' + g.items.length + ' строків</span>' +
        '</a>'
      );
    }).join('');
    html += '</nav>';
    container.innerHTML = html;
    container.querySelectorAll('[data-cal-jump]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        closeMobileDrawer(false);
        const target = document.getElementById('cal-' + a.getAttribute('data-cal-jump'));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  function wireCalendarScrollspy() {
    const nav = document.querySelector('#sidebar-content .scrollspy-nav');
    const sections = Array.from(document.querySelectorAll('#main-content .cal-group[id]'));
    if (!nav || !sections.length) return;
    const links = Array.from(nav.querySelectorAll('a[data-cal-jump]'));
    const supportsNative = window.CSS && CSS.supports('scroll-target-group: auto');

    if (supportsNative) {
      const syncAria = function () {
        const current = nav.querySelector('a:target-current');
        links.forEach(function (link) {
          link.setAttribute('aria-current', link === current ? 'true' : 'false');
        });
      };
      syncAria();
      document.addEventListener('scrollend', syncAria);
      activeScrollspyCleanup = function () {
        document.removeEventListener('scrollend', syncAria);
      };
      return;
    }

    const setActive = function (id) {
      links.forEach(function (link) {
        const isCurrent = ('cal-' + link.getAttribute('data-cal-jump')) === id;
        link.classList.toggle('target-current', isCurrent);
        link.setAttribute('aria-current', isCurrent ? 'true' : 'false');
      });
    };
    setActive(sections[0].id);

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
    sections.forEach(function (sec) { observer.observe(sec); });
    activeScrollspyCleanup = function () { observer.disconnect(); };
  }

  function wireBookScrollspy() {
    const cards = Array.from(document.querySelectorAll('#main-content .recod-article-card[id]'));
    const links = Array.from(document.querySelectorAll('#sidebar-content .nav-article-link[data-spy-art]'));
    if (!cards.length || !links.length) return;

    const setCurrent = function (artId) {
      links.forEach(function (link) {
        const isCurrent = link.getAttribute('data-spy-art') === artId;
        link.classList.toggle('is-scrollspy-current', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    setCurrent(cards[0].id);

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    }, { rootMargin: '-18% 0px -70% 0px', threshold: 0 });
    cards.forEach(function (c) { observer.observe(c); });
    activeScrollspyCleanup = function () { observer.disconnect(); };
  }

  function renderCalendarPage() {
    const cal = window.FRI_CALENDAR;
    if (!cal) return renderHome();
    setActiveMode('calendar');
    renderCalendarSidebar();
    document.title = 'Календар ФРІ — Дати та строки — Звід ФРІ';

    const totalItems = cal.groups.reduce(function (sum, g) { return sum + g.items.length; }, 0);

    const groupsHtml = cal.groups.map(function (g) {
      let lastSub = null;
      const itemsHtml = g.items.map(function (it) {
        let subHtml = '';
        if (it.subgroup && it.subgroup !== lastSub) {
          lastSub = it.subgroup;
          subHtml = '<h3 class="cal-subgroup-heading">' + esc(it.subgroup) + '</h3>';
        }
        const refsHtml = (it.refs && it.refs.length)
          ? '<span class="organ-duties-refs">' + it.refs.map(function (r) {
              return '<a class="organ-duties-ref" href="' + esc(r.href) + '">' + esc(r.label) + ' ↗</a>';
            }).join('') + '</span>'
          : '';
        return (
          subHtml +
          '<div class="cal-item">' +
            '<div class="cal-when">' + esc(it.when) + '</div>' +
            '<div class="cal-body">' +
              '<div class="cal-title">' + esc(it.title) + '</div>' +
              '<div class="cal-who">' + esc(it.who) + ' ' + refsHtml + '</div>' +
              '<p class="cal-details">' + esc(it.details) + '</p>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      return (
        '<section class="cal-group" id="cal-' + esc(g.id) + '" tabindex="-1">' +
          '<h2 class="section-heading">' + esc(g.title) + ' (' + g.items.length + ')</h2>' +
          '<p class="cal-group-desc">' + esc(g.desc) + '</p>' +
          '<div class="cal-list">' + itemsHtml + '</div>' +
        '</section>'
      );
    }).join('');

    const main = document.getElementById('main-content');
    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Звід ФРІ</a><span class="breadcrumb-sep">/</span><span>Календар ФРІ</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Зведена хронологія · ' + totalItems + ' дат і строків</div>' +
        '<h1 class="article-title">' + esc(cal.title) + '</h1>' +
        '<p class="article-summary">' + esc(cal.subtitle) + '</p>' +
      '</header>' +
      groupsHtml +
      '<div style="margin-top:24px;text-align:center">' +
        '<button type="button" class="pager-top-btn" data-scroll-top="1">↑ На початок</button>' +
      '</div>'
    );
    wireScrollTop(main);
    animateMain(main);
    wireCalendarScrollspy();
  }

  function renderBook(bookId, artId, partNum) {
    const books = getBooks();
    const bIdx = books.findIndex(function (b) { return b.id === bookId; });
    const book = bIdx >= 0 ? books[bIdx] : null;
    if (!book) return renderHome();

    expandedBooks[book.id] = true;
    setActiveMode('books');
    renderSidebar(book.id, artId || null);

    const main = document.getElementById('main-content');

    if (artId) {
      const art = book.articles.find(function (a) { return a.id === artId; });
      if (!art) return renderBook(bookId, null);

      const flat = [];
      books.forEach(function (b) { b.articles.forEach(function (a) { flat.push({ book: b, art: a }); }); });
      const idx = flat.findIndex(function (x) { return x.art.id === art.id; });
      const prev = idx > 0 ? flat[idx - 1] : null;
      const next = idx < flat.length - 1 ? flat[idx + 1] : null;

      main.innerHTML = (
        '<nav class="breadcrumbs"><a href="#/">Звід ФРІ</a><span class="breadcrumb-sep">/</span><a href="#/' + book.id + '">Книга ' + esc(book.roman) + '. ' + esc(book.title) + '</a><span class="breadcrumb-sep">/</span><span>Ст. ' + art.num + '</span></nav>' +
        renderArticleCard(book, art, true) +
        renderPagerHtml(
          prev ? { href: '#/' + prev.book.id + '/' + prev.art.id, name: 'Ст. ' + prev.art.num + '. ' + prev.art.title } : null,
          next ? { href: '#/' + next.book.id + '/' + next.art.id, name: 'Ст. ' + next.art.num + '. ' + next.art.title } : null,
          'Попередня стаття',
          'Наступна стаття'
        )
      );
      wireCopy(main);
      wireScrollTop(main);
      animateMain(main);
      document.title = 'Стаття ' + art.num + '. ' + art.title + ' — Звід ФРІ';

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

    const prevB = bIdx > 0 ? books[bIdx - 1] : null;
    const nextB = bIdx < books.length - 1 ? books[bIdx + 1] : null;

    main.innerHTML = (
      '<nav class="breadcrumbs"><a href="#/">Звід ФРІ</a><span class="breadcrumb-sep">/</span><span>Книга ' + esc(book.roman) + '</span></nav>' +
      '<header class="article-header">' +
        '<div class="article-eyebrow">Книга ' + esc(book.roman) + ' Зводу ФРІ</div>' +
        '<h1 class="article-title">' + esc(book.title) + '</h1>' +
      '</header>' +
      '<section class="overview-card">' +
        '<div class="overview-grid">' +
          '<div><div class="overview-row-label">У чому сенс і що регулює</div><p class="overview-row-text">' + esc(book.overview) + '</p></div>' +
          '<div><div class="overview-row-label">Взаємодія з іншими Книгами</div><p class="overview-row-text">' + esc(book.interaction) + '</p></div>' +
        '</div>' +
      '</section>' +
      book.articles.map(function (a) { return renderArticleCard(book, a, false); }).join('') +
      renderPagerHtml(
        prevB ? { href: '#/' + prevB.id, name: 'Книга ' + prevB.roman + '. ' + prevB.title } : null,
        nextB ? { href: '#/' + nextB.id, name: 'Книга ' + nextB.roman + '. ' + nextB.title } : null,
        'Попередня книга',
        'Наступна книга'
      )
    );
    wireCopy(main);
    wireScrollTop(main);
    animateMain(main);
    wireBookScrollspy();
    document.title = 'Книга ' + book.roman + '. ' + book.title + ' — Звід ФРІ';
  }

  // Пошук по Зводу ФРІ на базі спільного українського морфологічного ядра (FRI_UK_SEARCH)
  let recodSearchIndex = null;
  function getSearchIndex() {
    if (recodSearchIndex) return recodSearchIndex;
    const core = window.FRI_UK_SEARCH;
    const dutiesMap = window.FRI_ORGAN_DUTIES || {};
    recodSearchIndex = [];

    getBooks().forEach(function (b) {
      b.articles.forEach(function (a) {
        a.parts.forEach(function (p) {
          recodSearchIndex.push({
            href: '#/' + b.id + '/' + a.id + '?part=' + encodeURIComponent(p.num),
            locLabel: 'Книга ' + b.roman + ' · Ст. ' + a.num + ', ч. ' + p.num + ' — ' + a.title,
            text: p.text,
            priorityBoost: 5,
            idx: core.buildDocIndexEntry({
              num: String(a.num),
              title: 'Стаття ' + a.num + ' ' + a.title + ' ' + (p.tag || ''),
              body: p.text,
              meta: 'Книга ' + b.roman + ' ' + b.title
            })
          });
        });

        const d = dutiesMap[a.id];
        if (d && d.groups) {
          d.groups.forEach(function (g) {
            g.items.forEach(function (it) {
              recodSearchIndex.push({
                href: '#/handbooks/' + a.id,
                locLabel: 'Гайд · Ст. ' + a.num + ' — ' + d.roleTitle + ' (' + g.title + ')',
                text: it.text,
                priorityBoost: 2,
                idx: core.buildDocIndexEntry({
                  num: String(a.num),
                  title: d.roleTitle + ' ' + g.title,
                  body: it.text,
                  meta: a.title
                })
              });
            });
          });
        }
      });
    });

    const cal = window.FRI_CALENDAR;
    if (cal && cal.groups) {
      cal.groups.forEach(function (g) {
        g.items.forEach(function (it) {
          recodSearchIndex.push({
            href: '#/calendar',
            locLabel: 'Календар ФРІ · ' + it.when,
            text: it.title + ' — ' + it.who + '. ' + it.details,
            priorityBoost: 2,
            idx: core.buildDocIndexEntry({
              num: '',
              title: it.when + ' ' + it.title,
              body: it.who + ' ' + it.details,
              meta: 'календар дата строк дедлайн ' + g.title
            })
          });
        });
      });
    }

    return recodSearchIndex;
  }

  function initSearch() {
    const core = window.FRI_UK_SEARCH;

    function wireBox(inputId, closeId, dropdownId) {
      const input = document.getElementById(inputId);
      const closeBtn = document.getElementById(closeId);
      const dropdown = document.getElementById(dropdownId);
      if (!input || !closeBtn || !dropdown) return null;

      function closeDropdown() {
        input.value = '';
        dropdown.replaceChildren();
        dropdown.hidden = true;
        closeBtn.hidden = true;
      }

      function run() {
        const val = input.value.trim();
        if (!val) {
          dropdown.replaceChildren();
          dropdown.hidden = true;
          closeBtn.hidden = true;
          return;
        }
        closeBtn.hidden = false;
        const parsed = core.parseQuery(val);
        if (!parsed) {
          dropdown.hidden = true;
          return;
        }

        const idxList = getSearchIndex();
        const scored = [];
        for (let i = 0; i < idxList.length; i++) {
          const entry = idxList[i];
          const sc = core.scoreEntry(entry.idx, parsed, entry.priorityBoost);
          if (sc > 0) scored.push({ entry: entry, score: sc });
        }
        scored.sort(function (a, b) { return b.score - a.score; });

        dropdown.hidden = false;
        if (!scored.length) {
          dropdown.innerHTML = '<div class="inline-search-status">Нічого не знайдено</div>';
          return;
        }

        dropdown.innerHTML = (
          '<div class="inline-search-status">Знайдено: ' + scored.length + '</div>' +
          scored.slice(0, 25).map(function (s) {
            const h = s.entry;
            return (
              '<a class="inline-search-item" href="' + esc(toCleanUrl(h.href)) + '">' +
                '<span class="inline-search-loc">' + esc(h.locLabel) + '</span>' +
                '<span class="inline-search-snip">' + core.buildSnippet(h.text, val, 200) + '</span>' +
              '</a>'
            );
          }).join('')
        );
        dropdown.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeDropdown); });
      }

      input.addEventListener('input', run);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeDropdown(); input.blur(); }
      });
      closeBtn.addEventListener('click', closeDropdown);
      document.addEventListener('click', function (e) {
        if (!dropdown.hidden && !input.parentElement.contains(e.target)) dropdown.hidden = true;
      });
      return { focus: function () { input.focus(); } };
    }

    const desktopBox = wireBox('search-input', 'search-close-btn', 'search-dropdown');
    wireBox('mobile-search-input', 'mobile-search-close', 'mobile-search-dropdown');
    document.addEventListener('keydown', function (e) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && desktopBox) {
        e.preventDefault();
        desktopBox.focus();
      }
    });
  }

  function route() {
    clearScrollspy();
    let segs = [];
    let partNum = null;

    if (USE_CLEAN_URL) {
      if (window.location.hash && window.location.hash.indexOf('#/') === 0) {
        window.history.replaceState(null, '', toCleanUrl(window.location.hash));
      }
      let rel = window.location.pathname;
      if (rel.indexOf(BASE_PATH) === 0) rel = rel.slice(BASE_PATH.length);
      rel = rel.replace(/\/?index\.html$/i, '').replace(/^\/+|\/+$/g, '');
      segs = rel ? rel.split('/').filter(Boolean) : [];
      if (window.location.search && window.location.search.length > 1) {
        partNum = new URLSearchParams(window.location.search).get('part');
      }
    } else {
      const raw = (window.location.hash || '#/').slice(1);
      const sp = raw.split('?');
      segs = sp[0].replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
      if (sp[1]) {
        partNum = new URLSearchParams(sp[1]).get('part');
      }
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
    if (segs.length === 0 || segs[0] === 'collisions') renderHome();
    else if (segs[0] === 'calendar') renderCalendarPage();
    else if (segs[0] === 'handbooks') {
      if (segs[1]) renderHandbookDetail(segs[1]);
      else renderHandbooksList();
    } else renderBook(segs[0], segs[1] || null, partNum);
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

  document.addEventListener('DOMContentLoaded', function () {
    initSearch();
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
      const wrap = e.target && e.target.closest ? e.target.closest('[data-book-wrap]') : null;
      if (!wrap) return;
      const bid = wrap.getAttribute('data-book-wrap');
      if (bid) {
        expandedBooks[bid] = true;
        const btn = sidebar.querySelector('[data-book-toggle="' + CSS.escape(bid) + '"]');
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
        if (rawHref.indexOf('../#/') === 0) {
          e.preventDefault();
          window.location.href = toCleanUrl(rawHref);
          return;
        }
        if (rawHref.indexOf('mailto:') === 0 || rawHref.indexOf('tel:') === 0 || rawHref.indexOf('#') === 0) return;
        let u;
        try { u = new URL(a.href); } catch (err) { return; }
        if (u.origin !== window.location.origin) return;
        if (u.pathname.indexOf(BASE_PATH) !== 0) return;
        const rel = u.pathname.slice(BASE_PATH.length);
        if (/^book\.html$/i.test(rel) || /\.pdf$/i.test(rel)) return;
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
