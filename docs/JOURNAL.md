# JOURNAL — журнал стигмергии DICTATOR: New Year Edition

Append-only. Каждый участник (integrator, author, reviewer) дописывает запись в конец файла.
Формат записи:

```
## <ISO-время> · T-xxx · author:<модель|integrator> · status:<IN_PROGRESS|REVIEW|CHANGES|APPROVE|DONE|BLOCKED>
- files: ...
- did: ...
- tests: ...
- artifacts: ...
- handoff: ...
- next: ...
```

---

## 2026-12-27T20:05Z · T-001 · author:integrator · status:DONE
- files: .gitignore, package.json, README.md, docs/spec/*.md, docs/reference/chat_conversation.txt, docs/reference/original_build_0_1_0.html
- did: git init (ветка main), структура каталогов, спеки извлечены из переписки ChatGPT (SPEC, UX_SPEC, CHARACTER_SELECT, MUSIC, ACCEPTANCE), в reference положены полная переписка и сломанная сборка 0.1.0.
- tests: —
- artifacts: docs/spec/
- handoff: MVP — русская версия, один файл dist/dictator_new_year_edition.html, сборка из src через esbuild. Языки кроме ru — после MVP. Картинки из чата — мудборд, в ассеты не идут.
- next: T-003 тест-стенд/сборка, T-004 дизайн-токены, T-005 шаблоны стигмергии, затем T-011..T-015.

## 2026-12-27T20:04Z · T-036 · author:deepseek · status:REVIEW
- files: src/js/data/events/personal-a.js, docs/JOURNAL.md
- did: Заменил заглушку personal-a.js на 16 персональных событий (type:'personal', char:[...]) — по 2 на Обаму, Трампа, Путина, Босса-молокососа, Бориса, Маска, Кима и Гомера. Использованы черты, слабости, цели и фразы персонажей (надежда/третий срок, стена и тарифы, бесконечное совещание и дорогая охрана, IPO страны и министр из песочницы, вечеринка и «Get Brexit Done!», колония на Марсе и нейросеть-указописец, парад vs урожай и санкционный сыр, пончиковая программа и подработка президента). Тему Нобелевской премии у Трампа не дублировал — она уже есть в core.js (ev_per_trump_nobel_call).
- tests: node tools/validate-events.mjs src/js/data/events/personal-a.js → files: 1, events: 16, byType: {"personal":16}, OK (0 ошибок). Доп. самопроверка длин/эффектов: 48 вариантов, 14 с delayed (29% вариантов; валидатор считает события с delayed — 13 из 16), art — 7 событий (44%), cond — 10 событий (63%); у каждого варианта есть плюсы и минусы, суммы дельт в пределах ±28 очков (treasury/10).
- artifacts: —
- handoff: Ревьюеру: id по схеме ev_per_<персонаж>_<смысл>; 2 решения с once:true (ev_per_obama_third_term, ev_per_boris_garden_party); отложенные эффекты in 3–5 мес., у ev_per_musk_mars_colony delayed положительный (in 5), у остальных — риск/расплата. cond привязаны к показателям персонажа и достижимы на старте (например, kim_sanction_cheese: reputation ≤ 45; homer_donut_pyramid: treasury < 480; obama_third_term: minMonth 8 + popularity ≥ 60). В personal-a.js нет demand-событий и импортов. Открытых вопросов нет.
- next: T-037 (personal-b.js) и файлы political/economic/international/absurd/demands можно ревьюить параллельно; интегратору — собрать index.js и прогнать validate-events --all.

## 2026-12-27T20:04Z · T-034 · author:deepseek · status:REVIEW
- files: src/js/data/events/demands-a.js, docs/JOURNAL.md
- did: заполнил demands-a.js — 24 требования фракций (по 6: army, oligarchs, services, bureaucracy), 72 варианта «принять / отказать / торговаться» с компромиссами; 8 событий (24 варианта) с delayed, 11 событий с art, 13 с cond; id по схеме dm_<фракция>_<смысл>.
- tests: node tools/validate-events.mjs src/js/data/events/demands-a.js → OK (events: 24, options: 72, delayed: 8 (33%), cond: 13 (54%), art: 11 (46%)) + доп. проверка длин по строгим лимитам DATA_SCHEMA: title ≤ 47, text 175–259, label ≤ 37, hint ≤ 40, result ≤ 184 — 0 нарушений.
- artifacts: —
- handoff: ревьюеру: проверить отсутствие доминирующих вариантов и качество сатиры; delayed стоит у всех 3 вариантов 8 событий (по 2 на фракцию: ракета, дроны, мост, проверки, прослушка, «Ритимнет», индексация, согласования), поэтому и по событиям, и по вариантам доля delayed = 33%. Для --all: id не пересекаются с core.js (префиксы dm_army_, dm_olig_, dm_serv_, dm_bur_).
- next: ждёт ревью qwen4; index.js и сборку правит интегратор; независимо идёт T-035 (demands-b.js).

## 2026-12-27T20:05Z · T-037 · author:qwen4 · status:REVIEW
- files: src/js/data/events/personal-b.js, docs/JOURNAL.md
- did: Написано 14 персональных событий (по 2 на mr_bean, shrek, vader, napoleon, general_divan, king_pelmeni, professor_chaos) с отсылками к чертам, целям и фразам персонажей из characters.js/SPEC §6. Темы: пресс-конференция Бина, случайный спутник, болотная земля, сказочные беженцы, счёт Империи, совещание в маске, перепись Европы, валенки, диванные приказы, виртуальный парад, пельменная программа, пельменное саммит, реактор в подвале, нейросеть-министр.
- tests: node tools/validate-events.mjs src/js/data/events/personal-b.js → OK (0 ошибок); дополнительно скриптом проверены строгие лимиты DATA_SCHEMA (title ≤ 60, text 80–280, label ≤ 50, result 40–220, hint ≤ 80) — OK; сумма дельт каждого варианта ≤ ±45 (treasury /10) — OK; дублей id нет (в т.ч. grep по всем files events).
- artifacts: —
- handoff: Метрики: 42 варианта, delayed 13/42 (31%), cond 7/14 (50%), art 7/14 (50%). Все варианты имеют компромиссы (плюсы+минусы). ev_per_bean_satellite — once: true. У ev_per_divan_remote и ev_per_divan_parade в текстах есть слово «странно» (проверено после правки). personal-a.js — пока заглушка: если T-036 не готов, при --all прогонять после его заполнения.
- next: Ревью (local-deepseek); после готовности personal-a/demands-* — прогон validate-events.mjs --all интегратором.

## 2026-12-27T20:05Z · T-035 · author:qwen4 · status:REVIEW
- files: src/js/data/events/demands-b.js
- did: Написал 18 требований фракций (people ×6, media ×6, foreign ×6): пенсии/хлеб/зарплаты/мандарины/тарифы/больница; сюжет/пресс-секретари/госреклама/блокировка/ведущий/иноагенты; газ/база/саммит/кредит/посольства/санкции. Все варианты — компромиссы (принять/отказать/торговаться), без строго лучшего.
- tests: node tools/validate-events.mjs src/js/data/events/demands-b.js → OK, 0 ошибок. 18 событий, 54 варианта; delayed у 15 вариантов (28%), art у 8 (44%), cond у 9 (50%), дублей id нет.
- artifacts: —
- handoff: cond используют s.stats.inflation/treasury/reputation/usa/media — сверить с формой state при интеграции (предполагал s.stats). dm_people_newyear — once:true, minMonth:3 (привязка к НГ-сезону). Темы не пересекаются с core.js (там был МВФ-кредит — здесь «дружеский» кредит от державы, другой угол).
- next: можно брать T-036 (если есть) или ждать ревью; при интеграции прогнать validate --all для проверки уникальности id со всеми файлами.
