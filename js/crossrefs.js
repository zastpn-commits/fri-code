/**
 * Модуль безпечного рендерингу тексту та автоматичних перехресних посилань.
 */
window.FRI_XREF = (function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Мапа ключових фраз → цільові маршрути Кодексу
  const DOC_PATTERNS = [
    { re: /Положенн[яюієм]+\s+про\s+членські\s+внески(?:\s+у\s+ФРІ)?/gi, href: '#/codex/title-2/art-2-3' },
    { re: /Регламент[оміу]?\s+(?:засідань\s+)?Конференції/gi, href: '#/codex/title-3/art-3-1' },
    { re: /Типов[еоиу][мй]?\s+положенн[яюієм]+\s+про\s+(?:місцевий\s+осередок|відокремлений\s+підрозділ)/gi, href: '#/codex/title-5/art-5-1' },
    { re: /Положенн[яюієм]+\s+про\s+менторство\s+(?:місцевих\s+осередків|відокремлених\s+підрозділів)/gi, href: '#/codex/title-5/art-5-4' },
    { re: /Правил[амиах]+\s+фінансування\s+та\s+(?:ресурсного\s+забезпечення|управління\s+майном)(?:\s+ФРІ)?/gi, href: '#/codex/title-7/art-7-1' },
    { re: /Положенн[яюієм]+\s+про\s+закупівлі(?:\s+ФРІ)?/gi, href: '#/codex/title-7/art-7-4' },
    { re: /Концепці[єюїя]\s+освітньої\s+діяльності(?:\s+ФРІ)?/gi, href: '#/codex/title-8/art-8-1' },
    { re: /Концепці[єюїя]\s+правозахисної\s+діяльності(?:\s+ФРІ)?/gi, href: '#/codex/title-8/art-8-2' },
    { re: /Концепці[єюїя]\s+міжнародної\s+діяльності(?:\s+(?:ВМГО\s+)?ФРІ)?/gi, href: '#/codex/title-8/art-8-3' },
    { re: /Положенн[яюієм]+\s+про\s+ФРІ-табори/gi, href: '#/codex/title-8/art-8-4' },
    { re: /Положенн[яюієм]+\s+про\s+з['’]їзди(?:\s+ФРІ)?/gi, href: '#/codex/title-8/art-8-5' },
    { re: /Положенн[яюієм]+\s+про\s+документообіг\s+і\s+бази\s+даних(?:\s+ФРІ)?/gi, href: '#/codex/title-9/art-9-1' },
    { re: /Поряд[окуом]+\s+обробки\s+персональних\s+даних(?:\s+у\s+ФРІ)?/gi, href: '#/codex/title-9/art-9-2' }
  ];

  // Посилання на конкретні пункти Статуту (напр., "пункту 7.8.2 Статуту", "п. 6.10 Статуту")
  const STATUT_CLAUSE_RE = /(пункт(?:ом|у|і|ам|ами)?|п\.)\s+(\d+(?:\.\d+)+)\s+Статуту(?:\s+ФРІ)?/gi;

  function linkify(rawText, currentHref, skipTerms) {
    let html = escapeHtml(rawText);

    // 1. Посилання на конкретний пункт Статуту
    html = html.replace(STATUT_CLAUSE_RE, function (match, word, clauseNum) {
      const targetHref = '#/acts/statut?clause=' + encodeURIComponent(clauseNum);
      return '<a class="xref-link" href="' + targetHref + '" title="Перейти до Статуту ФРІ, п. ' + clauseNum + '">' + match + '</a>';
    });

    // 2. Посилання на інші документи Кодексу (не замінюємо всередині вже створених <a>)
    DOC_PATTERNS.forEach(function (item) {
      if (currentHref && currentHref.indexOf(item.href) === 0) return;
      html = html.replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|([^<]+)/gi, function (full, anchor, textPart) {
        if (anchor) return anchor;
        return textPart.replace(item.re, function (m) {
          return '<a class="xref-link" href="' + item.href + '" title="Перейти до відповідного розділу Кодексу">' + m + '</a>';
        });
      });
    });

    // 3. Кольорові зразки біля HEX-кодів
    html = html.replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|([^<]+)/gi, function (full, anchor, textPart) {
      if (anchor) return anchor;
      return textPart.replace(/#[0-9a-fA-F]{6}\b/g, function (hex) {
        return '<span class="hex-chip"><span class="hex-swatch" style="background:' + hex + '"></span><code>' + hex + '</code></span>';
      });
    });

    // 4. Підстрочні пояснення ключових термінів ФРІ (крім самого Глосарію)
    if (!skipTerms) {
      html = annotateTerms(html);
    }

    return formatBlocks(html);
  }

  const TERM_TIPS = [
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Рад(?:а|и|і|ою|у)\s+Старійшин)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Рада Старійшин — колегіальний виконавчий орган ФРІ, що ухвалює положення, концепції та координує діяльність організації між засіданнями Конференції.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Сенат(?:у|ом|і|ові)?)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Сенат — верхня палата внутрішнього врядування ФРІ: вводить у дію положення, затверджує бюджет, символіку та приймає рішення щодо місцевих осередків.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Контрольно-ревізійн(?:а|ої|ій|ою|у)\s+комісі(?:я|ї|єю|ю))(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Контрольно-ревізійна комісія — незалежний орган внутрішнього контролю ФРІ, що здійснює нагляд за дотриманням Статуту, фінансів і видає обов’язкові приписи.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Наглядов(?:а|ої|ій|ою|у)\s+рад(?:а|и|і|ою|у))(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Наглядова рада — дорадчо-стратегічний орган ФРІ, який бере участь у стратегічному плануванні та надає рекомендації статутним органам.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Секретаріат(?:у|ом|і)?\s+ФРІ)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Секретаріат ФРІ — постійний адміністративний орган, що веде Реєстр членства, документообіг, бази даних та організаційне забезпечення.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Делегат(?:а|у|ом|и|ів|ам|ами|ка|ки|ці|кою|ок|кам|ками)?)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Делегат / Делегатка — обраний конференцією місцевого осередку представник/представниця з правом вирішального голосу на Конференції ФРІ.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Ревізор(?:а|у|ом|и|ів|ам|ами)?)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Ревізор — контрольно-ревізійна посадова особа місцевого осередку ФРІ, яка перевіряє дотримання Статуту й фінансів на рівні осередку.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Правлінн(?:я|ю|ям|і))(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Правління — колегіальний керівний орган місцевого осередку ФРІ.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Старшочленств(?:о|а|у|ом|і))(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Старшочленство — спільнота досвідчених колишніх членів і членкинь ФРІ (випускників організації), які зберігають дорадчий та менторський зв’язок із ФРІ.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(ФРІшник(?:а|у|ом|и|ів|ам|ами)?|ФРІшниц(?:я|і|ю|ею|ь|ям|ями)?)(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'ФРІшник / ФРІшниця — член або членкиня Фундації Регіональних Ініціатив.' },
    { re: /(^|[^А-ЯІЇЄҐа-яіїєґ'’])(Тимчасов(?:а|ої|ій|ою|у)\s+комісі(?:я|ї|єю|ю))(?![А-ЯІЇЄҐа-яіїєґ'’])/, def: 'Тимчасова комісія — спеціальний орган, що утворюється для розв’язання окремого питання або проведення перевірки на визначений строк.' }
  ];

  function annotateTerms(html) {
    // Не додаємо підказки, якщо текст є самим визначенням у Глосарії
    if (/Всеукраїнської молодіжної громадської організації «Фундація Регіональних Ініціатив»\.$/.test(html) && html.length < 180) {
      return html;
    }
    TERM_TIPS.forEach(function (item) {
      let replaced = false;
      html = html.replace(/(<(?:a|abbr|code|span)\b[^>]*>[\s\S]*?<\/(?:a|abbr|code|span)>)|([^<]+)/gi, function (full, tag, textPart) {
        if (tag || replaced) return full;
        return textPart.replace(item.re, function (m, pre, word) {
          if (replaced) return m;
          replaced = true;
          return pre + '<abbr class="term-tip" tabindex="0" data-def="' + escapeHtml(item.def) + '">' + word + '</abbr>';
        });
      });
    });
    return html;
  }

  function formatBlocks(html) {
    // 1. Якщо є явні переноси рядків (\n або \n\n) — розбиваємо на окремі абзаци
    const rawParas = String(html).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    const out = [];

    rawParas.forEach(function (para) {
      // 2. Вбудовані нумеровані переліки: "1) ...; 2) ..." або "(1) ...; (2) ..."
      if (/(?:^|[\s:])(?:\(\d+\)|\d+\))\s+/.test(para) && /(?:[\s;:])(?:\(2\)|2\))\s+/.test(para)) {
        const parts = para.split(/(?=(?:^|[\s;:])(?:\(\d+\)|\d+\))\s+)/);
        const lead = parts[0].trim();
        const items = parts.slice(1).map(function (s) { return s.trim(); }).filter(Boolean);
        if (items.length >= 2) {
          if (lead && !/^(?:\(\d+\)|\d+\))/.test(lead)) {
            out.push('<span class="clause-para">' + lead + '</span>');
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

      // 3. Вбудовані покрокові переліки "1. ... 2. ... 3. ..." (напр., у методах закупівель)
      if (/:\s*1\.\s+/.test(para) && /\s2\.\s+/.test(para)) {
        const colonIdx = para.indexOf(':');
        const lead = para.slice(0, colonIdx + 1).trim();
        const rest = para.slice(colonIdx + 1).trim();
        const steps = rest.split(/(?=\b\d+\.\s+[А-ЯІЇЄҐA-Z])/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (steps.length >= 2) {
          out.push('<span class="clause-para">' + lead + '</span>');
          out.push(
            '<span class="inline-list">' +
              steps.map(function (st) {
                const m = st.match(/^(\d+\.)\s+([\s\S]+)$/);
                if (m) return '<span class="inline-list-item"><span class="inline-list-num">' + m[1] + '</span><span>' + m[2] + '</span></span>';
                return '<span class="inline-list-item"><span>' + st + '</span></span>';
              }).join('') +
            '</span>'
          );
          return;
        }
      }

      // 4. Довгі переліки через ";" після двокрапки (≥ 3 елементи)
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

  return {
    escapeHtml: escapeHtml,
    linkify: linkify,
    formatBlocks: formatBlocks
  };
})();
