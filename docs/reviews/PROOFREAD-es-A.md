# Отчёт корректора ES (T-087, часть A)

**Дата:** 2026-12-28. **Роль:** КОРРЕКТОР (не интегратор) — файлы `src/` не изменялись, git не запускался.

## Проверенные файлы (целиком)

| Файл | Строк |
|---|---|
| `src/js/i18n/ui-es.js` | 2 (реэкспорт, правок не потребовал) |
| `src/js/i18n/es/meta.js` | 357 |
| `src/js/i18n/es/texts.js` | 36 |
| `src/js/i18n/es/events-secret-a1.js` | 364 |
| `src/js/i18n/es/events-secret-a2.js` | 371 |
| `src/js/i18n/es/events-secret-b1.js` | 370 |
| **Итого** | **1500** |

Сверка: `src/js/data/characters.js`, `src/js/data/meters.js`, `src/js/data/endings.js`, `src/js/data/events/secret-a.js`, `src/js/data/events/secret-b.js`, `docs/i18n/GLOSSARY-es.md`.

## Результат: 34 правки (`docs/reviews/proofread-es-A.json`)

Все `old`-фрагменты проверены скриптом: каждый встречается в своём файле ровно один раз; JSON валиден.

**Статус на момент сдачи (06:39+):** интегратор уже применил все 34 правки к `src/js/i18n/es/*` параллельно с подготовкой отчёта — проверено: каждый `new`-фрагмент присутствует в файле, ни один `old` более не встречается, все 5 файлов импортируются без ошибок (`node --input-type=module`). Контрольный скрипт уникальности после применения закономерно показывает `BAD 0` для всех записей (старых фрагментов в файлах уже нет) — JSON остаётся официальным протоколом правок.

### По категориям

- **Несуществующие слова / неудачные неологизмы (6):** «brasas en el Oeste» (заголовок), «Lluvar/Llovaron» (×2, вместо *colmar*), «Subibaja» (→ *el sube y baja*), «genialesa» (→ *genialidad*), «rehechaba» (→ *rehacía*).
- **Инверсия/ошибка смысла (3):** texts.js «explicarle los detalles a nadie **es** obligatorio» (в RU «никому не обязательно» — смысл был перевёрнут!); «invitación» вместо «угощение» (bocado); «sin partes ni „que nosotros comemos“» вместо «sin solicitudes ni „¿y nuestro almuerzo?“» + неправильное время («trabajaban» вместо будущего «trabajará»).
- **Грамматика (12):** «a el bautizo» → «al»; «la misma esmero» → «el mismo» (род); «ello» как дополнение → «contarlo»; «se atrevió ni a pronunciar» → «ni se atrevió»; «se arrestó» → «fue arrestado»; «a su incógnito» (лишний предлог); «se la proclamó» → «la proclamaron»; «fue tan lejos» → «llegó tan lejos»; «prohibió llamarle» → «llamarlo» (леизм); «plan genio» → «plan genial»; пропущено «durante» перед «tres semanas»; «El Megamente verdadero» → «El verdadero Megamente».
- **Пунктуация/типографика (2):** «100%, ¿por qué…?» → «100 %: ¿por qué…?» (comma splice + пробел по глоссарию); реплика «—contestó—. Incluida…» → «—contestó—, incluida…».
- **Неестественность для носителя (6):** «se sube a subasta» → «sale a subasta»; «pero parece que hacia…» (нет сказуемого); «barrio de gobierno» → «barrio gubernamental»; «color de prestige» (французизм) → «color prestigioso»; «los portalones» (подъезды ≠ ворота) → «los portales»; «sin sensacional» → «sin un „sensacional“» (прилагательное как существительное); порядок «bailan … ellos mismos».
- **Терминологическая согласованность (2):** «Colono avanzado» (ложный друг, «colono» = колон) → «Adelantado de la colectiva» — согласуется с «Los adelantados» в result того же события; «Se solo» → «Se hizo solo» (фраза мистера Бина, RU «Оно само»).
- **Числа/пороги/эффекты:** все числа в meta.js (traits, passive, ability, goals — 24 персонажа), meters.js-описания и события **сходятся с русскими исходниками** (сверено построчно: +7/+8/+6/+5, 55%/60%/50%/25%, +0.35%/мес, ≥ 92, ≥ 270 млн ₽ и т.д.). Расхождений ES↔RU не найдено.
- **Кириллица:** в ES-файлах отсутствует, кроме ключей texts.js (это RU-исходники — так и задумано). Плейсхолдеры {n} в этих файлах не используются; если бы — не тронуты.

### Спорные места (НЕ правил)

1. **Метр «Patata»: +3 %/мес в описании шкалы vs +2 %/мес в пассиве Batka** (и «añade +20» у способности vs «+18» в её описании). Та же арифметика в русском оригинале (meters.js vs characters.js) — это баг/особенность дизайна RU, не ошибка перевода. Аналогично «Сила семьи»: «тает на 1 %» (meters) vs «−2.0/мес» (пассив).
2. **«horcas y antorchas»** в финале «Революция» (RU «вилы и факелы»): «horca» по RAE включает «вилы для сена», но читается как «виселицы». Оставлено как допустимая тёмная ирония; при желании — «horcas de heno».
3. **Смешение региоформов:** «computadora» (латиноам.), «pilló», «Hacienda» (пирен.), «transferió» (латиноам. претерит). Каждое слово валидно, но тон не выдержан едино; это системный вопрос всего ES-локала, не точечная правка.
4. **Мем Мегамозга «Это было запланировано!»:** в ES передан по-разному — «¡Todo estaba planeado!» (meta), «¡Estaba planificado!» (texts.js), «¡Estaba todo previsto!» (b1). Формально каждая фраза корректна; для единства мема стоит унифицировать (предлагаю «¡Todo estaba planeado!» как в карточке персонажа), но это правка стиля — оставлена интегратору.
5. «Dniepergés» (несклоняемое собственное, RU «Днепрогэс») — единообразно внутри файла, оставлено. «consiguionalmente» → оставлено (слово существует, хотя «consecuentemente» чаще). «los panfletos van por delante de las composiciones» («composiciones» = составы) — каламбур RU «обгоняют составы» сохранён.
6. «Качели в обратную сторону» → «El sube y baja al revés»: «sube y baja» — детские качели-балансир; ближайшая естественная калька, смысл шутки сохранён.
