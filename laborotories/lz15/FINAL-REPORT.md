# Coffee House — Assignment Completion Report

Күні: 2026-12-03. Жоба: Coffee House веб-сервисі.

## 1. Team

- Мұхамеджан Әли — Project Manager
- Естемес Назгүл — QA Engineer
- Жаукарбекова Элеонора — Business Analyst және Frontend
- Бейсенбек Нұрбибі — System Analyst және Backend

## 2. Completed Tasks

Он бес Word файлының әрқайсысына артефакт бар. Тізім: `docs/assignments/00-inventory.md`.

Жаңадан жазылғаны: LZ1–LZ7, LZ14, LZ15 және 8–13 индекстері.  
Бұрын репозиторийде болғаны: LZ8 (`docs/week-08-sow-sla-budget-tco.md`), LZ9 (`lab09`), LZ10 (`lab10`, `.github/workflows`), LZ11 (`lab11`), LZ12 (`lab12`), LZ13 (`lab13`).

Есептелетін сандар `docs/assignments/scripts/compute_lz.py` скриптінен. Тест: `docs/assignments/tests/test_compute.py`.

## 3. Responsibility Matrix

| Адам | Не істеді |
|------|-----------|
| Әли | LZ1, LZ2, LZ3, LZ5, LZ8 индексі, LZ14, LZ15, issue тізімі, шешім журналы |
| Назгүл | LZ11 пакетінің иесі, LZ6 хаттамасын тексеру рөлі, LZ7 және LZ14 тексеруші |
| Элеонора | LZ4 story map және NFR, LZ12 индексі, LZ1 және LZ3 тексеруші |
| Нұрбибі | LZ6 және LZ7, LZ14 есебінің коды, LZ2 және LZ10 және LZ12 тексеруші |

Бір артефакте бір A. Кесте: `lz05-wbs-raci.md`.

## 4. Technical Implementation

Next.js 14, TypeScript, Prisma, NextAuth, next-intl (kk/ru/en). Жергілікті және CI схемасы SQLite. Құжаттағы мақсат PostgreSQL. Төлем sandbox. Басты бет кеңесшісі ереже бойынша, сыртқы модель жоқ. Портфель есебі Python 3 және numpy, қолданба тәуелділігіне қосылмаған.

## 5. Testing

`python3 -m unittest docs.assignments.tests.test_compute` төрт тексеру: 10 вакансия, ROI сезімталдықта теріс, seed 42 және P85 2026-12-28, WSJF 10 жол. Қолданба регрессиясы `lab11` жоспарында, осы есепте қайта орындалған деп жазылмайды.

Нәтиже скрипттен: 3 жылдық өз TCO 2 133 000 ₸, базалық ROI 1,02, сезімталдық ROI −0,2231. Болжам P50 9 апта (2026-12-14), P85 11 апта (2026-12-28).

## 6. GitHub

Портфель `main` бұтағына жергілікті commitпен кіреді. Push жасалмады: `origin` адресінің ішінде GitHub токені ашық тұр, оны жою және токенді қайтарып алу керек. `gh` орнатылмаған, issue нөмірі жоқ. Мәтін: `docs/assignments/github-issues.md`. Actions жасыл жүгіру URL-і жоқ.

## 7. Documentation

`docs/assignments/` толық инвентарь, `docs/adr/0001-delivery-model.md`, `docs/decision-log.md`, `docs/reports/FINAL-REPORT.md`. Скриншот жасалмады: қолдан жасалған сурет дәлел болмайды. Дәлел — JSON шығысы және тест.

## 8. Remaining Issues

- ЛЗ 4 сұхбаты рөлдік, сыртқы қолтаңба жоқ.
- `schema.prisma` sqlite, 8-апта құжаты PostgreSQL дейді.
- CI HIGH олқылықта құрылысты тоқтатпайды. Эталонның `trivy --exit-code 1` тәртібі қайталанбады.
- `lab09` симуляциясында PM Назгүл, курс командасында PM Әли. Тарих өзгертілмеді.
- GitHub issue және Actions жүгіру сілтемесі жоқ. `origin` ішінде ашық токен тұр, push тоқтатылды.
- Вакансиялардың 9/10 бір арнадан.

## 9. Final Status

| ID | Күй |
|----|-----|
| LZ1 | IN REVIEW |
| LZ2 | IN REVIEW |
| LZ3 | IN REVIEW |
| LZ4 | IN REVIEW |
| LZ5 | IN REVIEW |
| LZ6 | IN REVIEW |
| LZ7 | IN REVIEW |
| LZ8 | DONE |
| LZ9 | DONE |
| LZ10 | IN REVIEW |
| LZ11 | DONE |
| LZ12 | DONE |
| LZ13 | DONE |
| LZ14 | IN REVIEW |
| LZ15 | IN REVIEW |

IN REVIEW себебі: құжат пен код бар, тексеруші адам қол қоймаған немесе сыртқы дәлел (issue, жасыл Actions) жоқ. DONE — артефакт зертхана қалтасында толық және осы портфель оны бұзбаған.
