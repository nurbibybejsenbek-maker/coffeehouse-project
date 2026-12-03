# GitHub issue тізімі

`gh` осы машинада жоқ, сондықтан issue нөмірі жоқ. `origin` адресінде токен ашық тұрғандықтан push жасалмады. Төмендегі мәтін `gh issue create` үшін дайын. Тақта бағандары: Backlog, To Do, In Progress, Review, Testing, Done.

Жүктеме нұсқауы, авторизациядан кейін:

```bash
gh label create analysis --force
gh label create frontend --force
gh label create backend --force
gh label create database --force
gh label create testing --force
gh label create security --force
gh label create performance --force
gh label create documentation --force
gh label create devops --force
```

| ID | Атауы | Жауапты | Тексеруші | Басымдық | Белгі | Күй |
|----|-------|---------|-----------|----------|-------|-----|
| Task-1 | Еңбек нарығы және TSB кейсі | Әли | Элеонора | Medium | analysis, documentation | Review |
| Task-2 | Жеткізу моделі және ADR-001 | Әли | Нұрбибі | High | analysis, devops | Review |
| Task-3 | Бизнес-кейс және TCO | Әли | Элеонора | High | analysis | Review |
| Task-4 | Story map және NFR | Элеонора | Әли | High | analysis, frontend | Review |
| Task-5 | WBS және RACI | Әли | Элеонора | High | analysis | Review |
| Task-6 | Монте-Карло болжамы | Нұрбибі | Әли | High | analysis | Review |
| Task-7 | RAID және STRIDE | Нұрбибі | Назгүл | High | security | Review |
| Task-8 | SoW, SLA, бюджет | Әли | Нұрбибі | High | documentation | Done |
| Task-9 | Екі спринт ағыны | Әли | Назгүл | Medium | devops | Done |
| Task-10 | CI, DORA, кері қайтару | Нұрбибі | Әли | High | devops | Review |
| Task-11 | Тест, UAT, runbook | Назгүл | Элеонора | High | testing | Done |
| Task-12 | ЖИ функциясы мен құн | Элеонора | Нұрбибі | Medium | analysis | Done |
| Task-13 | PM көмекшісі | Әли | Назгүл | Medium | devops, documentation | Done |
| Task-14 | WSJF және бір беттік есеп | Әли | Назгүл | Medium | analysis | Review |
| Task-15 | Қорғау жинағы | Әли | команда | High | documentation | Review |

Done деп 8, 9, 11, 12, 13 тұр, өйткені артефакт зертхана қалтасында бар және осы портфель оларды қайта жазбады. Review — құжат дайын, адамның қолтаңбасы және remote issue әлі жоқ. Task-10 жасыл Actions жүгіруінсіз Done емес.

Әр issue сипаттамасы: мақсат, Word талабы, Coffee House-та қай файл, DoD. Толық мәтін сәйкес `lzNN-*.md` файлында.
