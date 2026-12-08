# GitHub бөлімдері

Жаңартылған: 2026-12-08.

## Issues

Ашық тізім: https://github.com/nurbibybejsenbek-maker/coffeehouse-project/issues

ЛЗ 1–15 — issue 13–27. User story US-01–US-18 — issue 28–45.

Ашық қалғаны тексеруде: ЛЗ 1–7, 10, 14, 15 және екі өтпеген UAT: [US-02](https://github.com/nurbibybejsenbek-maker/coffeehouse-project/issues/29), [US-12](https://github.com/nurbibybejsenbek-maker/coffeehouse-project/issues/39).

ЛЗ 8, 9, 11, 12, 13 және қалған 16 story жабылған: артефакт репозиторийде.

Ескі 1–12 жабық қалды. Оларды қайталамадым.

## Projects

Projects v2 тақтасын осы токенмен ашу мүмкін болмады. Токенде `repo` және `workflow` бар, `project` жоқ. Classic Projects API 404 қайтарды.

Бағандар issue күйімен жүреді: ашық — Review, жабық — Done. US-02 және US-12 — In Progress, өйткені UAT өтпеген.

## Actions

`next build` `lab11/e2e/playwright.config.ts` файлын типтексеріске кіргізген. `@playwright/test` CI тәуелділігінде жоқ. `tsconfig.json` енді `lab11`, `lab12`, `lab13` және `laborotories` қалталарын типтексерістен шығарады. Лаборатория тесттері өз job-ында қалады.

PM status facts `lab09/data/project.json` іздейді. Ол файл репозиторийде `laborotories/lz09` ішінде. Workflow көшірмесін сол жолдан алады.

## Wiki

Курс wiki беттері `docs/wiki/` және `wiki/` қалтасында. Жария бет: https://nurbibybejsenbek-maker.github.io/coffeehouse-project/wiki/

GitHub Wiki қойындысының бос репозиторийі (`*.wiki.git`) бірінші бетті қолмен ашқанша 404 қайтарады. Токен wiki git-ті инициализациялай алмайды.

## Pull requests

CI түзетуі бөлек PR-да. Сұрақ белгісі бар бет атауы, `prisma/prisma/dev.db` және `lab12/output` бұл PR-ға кірмейді.
