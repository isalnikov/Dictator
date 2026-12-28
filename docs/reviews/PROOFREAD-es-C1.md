# Proofread ES — C1 (T-087)

Файлы: `src/js/i18n/es/events-demands-a.js`, `src/js/i18n/es/events-demands-b.js`.
Сверка: `src/js/data/events/demands-a.js`, `demands-b.js`, `docs/i18n/GLOSSARY-es.md`.
Результат: **29 правок** (14 в A, 15 в B) — `docs/reviews/proofread-es-C1.json`.

## Проверено
- Кириллица: нет. Плейсхолдеры {n}: нет (в этих группах их и не было).
- Числа/пороги/эффекты: 20 %, 15 %, 3 %, 144 kbit/s, 300.000, 2040, 4000, 14 инстанций и т.д. — совпадают с русскими исходниками; противоречий механике нет.
- Глоссарий: Ukhlandia/Ухляндия, Tesoro, «», …, —, ¡ ¿ — в норме.

## Категории найденного
1. **Грамматика/согласование**: `el bolsa` → `la bolsa`; `El presidente, privada` → `privado`; `concesiones «amigos»` → `«amistosas»`; `no les consuelan` → `no los consuelan`; пропущенные артикли (`Mitad de las reformas`, `Mitad del país`); сломанный порядок слов `la estación «Aprobado» han decidido no excavarla`.
2. **Опечатки/иностранные вкрапления**: `extensions` → `extensiones`; `hinchajes` → `hinchas`; `de nadie sabe dónde` (калька) → `de un lugar que nadie conoce`.
3. **Лексика/переводческие ляпы**: `Usted` при регистре «tú»; `provincias retiradas` → `apartadas`; `пекарни = entidades presupuestarias` (не «en presupuesto»); `«партнёрство»` передано как `asociación` → `colaboración` (3 места); `la estelar` → `la franja estelar`; `televisión insignia` → `insigne`; `cargar vendas` → `llevar vendas`.
4. **Пунктуация**: запятая перед тире вставной конструкции; запятые после `?`/`!` внутри кавычек перед словами автора (2 места); двойные двоеточия → тире (2 места, как в оригинале).

Каждый `old` проверен скриптом: встречается в своём файле ровно один раз.
