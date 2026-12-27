# Секретные президенты — дизайн и механики (T-072..T-079)

Источник вдохновения — шаренный чат GPT (`docs/reference/secret_chat.md`): 8 секретных персонажей,
открываются по одному случайно за каждое успешное переизбрание (48 месяцев), хранятся в localStorage,
в основной сетке 4×4 не показываются (отдельная «Секретная коллекция», кнопка ★ на экране выбора).
Тестовый доступ: `?unlock=all` или `?unlock=lenin,stalin` (добавляет к уже открытым).

| id | Имя | Стратегия | Шкала (`state.meters`) | Старт (к BASE_STATS) |
|---|---|---|---|---|
| `lenin` | Владимир Ленин | Революция, идеология, перераспределение | `revolution` «Мировой пожар», старт 20 | popularity +8, oligarchs −12, media −4, usa −8, eu −6, reputation −4, army +4, economy −4 |
| `stalin` | Иосиф Сталин | Индустриализация и централизация | `plan` «Пятилетка», старт 0 | army +14, services +10, bureaucracy +8, popularity −10, media −8, economy −5, reputation −5 |
| `bender` | Бендер | Личное обогащение (казна ↔ wealth) | — (использует `wealth`) | corruption +10, oligarchs +5, popularity −6, economy +3, treasury +40, media −3, wealth +5 |
| `borat` | Борат | Дипломатический хаос | — | popularity +8, media +6, stability −6, usa +4, eu −6, china +6, reputation −4, economy −4, bureaucracy −6 |
| `vito` | Вито Корлеоне | Теневая власть, личная лояльность | `family` «Сила семьи», старт 30 | oligarchs +10, bureaucracy +5, services +10, media +5, popularity −6, corruption +8, reputation −5, treasury +20 |
| `megamind` | Мегамозг | Технологии и инновации | `tech` «Технологии», старт 15 | economy +8, bureaucracy +4, reputation +4, popularity −8, army +4, treasury +20, media −3 |
| `plankton` | Планктон | Шпионаж, малый масштаб, большой план | `scheme` «План захвата мира», старт 10 | services +12, army −6, economy −8, popularity −8, treasury −30, reputation −6, media −4, bureaucracy −4 |
| `cartman` | Эрик Картман | Популизм, скандалы, шоу | — | popularity +14, media +6, stability −6, economy −6, bureaucracy −6, treasury −20, inflation +2, oligarchs −4 |

## Пассивки (реализованы в `src/js/core/mechanics.js`, откалиброваны симуляциями n=250 и n=1000)

- **Ленин — «Авангард партии»**: при олигархах ≤ 35 популярность +0.4%/мес; при олигархах > 55 — −0.3%/мес;
  при «Мировом пожаре» ≥ 70 — ещё +0.3%/мес. Стабильность +0.1%/мес. «Мировой пожар» растёт на +2/мес.
- **Сталин — «Пятилетка»**: шкала `plan` растёт на +2.5%/мес при бюрократии ≥ 35 (иначе +0.5%/мес);
  стабильность +0.5%/мес, популярность +0.2%/мес. При 100%: +8 экономики, +7 армии, +4 стабильности,
  +50 млн ₽ в казну, −3 популярности; шкала = 0.
- **Бендер — «Моя прелесть!»**: личные деньги от коррупции идут вдвое быстрее (`wealth` drift ×2);
  коррупция растёт ещё на +0.15%/мес; стабильность +0.7%/мес, популярность +0.35%/мес, экономика +0.12%/мес.
- **Борат — «Очень хорошие отношения!»**: каждый месяц случайной державе (usa/china/eu) +5, другой случайной −4;
  с шансом 25% ещё скандал: популярность +2, стабильность −2 (детерминированный `subRng(state,'mech')`).
  Стабильность +1.1%/мес, популярность +0.25%/мес.
- **Вито — «Семья»**: пока `family` ≥ 50 — олигархи +0.35%/мес и бюрократия +0.25%/мес; при `family` < 25 —
  олигархи −0.4%/мес и медиа −0.2%/мес (предательства). Каждый месяц `family` тает на −2; стабильность
  +0.55%/мес, популярность +0.25%/мес.
- **Мегамозг — «Гениальный план»**: `tech` растёт на +1.2%/мес (+2 при экономике ≥ 60); при `tech` ≥ 50
  экономика получает +0.25%/мес (при `tech` < 50 — +0.08%/мес); стабильность +0.55%/мес, популярность +0.25%/мес.
- **Планктон — «План по захвату мира»**: `scheme` растёт на +0.8%/мес (+0.4 при спецслужбах ≥ 55); при `scheme` ≥ 60
  спецслужбы получают +0.3%/мес; стабильность +0.65%/мес, популярность +0.35%/мес. При заполнении до 100%:
  +100 млн ₽, +8 спецслужбам, +5 популярности, +4 стабильности, +8 репутации; шкала = 0;
  флаг `flags.schemeComplete = true` (условие личной цели).
- **Картман — «Respect My Authority!»**: усталость избирателей начинается с 10-го месяца (вместо 6-го),
  стабильность +0.75%/мес, популярность +0.1%/мес, но инфляция +0.05%/мес и экономика −0.2%/мес.

## Способности (кулдаун, `src/js/core/abilities.js`)

