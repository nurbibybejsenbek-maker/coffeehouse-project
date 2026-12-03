# №9 зертханалық жұмыс — CoffeeHouse: екі спринтті симуляциялау және Agile/Kanban ағынын басқару

> Бұл зертханалық жұмыстағы екі спринттің жұмысы демонстрациялық ортада симуляцияланды.
> Метрикалар тапсырмалардың сақталған қозғалыс тарихы негізінде автоматты есептелді.

Команда: Естемес Назгүл (PM/QA), Жаукарбекова Элеонора (BA/Frontend), Бейсенбек Нұрбиби (SA/Backend).

## Іске қосу

```bash
cd lab09
./run.sh                 # орта + build + verify + http://127.0.0.1:8090/dashboard/
```

Қадамдап:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py     # метрикалар, CSV, графиктер, есеп (PDF/DOCX/HTML/MD), dashboard деректері
.venv/bin/python scripts/verify.py    # соңғы тексеру → output/verification.md
python3 -m http.server 8090 --bind 127.0.0.1
# браузерде: http://127.0.0.1:8090/dashboard/
```

`dashboard/index.html` файлын тікелей ашуға да болады (`file://`), бірақ есеп файлдарына сілтемелер HTTP сервер арқылы сенімдірек жұмыс істейді. JS қозғалтқышын Python-мен салыстыру үшін Node.js қажет.

## Титул бетін толтыру

`data/project.json` → `meta` ішіндегі `[Университет атауы]`, `[Топ]`, `[Оқытушының аты-жөні]` мәндерін ауыстырып, `scripts/build.py` командасын қайта іске қосыңыз.

## Құрылым

| Жол | Мазмұны |
|---|---|
| `data/project.json` | Команда, бағандар, WIP лимиттері, ауысу ережелері, DoR/DoD, спринттер, ретроспектива |
| `data/tasks.json` | 28 тапсырма: User Story, AC, тәуелділіктер, толық қозғалыс тарихы |
| `scripts/metrics.py` | Метрика қозғалтқышы (Throughput, CT, P85, WIP, Work Item Age, CFD, тар орын, салыстыру) |
| `dashboard/js/metrics.js` | Дәл сол қозғалтқыш JavaScript-те (Dashboard браузерде қайта есептейді) |
| `scripts/charts.py`, `export_csv.py`, `report_content.py`, `renderers.py` | Графиктер, CSV, есеп мәтіні, DOCX/PDF/HTML/MD |
| `scripts/build.py` | Барлық нәтижені бір командамен жасау |
| `scripts/verify.py` | Соңғы тексеру: деректер, екі спринттің сәйкестігі, JS = Python, CSV → метрика, есеп = Dashboard |
| `dashboard/` | 10 бөлімді Dashboard (сүйрелетін Kanban тақтасы, метрикалар, CFD, ретро, салыстыру, есеп) |
| `output/` | `metrics.json`, `csv/`, `charts/`, `report/`, `retrospective.md`, `verification.md` |

Метрикалар ешқашан қолмен енгізілмейді: деректерді (`tasks.json`) өзгертсеңіз, `build.py` барлық сан мен графикті, есепті және Dashboard-ты қайта жасайды. Тақтадағы тікелей қозғалыстар браузердің `localStorage`-інде Sprint 2 аяқталғаннан кейінгі уақытпен сақталады, сондықтан спринт метрикаларына әсер етпейді.
