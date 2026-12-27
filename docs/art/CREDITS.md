# Источники изображений (docs/art)

Игра — некоммерческая новогодняя сатирическая пародия. Все портреты проходят единую
пикселизацию (кроп → 48×48 → палитра 20 цветов → PNG-8), исходники лежат в `docs/art/raw/`
только для воспроизводимости сборки (`node tools/art-build.mjs`).

## Портреты по фотографиям (Викисклад / Википедия, лид-изображения статей)

| id | Статья / файл | Лицензия / статус |
|---|---|---|
| obama | en.wikipedia «Barack Obama» — President_Barack_Obama.jpg | общественное достояние (работа правительства США) |
| trump | en.wikipedia «Donald Trump» — Official Presidential Portrait | общественное достояние (работа правительства США) |
| putin | en.wikipedia «Vladimir Putin» — фото 2026-02-23 (kremlin.ru) | CC BY |
| boris | en.wikipedia «Boris Johnson» — official portrait (cropped) | CC BY |
| musk | en.wikipedia «Elon Musk» — фото 2025 (3x4 cropped) | CC BY |
| kim | en.wikipedia «Kim Jong Un» — фото 2023-09-13 (crop из встречи с Путиным) | CC BY |
| napoleon | en.wikipedia «Napoleon» — Jacques-Louis David, «The Emperor Napoleon in His Study…» | общественное достояние |
| mr_bean | en.wikipedia «Rowan Atkinson» — фото 2011 | CC BY-SA |
| homer | en.wikipedia «Homer Simpson» — Homer_Simpson_2006.png (эталонный рендер персонажа) | добросовестное использование (fair use), пародия |
| shrek | en.wikipedia «Shrek (character)» — Shrek_(character).png (эталонный рендер персонажа) | добросовестное использование (fair use), пародия |
| vader | en.wikipedia «Darth Vader» — Vader_ROTJ.jpeg (кадр из фильма) | добросовестное использование (fair use), пародия |

## Процедурные портреты (собственные SVG → пикселизация)

`boss_baby`, `general_divan`, `king_pelmeni`, `professor_chaos` — нарисованы командой
(`docs/art/procedural/*.svg`), оригинальные карикатуры.

## Иконки событий и флаг

14 пиксель-иконок (`tools/gen-icons.mjs`) и банановый флаг Республики Ритимбания
(`tools/gen-flag.mjs`) — собственная процедурная графика.

## Мудборд

Картинки из чата ChatGPT (поисковая выдача) в игру не входят и использовались только как ориентир.
