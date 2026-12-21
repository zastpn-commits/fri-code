/**
 * Повнотекстовий клієнтський пошук по всіх 20 актах Кодексу ФРІ
 * з підтримкою синонімів («осередок ↔ відокремлений підрозділ», «ПЗС», «КРК») та фільтрів.
 */
window.FRI_SEARCH = (function () {
  let index = [];
  let activeTitleFilter = 'all';
  let isBuilt = false;

  const SYNONYMS = [
    ['осередок', 'осередк', 'відокремлен', 'підрозділ', 'філі'],
    ['пзс', 'правозахисн'],
    ['крк', 'контрольно-ревізійн'],
    ['рс', 'рада старійшин', 'ради старійшин'],
    ['внеск', 'заборгован']
  ];

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[’'`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Побудова карти «actId:sectionId:clauseId → місце в Кодексі»
  function buildCodexLocator() {
    const locMap = {};
    const codex = window.FRI_CODEX;
    if (!codex || !codex.titles) return locMap;

    codex.titles.forEach(function (title) {
      title.articles.forEach(function (art) {
        art.blocks.forEach(function (block) {
          const act = window.FRI_ACTS[block.actId];
          if (!act) return;
          const sec = act.sections.find(function (s) { return s.id === block.sectionId; });
          if (!sec) return;
          const clauses = sliceBlockClauses(sec, block);
          clauses.forEach(function (cl) {
            const key = block.actId + ':' + block.sectionId + ':' + cl.id;
            if (!locMap[key] || !block.excerpt) {
              locMap[key] = {
                titleId: title.id,
                titleNum: title.num,
                titleName: title.title,
                articleId: art.id,
                articleNum: art.num,
                articleTitle: art.title
              };
            }
          });
        });
      });
    });
    return locMap;
  }

  function sliceBlockClauses(sec, block) {
    if (!block.fromClause && !block.toClause) return sec.clauses;
    let started = !block.fromClause;
    const out = [];
    for (let i = 0; i < sec.clauses.length; i++) {
      const c = sec.clauses[i];
      if (!started && c.id === block.fromClause) started = true;
      if (started) out.push(c);
      if (block.toClause && c.id === block.toClause) break;
    }
    return out;
  }

  function buildIndex() {
    if (isBuilt) return;
    const locMap = buildCodexLocator();
    const acts = window.FRI_ACTS || {};
    index = [];

    Object.keys(acts).forEach(function (actId) {
      const act = acts[actId];
      act.sections.forEach(function (sec) {
        sec.clauses.forEach(function (cl) {
          const key = actId + ':' + sec.id + ':' + cl.id;
          const loc = locMap[key] || null;
          const fnText = (cl.footnotes || []).map(function (f) { return f.text; }).join(' ');
          index.push({
            actId: actId,
            actShort: act.shortTitle,
            actType: act.typeLabel,
            sectionId: sec.id,
            sectionTitle: sec.title,
            clauseId: cl.id,
            clauseNum: cl.num,
            text: cl.text,
            normText: normalize(cl.num + ' ' + cl.text + ' ' + fnText + ' ' + sec.title + ' ' + act.shortTitle),
            loc: loc
          });
        });
      });
    });
    isBuilt = true;
  }

  function expandToken(token) {
    const variants = [token];
    SYNONYMS.forEach(function (group) {
      const matched = group.some(function (stem) {
        return token.indexOf(stem) === 0 || stem.indexOf(token) === 0;
      });
      if (matched) {
        group.forEach(function (stem) {
          if (variants.indexOf(stem) === -1) variants.push(stem);
        });
      }
    });
    return variants;
  }

  function query(rawQuery, titleFilter) {
    buildIndex();
    const q = normalize(rawQuery);
    if (!q || q.length < 2) return [];

    const tokens = q.split(' ').filter(Boolean);
    const expandedGroups = tokens.map(expandToken);
    const results = [];

    for (let i = 0; i < index.length; i++) {
      const item = index[i];
      if (titleFilter && titleFilter !== 'all') {
        if (!item.loc || item.loc.titleId !== titleFilter) continue;
      }

      let score = 0;
      let allMatch = true;

      for (let g = 0; g < expandedGroups.length; g++) {
        const group = expandedGroups[g];
        let groupMatched = false;
        for (let v = 0; v < group.length; v++) {
          const variant = group[v];
          if (item.normText.indexOf(variant) !== -1) {
            groupMatched = true;
            score += (v === 0 ? 10 : 5); // прямий збіг цінніший за синонім
            if (normalize(item.clauseId) === variant) score += 25;
            if (normalize(item.sectionTitle).indexOf(variant) !== -1) score += 6;
            break;
          }
        }
        if (!groupMatched) {
          allMatch = false;
          break;
        }
      }

      if (allMatch) {
        if (item.actId === 'statut') score += 3;
        results.push({ item: item, score: score });
      }
    }

    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 60).map(function (r) { return r.item; });
  }

  function highlightSnippet(text, rawQuery) {
    const safe = window.FRI_XREF.escapeHtml(text);
    const q = normalize(rawQuery);
    if (!q) return safe;
    const tokens = q.split(' ').filter(function (t) { return t.length >= 2; });
    const allTerms = [];
    tokens.forEach(function (t) {
      expandToken(t).forEach(function (v) {
        if (v.length >= 2 && allTerms.indexOf(v) === -1) allTerms.push(v);
      });
    });

    // Обрізаємо занадто довгий абзац навколо першого збігу
    let snippet = text;
    if (text.length > 260) {
      const lower = text.toLowerCase();
      let pos = -1;
      for (let i = 0; i < allTerms.length; i++) {
        const p = lower.indexOf(allTerms[i]);
        if (p !== -1) { pos = p; break; }
      }
      if (pos > 80) {
        snippet = '…' + text.slice(Math.max(0, pos - 65), pos + 195) + (pos + 195 < text.length ? '…' : '');
      } else {
        snippet = text.slice(0, 260) + '…';
      }
    }

    let out = window.FRI_XREF.escapeHtml(snippet);
    allTerms.forEach(function (term) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(' + escaped + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  // UI Модального вікна пошуку
  function initUI() {
    const modal = document.getElementById('search-modal');
    const trigger = document.getElementById('search-trigger');
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('search-clear-btn');
    const closeBtn = document.getElementById('search-close-btn');
    const filtersEl = document.getElementById('search-filters');
    const metaEl = document.getElementById('search-meta');
    const resultsEl = document.getElementById('search-results');

    function renderFilters() {
      const titles = window.FRI_CODEX.titles;
      let html = '<button type="button" class="filter-pill' + (activeTitleFilter === 'all' ? ' active' : '') + '" data-filter="all">Усі розділи</button>';
      titles.forEach(function (t) {
        html += '<button type="button" class="filter-pill' + (activeTitleFilter === t.id ? ' active' : '') + '" data-filter="' + t.id + '">Розд. ' + t.num + '</button>';
      });
      filtersEl.innerHTML = html;
      filtersEl.querySelectorAll('.filter-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTitleFilter = btn.getAttribute('data-filter');
          renderFilters();
          runSearch();
        });
      });
    }

    function runSearch() {
      const val = input.value.trim();
      clearBtn.hidden = !val;
      if (val.length < 2) {
        metaEl.textContent = 'Введіть щонайменше 2 символи. Підтримується пошук за синонімами («осередок» знайде і «відокремлений підрозділ»).';
        resultsEl.innerHTML = '';
        return;
      }

      const hits = query(val, activeTitleFilter);
      metaEl.textContent = hits.length
        ? 'Знайдено збігів: ' + hits.length + (hits.length === 60 ? ' (показано перші 60)' : '')
        : 'За запитом «' + val + '» нічого не знайдено.';

      resultsEl.innerHTML = hits.map(function (h) {
        const href = h.loc
          ? '#/codex/' + h.loc.titleId + '/' + h.loc.articleId + '?act=' + encodeURIComponent(h.actId) + '&clause=' + encodeURIComponent(h.clauseId)
          : '#/acts/' + h.actId + '?clause=' + encodeURIComponent(h.clauseId);
        const locLabel = h.loc
          ? 'Розділ ' + h.loc.titleNum + ' · ' + h.loc.articleNum + ' ' + h.loc.articleTitle
          : h.actShort;
        const badgeCls = h.actId === 'statut' ? 'source-badge--statut' : 'source-badge--subordinate';
        return (
          '<a class="search-result-item" href="' + href + '">' +
            '<div class="search-result-top">' +
              '<span class="source-badge ' + badgeCls + '">' + window.FRI_XREF.escapeHtml(h.actShort) + ' · ' + window.FRI_XREF.escapeHtml(h.clauseNum || h.clauseId) + '</span>' +
              '<span class="search-result-loc">' + window.FRI_XREF.escapeHtml(locLabel) + '</span>' +
            '</div>' +
            '<div class="search-result-snippet">' + highlightSnippet(h.text, val) + '</div>' +
          '</a>'
        );
      }).join('');

      resultsEl.querySelectorAll('.search-result-item').forEach(function (a) {
        a.addEventListener('click', closeModal);
      });
    }

    function openModal(initialQuery) {
      renderFilters();
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (typeof initialQuery === 'string') {
        input.value = initialQuery;
      }
      input.focus();
      input.select();
      runSearch();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    trigger.addEventListener('click', function () { openModal(); });
    const mobileTrigger = document.getElementById('mobile-search-trigger');
    if (mobileTrigger) mobileTrigger.addEventListener('click', function () { openModal(); });
    closeBtn.addEventListener('click', closeModal);
    clearBtn.addEventListener('click', function () {
      input.value = '';
      input.focus();
      runSearch();
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    input.addEventListener('input', runSearch);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        closeModal();
        return;
      }
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        openModal();
        return;
      }
      if (e.key === '/' && modal.hidden && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        openModal();
      }
    });

    return { openModal: openModal, closeModal: closeModal };
  }

  return {
    initUI: initUI,
    query: query,
    sliceBlockClauses: sliceBlockClauses
  };
})();
