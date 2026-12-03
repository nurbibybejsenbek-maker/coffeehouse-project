# TASK INVENTORY

Дереккөз: `~/Downloads/drive-download-20261203T122911Z-1-001`, 15 docx, 2026-12-03. Әр файл бір зертхана. Эталон «Заявка» жүйесіне жазылған, орындалуы Coffee House үстінде.

| ID | Word файл | Тапсырма | Түрі | Жауапты | Тексеруші | Тәуелділік | Күй |
|----|-----------|----------|------|---------|-----------|------------|-----|
| LZ1 | ЛЗ 1 эталон | Нарық, сәтсіз кейс, жоба карточкасы | analysis | Әли | Элеонора | — | IN REVIEW |
| LZ2 | ЛЗ 2 эталон | 3 кейс, ADR, жұмыс кеңістігі | analysis | Әли | Нұрбибі | LZ1 | IN REVIEW |
| LZ3 | ЛЗ 3 эталон | Бизнес-кейс, TCO, устав | analysis | Әли | Элеонора | LZ1 | IN REVIEW |
| LZ4 | ЛЗ 4 эталон | Story map, 18 story, 12 NFR | analysis | Элеонора | Әли | LZ2, LZ3 | IN REVIEW |
| LZ5 | ЛЗ 5 эталон | WBS, релиз, RACI | analysis | Әли | Элеонора | LZ4 | IN REVIEW |
| LZ6 | ЛЗ 6 эталон | Монте-Карло, poker хаттамасы | analysis | Нұрбибі | Әли | LZ5 | IN REVIEW |
| LZ7 | ЛЗ 7 эталон | RAID, STRIDE, комплаенс | security | Нұрбибі | Назгүл | LZ4 | IN REVIEW |
| LZ8 | ЛЗ 8 эталон | SoW, SLA, бюджет | documentation | Әли | Нұрбибі | LZ3 | DONE |
| LZ9 | ЛЗ 9 эталон | Екі спринт, ағын | devops | Әли | Назгүл | LZ4 | DONE |
| LZ10 | ЛЗ 10 эталон | CI, DORA, rollback | devops | Нұрбибі | Әли | LZ9 | IN REVIEW |
| LZ11 | ЛЗ 11 эталон | Тест, UAT, postmortem, runbook | testing | Назгүл | Элеонора | LZ10 | DONE |
| LZ12 | ЛЗ 12 эталон | ЖИ карточкасы, баға, құн | analysis | Элеонора | Нұрбибі | LZ4 | DONE |
| LZ13 | ЛЗ 13 эталон | PM көмекшісі | devops | Әли | Назгүл | LZ9 | DONE |
| LZ14 | ЛЗ 14 эталон | WSJF, бір бет, өзгеріс | analysis | Әли | Назгүл | LZ8, LZ9 | IN REVIEW |
| LZ15 | ЛЗ 15 эталон | Қорғау, сабақ, түйіндеме | documentation | Әли | команда | барлығы | IN REVIEW |

Орындау реті: талап (1–4) → жоспар (5–6) → тәуекел (7) → бар пакеттер (8–13) → портфель (14–15).

Файлдар:

- LZ1 `lz01-labor-market.md`, дерек `data/vacancies.json`
- LZ2 `lz02-delivery-model.md`, `docs/adr/0001-delivery-model.md`
- LZ3 `lz03-business-case.md`, `output/lz03-finance.json`
- LZ4 `lz04-requirements.md`
- LZ5 `lz05-wbs-raci.md`
- LZ6 `lz06-forecast.md`, `output/lz06-forecast.json`
- LZ7 `lz07-risk-security.md`
- LZ8–13 индекс беттері, негізгі артефакт `docs/week-08-sow-sla-budget-tco.md` және `lab09`–`lab13`
- LZ14 `lz14-portfolio-status.md`, `output/lz14-wsjf.json`
- LZ15 `lz15-defense.md`
- Issue мәтіні `github-issues.md`
- Шешімдер `docs/decision-log.md`
- Қорытынды `docs/reports/FINAL-REPORT.md`