- **Ленин — «Мировая революция»** (cd 4): `meters: { revolution: +14 }`, popularity +6, china +5, usa −7, eu −6, media −3;
  если `revolution ≥ 60` — дополнительно popularity +2.
- **Сталин — «Пятилетний план»** (cd 4): `meters: { plan: +22 }`, army +6, economy +4, bureaucracy +2, treasury −35, popularity −4.
- **Бендер — «У меня есть план!»** (cd 3): 55% успех — treasury +60, wealth +10, corruption +3, economy +2;
  иначе treasury −50, wealth +5, corruption +5, popularity −4, media −4.
- **Борат — «Great Success!»** (cd 4): 50% успех — usa +9, china +9, eu +9, reputation +8, treasury +60, popularity +5;
  иначе скандал — reputation −7, stability −4, usa −6, eu −6, china +4, popularity +6.
- **Вито — «Предложение, от которого нельзя отказаться»** (cd 4): `meters: { family: +10 }`, oligarchs +8,
  bureaucracy +6, services +5, treasury −25, media −3, popularity −3; если `family ≥ 70` — ещё stability +5.
- **Мегамозг — «Гениальный план»** (cd 4): 60% успех — `meters: { tech: +15 }`, economy +6, reputation +5,
  treasury +40, media +3; иначе «Это было запланировано!» — `meters: { tech: +5 }`, treasury −45, stability −4,
  popularity −3, economy −3.
- **Планктон — «КРАБСБУРГЕР!»** (cd 3): 55% успех — `meters: { scheme: +8 }`, treasury +35, services +5,
  popularity +3, economy +2; иначе — `meters: { scheme: −12 }`, treasury −25, popularity −5, stability −4, media −4.
- **Картман — «Я не виноват!»** (cd 3): popularity +9, media +5, stability −2, oligarchs −3, bureaucracy −2, treasury −20.

## Личные цели (`goal.check(state)`)

- **Ленин**: «Построить социализм» — popularity ≥ 75, oligarchs ≤ 35, `meters.revolution` ≥ 60.
- **Сталин**: «Построить великую державу» — army ≥ 90, bureaucracy ≥ 80, economy ≥ 75.
- **Бендер**: «Моя прелесть» — wealth ≥ 270 млн ₽ и treasury ≥ −100 млн ₽.
- **Борат**: «Всеобщая любовь» — popularity ≥ 82 и reputation ≥ 75.
- **Вито**: «Крёстный отец» — oligarchs ≥ 85, bureaucracy ≥ 85, `meters.family` ≥ 75.
- **Мегамозг**: «Технологическое превосходство» — economy ≥ 85 и `meters.tech` ≥ 75.
- **Планктон**: «Захватить мир» — `flags.schemeComplete === true` (шкала `scheme` доходила до 100).
- **Картман**: «Respect My Authority!» — popularity ≥ 92 и media ≥ 80.

Условия личной цели проверяются не раньше 12-го месяца (как у основных персонажей). Достигнутая цель
открывает «Уйти на пике» в меню (концовка `ambition`). Переизбрание (48 месяцев) открывает одного
случайного ещё закрытого секретного персонажа.

## События (`src/js/data/events/secret-a.js` — Ленин, Сталин, Бендер, Борат; `secret-b.js` — Вито, Мегамозг, Планктон, Картман)

По 8 событий на персонажа (64 всего). Формат — как у `personal-a.js`:
`type: 'personal'`, `char: ['<id>']`, `weight` 1.2–1.8, `minMonth` 2–10, `cooldown`/`once`, `art`,
`cond(state)`, `title` ≤ 70, `text` 40–400, 3 варианта (`label` ≤ 60, `hint` ≤ 100, `effects`, `result` ≤ 300,
`delayed` 2–12 мес). Дополнительно у варианта/отложенного эффекта может быть поле `meters`:
`{ revolution: +8 }` / `{ plan: +10 }` / `{ family: +8 }` / `{ tech: +10 }` / `{ scheme: +8 }` (|значение| ≤ 30).
id: `ev_sec_<char>_<slug>`. Ревью: R-073 (часть A, Round 2), R-074 (часть B, APPROVE).

## Музыка (`src/js/data/tracks/themes-secret.js`)

8 оригинальных loop-тем (`theme_lenin`, `theme_stalin`, `theme_bender`, `theme_borat`, `theme_vito`,
`theme_megamind`, `theme_plankton`, `theme_cartman`), 12.8–19.2 с, bpm 88–150, 4 канала, анти-клонирование
(макс. сходство с другими темами 0.21 при пороге 0.85). Ревью R-075: APPROVE.

## Арт (`src/assets/portraits/<id>.png` 48×48 PNG-8 + `src/js/data/art.js`)

8 портретов по узнаваемым эталонным изображениям (см. `docs/art/CREDITS.md`): Ленин и Сталин — исторические
фото PD (Викисклад); Бендер, Борат, Вито Королеоне, Мегамозг, Планктон, Картман — Википедия/Викисклад/Fandom
(fair use / CC BY, пародия), кроп → пикселизация. Ревью R-076 (APPROVE) + замена процедурных SVG на реальные
референсы (T-076 Round 2).

## Баланс

`tools/simulate-secrets.mjs` — 4 стратегии (random, survivor, balanced, «своя стратегия» персонажа) × 1000 партий
на каждого из 8 персонажей. Отчёт: `docs/reports/SECRET_BALANCE.md`, сырые данные `docs/reports/secret-simulation.json`.
