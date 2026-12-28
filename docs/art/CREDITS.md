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
| lenin | en.wikipedia «Vladimir Lenin» — [Lenin in 1920 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Lenin_in_1920_(cropped).jpg) (фото 1920-04) | общественное достояние (PD на Викискладе, автор «Unknown, presumably official») |
| batka | [Lukashenka portrait 2020.jpg](https://commons.wikimedia.org/wiki/File:Lukashenka_portrait_2020.jpg) (официальный портрет, пресс-служба Президента Беларуси; шаблон BY-President) | Викисклад, пародия (супер-секретный персонаж, T-082) |
| boss_baby | dreamworks.fandom.com — Theodore Templeton (The Boss Baby), профиль персонажа | добросовестное использование (fair use), пародия (заменён процедурный SVG, T-082) |
| stalin | en.wikipedia «Joseph Stalin» — [StalinCropped1943.jpg](https://commons.wikimedia.org/wiki/File:StalinCropped1943.jpg) (фото 1943-11-28, FDR Library) | общественное достояние (PD на Викискладе) |
| bender | en.wikipedia «Bender (Futurama)» — Bender_Rodriguez.png (эталонный рендер персонажа) | добросовестное использование (fair use), пародия |
| borat | [Borat in Cologne](https://commons.wikimedia.org/wiki/File:Borat_in_Cologne.jpg) (фото 2006-10-11, Michael Bulcik / SKS Soft GmbH Düsseldorf) | CC BY 2.5 (Викисклад), пародия |
| vito | [Marlon Brando as Vito Corleone (high quality).png](https://commons.wikimedia.org/wiki/File:Marlon_Brando_as_Vito_Corleone_(high_quality).png) (промо NBC Television, ок. 1972) | общественное достояние (PD на Викискладе) |
| megamind | megamind.fandom.com — Megamind (Character), MegamindPromo04 | добросовестное использование (fair use), пародия |
| plankton | spongebob.fandom.com — Sheldon J. Plankton, EvilPlankton24.png | добросовестное использование (fair use), пародия |
| cartman | southpark.fandom.com — Eric Cartman, Eric-cartman.png | добросовестное использование (fair use), пародия |

## Процедурные портреты (собственные SVG → пикселизация)

`general_divan`, `king_pelmeni`, `professor_chaos` — оригинальные процедурные SVG (`docs/art/procedural/*.svg`),
созданы для проекта; не копии чужих изображений, а самостоятельные пиксель-арт карикатуры.
Босс-молокосос (`boss_baby`) переведён на узнаваемый эталон (таблица выше) — процедурный SVG не походил на персонажа.

Секретные `lenin`, `stalin`, `bender`, `borat`, `vito`, `megamind`, `plankton`, `cartman` переведены на
узнаваемые эталонные изображения (таблица выше) — процедурные SVG-версии не походили на прототипов и удалены.

## Иконки событий и флаг

14 пиксель-иконок (`tools/gen-icons.mjs`) и банановый флаг Республики Ритимбания
(`tools/gen-flag.mjs`) — собственная процедурная графика.

## Мудборд

Картинки из чата ChatGPT (поисковая выдача) в игру не входят и использовались только как ориентир.
