# Proofread ES — часть B (T-087, корректура)

**Файлы:** `src/js/i18n/es/events-core.js`, `events-political.js`, `events-economic.js`, `events-international.js`, `events-absurd.js`, `events-personal-a.js`, `events-personal-b.js`
**Объём:** 7 файлов, 2010 строк, ~91 событие (все прочитаны целиком; сверка с русскими исходниками `src/js/data/events/*.js` и глоссарием `docs/i18n/GLOSSARY-es.md`).
**Найдено правок: 58.**

## ⚠️ Состояние на момент финальной верификации (гонка с интегратором)

Пока шёл ревью, интегратор применил первую партию правок (57 шт.) прямо в `src/` (файлы изменены в 06:42, до моей финальной проверки). Проверено скриптом: все 57 `new`-строк присутствуют в файлах, все 57 `old`-строк исчезли → партия применена полностью и корректно.

Поэтому `docs/reviews/proofread-es-B.json` содержит **только ещё не применённую** правку (иначе проверка «каждый `old` встречается ровно 1 раз» падала бы на 57 уже применённых):

```json
[{ "file": "src/js/i18n/es/events-political.js",
   "old": "una costumbre ritimbanesa",
   "new": "una costumbre ritimbana", ... }]
```

Финальная команда верификации: `fixes 1`, ни одного `BAD`.

**Замечание вне моей зоны:** в `src/js/i18n/es/events-demands-a.js:253` есть та же ошибка «economía **ritimbanesa**» (файл не мой — для интегратора/ревьюера T-086).

## Категории всех 58 правок (57 применено + 1 в JSON)

### Опечатки / орфография (8)
- `propieron` → `propusieron` (political)
- `creadó` → `creó` (absurd) — формы «creadó» не существует
- `Izagaron` → `Izaron` (international) — pretérito de «izar» по RAE: «izaron»
- `quien sabe` → `quién sabe` (personal-b) — вопросительное с ударением
- `las minibuses` → `los minibuses` (personal-b) — «minibús» мужского рода (RAE)
- `ritimbanesa` → `ritimbánica` (economic, «placa de silicio») — прилагательное по глоссарию
- `20%` → `20 %` (personal-a) — единый пробел перед % (как в «40 %», «99,9 %», «51 %»)
- **`ritimbanesa` → `ritimbana` (political:322) — В JSON, не применена**

### Грамматика / согласование / артекли (10)
- `El nuevo Parlamento salió un tercio más pequeño` → `resultó ser un tercio del anterior` (political) — **смысл числа**: RU «оказался на треть прежним» = в 3 раза меньше, а не «на треть меньше»
- `lo seguirá estudiando … todos los periodistas` → `lo seguirán estudiando todos los periodistas` (political) — согласование сказуемого + порядок слов
- `Media país` → `La mitad del país` (political)
- `complementar con charlas` → `complementar sus ingresos con charlas` (political) — нужен объект
- `Mitad de las exportaciones` → `La mitad de las exportaciones` (international)
- `al país le pasó tanto, que` → `el país se sorprendió tanto que` (political) — калька + лишняя запятая перед «que»
- `Sus popularidades bajaron` → `Su popularidad bajó` (personal-a)
- `La calma cuesta cara` → `La calma sale cara` (personal-a) — идиома «salir caro/cara»
- `a llegarse a sí mismos` → `a llegar a sí mismos` (personal-b) — «llegarse» не существует
- `«¡Más fácil salir!»` → `«¡Más fácil es salir!»` (personal-a) — пропущен глагол

### Смысловые ошибки перевода (25)
- `peltres de bronce` → `tazones de bronce` ×3 (political) — RU «тазики» (чаши, «suenan melodiosos»), а не меховые овчины
- `Los lineamientos de los supermercados se vaciaron` → `Los estantes…` (international) — «lineamientos» (принципы) пустеть не могут; RU «полки»
- `información desechable` → `desinformación` (international) — RU «дезинформация»
- `pista de descendencia` → `pista de descenso` (international) — «descendencia» = потомство
- `Ejército caliente` → `Ejército abrigado` (personal-b) — «caliente» = «горячий» (нежелательный оттенок); RU «согрета»
- `calzado fino` → `calzado de suela fina` (personal-b) — «fino» = качественный; RU «в тонкой обуви»
- `abandonó la sala a gatas` → `por sus propios medios` (absurd) — RU «собственным ходом»
- `Parte — a su propia prima` → `Una parte — en forma de prima propia` (economic) — читается «кузине»; RU «себе в премию»
- `El mercado dio la suya` → `dio una señal` (economic) — RU «подал сигнал»
- `su índice subió` → `el presidente sumó` (political) — «su» относилось к учителям; в RU рейтинг президента
- `tramitó a la inversa` / `Papelear a la inversa` → `con fecha retroactiva` ×2 (personal-a) — RU «задним числом»
- `pide que no se haga monta` → `no hacer una montaña de un grano de arena` (personal-a) — RU «из мухи слона»
- `partieron el país en dos campos` → `en dos bandos` (personal-a) — «campos» (поля) ≠ «лагеря»
- `de qué miembro estaba saliendo` → `de dónde estaba saliendo` (personal-a) — «salir de miembro» неграмматично; RU «откуда именно страна выходит»
- `levantar al presidente un monumento` → `levantar un monumento al presidente` (absurd) — порядок слов
- `Las ambulatorias están desbordadas` → `Las policlínicas…` (absurd) — RU «поликлиники»; «ambulatorias» не употребляется как существительное
- `aparece solo a medio cortar` → `a medias` (international) — RU «наполовину»
- `«Gracias a que ustedes están»` → `…están con nosotros»` (international) — фраза оборвана
- `Para ellos, por supuesto, que no.` → `No para ellos, por supuesto.` (core) — RU «Не для себя, разумеется»
- `por viejos tiempos` → `por vieja costumbre` (political) — RU «по старой памяти»
- `pedidos atados de trabajo` → `una montaña de pedidos` (political) — RU «завалены заказами»
- `en cuestión` → `en entredicho` (economic) — RU «поставили под вопрос»
- `inventario de lo contenido` → `del contenido` (personal-b) — RU «с описью вложения»
- `«con gallardía, pero según presupuesto»` → `según el presupuesto` (personal-b) — артикль
- `el triple de energía de la norma` → `el triple de la energía normal` (personal-b) — RU «втрое больше нормы»

