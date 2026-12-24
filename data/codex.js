/**
 * Консолідована карта Кодексу ФРІ (9 розділів → 31 тематична стаття).
 * Поєднує дослівні норми Статуту ФРІ (вища сила) та підзаконних актів поруч за підтемами.
 */
window.FRI_CODEX = {
  meta: {
    name: 'Кодекс ФРІ',
    subtitle: 'Консолідоване зібрання внутрішніх нормативних актів ВМГО «ФРІ»',
    updated: 'Жовтень 2026',
    terminologyNote: {
      title: 'Примітка щодо термінології',
      text: '«Місцевий осередок» (чинний Статут) і «відокремлений підрозділ» (у раніших положеннях) — тотожні поняття. Пошук по Кодексу працює за обома варіантами.'
    }
  },

  glossaryExtra: [
    {
      term: 'Правозахисна служба ФРІ',
      definition: 'Статутний виконавчий орган ФРІ, що здійснює правопросвітницьку роботу, адвокатування інтересів молоді та захист прав людини.',
      link: '#/codex/title-6/art-6-5'
    },
    {
      term: 'Служби ФРІ',
      definition: 'Виконавчі органи ФРІ у певних сферах діяльності (Освітня, Міжнародна, Правозахисна, HR-, Комунікаційна, Партнерська тощо), підзвітні Конференції, Раді Старійшин і Сенатові.',
      link: '#/codex/title-6/art-6-1'
    },
    {
      term: 'Членські внески (без цільового та з цільовим призначенням)',
      definition: 'Обов’язкові щомісячні грошові внески членів/членкинь ФРІ: без цільового призначення — спрямовуються до бюджету ФРІ (розмір визначає Сенат); з цільовим призначенням — спрямовуються на діяльність місцевого осередку (розмір визначає конференція осередку, не більше 100 грн/міс.).',
      link: '#/codex/title-2/art-2-3'
    },
    {
      term: 'ФРІ-табір',
      definition: 'Формат всеукраїнських або регіональних освітньо-мотиваційних наметових проєктів ФРІ, що затверджуються та проводяться за Положенням про ФРІ-табори.',
      link: '#/codex/title-8/art-8-4'
    },
    {
      term: 'З’їзд ФРІ',
      definition: 'Загальноорганізаційний захід для обміну досвідом, навчання, нетворкінгу та розвитку спільноти ФРІшників і ФРІшниць.',
      link: '#/codex/title-8/art-8-5'
    },
    {
      term: 'Менторство місцевих осередків',
      definition: 'Супровід розвитку місцевих осередків членами та членкинями Ради Старійшин для підтримки їхньої інституційної спроможності.',
      link: '#/codex/title-5/art-5-4'
    },
    {
      term: 'Припис Контрольно-ревізійної комісії',
      definition: 'Обов’язкова для виконання вказівка Контрольно-ревізійної комісії щодо усунення порушень, недопущення їх у майбутньому або врегулювання прогалин у процедурах (може бути безстроковим).',
      link: '#/codex/title-4/art-4-6'
    },
    {
      term: 'Реєстр членства та обліку членських внесків',
      definition: 'Єдина база даних, яку веде Секретаріат ФРІ; запис у Реєстрі підтверджує фіксоване членство у ФРІ та стан сплати членських внесків.',
      link: '#/codex/title-9/art-9-1'
    }
  ],

  titles: [
    {
      id: 'title-1',
      num: '1',
      title: 'Засади та правовий статус ФРІ',
      shortDesc: 'Конституційні засади, юридичний статус, політична нейтральність, мета, напрями, зміни до Статуту та припинення діяльності.',
      articles: [
        {
          id: 'art-1-1',
          num: '§ 1.1',
          title: 'Загальні положення та найменування',
          summary: 'Правова основа діяльності, принципи, мова, офіційні назви українською та англійською, дата заснування.',
          blocks: [
            { actId: 'statut', sectionId: 's0', heading: 'Поняття, які використовуються в Статуті' },
            { actId: 'statut', sectionId: 's1', note: 'Конституційні засади діяльності організації' }
          ]
        },
        {
          id: 'art-1-2',
          num: '§ 1.2',
          title: 'Юридичний статус, нейтральність і права',
          summary: 'Статус юридичної особи та неприбуткової організації, абсолютна політична й релігійна нейтральність, перелік прав ФРІ.',
          blocks: [
            { actId: 'statut', sectionId: 's2', note: 'Правосуб’єктність, символіка та принцип абсолютної політичної нейтральності' }
          ]
        },
        {
          id: 'art-1-3',
          num: '§ 1.3',
          title: 'Мета, напрями діяльності та стратегічне планування',
          summary: 'Основна мета, 17 головних напрямів діяльності, міжнародна співпраця та стратегічна сесія раз на два роки.',
          blocks: [
            { actId: 'statut', sectionId: 's3', note: 'Статутні цілі та порядок затвердження Стратегії розвитку ФРІ' }
          ]
        },
        {
          id: 'art-1-4',
          num: '§ 1.4',
          title: 'Внесення змін до Статуту та припинення діяльності',
          summary: 'Кваліфікована більшість 3/4 Делегатів для зміни Статуту, реорганізації чи саморозпуску, передання активів.',
          blocks: [
            { actId: 'statut', sectionId: 's21' },
            { actId: 'statut', sectionId: 's22' }
          ]
        },
        {
          id: 'art-1-5',
          num: '§ 1.5',
          title: 'Символіка, логотип та фірмовий стиль',
          summary: 'Статутні засади символіки ФРІ, припис Контрольно-ревізійної комісії № 12-10 та чинні правила використання логотипа й фірмового стилю.',
          blocks: [
            { actId: 'statut', sectionId: 's2', fromClause: '2.6', toClause: '2.6', heading: 'Статутне право на символіку', excerpt: true },
            { actId: 'statut', sectionId: 's10', fromClause: '10.13.1', toClause: '10.13.1', heading: 'Затвердження символіки та правил її використання Сенатом', excerpt: true },
            { actId: 'logobook-2026', sectionId: 's1' },
            { actId: 'logobook-2026', sectionId: 's2' },
            { actId: 'logobook-2026', sectionId: 's3' },
            { actId: 'logobook-2026', sectionId: 's4' },
            { actId: 'logobook-2026', sectionId: 's5' },
            { actId: 'logobook-2026', sectionId: 's6' }
          ]
        }
      ]
    },
    {
      id: 'title-2',
      num: '2',
      title: 'Членство у ФРІ',
      shortDesc: 'Права й обов’язки ФРІшників та ФРІшниць, вступ, ступені членства, припинення, поновлення та членські внески.',
      articles: [
        {
          id: 'art-2-1',
          num: '§ 2.1',
          title: 'Засади, права, обов’язки та облік членства',
          summary: 'Добровільність, вікові критерії (14–35 років), перелік прав і обов’язків, конфлікт інтересів, заохочення, заборона матеріальної винагороди.',
          blocks: [
            { actId: 'statut', sectionId: 's4', fromClause: '4.1', toClause: '4.12', heading: 'Загальні засади, права та обов’язки членства' },
            { actId: 'statut', sectionId: 's4', fromClause: '4.18', toClause: '4.20', heading: 'Заохочення, волонтерський характер та Реєстр членства' }
          ]
        },
        {
          id: 'art-2-2',
          num: '§ 2.2',
          title: 'Набуття, ступені, припинення та поновлення членства',
          summary: 'Випробувальний строк (1–6 місяців), закріплення/відкріплення від осередку, 1–3 ступені членства, добровільне і примусове припинення, порядок поновлення.',
          blocks: [
            { actId: 'statut', sectionId: 's4', fromClause: '4.13', toClause: '4.16.5', heading: 'Динаміка та ступені членства у ФРІ' }
          ]
        },
        {
          id: 'art-2-3',
          num: '§ 2.3',
          title: 'Членські внески: види, розміри, пільги та облік',
          summary: 'Консолідоване регулювання членських внесків: статутний обов’язок і наслідки заборгованості (3+ і 6+ місяців) поруч із повним порядком сплати, пільг та обліку.',
          blocks: [
            { actId: 'statut', sectionId: 's4', fromClause: '4.17', toClause: '4.17.5', heading: 'Статутні засади членських внесків' },
            { actId: 'chlenski-vnesky', sectionId: 's1', note: 'Деталізація видів, строків початку сплати та наслідків несплати 6+ місяців' },
            { actId: 'chlenski-vnesky', sectionId: 's2' },
            { actId: 'chlenski-vnesky', sectionId: 's3' },
            { actId: 'chlenski-vnesky', sectionId: 's4' },
            { actId: 'chlenski-vnesky', sectionId: 's5' }
          ]
        }
      ]
    },
    {
      id: 'title-3',
      num: '3',
      title: 'Конференція ФРІ',
      shortDesc: 'Вищий орган управління ФРІ: статутні норми та Регламент засідань Конференції (2025), зведені по етапах проведення.',
      articles: [
        {
          id: 'art-3-1',
          num: '§ 3.1',
          title: 'Статус, компетенція, скликання та Оргкомітет',
          summary: 'Виняткова компетенція Конференції, суб’єкти та строки скликання, повідомлення Секретаріату та робота Організаційного комітету.',
          blocks: [
            { actId: 'statut', sectionId: 's8', fromClause: '8.1', toClause: '8.13.6', heading: 'Статутні засади, компетенція та скликання Конференції' },
            { actId: 'reglament-konferentsii', sectionId: 's1', note: 'Регламентні засади підготовки засідання' },
            { actId: 'reglament-konferentsii', sectionId: 's2', note: 'Повноваження та обов’язки Організаційного комітету' }
          ]
        },
        {
          id: 'art-3-2',
          num: '§ 3.2',
          title: 'Делегати, хід засідання, робочі органи та побут',
          summary: 'Делегування від місцевих осередків, кворум, відкриття засідання, робочі органи (Президія, Лічильна, Мандатна комісії), корпоративна культура та забезпечення побуту.',
          blocks: [
            { actId: 'statut', sectionId: 's8', fromClause: '8.14', toClause: '8.17.5', heading: 'Делегати, оприлюднення проєктів і кворум засідання' },
            { actId: 'reglament-konferentsii', sectionId: 's3', note: 'Детальний порядок проведення засідання Конференції' },
            { actId: 'reglament-konferentsii', sectionId: 's4' },
            { actId: 'reglament-konferentsii', sectionId: 's6' },
            { actId: 'reglament-konferentsii', sectionId: 's9' }
          ]
        },
        {
          id: 'art-3-3',
          num: '§ 3.3',
          title: 'Голосування, вибори керівних органів і протоколи',
          summary: 'Відкрите й таємне голосування, дебати та другий тур виборів Голови ФРІ, порядок підрахунку голосів, оформлення, підписання та зберігання протоколів.',
          blocks: [
            { actId: 'statut', sectionId: 's8', fromClause: '8.17.6', toClause: '8.19', heading: 'Статутні правила голосування, виборів і протоколів' },
            { actId: 'reglament-konferentsii', sectionId: 's5', note: 'Регламентна процедура голосувань' },
            { actId: 'reglament-konferentsii', sectionId: 's7', note: 'Особливості обрання керівних органів' },
            { actId: 'reglament-konferentsii', sectionId: 's8', note: 'Оформлення результатів та зберігання документів Конференції' }
          ]
        }
      ]
    },
    {
      id: 'title-4',
      num: '4',
      title: 'Статутні органи управління та контроль',
      shortDesc: 'Структурна побудова, правила роботи колегіальних органів, Рада Старійшин, Сенат, Голова ФРІ, Секретаріат, Контрольно-ревізійна комісія і Наглядова рада.',
      articles: [
        {
          id: 'art-4-1',
          num: '§ 4.1',
          title: 'Система органів, статутні та колегіальні органи',
          summary: 'Ієрархія органів управління, обмеження строків (не більше двох), звітування, припинення повноважень, відкритість засідань, КЕП та набрання чинності рішеннями.',
          blocks: [
            { actId: 'statut', sectionId: 's5' },
            { actId: 'statut', sectionId: 's6' },
            { actId: 'statut', sectionId: 's7' }
          ]
        },
        {
          id: 'art-4-2',
          num: '§ 4.2',
          title: 'Рада Старійшин',
          summary: 'Вищий керівний орган між засіданнями Конференції: склад (5 людей, 3-й ступінь, 2 роки), стратегічне управління, затвердження внутрішніх актів, менторство осередків.',
          blocks: [
            { actId: 'statut', sectionId: 's9' }
          ]
        },
        {
          id: 'art-4-3',
          num: '§ 4.3',
          title: 'Сенат',
          summary: 'Представницький орган стратегічного управління від місцевих осередків: склад, статус Сенатора-спостерігача, порядок засідань, введення актів у дію, символіка та внески.',
          blocks: [
            { actId: 'statut', sectionId: 's10' }
          ]
        },
        {
          id: 'art-4-4',
          num: '§ 4.4',
          title: 'Голова ФРІ',
          summary: 'Керівник/керівниця ФРІ (3-й ступінь, 1,5 року): оперативне управління, Служби ФРІ, представництво, накази з КЕП, фінансова діяльність та порядок заміщення.',
          blocks: [
            { actId: 'statut', sectionId: 's11' }
          ]
        },
        {
          id: 'art-4-5',
          num: '§ 4.5',
          title: 'Секретаріат ФРІ',
          summary: 'Виконавчий орган із питань обліку членства й внесків, реєстрації осередків, бланків, протоколів Конференції, Електронної заяви та заміщення Голови Секретаріату.',
          blocks: [
            { actId: 'statut', sectionId: 's12', fromClause: '12.1', toClause: '12.9', heading: 'Статус, керівництво та повноваження Секретаріату ФРІ' }
          ]
        },
        {
          id: 'art-4-6',
          num: '§ 4.6',
          title: 'Контрольно-ревізійна комісія та Ревізори',
          summary: 'Орган контролю ФРІ: формування (5 членів), перевірки, приписи, шкала дисциплінарних стягнень, скасування рішень, запобігання конфлікту інтересів та Ревізори осередків.',
          blocks: [
            { actId: 'statut', sectionId: 's14' }
          ]
        },
        {
          id: 'art-4-7',
          num: '§ 4.7',
          title: 'Наглядова рада',
          summary: 'Статутний орган зі спеціальним статусом (5 людей, 3 роки, без вікового обмеження): вимоги до кандидатів, стратегічне консультування, партнерства, ендавмент і контроль відкритості конкурсів.',
          blocks: [
            { actId: 'statut', sectionId: 's15' }
          ]
        }
      ]
    },
    {
      id: 'title-5',
      num: '5',
      title: 'Місцеві осередки',
      shortDesc: 'Статус, утворення, конференція, керівні органи, структурні підрозділи та менторство місцевих осередків (Статут + Типове положення + Менторство).',
      showTerminologyNote: true,
      articles: [
        {
          id: 'art-5-1',
          num: '§ 5.1',
          title: 'Статус, утворення, автономія та підрозділи осередку',
          summary: 'Статутні засади місцевих осередків поруч із загальними положеннями, несамостійними структурними підрозділами та прикінцевими положеннями Типового положення.',
          blocks: [
            { actId: 'statut', sectionId: 's16', note: 'Статутні засади діяльності місцевих осередків' },
            { actId: 'typove-oseredok', sectionId: 's1', note: 'Загальні положення Типового положення про осередок' },
            { actId: 'typove-oseredok', sectionId: 's6', note: 'Внутрішні структурні підрозділи (служби) осередку' },
            { actId: 'typove-oseredok', sectionId: 's7' }
          ]
        },
        {
          id: 'art-5-2',
          num: '§ 5.2',
          title: 'Конференція місцевого осередку',
          summary: 'Скликання, повноважність (9/10 запрошень за 5 днів), компетенція, голосування та протоколи — зведені норми Статуту й Типового положення.',
          blocks: [
            { actId: 'statut', sectionId: 's17', note: 'Статутні вимоги до конференції місцевого осередку' },
            { actId: 'typove-oseredok', sectionId: 's2', note: 'Деталізація роботи конференції у Типовому положенні' }
          ]
        },
        {
          id: 'art-5-3',
          num: '§ 5.3',
          title: 'Керівні органи та Ревізор місцевого осередку',
          summary: 'Правління, Голова місцевого осередку та Ревізор: обрання, повноваження, право вето та заборона сумісництва.',
          blocks: [
            { actId: 'statut', sectionId: 's18', note: 'Статутні засади керівних органів осередку' },
            { actId: 'typove-oseredok', sectionId: 's3', note: 'Порядок роботи Правління осередку' },
            { actId: 'typove-oseredok', sectionId: 's4', note: 'Повноваження Голови осередку' },
            { actId: 'statut', sectionId: 's14', fromClause: '14.13', toClause: '14.14', heading: 'Статутні норми про Ревізора осередку та несумісність', excerpt: true },
            { actId: 'typove-oseredok', sectionId: 's5', note: 'Деталізація функцій Ревізора в Типовому положенні' }
          ]
        },
        {
          id: 'art-5-4',
          num: '§ 5.4',
          title: 'Менторство місцевих осередків',
          summary: 'Призначення, діяльність та ревізія менторства осередків членами та членкинями Ради Старійшин.',
          blocks: [
            { actId: 'statut', sectionId: 's9', fromClause: '9.4.15', toClause: '9.4.15', heading: 'Статутне повноваження Ради Старійшин', excerpt: true },
            { actId: 'mentorstvo', sectionId: 's1' },
            { actId: 'mentorstvo', sectionId: 's2' },
            { actId: 'mentorstvo', sectionId: 's3' },
            { actId: 'mentorstvo', sectionId: 's4' }
          ]
        }
      ]
    },
    {
      id: 'title-6',
      num: '6',
      title: 'Служби ФРІ',
      shortDesc: 'Загальний статус Служб ФРІ (Статут) та положення про HR-, Комунікаційну, Партнерську, Правозахисну та Міжнародну служби.',
      articles: [
        {
          id: 'art-6-1',
          num: '§ 6.1',
          title: 'Загальний статус та управління Службами ФРІ',
          summary: 'Створення, стратегічне управління (Рада Старійшин), оперативне управління (Голова ФРІ), призначення Голів Служб.',
          blocks: [
            { actId: 'statut', sectionId: 's13' }
          ]
        },
        {
          id: 'art-6-2',
          num: '§ 6.2',
          title: 'HR-служба ФРІ',
          summary: 'Склад, структура, мета, цілі та завдання HR-служби щодо розвитку людського ресурсу організації.',
          blocks: [
            { actId: 'hr-sluzhba', sectionId: 's1' },
            { actId: 'hr-sluzhba', sectionId: 's2' },
            { actId: 'hr-sluzhba', sectionId: 's3' }
          ]
        },
        {
          id: 'art-6-3',
          num: '§ 6.3',
          title: 'Комунікаційна служба ФРІ',
          summary: 'Медійна та внутрішня комунікація, управління інформаційними ресурсами, взаємодія з підрозділами та майно служби.',
          blocks: [
            { actId: 'komunikatsiina-sluzhba', sectionId: 's1' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's2' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's3' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's4' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's5' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's6' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's7' },
            { actId: 'komunikatsiina-sluzhba', sectionId: 's8' }
          ]
        },
        {
          id: 'art-6-4',
          num: '§ 6.4',
          title: 'Партнерська служба ФРІ',
          summary: 'Залучення партнерів і ресурсів, взаємодія з іншими підрозділами та вимога Контрольно-ревізійної комісії щодо документування національних партнерств.',
          blocks: [
            { actId: 'partnerska-sluzhba', sectionId: 's1' },
            { actId: 'partnerska-sluzhba', sectionId: 's2' },
            { actId: 'partnerska-sluzhba', sectionId: 's3' },
            { actId: 'partnerska-sluzhba', sectionId: 's4' }
          ]
        },
        {
          id: 'art-6-5',
          num: '§ 6.5',
          title: 'Правозахисна служба ФРІ',
          summary: 'Правопросвітницька робота, мережа правозахисних служб у місцевих осередках, адвокація та правозахисні кампанії.',
          blocks: [
            { actId: 'pzs', sectionId: 's1' },
            { actId: 'pzs', sectionId: 's2' },
            { actId: 'pzs', sectionId: 's3' },
            { actId: 'pzs', sectionId: 's4' }
          ]
        },
        {
          id: 'art-6-6',
          num: '§ 6.6',
          title: 'Міжнародна служба ФРІ',
          summary: 'Склад, структура, напрями міжнародної співпраці та програми Міжнародної служби ФРІ.',
          blocks: [
            { actId: 'mizhnarodna-sluzhba', sectionId: 's1' },
            { actId: 'mizhnarodna-sluzhba', sectionId: 's2' },
            { actId: 'mizhnarodna-sluzhba', sectionId: 's3' },
            { actId: 'mizhnarodna-sluzhba', sectionId: 's4' }
          ]
        }
      ]
    },
    {
      id: 'title-7',
      num: '7',
      title: 'Фінанси, бюджет, майно та закупівлі',
      shortDesc: 'Джерела й обмеження фінансування, управління майном, бюджетний процес та процедури закупівель ФРІ.',
      articles: [
        {
          id: 'art-7-1',
          num: '§ 7.1',
          title: 'Фінансування, заборонені джерела та ресурсне забезпечення',
          summary: 'Принципи фінансування, перелік заборонених донорів (держава-агресор, партії, алкоголь/тютюн, азартні ігри тощо), погодження великих правочинів та звітність.',
          blocks: [
            { actId: 'statut', sectionId: 's19', fromClause: '19.1', toClause: '19.10', heading: 'Статутні засади фінансування та обмеження джерел' },
            { actId: 'statut', sectionId: 's19', fromClause: '19.17', toClause: '19.22', heading: 'Неприбутковість, конфлікт інтересів контрагентів і фінансовий підпис' },
            { actId: 'finansuvannya-maino', sectionId: 's1', note: 'Загальні положення Правил фінансування та ресурсного забезпечення' },
            { actId: 'finansuvannya-maino', sectionId: 's2', note: 'Порядок залучення зовнішнього фінансування та звітування' }
          ]
        },
        {
          id: 'art-7-2',
          num: '§ 7.2',
          title: 'Управління майном ФРІ',
          summary: 'Закріплення майна за осередками на праві оперативного управління, тимчасове користування, заборона застави, відчуження майна та інвентаризація.',
          blocks: [
            { actId: 'statut', sectionId: 's19', fromClause: '19.11', toClause: '19.16', heading: 'Статутний режим майна ФРІ та осередків' },
            { actId: 'finansuvannya-maino', sectionId: 's3', note: 'Детальні правила обліку та управління майном' }
          ]
        },
        {
          id: 'art-7-3',
          num: '§ 7.3',
          title: 'Бюджет ФРІ та фінансова звітність',
          summary: 'Бюджетна резолюція (жовтень), проєкт бюджету (1 грудня), затвердження Радою Старійшин і Сенатом (1 січня), резервний фонд, щоквартальна та річна звітність.',
          blocks: [
            { actId: 'statut', sectionId: 's20' }
          ]
        },
        {
          id: 'art-7-4',
          num: '§ 7.4',
          title: 'Закупівлі ФРІ',
          summary: 'Заборона пов’язаних контрагентів (3 роки після членства), пороги та процедури закупівель, типові форми заявок і оціночних таблиць.',
          blocks: [
            { actId: 'statut', sectionId: 's19', fromClause: '19.19', toClause: '19.19', heading: 'Статутне обмеження щодо контрагентів у закупівлях', excerpt: true },
            { actId: 'zakupivli', sectionId: 's1' },
            { actId: 'zakupivli', sectionId: 's2' },
            { actId: 'zakupivli', sectionId: 'd1' },
            { actId: 'zakupivli', sectionId: 'd2' }
          ]
        }
      ]
    },
    {
      id: 'title-8',
      num: '8',
      title: 'Програмна діяльність і проєкти',
      shortDesc: 'Концепції освітньої, правозахисної та міжнародної діяльності, ФРІ-табори, З’їзди ФРІ та конкурс на зовнішні проєкти.',
      articles: [
        {
          id: 'art-8-1',
          num: '§ 8.1',
          title: 'Освітня діяльність',
          summary: 'Концепція неформальної освіти у ФРІ та чек-листи комунікації зі спікерами (до, під час і після проєкту).',
          blocks: [
            { actId: 'statut', sectionId: 's3', fromClause: '3.2.12', toClause: '3.2.12', heading: 'Статутний напрям неформальної освіти', excerpt: true },
            { actId: 'kontseptsiya-osvitnya', sectionId: 's1' },
            { actId: 'kontseptsiya-osvitnya', sectionId: 'd1' },
            { actId: 'kontseptsiya-osvitnya', sectionId: 'd2' },
            { actId: 'kontseptsiya-osvitnya', sectionId: 'd3' }
          ]
        },
        {
          id: 'art-8-2',
          num: '§ 8.2',
          title: 'Правозахисна діяльність',
          summary: 'Візія, місія, принципи, завдання та ключові напрями правозахисної діяльності ФРІ.',
          blocks: [
            { actId: 'statut', sectionId: 's3', fromClause: '3.2.1', toClause: '3.2.1', heading: 'Статутний напрям захисту прав і свобод', excerpt: true },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's1' },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's2' },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's3' },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's4' },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's5' },
            { actId: 'kontseptsiya-pravozakhysna', sectionId: 's6' }
          ]
        },
        {
          id: 'art-8-3',
          num: '§ 8.3',
          title: 'Міжнародна діяльність',
          summary: 'Участь у міжнародних проєктах, популяризація ФРІ за кордоном, інформування молоді, фандрейзинг та адвокація міжнародного співробітництва.',
          blocks: [
            { actId: 'statut', sectionId: 's3', fromClause: '3.3', toClause: '3.3', heading: 'Статутна основа міжнародної діяльності', excerpt: true },
            { actId: 'kontseptsiya-mizhnarodna', sectionId: 's1' },
            { actId: 'kontseptsiya-mizhnarodna', sectionId: 's2' },
            { actId: 'kontseptsiya-mizhnarodna', sectionId: 's3' },
            { actId: 'kontseptsiya-mizhnarodna', sectionId: 's4' },
            { actId: 'kontseptsiya-mizhnarodna', sectionId: 's5' }
          ]
        },
        {
          id: 'art-8-4',
          num: '§ 8.4',
          title: 'ФРІ-табори',
          summary: 'Повне регулювання ФРІ-таборів: Таборова майстерня, критерії ефективності, затвердження, «Лідер» та «Крок до лідерства», правила таборування, фінансування і звітування.',
          blocks: [
            { actId: 'statut', sectionId: 's14', fromClause: '14.10.2', toClause: '14.10.2', heading: 'Статутна відповідальність за порушення під час ФРІ-таборів', excerpt: true },
            { actId: 'fri-tabory', sectionId: 's1' },
            { actId: 'fri-tabory', sectionId: 's2' },
            { actId: 'fri-tabory', sectionId: 's3' },
            { actId: 'fri-tabory', sectionId: 's4' },
            { actId: 'fri-tabory', sectionId: 's5' },
            { actId: 'fri-tabory', sectionId: 's6' },
            { actId: 'fri-tabory', sectionId: 's7' },
            { actId: 'fri-tabory', sectionId: 's8' },
            { actId: 'fri-tabory', sectionId: 's9' },
            { actId: 'fri-tabory', sectionId: 's10' },
            { actId: 'fri-tabory', sectionId: 's11' },
            { actId: 'fri-tabory', sectionId: 's12' }
          ]
        },
        {
          id: 'art-8-5',
          num: '§ 8.5',
          title: 'З’їзди ФРІ',
          summary: 'Порядок ініціювання, організації, проведення та звітування за всеукраїнськими та тематичними з’їздами ФРІ.',
          blocks: [
            { actId: 'zyizdy', sectionId: 's1' }
          ]
        },
        {
          id: 'art-8-6',
          num: '§ 8.6',
          title: 'Конкурс на зовнішні проєкти',
          summary: 'Порядок конкурсного відбору для здійснення видатків на всеукраїнські зовнішні події та проєкти ФРІ.',
          blocks: [
            { actId: 'konkurs-proektiv', sectionId: 's1' },
            { actId: 'konkurs-proektiv', sectionId: 's2' },
            { actId: 'konkurs-proektiv', sectionId: 's3' },
            { actId: 'konkurs-proektiv', sectionId: 's4' },
            { actId: 'konkurs-proektiv', sectionId: 's5' },
            { actId: 'konkurs-proektiv', sectionId: 's6' },
            { actId: 'konkurs-proektiv', sectionId: 's7' }
          ]
        }
      ]
    },
    {
      id: 'title-9',
      num: '9',
      title: 'Документообіг і персональні дані',
      shortDesc: 'Єдина система внутрішнього документообігу і баз даних ФРІ, правила складання протоколів та порядок обробки персональних даних.',
      articles: [
        {
          id: 'art-9-1',
          num: '§ 9.1',
          title: 'Система внутрішнього документообігу і баз даних',
          summary: 'Статутний перелік обов’язкових документів у системі документообігу поруч із детальними правилами оформлення, протоколювання, розсилки та контролю.',
          blocks: [
            { actId: 'statut', sectionId: 's12', fromClause: '12.10', toClause: '12.12', heading: 'Статутні вимоги до системи документообігу і баз даних' },
            { actId: 'dokumentoobig', sectionId: 's1' },
            { actId: 'dokumentoobig', sectionId: 's2' },
            { actId: 'dokumentoobig', sectionId: 's3' },
            { actId: 'dokumentoobig', sectionId: 's4' },
            { actId: 'dokumentoobig', sectionId: 's5' },
            { actId: 'dokumentoobig', sectionId: 's6' },
            { actId: 'dokumentoobig', sectionId: 's7' }
          ]
        },
        {
          id: 'art-9-2',
          num: '§ 9.2',
          title: 'Обробка та захист персональних даних',
          summary: 'Мета, види персональних даних, зберігання і доступ, згода, права суб’єктів, обов’язки відповідальних, строки зберігання та знищення.',
          blocks: [
            { actId: 'personalni-dani', sectionId: 's1' },
            { actId: 'personalni-dani', sectionId: 's2' },
            { actId: 'personalni-dani', sectionId: 's3' },
            { actId: 'personalni-dani', sectionId: 's4' },
            { actId: 'personalni-dani', sectionId: 's5' },
            { actId: 'personalni-dani', sectionId: 's6' },
            { actId: 'personalni-dani', sectionId: 's7' },
            { actId: 'personalni-dani', sectionId: 's8' },
            { actId: 'personalni-dani', sectionId: 's9' }
          ]
        }
      ]
    }
  ]
};
