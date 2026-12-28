# PROOFREAD-en-B (T-087) — Корректура английской локализации, часть B

**Role:** proofreader (EN). Файлы `src/` не изменялись; правки только в `docs/reviews/proofread-en-B.json`.

## Объём проверки

| Файл | Строк | Событий |
|---|---|---|
| src/js/i18n/en/events-core.js | 128 | 6 |
| src/js/i18n/en/events-political.js | 355 | 16 |
| src/js/i18n/en/events-economic.js | 312 | 14 |
| src/js/i18n/en/events-international.js | 264 | 12 |
| src/js/i18n/en/events-absurd.js | 287 | 13 |
| src/js/i18n/en/events-personal-a.js | 353 | 16 |
| src/js/i18n/en/events-personal-b.js | 311 | 14 |
| **Итого** | **2010** | **91** |

Сверено с русскими исходниками `src/js/data/events/*.js` (те же группы), `docs/i18n/GLOSSARY-en.md`.

## Автоматические проверки

- **Ключи событий:** RU/EN — 1:1 по всем 7 группам (91/91), потерь и лишних ключей нет.
- **Кириллица:** `rg '\p{Cyrillic}'` по 7 файлам — совпадений нет.
- **Плейсхолдеры:** в RU-исходниках и EN-файлах плейсхолдеров `{n}` и т.п. нет ни там, ни там — ломать нечего.
- **Числа/пороги в тексте:** все числа в прозе сверены с RU и совпадают: 146% и 73% (пересчёт), 3:40–3:44 (ночной эфир), 40% (тарифы; 40% граждан и сна), 1987 (кадры), 99,9%/51% (референдум), 20% (IPO), 12 копеек, 500 000 валенок, 300-членное собрание, 12 vice-presidents / 6 на пенсии, 40 указов / 5 / 1, двенадцать километров очереди / девять, три тонны сыра, сорок тазиков, семь метров памятника и т.д. EFFECTS в EN не выводятся, противоречий механики нет.
- **Синтаксис JS:** все 7 файлов проходят `node --check`.
- **Типографика:** кавычки везде «ёлочки» (“ ”), многоточия «…» (кроме одного пробела — исправлено), двойных пробелов и «склеенных» слов нет, повторов слов нет.

## Найденные правки (6)

Категории:

1. **Грамматика (1):** `The code is being patiently taking notes.` → `The code is patiently taking notes.` (events-economic.js, ev_eco_oligarch_donation).
2. **Смысловая mistranslation (2):**
   - `guardian of the people's house` → `guardian of the people's rule` (events-political.js, ev_pol_self_dissolve): RU «хранителем народовластия» — народовластие ≠ «people's house».
   - `offer "one more, on the house."` → `offer "one more, at a discount."` (events-political.js, ev_pol_italian_strike): RU «ещё одну, со скидкой» — скидка, а не бесплатно.
3. **Единообразие терминов (1):** `Santa` → `Father Frost` (events-political.js, ev_pol_newyear_address): Дед Мороз в events-absurd.js передан как «Father Frost» (3 раза); «Santa» — другой персонаж и неуместен в новогоднем контексте.
4. **Лексика/словоупотребление (1):** `Redress the guard as couriers` → `Re-dress the guard as couriers` (events-personal-a.js, ev_per_putin_guard_cost): «redress» = возмещать/исправлять, а не «переодевать».
5. **Опечатка/типографика (1):** лишний пробел перед «…»: `called the whole thing … concerning` → `called the whole thing… concerning` (events-personal-b.js, ev_per_vader_budget).

## Спорные места (сознательно НЕ правлены)

1. **Апострофы — системное расхождение.** core/political/economic используют экранированную прямую `'` (`\'`, ~34 места), international/absurd/personal-a/b — типографскую `’`. Глоссарий требует `’`. Это механическая массовая замена (и снятие экранирования), которую нельзя выразить уникальными `old`-фрагментами — **просьба к интегратору** сделать её скриптом по трём файлам.
2. **Дед Мороз — глобальное решение.** Вне моей зоны (events-demands-b.js) используется «Grandfather Frost», в absurd — «Father Frost». Я привёл political к «Father Frost» (большинство в моей зоне); интегратору нужно выбрать одну форму по всей EN-локализации.
3. **Ritimba (столица) vs Ritimbania (страна).** В RU 4 раза «Ритимба» (столица), где EN дало «Ritimbania»: заголовок НЛО (absurd), «посла вернули в Ритимбу» (international), «открытку из Ритимбы» (economic), «Великая стена вокруг Ритимбы» (personal-a). EN уже использует «Ritimba» для столицы/брендов (Mayor of Ritimba, Ritimba-1, Sweet Ritimba, Little Ritimba). Формально не ошибка (читается как «на уровне страны»), глоссарий имя столицы не фиксирует — оставлено, на усмотрение интегратора.
4. `emotional damages` (RU «моральный ущерб» = моральный/нравственный вред; юридически «moral damages») — в комическом контексте допустимо, оставлено.
5. `A rose bush` (RU «куст шиповника» = rosehip) — минимальное расхождение, оставлено.
6. `left the room under his own steam` (RU «покинул зал собственным ходом») — идиоматичнее «on his own steam», но «under one's own steam» существует в значении «на собственном ходу»; оставлено как спорное.
7. `rural development programs` (RU «программы развития сельского хозяйства» = agricultural development) — лёгкий дрейф, оставлено.
8. `Letters demanding refunds` (RU «Письма с требованием вернуть подарки») — RU сам двусмыслен; трактовка EN (refunds) разумна, оставлено.

**JSON:** `docs/reviews/proofread-en-B.json` — валиден, все 6 `old`-фрагментов встречаются в своих файлах ровно по одному разу (проверено скриптом: `fixes 6`, BAD-строк нет).
