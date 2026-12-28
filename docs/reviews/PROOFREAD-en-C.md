# Proofread EN — отчёт (T-087, KORREKTOR C)

**Дата:** 2026-12-28
**Проверенные файлы (полностью, построчно):**
- `src/js/i18n/en/events-demands-a.js` — 530 строк (армия / олигархи / спецслужбы / бюрократия)
- `src/js/i18n/en/events-demands-b.js` — 397 строк (народ / медиа / внешние державы)
- `src/js/i18n/en/events-secret-b2.js` — 363 строки (Планктон / Картман)
- `src/js/i18n/en/events-secret-super.js` — 228 строк (Батька)

**Всего:** 1518 строк, 68 событий.

**Сверка:** с русскими исходниками `src/js/data/events/demands-a.js`, `demands-b.js`, `secret-b.js` (события plankton/cartman), `secret-super.js` и глоссарием `docs/i18n/GLOSSARY-en.md`.

## Итог: 11 правок (см. `docs/reviews/proofread-en-C.json`)

### Грамматика / пропущенные слова (4)
1. `events-secret-super.js`: «Queues granted…» → «Queues **were** granted…» (пропущен пассив).
2. `events-secret-super.js`: «The “Potato Day” established…» → «“Potato Day” **was** established…» (пропущен пассив).
3. `events-demands-a.js`: «…— made a day off for all civil servants» → «…— **making it** a day off…» (сломанная придаточная конструкция).
4. `events-secret-b2.js`: «…about this week’s.» → «…about this week’s **enemy**.» (обрыв фразы).

### Числа/факты против текста (1)
5. `events-secret-b2.js`: «three-word speech: “It’s not my fault!”» → «**four**-word speech» (по-английски это 4 слова; «three» верно только для RU).

### Лексика / коллокации (3)
6. `events-demands-a.js`: «defenseless **against** the face of the future» → «defenseless **in** the face of…» (смешение идиом).
7. `events-secret-b2.js`: «the fireworks were **burned**» → «were **set off**».
8. `events-secret-b2.js`: «Volume is **next to** talent» → «Volume is **the sister of** talent» (RU: «Громкость — сестра таланта»; текущий вариант искажает шутку).

### Орфография / типографика (1)
9. `events-demands-b.js`: «communique» → «commun**iqué**».

### Тавтология / естественность (1)
10. `events-demands-b.js`: «and seem, it appears, to have won» → «and seem to have won» (двойное вставное «seem + it appears»).
11. `events-secret-super.js`: «Our people **full** first» → «Our people **fed** first» (RU: «Свои сыты — потом все»).

## Проверки без замечаний
- **Кириллица:** не обнаружена (проверено perl-скриптом по диапазону U+0400–U+04FF).
- **Плейсхолдеры:** `{...}` в тексте событий отсутствуют; ломать нечего.
- **Числа/пороги:** сверены с RU — 20% скидка, 47 страниц, 15%, 40 отделов, 14 инстанций, 29 дней, 3%, 5 млн, 4 000 писем/обедов, 300 000 «соотечественников», 2 млн скачиваний, 2014/2019, «до 2040», 9:03, 1 декабря, три года — всё совпадает.
- **Глоссарий:** Ritimbania/Ritimba-3000/Ritimba-МостСтрой→Ritimba BridgeBuild, «KRABBY PATTY!» (каноническое EN-имени способности Планктона, а не калька «КРАБСБУРГЕР»), «Respect My Authority!» сохранено как в RU-оригинале, I’m Not to Blame-мотив Картмана, Security Services/ Treasury — по глоссарию. «Ukhland» (Ухляндия), «Tmutarakan», «Bog Arena» (Болото-Арена) — внутренне согласованы.
- **Кавычки/типографика:** “лапки” и ’ апострофы, — тире, … везде единообразно; в `events-secret-b2.js` последовательность точек внутри/снаружи кавычек следует британской конвенции (точка снаружи при фрагменте цитаты, внутри при полноценном предложении) — принято как есть.

## Спорные места (НЕ правились)
- `events-demands-b.js`: «the holdings realize half-measures do not comfort them» — «comfort them»≠«утешили», но не грамматически ошибочно; стиль.
- `events-secret-super.js` заголовок «Record Harvest, Yet Again Not Enough Potatoes» — телеграфный новостной стиль; можно было бы «Record Harvest — and Still Not Enough Potatoes», но это вопрос стиля.
- `events-secret-b2.js` (cartman_show): результат и delayed-эффект обоих про «смотреть через забор у соседей» дублируются — эта повторность есть и в RU-оригинале, оставлено как есть.
- `events-demands-b.js`: «queueing» (брит. написание) — единичный случай, остальной корпус смешанный; не критично.
- `events-demands-a.js`: «greatcoats» вместо «портянки» — вынужденная адаптация, ок.
- `events-secret-b2.js`: «birthdays» вместо «юбилеев» (точнее «anniversaries») — допустимая вольность.

**Вердикт:** текст в целом высокого качества, перевод адекватен, механика (эффекты/пороги) не затронута правками. 11 точечных правок переданы интегратору.