### Естественность / повторы / единообразие (8)
- `habéis hecho` → `han hecho` (personal-b) — vosotros несовместимы с нейтральным «ustedes» по всей локализации
- `no lo entendió mejor nadie, pero a todos…` → точка с запятой (personal-b) — повтор «pero… pero»
- `había una canción popular cantada` → `sonaba una canción popular` (personal-b) — плеоназм + порядок слов
- `repite no secretos de Estado sino…` → `ya no repite secretos…, sino…` + `es seguro` → `inofensivo` (absurd) — конструкция + двусмысленность (RU «безопасно»)
- `con un «Sí» ya marcado` → `marcado de antemano` (absurd) — повтор «ya» при «ya están impresas»
- `nuevo conteo` → `nuevo recuento` (political) — единообразие термина в одном предложении
- `justo estaba contando` → `justo entonces, estaba contando` (personal-a) — калька «как раз»
- `Los niños recibieron sus regalos puntual` → `a tiempo` (absurd) — прилагательное вместо наречия; `un colorear` → `un libro para colorear` (personal-a)

## Проверки без правок
- Кириллица: 0 символов во всех 7 файлах (скрипт).
- Плейсхолдеры `{n}`: отсутствуют — ломать нечего.
- Повторные слова («де де» и т.п.): скрипт — 0.
- Числа/пороги сверены с механикой: 146 % / 73 %, 99,9 %, 51 %, 40 %, 20 %, 500.000, «двенадцать процентов» — соответствуют RU (единственное смысловое расхождение — «un tercio», см. выше).
- `tique` (personal-a) — проверено: слово в DRAE (tique², «recibo, vale»), оставлено.
- Имена/термины по глоссарию (Obama/Trump/Putin/Johnson/Musk/Kim, «Yo soy tu padre», THE RITIMBA TIMES, «Bandeja-1» внутренне последователен) — расхождений нет.
- Прямые кавычки " " в строках — не найдены; типографика «»/—/… соблюдена.

## Спорные места (сознательно НЕ правлены)
- **«Bandeja-1»** (personal-b): RU «Бортик-1» — имя собств., последовательно в 3 местах; вопрос переводческого решения, не орфографии.
- **«Suministro informó»** (personal-b): олицетворение RU «Снабжение доложило» — сохранено.
- **«formato de éxito fallido»** (personal-b): шутливый сломаный порядок RU «неудачный формат успеха»; бегущая шутка «формат» у Профессора Каос — оставлено.
- **«el Gobierno, „resort para antenas"»** (international): RU «а вы — „домом отдыха для антенн"» — смена адресата (вы→правительство); звучит цельно, оставлено.
- **«las habitaciones están tranquilas»** (international): калька RU «в номерах тихо»; пограничный стиль.
- **«El debate continúa hasta hoy»** (absurd): RU «до сих пор»; «hasta el día de hoy» точнее, но не ошибкой.
- **«lineales»** (personal-a, 3 раза): валидно (исп. «полки»), но псевдо-испанизм; оставлено ради единообразия файла.
- **«pelmenederías»** (core): авторский неологизм к RU «пельменная» — оставлено.
- **«prémium»** (personal-b): «премиум-класса» — допустимо.
- **«echó dinero en falta»** (personal-a): «echar en falta» допустимо и в разрыве.
- **«pasteles»** (core): RU «пирожки»; в ряде регионов «pasteles» = пирожки, приемлемо.
- **«казна»**: в economic — «caja», в personal-a — «tesoro»; глоссарий фиксирует только статус treasury — «Tesoro», в прозе варианты допустимы; массовая замена рискованна для стиля.
