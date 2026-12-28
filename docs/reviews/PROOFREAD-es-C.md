# Proofread ES — T-087 (корректор, испанский)

Файлы: `events-demands-a.js`, `events-demands-b.js`, `events-secret-b2.js`, `events-secret-super.js`.
Сверка: русские исходники (`src/js/data/events/demands-a.js`, `demands-b.js`, `secret-b.js` [секции plankton/cartman], `secret-super.js` [batka]), глоссарий `docs/i18n/GLOSSARY-es.md`, RAE (dle.rae.es).

**Важно:** во время проверки файлы были изменены параллельной сессией (части правок: `Usted declaró`→`Declaraste`, `extensions`→`extensiones`, `el bolsa`→`la bolsa`, `hinchajes`→`hinchas`, `las que`→`los que`, `Mitad`→`La mitad`, пунктуация с тире в цитате и др.). Итоговый отчёт и JSON — по **текущему** состоянию файлов; каждый `old` перепроверен скриптом (встречается ровно 1 раз).

## Объём
- demands-a: 534 строки; demands-b: 399; secret-b2: 363; secret-super: 228. **Итого ≈ 1524 строки.**
- Числа/пороги/эффекты сверены с RU: 15 %, 47 стр., 300.000, 4000, 144 kbit/s, 40 мин, 2040, 9:03, 1 декабря, 14 инстанций, 29/30 дней, 5 млн, 3 %, 300 жителей, 10 % — **расхождений нет**.
- Кириллица: 0. Плейсхолдеры `{n}` в этих файлах не используются.

## Правки (7) — JSON: `docs/reviews/proofread-es-C.json`

### Орфография / акценты (1)
- secret-b2: `presidium` → `presídium` — RAE: эсдрухала, ударение обязательно.

### Грамматика / согласование (4)
- demands-b: `El pan abarató` → `El pan se abarató` — «abaratar» переходный; для значения «подешевел» нужно возвратное «abaratarse» (RAE: *se abarataron los pisos*).
- demands-b: `El gas abarató` → `El gas se abarató` — то же.
- secret-b2: `media país` → `medio país` — «país» мужского рода.
- secret-b2: `el pastel se comió` → `se comió el pastel` — в текущем порядке «пирог съел [себя]»; нужно безличное «se» (RU «торт съели»).

### Обрыв текста (1)
- demands-a: `Hacienda en pen` → `Hacienda empeñada` — «en pen» не существует; RU «казна в залоге».

### Терминология / единообразие (1)
- demands-a: `ritimbanés` → `ritimbano` — в проекте устоялась форма «ritimbana» (4×: demands-a:253, personal-a:202, personal-a:231, political:322); мужской род от неё — «ritimbano» (образец: Ritimbania → ritimbano, как Jordania → jordano). «Ritimbanés» — единственный случай в проекте.

## Спорные места (НЕ правил)
- `vice primer ministro` (demands-a:30, 33) — по правилам RAE приставка пишется слитно («viceprimer ministro»), но раздельный вариант крайне распространён; не стал править как пограничный орфографический вариант.
- `reportaje especial desde helicóptero` (secret-super:85) — пропущен артикль («desde un helicóptero»), но «desde helicóptero» допустимо в журналистском регистре.
- `los vecinos dan tiempo a reflexionar` (demands-b:221) — «dan tiempo» звучит странно (лучше «tienen tiempo para reflexionar»; RU «успевают обдумать»), но фраза понятна.
- `y los dio de comer a todos` (secret-super:167) — избыточное «los … a todos» + разговорное «dio de comer»; понятно, но негладко.
- `los ministros mudan sus reuniones` (secret-b2:190), `los debates … se mudaron a los chats` (demands-b:210) — «mudar» в переносном смысле (встречи/дискуссии); нестандартно, но метафора прозрачна.
- `computadora` (secret-b2:5) vs `ordenador` (events-economic) — региональное разночтение; в `meta.js` для Karen тоже «computadora», т.е. для этого персонажа стиль согласован.

## Проверено и чисто
- Типографика: «», …, —, ¡ ¿, «».»: — соответствуют глоссарию и стилю проекта.
- Имена/термины по глоссарию: Ritimbania, Batka, Plankton, Cartman, «¡KRABBY PATTY!», Tesoro — OK.
- Числа, пороги, эффекты — не противоречат механике и RU-исходникам.