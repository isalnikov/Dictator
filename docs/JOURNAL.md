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
