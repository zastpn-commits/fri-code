/**
 * Спільне українське пошукове ядро для «Кодексу ФРІ» та «Зводу ФРІ» (0 залежностей).
 * Підтримує:
 * - українську морфологію (відмінкові закінчення іменників/прикметників та чергування коренів:
 *   внесок↔внеск, рахунок↔рахунк, осередок↔осередк, табір↔табор, закупівля↔закупівель, рік↔рок тощо);
 * - розширений словник синонімів та абревіатур ФРІ;
 * - багатослівні запити (логічне І між словами запиту);
 * - багаторівневе ранжування релевантності (номер статті/пункту → заголовок → точна форма → основа → синонім);
 * - безпечну однопрохідну побудову сніпета з підсвічуванням <mark> без пошкодження HTML.
 */
window.FRI_UK_SEARCH = (function () {
  const SYNONYM_GROUPS = [
    ['осередок', 'осередк', 'відокремлен', 'підрозділ', 'філі', 'представництв'],
    ['крк', 'контрольно-ревізійн', 'ревізор'],
    ['рс', 'рада старійшин', 'старійшин'],
    ['нр', 'наглядов'],
    ['пзс', 'правозахисн'],
    ['внесок', 'внеск', 'заборгован', 'борг', 'боржник'],
    ['кеп', 'електронний підпис', 'кваліфікован'],
    ['тендер', 'закупівл', 'закупівель'],
    ['кошторис', 'бюджет'],
    ['виключен', 'припинення членства'],
    ['відряджен', 'дорожн']
  ];

  // Словник нерегулярних чергувань українських коренів (і↔о/е, випадні голосні)
  const ROOT_ALTERNATIONS = [
    [/^табір$/i, 'табор'],
    [/^табор/i, 'табор'],
    [/^вибір$/i, 'вибор'],
    [/^збір$/i, 'збор'],
    [/^дохід$/i, 'доход'],
    [/^підхід$/i, 'підход'],
    [/^рік$/i, 'рок'],
    [/^рок(?:у|ом|ів|ам|ами|ах|и)?$/i, 'рок'],
    [/^осіб$/i, 'особ'],
    [/^закупівель$/i, 'закупівл'],
    [/^старійшин(?:а|и|і|у|ою|ам|ами|ах)?$/i, 'старійшин'],
    [/^членки(?:ня|ні|ню|нею|нь|ням|нями|нях)$/i, 'член'],
    [/^делегатк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'делегат'],
    [/^сенаторк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'сенатор'],
    [/^ревізорк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'ревізор'],
    [/^кандидатк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'кандидат'],
    [/^учасниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'учасник'],
    [/^організаторк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'організатор'],
    [/^координаторк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'координатор'],
    [/^секретарк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'секретар'],
    [/^представниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'представник'],
    [/^заступниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'заступник'],
    [/^радниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'радник'],
    [/^менторк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'ментор'],
    [/^спікерк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'спікер'],
    [/^тренерк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'тренер'],
    [/^логістк(?:а|и|у|ою|ок|ам|ами|ах)$/i, 'логіст'],
    [/^боржниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'боржник'],
    [/^фрішниц(?:я|і|ю|ею|ь|ям|ями|ях)$/i, 'фрішник']
  ];

  // Відмінкові та множинні суфікси української мови (від довших до коротших)
  const SUFFIX_RE = /(?:ського|ської|ському|ським|ських|остями|остей|ості|ість|енням|еннях|ення|анням|аннях|ання|юванням|ювання|ові|еві|єві|ами|ями|ими|ій|ої|ій|ого|ому|им|их|ою|ею|єю|ів|їв|ам|ям|ах|ях|ом|ем|єм|ку|ки|ці|ка|у|ю|а|я|і|ї|и|е|о|ь)$/i;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[’'`ʼ]/g, "'")
      .replace(/[–—−]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stemWord(rawWord) {
    let w = normalize(rawWord).replace(/^[-'.]+|[-'.]+$/g, '');
    if (!w || w.length <= 3 || /^\d/.test(w)) return w;

    for (let i = 0; i < ROOT_ALTERNATIONS.length; i++) {
      if (ROOT_ALTERNATIONS[i][0].test(w)) {
        return ROOT_ALTERNATIONS[i][1];
      }
    }

    // Випадний «о» в суфіксі -ок (рахунок→рахунк, внесок→внеск, осередок→осередк, порядок→порядк, обов'язок→обов'язк)
    if (w.length >= 5 && /[бвгґджзклмнпрстфхцчшщ]ок$/i.test(w)) {
      return w.slice(0, -2) + 'к';
    }
    // Чергування к/ц перед -і (ділянці→ділянк, політиці→політик, практиці→практик)
    if (w.length >= 5 && /ці$/i.test(w)) {
      return w.slice(0, -2) + 'к';
    }

    const stripped = w.replace(SUFFIX_RE, '');
    if (stripped.length >= 3) {
      w = stripped;
    }

    // Повторна перевірка чергувань після зняття закінчення
    if (w === 'рік') return 'рок';
    if (w === 'табір') return 'табор';
    if (w === 'закупівел') return 'закупівл';
    return w;
  }

  function tokenize(str) {
    const norm = normalize(str);
    if (!norm) return [];
    const rawTokens = norm.match(/[а-яіїєґa-z0-9']+(-[а-яіїєґa-z0-9']+)*(\.\d+)*/gi) || [];
    const out = [];
    rawTokens.forEach(function (t) {
      const clean = t.replace(/^\.+|\.+$/g, '');
      if (!clean) return;
      out.push(clean);
      // Для складених слів з дефісом («фрі-табори», «контрольно-ревізійна») додаємо також частини (крім номерів типу «12-21»)
      if (clean.indexOf('-') !== -1 && !/^\d+-\d+$/.test(clean)) {
        clean.split('-').forEach(function (part) {
          if (part.length >= 2) out.push(part);
        });
      }
    });
    return out;
  }

  function buildDocIndexEntry(fields) {
    const titleNorm = normalize(fields.title || '');
    const bodyNorm = normalize(fields.body || '');
    const numNorm = normalize(fields.num || '').replace(/\.$/, '');
    const metaNorm = normalize(fields.meta || '');
    const fullNorm = (numNorm + ' ' + titleNorm + ' ' + bodyNorm + ' ' + metaNorm).trim();

    const titleTokens = tokenize(titleNorm);
    const titleStems = titleTokens.map(stemWord);
    const allTokens = tokenize(fullNorm);
    const allStems = allTokens.map(stemWord);

    return {
      numNorm: numNorm,
      titleNorm: titleNorm,
      bodyNorm: bodyNorm,
      fullNorm: fullNorm,
      titleTokens: titleTokens,
      titleStems: titleStems,
      allTokens: allTokens,
      allStems: allStems
    };
  }

  function expandQueryToken(qTok) {
    const qStem = stemWord(qTok);
    const synonyms = [];

    SYNONYM_GROUPS.forEach(function (grp) {
      const hit = grp.some(function (s) {
        const sNorm = normalize(s);
        const sStem = stemWord(sNorm);
        return sNorm === qTok || sStem === qStem ||
          (qTok.length >= 3 && sNorm.indexOf(qTok) === 0) ||
          (sNorm.length >= 3 && qTok.indexOf(sNorm) === 0) ||
          (qStem.length >= 3 && sStem.indexOf(qStem) === 0);
      });
      if (hit) {
        grp.forEach(function (s) {
          const sNorm = normalize(s);
          if (sNorm !== qTok && synonyms.indexOf(sNorm) === -1) {
            synonyms.push(sNorm);
          }
        });
      }
    });

    return {
      raw: qTok,
      stem: qStem,
      synonyms: synonyms,
      synStems: synonyms.map(stemWord)
    };
  }

  function parseQuery(rawQuery) {
    const qNorm = normalize(rawQuery);
    if (!qNorm || qNorm.length < 2) return null;
    // Прибираємо службові префікси «ст.», «п.», «ч.» якщо після них іде номер
    const cleaned = qNorm.replace(/^(?:стаття|ст\.?|пункт|п\.?|частина|ч\.?|§)\s*(?=\d)/i, '');
    const rawWords = (cleaned || qNorm).split(/\s+/).map(function (w) {
      return w.replace(/^[«"'(]+|[»"'),.;:!?]+$/g, '');
    }).filter(function (w) { return w.length >= 1; });

    if (!rawWords.length) return null;
    return {
      phrase: cleaned || qNorm,
      groups: rawWords.map(expandQueryToken)
    };
  }

  function hasPrefixIn(arr, prefix) {
    if (!prefix) return false;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].indexOf(prefix) === 0) return true;
    }
    return false;
  }

  function scoreEntry(idxEntry, parsedQuery, priorityBoost) {
    let score = 0;

    // Точний збіг номера статті або пункту («27», «4.11.6», «12-21»)
    if (idxEntry.numNorm && (idxEntry.numNorm === parsedQuery.phrase || idxEntry.numNorm === parsedQuery.phrase.replace(/\.$/, ''))) {
      score += 90;
    }

    // Повна фраза в заголовку або тексті
    if (parsedQuery.phrase.length >= 3) {
      if (idxEntry.titleNorm.indexOf(parsedQuery.phrase) !== -1) score += 42;
      else if (idxEntry.bodyNorm.indexOf(parsedQuery.phrase) !== -1) score += 18;
    }

    for (let g = 0; g < parsedQuery.groups.length; g++) {
      const grp = parsedQuery.groups[g];
      let matched = false;

      // 1. Точний номер пункту/статті
      if (idxEntry.numNorm && idxEntry.numNorm === grp.raw.replace(/\.$/, '')) {
        score += 60;
        matched = true;
      }
      // 2. Збіг у заголовку (прямий або за українською основою)
      else if (hasPrefixIn(idxEntry.titleTokens, grp.raw) || idxEntry.titleNorm.indexOf(grp.raw) !== -1) {
        score += 30;
        matched = true;
      } else if (grp.stem.length >= 3 && hasPrefixIn(idxEntry.titleStems, grp.stem)) {
        score += 24;
        matched = true;
      }
      // 3. Прямий збіг слова або підрядка в тексті
      else if (hasPrefixIn(idxEntry.allTokens, grp.raw) || idxEntry.fullNorm.indexOf(grp.raw) !== -1) {
        score += 14;
        matched = true;
      }
      // 4. Збіг за українською морфологічною основою (відмінки / чергування)
      else if (grp.stem.length >= 3 && hasPrefixIn(idxEntry.allStems, grp.stem)) {
        score += 11;
        matched = true;
      }
      // 5. Збіг через синонім або абревіатуру («крк», «рс», «осередок↔підрозділ»)
      else {
        for (let s = 0; s < grp.synonyms.length; s++) {
          const syn = grp.synonyms[s];
          const synStem = grp.synStems[s];
          if (idxEntry.titleNorm.indexOf(syn) !== -1 || (synStem.length >= 3 && hasPrefixIn(idxEntry.titleStems, synStem))) {
            score += 14;
            matched = true;
            break;
          }
          if (idxEntry.fullNorm.indexOf(syn) !== -1 || (synStem.length >= 3 && hasPrefixIn(idxEntry.allStems, synStem))) {
            score += 6;
            matched = true;
            break;
          }
        }
      }

      if (!matched) return 0;
    }

    return score + (priorityBoost || 0);
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Безпечний однопрохідний сніпет із центруванням на першому збігу та <mark> без ризику зламати HTML
  function buildSnippet(rawText, rawQuery, maxLen) {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim();
    const limit = maxLen || 220;
    const parsed = parseQuery(rawQuery);
    if (!parsed || !text) {
      const cut = text.length > limit ? text.slice(0, limit) + '…' : text;
      return escapeHtml(cut);
    }

    // Збираємо пошукові префікси/основи для підсвічування (від довших до коротших)
    const highlightStems = [];
    function pushTerm(t) {
      if (!t || t.length < 2) return;
      if (highlightStems.indexOf(t) === -1) highlightStems.push(t);
    }
    parsed.groups.forEach(function (g) {
      pushTerm(g.raw);
      if (g.stem && g.stem.length >= 3) pushTerm(g.stem);
      g.synonyms.forEach(function (syn) {
        if (syn.indexOf(' ') !== -1) pushTerm(syn);
        else pushTerm(stemWord(syn));
      });
    });
    highlightStems.sort(function (a, b) { return b.length - a.length; });

    if (!highlightStems.length) {
      const cut = text.length > limit ? text.slice(0, limit) + '…' : text;
      return escapeHtml(cut);
    }

    // Будуємо єдиний регулярний вираз, який підсвічує ціле слово від знайденої основи до кінця українських/латинських літер
    const alts = highlightStems.map(function (st) {
      if (st.indexOf(' ') !== -1) return escapeRegExp(st);
      return escapeRegExp(st) + "[а-яіїєґa-z0-9'’-]*";
    });
    const matchRe = new RegExp('(' + alts.join('|') + ')', 'gi');

    // Знаходимо позицію першого збігу для центрування вікна сніпета
    const normProbe = text.toLowerCase().replace(/[’'`ʼ]/g, "'").replace(/[–—−]/g, '-');
    const firstMatch = matchRe.exec(normProbe);
    let sliceStart = 0;
    let sliceEnd = text.length;

    if (text.length > limit) {
      if (firstMatch && firstMatch.index > 70) {
        sliceStart = Math.max(0, firstMatch.index - 55);
        // Вирівнюємо на межу слова
        const sp = text.indexOf(' ', sliceStart);
        if (sp !== -1 && sp - sliceStart < 18) sliceStart = sp + 1;
      }
      sliceEnd = Math.min(text.length, sliceStart + limit);
      if (sliceEnd < text.length) {
        const lastSp = text.lastIndexOf(' ', sliceEnd);
        if (lastSp > sliceStart + limit * 0.65) sliceEnd = lastSp;
      }
    }

    const windowRaw = text.slice(sliceStart, sliceEnd);
    const windowProbe = windowRaw.toLowerCase().replace(/[’'`ʼ]/g, "'").replace(/[–—−]/g, '-');

    // Однопрохідна збірка екранованого HTML із <mark> (жодного replace по готовому HTML!)
    matchRe.lastIndex = 0;
    let html = sliceStart > 0 ? '…' : '';
    let cursor = 0;
    let m;
    while ((m = matchRe.exec(windowProbe)) !== null) {
      const mStart = m.index;
      const mEnd = mStart + m[0].length;
      if (mStart > cursor) {
        html += escapeHtml(windowRaw.slice(cursor, mStart));
      }
      html += '<mark>' + escapeHtml(windowRaw.slice(mStart, mEnd)) + '</mark>';
      cursor = mEnd;
      if (m[0].length === 0) matchRe.lastIndex++;
    }
    if (cursor < windowRaw.length) {
      html += escapeHtml(windowRaw.slice(cursor));
    }
    if (sliceEnd < text.length) html += '…';
    return html;
  }

  return {
    escapeHtml: escapeHtml,
    normalize: normalize,
    stemWord: stemWord,
    tokenize: tokenize,
    buildDocIndexEntry: buildDocIndexEntry,
    parseQuery: parseQuery,
    scoreEntry: scoreEntry,
    buildSnippet: buildSnippet
  };
})();
