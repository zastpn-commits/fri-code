/**
 * Модуль розумного текстового порівняння (diff) редакцій Статуту ФРІ (2006–2026).
 * - Вирівнює пункти за змістом (без чутливості до зсуву нумерації при додаванні/видаленні пунктів).
 * - Спаровує змінені пункти лише за високою текстовою схожістю (поріг ≥ 0.42) — додані й видалені
 *   пункти більше не склеюються випадково з сусідніми непов'язаними абзацами.
 * - Підсвічує пословні зміни всередині модифікованих пунктів.
 */
window.FRI_STATUT_DIFF = (function () {
  const esc = window.FRI_XREF.escapeHtml;
  const loadingPromises = {};

  function get2026Lines() {
    const act = window.FRI_ACTS && window.FRI_ACTS['statut'];
    if (!act) return [];
    const lines = [];
    act.sections.forEach(function (sec) {
      lines.push((sec.num ? sec.num + '. ' : '') + sec.title);
      sec.clauses.forEach(function (c) {
        const prefix = (c.num && c.num !== '•') ? c.num + ' ' : '';
        lines.push((prefix + c.text).replace(/\s+/g, ' ').trim());
        if (Array.isArray(c.footnotes) && c.footnotes.length) {
          c.footnotes.forEach(function (fn) {
            const fnPrefix = fn.num ? 'Примітка ' + fn.num + '. ' : 'Примітка. ';
            lines.push((fnPrefix + fn.text).replace(/\s+/g, ' ').trim());
          });
        }
      });
    });
    return lines;
  }

  function loadEditionText(edId) {
    window.FRI_STATUT_TEXTS = window.FRI_STATUT_TEXTS || {};
    if (edId === 'ed-2026-10') {
      if (!window.FRI_STATUT_TEXTS[edId]) {
        window.FRI_STATUT_TEXTS[edId] = get2026Lines();
      }
      return Promise.resolve(window.FRI_STATUT_TEXTS[edId]);
    }
    if (window.FRI_STATUT_TEXTS[edId]) {
      return Promise.resolve(window.FRI_STATUT_TEXTS[edId]);
    }
    if (loadingPromises[edId]) return loadingPromises[edId];

    loadingPromises[edId] = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'data/history-texts/' + encodeURIComponent(edId) + '.js?v=20261222';
      s.onload = function () {
        resolve(window.FRI_STATUT_TEXTS[edId] || []);
      };
      s.onerror = function () {
        reject(new Error('Не вдалося завантажити текст редакції ' + edId));
      };
      document.head.appendChild(s);
    });
    return loadingPromises[edId];
  }

  function normFull(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[’'`]/g, "'")
      .replace(/[–—-]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Знімаємо початковий номер пункту/розділу ("6.12.", "IV.", "12.6.3.", "Примітка 1."), щоб зсув нумерації не ламав вирівнювання
  function normBody(s) {
    return normFull(s)
      .replace(/^(?:примітка\s+\d+\.?|[ivxlcdm]+\.|\d+(?:\.\d+)*\.?)\s+/i, '')
      .replace(/[.;,:]+$/, '')
      .trim();
  }

  function wordSet(bodyStr) {
    const tokens = bodyStr.split(/[^а-яіїєґa-z0-9']+/i).filter(function (w) { return w.length >= 2; });
    const set = new Set();
    for (let i = 0; i < tokens.length; i++) set.add(tokens[i]);
    return set;
  }

  function similarity(setA, setB) {
    if (!setA.size && !setB.size) return 1;
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach(function (w) { if (setB.has(w)) inter++; });
    return (2 * inter) / (setA.size + setB.size); // коефіцієнт Дайса (0..1)
  }

  // Вирівнювання незбіжного фрагмента (hunk) за схожістю з збереженням порядку (weighted DP)
  function alignHunk(dels, adds) {
    const D = dels.length;
    const A = adds.length;
    if (D === 0) return adds.map(function (r) { return { type: 'add', left: null, right: r }; });
    if (A === 0) return dels.map(function (l) { return { type: 'del', left: l, right: null }; });

    const THRESHOLD = 0.42;
    const setsD = dels.map(function (s) { return wordSet(normBody(s)); });
    const setsA = adds.map(function (s) { return wordSet(normBody(s)); });

    // Якщо hunk занадто великий (напр., 2006 vs 2026), робимо швидке жадібне впорядковане вирівнювання
    if (D * A > 45000) {
      const rows = [];
      let aStart = 0;
      for (let i = 0; i < D; i++) {
        let bestJ = -1;
        let bestSim = THRESHOLD;
        const limit = Math.min(A, aStart + 40);
        for (let j = aStart; j < limit; j++) {
          const sim = similarity(setsD[i], setsA[j]);
          if (sim > bestSim) {
            bestSim = sim;
            bestJ = j;
          }
        }
        if (bestJ !== -1) {
          while (aStart < bestJ) {
            rows.push({ type: 'add', left: null, right: adds[aStart++] });
          }
          rows.push({ type: 'mod', left: dels[i], right: adds[bestJ] });
          aStart = bestJ + 1;
        } else {
          rows.push({ type: 'del', left: dels[i], right: null });
        }
      }
      while (aStart < A) rows.push({ type: 'add', left: null, right: adds[aStart++] });
      return rows;
    }

    // Точний DP для вирівнювання hunk зі збереженням порядку (Needleman-Wunsch по схожості)
    const cols = A + 1;
    const dp = new Float32Array((D + 1) * cols);
    const simMat = new Float32Array(D * A);
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < A; j++) {
        simMat[i * A + j] = similarity(setsD[i], setsA[j]);
      }
    }

    for (let i = D - 1; i >= 0; i--) {
      for (let j = A - 1; j >= 0; j--) {
        let best = Math.max(dp[(i + 1) * cols + j], dp[i * cols + j + 1]);
        const sim = simMat[i * A + j];
        if (sim >= THRESHOLD) {
          const cand = sim + dp[(i + 1) * cols + j + 1];
          if (cand > best) best = cand;
        }
        dp[i * cols + j] = best;
      }
    }

    const rows = [];
    let i = 0;
    let j = 0;
    while (i < D && j < A) {
      const sim = simMat[i * A + j];
      if (sim >= THRESHOLD && Math.abs(dp[i * cols + j] - (sim + dp[(i + 1) * cols + j + 1])) < 1e-4) {
        rows.push({ type: 'mod', left: dels[i], right: adds[j] });
        i++;
        j++;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
        rows.push({ type: 'del', left: dels[i], right: null });
        i++;
      } else {
        rows.push({ type: 'add', left: null, right: adds[j] });
        j++;
      }
    }
    while (i < D) rows.push({ type: 'del', left: dels[i++], right: null });
    while (j < A) rows.push({ type: 'add', left: null, right: adds[j++] });
    return rows;
  }

  // LCS за змістом пункту (без прив'язки до номера, щоб вставка/видалення пункту не зміщувало весь розділ)
  function computeLineDiff(a, b) {
    const n = a.length;
    const m = b.length;
    const ba = a.map(normBody);
    const bb = b.map(normBody);
    const fa = a.map(normFull);
    const fb = b.map(normFull);

    let start = 0;
    while (start < n && start < m && ba[start] === bb[start]) start++;
    let endA = n - 1;
    let endB = m - 1;
    while (endA >= start && endB >= start && ba[endA] === bb[endB]) {
      endA--;
      endB--;
    }

    const ops = [];
    function pushEq(idxA, idxB) {
      ops.push({
        type: fa[idxA] === fb[idxB] ? 'eq' : 'renum',
        left: a[idxA],
        right: b[idxB]
      });
    }

    for (let i = 0; i < start; i++) pushEq(i, i);

    const midA = endA - start + 1;
    const midB = endB - start + 1;

    if (midA > 0 && midB > 0) {
      const cols = midB + 1;
      const dp = new Int32Array((midA + 1) * cols);
      for (let i = midA - 1; i >= 0; i--) {
        const rowOff = i * cols;
        const nextOff = (i + 1) * cols;
        const valA = ba[start + i];
        for (let j = midB - 1; j >= 0; j--) {
          if (valA === bb[start + j]) {
            dp[rowOff + j] = dp[nextOff + j + 1] + 1;
          } else {
            const down = dp[nextOff + j];
            const right = dp[rowOff + j + 1];
            dp[rowOff + j] = down >= right ? down : right;
          }
        }
      }

      let i = 0;
      let j = 0;
      while (i < midA && j < midB) {
        if (ba[start + i] === bb[start + j]) {
          pushEq(start + i, start + j);
          i++;
          j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
          ops.push({ type: 'del', left: a[start + i], right: null });
          i++;
        } else {
          ops.push({ type: 'add', left: null, right: b[start + j] });
          j++;
        }
      }
      while (i < midA) { ops.push({ type: 'del', left: a[start + i], right: null }); i++; }
      while (j < midB) { ops.push({ type: 'add', left: null, right: b[start + j] }); j++; }
    } else if (midA > 0) {
      for (let i = start; i <= endA; i++) ops.push({ type: 'del', left: a[i], right: null });
    } else if (midB > 0) {
      for (let j = start; j <= endB; j++) ops.push({ type: 'add', left: null, right: b[j] });
    }

    for (let i = endA + 1, j = endB + 1; i < n && j < m; i++, j++) pushEq(i, j);

    // Для кожного незбіжного фрагмента (hunk) робимо розумне вирівнювання за схожістю
    const rows = [];
    let k = 0;
    while (k < ops.length) {
      if (ops[k].type === 'eq' || ops[k].type === 'renum') {
        rows.push(ops[k]);
        k++;
        continue;
      }
      const dels = [];
      const adds = [];
      while (k < ops.length && ops[k].type !== 'eq' && ops[k].type !== 'renum') {
        if (ops[k].type === 'del') dels.push(ops[k].left);
        else adds.push(ops[k].right);
        k++;
      }
      const aligned = alignHunk(dels, adds);
      for (let x = 0; x < aligned.length; x++) rows.push(aligned[x]);
    }
    return rows;
  }

  // Пословний diff всередині справді зміненого пункту
  function computeWordDiff(oldStr, newStr) {
    const a = String(oldStr || '').split(/(\s+)/);
    const b = String(newStr || '').split(/(\s+)/);
    if (a.length * b.length > 60000) {
      return {
        leftHtml: '<del class="diff-del-tok">' + esc(oldStr) + '</del>',
        rightHtml: '<ins class="diff-ins-tok">' + esc(newStr) + '</ins>',
        unifiedHtml: '<del class="diff-del-tok">' + esc(oldStr) + '</del> <ins class="diff-ins-tok">' + esc(newStr) + '</ins>'
      };
    }

    const n = a.length;
    const m = b.length;
    const cols = m + 1;
    const dp = new Int32Array((n + 1) * cols);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i * cols + j] = dp[(i + 1) * cols + j + 1] + 1;
        else dp[i * cols + j] = Math.max(dp[(i + 1) * cols + j], dp[i * cols + j + 1]);
      }
    }

    let leftHtml = '';
    let rightHtml = '';
    let unifiedHtml = '';
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        const s = esc(a[i]);
        leftHtml += s;
        rightHtml += s;
        unifiedHtml += s;
        i++;
        j++;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
        const s = esc(a[i]);
        leftHtml += '<del class="diff-del-tok">' + s + '</del>';
        unifiedHtml += '<del class="diff-del-tok">' + s + '</del>';
        i++;
      } else {
        const s = esc(b[j]);
        rightHtml += '<ins class="diff-ins-tok">' + s + '</ins>';
        unifiedHtml += '<ins class="diff-ins-tok">' + s + '</ins>';
        j++;
      }
    }
    while (i < n) {
      const s = esc(a[i++]);
      leftHtml += '<del class="diff-del-tok">' + s + '</del>';
      unifiedHtml += '<del class="diff-del-tok">' + s + '</del>';
    }
    while (j < m) {
      const s = esc(b[j++]);
      rightHtml += '<ins class="diff-ins-tok">' + s + '</ins>';
      unifiedHtml += '<ins class="diff-ins-tok">' + s + '</ins>';
    }
    return { leftHtml: leftHtml, rightHtml: rightHtml, unifiedHtml: unifiedHtml };
  }

  function renderDiff(container, leftEd, rightEd, opts) {
    const state = Object.assign({ onlyChanged: true, hideRenum: true, mode: 'side', filter: '' }, opts || {});
    container.innerHTML = '<div class="diff-loading">Завантаження текстів редакцій ' + esc(leftEd.year) + ' та ' + esc(rightEd.year) + '…</div>';

    Promise.all([loadEditionText(leftEd.id), loadEditionText(rightEd.id)])
      .then(function (res) {
        const rows = computeLineDiff(res[0], res[1]);

        let added = 0;
        let removed = 0;
        let modified = 0;
        let renumbered = 0;
        rows.forEach(function (r) {
          if (r.type === 'add') added++;
          else if (r.type === 'del') removed++;
          else if (r.type === 'mod') modified++;
          else if (r.type === 'renum') renumbered++;
        });

        function paint() {
          const q = state.filter.trim().toLowerCase();
          const visible = rows.filter(function (r) {
            if (state.onlyChanged && r.type === 'eq') return false;
            if (state.onlyChanged && state.hideRenum && r.type === 'renum') return false;
            if (q) {
              const hay = ((r.left || '') + ' ' + (r.right || '')).toLowerCase();
              return hay.indexOf(q) !== -1;
            }
            return true;
          });

          const controlsHtml = (
            '<div class="diff-toolbar">' +
              '<div class="diff-stats">' +
                '<span class="diff-stat diff-stat--mod">~' + modified + ' змінено</span>' +
                '<span class="diff-stat diff-stat--add">+' + added + ' додано</span>' +
                '<span class="diff-stat diff-stat--del">−' + removed + ' видалено</span>' +
                (renumbered ? '<span class="diff-stat diff-stat--renum">⇄' + renumbered + ' перенумеровано</span>' : '') +
              '</div>' +
              '<div class="diff-controls-right">' +
                '<input type="text" class="diff-filter-input" id="diff-search-q" value="' + esc(state.filter) + '" placeholder="Фільтр по тексту…">' +
                '<button type="button" class="filter-pill' + (state.onlyChanged ? ' active' : '') + '" id="diff-only-changed">Лише зміни</button>' +
                '<button type="button" class="filter-pill' + (state.mode === 'side' ? ' active' : '') + '" data-diff-mode="side">Поруч</button>' +
                '<button type="button" class="filter-pill' + (state.mode === 'unified' ? ' active' : '') + '" data-diff-mode="unified">Стрічкою</button>' +
              '</div>' +
            '</div>'
          );

          let bodyHtml = '';
          if (!visible.length) {
            bodyHtml = '<div class="diff-empty">' + (q ? 'За цим фільтром збігів не знайдено.' : 'Змістовних відмінностей між обраними редакціями не знайдено.') + '</div>';
          } else if (state.mode === 'side') {
            bodyHtml = (
              '<div class="diff-table-wrap">' +
                '<table class="diff-table">' +
                  '<thead><tr>' +
                    '<th style="width:50%">' + esc(leftEd.year + ' (' + leftEd.dateLabel + ')') + '</th>' +
                    '<th style="width:50%">' + esc(rightEd.year + ' (' + rightEd.dateLabel + ')') + '</th>' +
                  '</tr></thead>' +
                  '<tbody>' +
                    visible.map(function (r) {
                      if (r.type === 'eq') {
                        return '<tr class="diff-row diff-row--eq"><td>' + esc(r.left) + '</td><td>' + esc(r.right) + '</td></tr>';
                      }
                      if (r.type === 'renum') {
                        return '<tr class="diff-row diff-row--renum"><td class="diff-cell-renum">' + esc(r.left) + '</td><td class="diff-cell-renum">' + esc(r.right) + '</td></tr>';
                      }
                      if (r.type === 'del') {
                        return '<tr class="diff-row diff-row--del"><td class="diff-cell-del">' + esc(r.left) + '</td><td class="diff-cell-empty">—</td></tr>';
                      }
                      if (r.type === 'add') {
                        return '<tr class="diff-row diff-row--add"><td class="diff-cell-empty">—</td><td class="diff-cell-add">' + esc(r.right) + '</td></tr>';
                      }
                      const wd = computeWordDiff(r.left, r.right);
                      return '<tr class="diff-row diff-row--mod"><td class="diff-cell-mod">' + wd.leftHtml + '</td><td class="diff-cell-mod">' + wd.rightHtml + '</td></tr>';
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>'
            );
          } else {
            bodyHtml = (
              '<div class="diff-unified-list">' +
                visible.map(function (r) {
                  if (r.type === 'eq') return '<div class="diff-u-row diff-u-eq">' + esc(r.left) + '</div>';
                  if (r.type === 'renum') return '<div class="diff-u-row diff-u-renum"><span class="diff-sign">⇄</span><span>' + esc(r.right) + '</span></div>';
                  if (r.type === 'del') return '<div class="diff-u-row diff-u-del"><span class="diff-sign">−</span><span>' + esc(r.left) + '</span></div>';
                  if (r.type === 'add') return '<div class="diff-u-row diff-u-add"><span class="diff-sign">+</span><span>' + esc(r.right) + '</span></div>';
                  const wd = computeWordDiff(r.left, r.right);
                  return '<div class="diff-u-row diff-u-mod"><span class="diff-sign">~</span><span>' + wd.unifiedHtml + '</span></div>';
                }).join('') +
              '</div>'
            );
          }

          container.innerHTML = controlsHtml + bodyHtml;

          const qInput = container.querySelector('#diff-search-q');
          if (qInput) {
            qInput.addEventListener('input', function () {
              state.filter = qInput.value;
              const pos = qInput.selectionStart;
              paint();
              const again = container.querySelector('#diff-search-q');
              if (again) { again.focus(); again.setSelectionRange(pos, pos); }
            });
          }
          const onlyBtn = container.querySelector('#diff-only-changed');
          if (onlyBtn) {
            onlyBtn.addEventListener('click', function () {
              state.onlyChanged = !state.onlyChanged;
              paint();
            });
          }
          container.querySelectorAll('[data-diff-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              state.mode = btn.getAttribute('data-diff-mode');
              paint();
            });
          });
        }

        paint();
      })
      .catch(function (err) {
        container.innerHTML = '<div class="diff-empty">' + esc(err.message) + '</div>';
      });
  }

  return {
    renderDiff: renderDiff,
    loadEditionText: loadEditionText
  };
})();
