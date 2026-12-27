/**
 * Повнотекстовий клієнтський пошук по всіх 21 актах Кодексу ФРІ, приписах Контрольно-ревізійної комісії,
 * колізійних примітках та практиці стягнень — на базі спільного українського морфологічного ядра (FRI_UK_SEARCH).
 */
window.FRI_SEARCH = (function () {
  let index = [];
  let isBuilt = false;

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

  function buildCodexLocator() {
    const locMap = {};
    const clauseToActSec = {};
    const acts = window.FRI_ACTS || {};
    Object.keys(acts).forEach(function (actId) {
      (acts[actId].sections || []).forEach(function (sec) {
        (sec.clauses || []).forEach(function (cl) {
          clauseToActSec[actId + ':' + cl.id] = sec.id;
        });
      });
    });

    const codex = window.FRI_CODEX;
    if (codex && codex.titles) {
      codex.titles.forEach(function (title) {
        title.articles.forEach(function (art) {
          art.blocks.forEach(function (block) {
            const act = acts[block.actId];
            if (!act) return;
            const sec = act.sections.find(function (s) { return s.id === block.sectionId; });
            if (!sec) return;
            sliceBlockClauses(sec, block).forEach(function (cl) {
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
    }
    return { locMap: locMap, clauseToActSec: clauseToActSec };
  }

  function resolveTargetHref(targetStr, maps) {
    if (!targetStr) return '#/krk';
    const parts = targetStr.split(':');
    const actId = parts[0];
    const clauseId = parts[1] || '';
    const secId = maps.clauseToActSec[actId + ':' + clauseId];
    const loc = secId ? maps.locMap[actId + ':' + secId + ':' + clauseId] : null;
    if (loc) {
      return '#/codex/' + loc.titleId + '/' + loc.articleId + '?act=' + encodeURIComponent(actId) + '&clause=' + encodeURIComponent(clauseId);
    }
    return '#/acts/' + actId + (clauseId ? '?clause=' + encodeURIComponent(clauseId) : '');
  }

  function buildIndex() {
    if (isBuilt) return;
    const core = window.FRI_UK_SEARCH;
    const maps = buildCodexLocator();
    const acts = window.FRI_ACTS || {};
    index = [];

    // 1. Усі пункти всіх 21 нормативних актів
    Object.keys(acts).forEach(function (actId) {
      const act = acts[actId];
      const isStatut = actId === 'statut';
      act.sections.forEach(function (sec) {
        sec.clauses.forEach(function (cl) {
          const key = actId + ':' + sec.id + ':' + cl.id;
          const loc = maps.locMap[key] || null;
          const fnText = (cl.footnotes || []).map(function (f) { return f.text; }).join(' ');
          const titleField = (loc ? loc.articleNum + ' ' + loc.articleTitle + ' ' : '') + sec.title + ' ' + act.shortTitle;
          const href = loc
            ? '#/codex/' + loc.titleId + '/' + loc.articleId + '?act=' + encodeURIComponent(actId) + '&clause=' + encodeURIComponent(cl.id)
            : '#/acts/' + actId + '?clause=' + encodeURIComponent(cl.id);
          const locLabel = loc
            ? 'Розд. ' + loc.titleNum + ' · ' + loc.articleNum + ' · ' + act.shortTitle + ' ' + (cl.num || cl.id)
            : act.shortTitle + ' · ' + (cl.num || cl.id);

          index.push({
            href: href,
            locLabel: locLabel,
            text: cl.text,
            titleId: loc ? loc.titleId : null,
            priorityBoost: isStatut ? 5 : 2,
            idx: core.buildDocIndexEntry({
              num: (cl.num || cl.id).replace(/\.$/, ''),
              title: titleField,
              body: cl.text + (fnText ? ' ' + fnText : ''),
              meta: loc ? loc.titleName : ''
            })
          });
        });
      });
    });

    // 2. Приписи та практика Контрольно-ревізійної комісії
    (window.FRI_KRK_NOTES || []).forEach(function (n) {
      const firstTarget = (n.targets && n.targets[0]) || '';
      const cleanNum = String(n.decisionNum || '').replace(/^№\s*/, '');
      index.push({
        href: firstTarget ? resolveTargetHref(firstTarget, maps) : '#/krk',
        locLabel: 'Практика Контрольно-ревізійної комісії · Припис ' + (n.decisionNum || '') + ' (' + (n.date || '') + ')',
        text: n.title + '. ' + n.narrative,
        titleId: null,
        priorityBoost: 3,
        idx: core.buildDocIndexEntry({
          num: cleanNum,
          title: 'Припис ' + (n.decisionNum || '') + ' ' + n.title,
          body: n.narrative,
          meta: 'контрольно-ревізійна комісія практика припис'
        })
      });
    });

    // 3. Колізійні примітки та знеособлена практика стягнень
    (window.FRI_COLLISION_NOTES || []).forEach(function (c) {
      const firstTarget = (c.targets && c.targets[0]) || '';
      if (!firstTarget) return;
      index.push({
        href: resolveTargetHref(firstTarget, maps),
        locLabel: 'Примітка щодо узгодження · ' + c.title,
        text: c.text,
        titleId: null,
        priorityBoost: 1,
        idx: core.buildDocIndexEntry({
          num: '',
          title: c.title,
          body: c.text,
          meta: 'колізія узгодження'
        })
      });
    });

    (window.FRI_SANCTION_NOTES || []).forEach(function (s) {
      const firstTarget = (s.targets && s.targets[0]) || '';
      if (!firstTarget) return;
      index.push({
        href: resolveTargetHref(firstTarget, maps),
        locLabel: 'Практика стягнень · ' + s.severity + ' (' + s.freq + ')',
        text: s.text,
        titleId: null,
        priorityBoost: 1,
        idx: core.buildDocIndexEntry({
          num: '',
          title: 'Практика стягнень ' + s.severity,
          body: s.text,
          meta: 'стягнення зауваження пересторога порушення'
        })
      });
    });

    isBuilt = true;
  }

  function query(rawQuery, titleFilter) {
    buildIndex();
    const core = window.FRI_UK_SEARCH;
    const parsed = core.parseQuery(rawQuery);
    if (!parsed) return [];

    const results = [];
    for (let i = 0; i < index.length; i++) {
      const item = index[i];
      if (titleFilter && titleFilter !== 'all' && item.titleId !== titleFilter) continue;
      const sc = core.scoreEntry(item.idx, parsed, item.priorityBoost);
      if (sc > 0) results.push({ item: item, score: sc });
    }

    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 60).map(function (r) { return r.item; });
  }

  function formatHref(rawHref) {
    return typeof window.FRI_CLEAN_URL === 'function' ? window.FRI_CLEAN_URL(rawHref) : rawHref;
  }

  function initUI() {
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

      function runSearch() {
        const val = input.value.trim();
        if (!val) {
          dropdown.replaceChildren();
          dropdown.hidden = true;
          closeBtn.hidden = true;
          return;
        }
        closeBtn.hidden = false;
        if (val.length < 2) {
          dropdown.hidden = true;
          return;
        }

        const hits = query(val, 'all');
        dropdown.hidden = false;

        if (!hits.length) {
          dropdown.innerHTML = '<div class="inline-search-status">Нічого не знайдено</div>';
          return;
        }

        dropdown.innerHTML = (
          '<div class="inline-search-status">Знайдено: ' + hits.length + (hits.length === 60 ? '+' : '') + '</div>' +
          hits.slice(0, 25).map(function (h) {
            return (
              '<a class="inline-search-item" href="' + core.escapeHtml(formatHref(h.href)) + '">' +
                '<span class="inline-search-loc">' + core.escapeHtml(h.locLabel) + '</span>' +
                '<span class="inline-search-snip">' + core.buildSnippet(h.text, val, 220) + '</span>' +
              '</a>'
            );
          }).join('')
        );

        dropdown.querySelectorAll('a').forEach(function (a) {
          a.addEventListener('click', closeDropdown);
        });
      }

      input.addEventListener('input', runSearch);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeDropdown();
          input.blur();
        }
      });
      closeBtn.addEventListener('click', closeDropdown);
      document.addEventListener('click', function (e) {
        if (!dropdown.hidden && !input.parentElement.contains(e.target)) {
          dropdown.hidden = true;
        }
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

    return { openModal: function () { if (desktopBox) desktopBox.focus(); } };
  }

  return {
    initUI: initUI,
    query: query,
    sliceBlockClauses: sliceBlockClauses
  };
})();
