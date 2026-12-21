/**
 * Правозастосовні примітки на основі системних приписів Контрольно-ревізійної комісії (КРК) ФРІ.
 * Джерело: Реєстр приписів КРК (Google Sheets).
 * Прив'язуються до конкретних пунктів актів у форматі "<actId>:<clauseId>".
 */
window.FRI_KRK_NOTES = [
  {
    id: 'krk-12-21-response-time',
    targets: ['statut:4.10.8'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '24.07.2021',
    decisionNum: '№ 12-21',
    decisionUrl: 'https://drive.google.com/file/d/1eVa6hdhIRmbqOcVCvwhp6XztyudTveSv/view?usp=sharing',
    protocolNum: '№ 4-21',
    protocolUrl: 'https://drive.google.com/file/d/1cJeqvRhrZoOYC5k97GOvEQpscGC6CIDX/view?usp=sharing',
    title: '«Розумний строк» відповіді на запити — не пізніше 5 робочих днів',
    narrative: 'Статут гарантує членам і членкиням право отримувати відповіді від статутних органів «в розумний строк». Безстроковим приписом КРК конкретизувала це правило: статутні органи зобов’язані надавати відповіді членству ФРІ на запити, пов’язані з діяльністю організації, не пізніше п’яти робочих днів із дня їх отримання.'
  },
  {
    id: 'krk-27-20-no-altering',
    targets: ['statut:7.8.15', 'statut:7.8.16'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '28.11.2020',
    decisionNum: '№ 27-20',
    decisionUrl: 'https://drive.google.com/file/d/1Jea8H3XV1M4US12TL4zkLEPLmJA0-jUK/view?usp=sharing',
    protocolNum: '№ 6-20',
    protocolUrl: 'https://drive.google.com/file/d/1v_v4hqiDOJPN2YEZdKjbSBSr8KUYkSqo/view?usp=sharing',
    title: 'Заборона змінювати протоколи й рішення після їх оприлюднення',
    narrative: 'КРК встановила безстрокову заборону для всіх статутних органів ФРІ вносити будь-які зміни до протоколів засідань і текстів ухвалених рішень після того, як членство ФРІ вже було повідомлене про їх ухвалення.'
  },
  {
    id: 'krk-16-20-local-boards',
    targets: ['statut:7.8.2', 'statut:7.8.10', 'statut:18.1'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '06.05.2020',
    decisionNum: '№ 16-20',
    decisionUrl: 'https://drive.google.com/open?id=1HAMrVcXscw5gdR_AXVmeAtNFvt46n1eW',
    protocolNum: '№ 3-20',
    protocolUrl: 'https://drive.google.com/open?id=1X7fU3SZXc1NFE1cKCw-x4nXiq515BGxW',
    title: 'Публікація проєктів рішень і поіменного голосування у місцевих осередках',
    narrative: 'КРК наголосила, що вимоги прозорості стосуються також Правлінь та інших колегіальних органів місцевих осередків: вони зобов’язані належно готувати й публікувати проєкти рішень та самі тексти рішень (а не обмежуватися лише протоколом), а також обов’язково фіксувати результати поіменного голосування у протоколах засідань.'
  },
  {
    id: 'krk-28-20-revisor-incompatibility',
    targets: ['statut:14.13.1', 'statut:14.14'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '28.11.2020',
    decisionNum: '№ 28-20',
    decisionUrl: 'https://drive.google.com/file/d/1OPGhVq9cJrIY0XWcCfHvjKH2I59ie8kS/view?usp=sharing',
    protocolNum: '№ 6-20',
    protocolUrl: 'https://drive.google.com/file/d/1v_v4hqiDOJPN2YEZdKjbSBSr8KUYkSqo/view?usp=sharing',
    title: 'Заборона сумісництва для Ревізорів місцевих осередків',
    narrative: 'Щоб уникнути конфлікту інтересів на місцевому рівні, КРК безстроково приписала конференціям місцевих осередків не обирати Ревізорами членів і членкинь ФРІ, які обіймають посади у статутних органах, входять до складу чи керують несамостійними структурними підрозділами осередку, або є заступниками Голови осередку.'
  },
  {
    id: 'krk-16-21-national-partnerships',
    targets: ['statut:2.12.3', 'partnerska-sluzhba:1.1'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '20.08.2021',
    decisionNum: '№ 16-21',
    decisionUrl: 'https://drive.google.com/file/d/1mjZUpZrmng12h9JvMThvHpcbp_3awjcB/view?usp=sharing',
    protocolNum: '№ 5-21',
    protocolUrl: 'https://drive.google.com/file/d/1XtJKN8qvyUbI3kMEa-cASpqm14UnQPx-/view?usp=sharing',
    title: 'Обов’язкове документування партнерств національного рівня',
    narrative: 'КРК зобов’язала письмово документувати всі партнерські домовленості національного рівня (ті, що впливають на ФРІ як систему, а не на окремий осередок), чітко фіксуючи партнерські зобов’язання двох або більше сторін.'
  },
  {
    id: 'krk-8-10-quarterly-report',
    targets: ['statut:14.4.6', 'statut:14.5.6'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '26.06.2018',
    decisionNum: '№ 8-10',
    decisionUrl: 'https://drive.google.com/open?id=1OaZgLqZmNuA2k0oxM7ptUhxYA1ZYWwT4',
    protocolNum: '№ 2-10',
    protocolUrl: 'https://drive.google.com/open?id=1gttG0cTKAuKqwHsYA5GAltZeVXcE1op_',
    title: 'Своєчасне подання Щоквартального звіту місцевих осередків',
    narrative: 'Безстроковим приписом КРК зобов’язала секретарів місцевих осередків своєчасно заповнювати Щоквартальний звіт місцевих осередків ФРІ, на основі якого КРК аналізує ефективність мережі.'
  },
  {
    id: 'krk-12-10-logo-rules',
    targets: ['statut:2.6', 'statut:10.13.1'],
    status: 'active',
    statusLabel: 'Чинний безстроковий припис',
    date: '26.06.2018',
    decisionNum: '№ 12-10',
    decisionUrl: 'https://drive.google.com/open?id=1Xi580eVhlgT5vvh0pblf6cJBtA2rIRnR',
    protocolNum: '№ 2-10',
    protocolUrl: 'https://drive.google.com/open?id=1gttG0cTKAuKqwHsYA5GAltZeVXcE1op_',
    title: 'Обов’язковість дотримання правил використання логотипу ФРІ',
    narrative: 'КРК підкреслила обов’язковість дотримання затверджених правил використання логотипу й символіки ВМГО «ФРІ» (Логобуку) в усіх внутрішніх і зовнішніх матеріалах.'
  },
  {
    id: 'krk-4-10-reasoning-codified',
    targets: ['statut:6.14'],
    status: 'codified',
    statusLabel: 'Закріплено у Статуті',
    date: '28.04.2018',
    decisionNum: '№ 4-10',
    decisionUrl: 'https://drive.google.com/open?id=1PZu8-BFRM6v_Y9HxCxAY6-DeSkCr_kRu',
    protocolNum: '№ 1-10',
    protocolUrl: 'https://drive.google.com/open?id=1MvJaA-XPWAei4L0u6ojfV1dFP8v06RMP',
    title: 'Історія норми: письмове обґрунтування рішень',
    narrative: 'Вимога належного обґрунтування рішень спершу з’явилася як безстрокові приписи КРК у 2018 році (рішення № 71 та № 4-10), а у 2019 році була безпосередньо інкорпорована до тексту Статуту ФРІ (чинний п. 6.14).'
  },
  {
    id: 'krk-35-10-candidate-check-codified',
    targets: ['statut:6.8'],
    status: 'codified',
    statusLabel: 'Закріплено у Статуті',
    date: '16.12.2018',
    decisionNum: '№ 35-10',
    decisionUrl: 'https://drive.google.com/open?id=1EQYkb8mZFgbomZei8OfloEGg0BkkmHEx',
    protocolNum: '№ 5-10',
    protocolUrl: 'https://drive.google.com/open?id=1znLO0-AJRzHQSN-lWg1CJIEKw3CCRdXq',
    title: 'Історія норми: обов’язкова перевірка кандидатів',
    narrative: 'Обов’язок суб’єктів обрання чи призначення заздалегідь перевіряти кандидатів на відповідність статутним вимогам (ступінь членства, відсутність боргів за внесками, вік, обмеження строків) спершу запровадила КРК приписом № 35-10, після чого норму закріпили у Статуті у 2019 році.'
  },
  {
    id: 'krk-12-21-head-reporting-codified',
    targets: ['statut:6.3', 'statut:11.3.2'],
    status: 'codified',
    statusLabel: 'Врегульовано Сенатом',
    date: '24.07.2021',
    decisionNum: '№ 12-21',
    decisionUrl: 'https://drive.google.com/file/d/1eVa6hdhIRmbqOcVCvwhp6XztyudTveSv/view?usp=sharing',
    protocolNum: '№ 4-21',
    protocolUrl: 'https://drive.google.com/file/d/1cJeqvRhrZoOYC5k97GOvEQpscGC6CIDX/view?usp=sharing',
    title: 'Регулярне інформування членства про діяльність Голови ФРІ',
    narrative: 'Приписом № 12-21 КРК зобов’язала Голову ФРІ інформувати членство про результати діяльності кожні 3 місяці на внутрішніх ресурсах; згодом порядок періодичного інформування статутних органів системно врегулював Сенат (рішення № 09-2021 від 16.10.2021).'
  }
];
