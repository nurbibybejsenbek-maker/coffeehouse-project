"""№9 зертханалық жұмыс есебінің мазмұнын блоктар түрінде құрастыру.

Әр сан metrics.json-нан (яғни тапсырма тарихынан) алынады. Блоктар кейін
DOCX, PDF, HTML және Markdown форматтарына бірдей түрде шығарылады.

Блок түрлері:
  {"type": "title_page", ...}
  {"type": "h1"|"h2"|"h3", "text": str}
  {"type": "p", "text": str}            # **қалың** белгілеу қолдау табады
  {"type": "qa", "items": [(сұрақ, жауап), ...]}
  {"type": "bullets"|"numbered", "items": [str, ...]}
  {"type": "table", "headers": [...], "rows": [[...]], "caption": str, "widths": [..]}
  {"type": "image", "path": "charts/x.png", "caption": str}
  {"type": "note", "text": str}
  {"type": "pagebreak"}
"""
from __future__ import annotations

from datetime import datetime

from metrics import r2

COL_NAMES = {}
MEMBERS = {}


def fmt(x, nd=2):
    if x is None:
        return "—"
    if isinstance(x, int):
        return str(x)
    return f"{r2(x):.{nd}f}".replace(".", ",") if nd == 2 else f"{round(x, nd):.{nd}f}".replace(".", ",")


def fmt_pct(x, nd=1, sign=False):
    if x is None:
        return "—"
    s = f"{x:+.{nd}f}" if sign else f"{x:.{nd}f}"
    return s.replace(".", ",") + "%"


def fmt_signed(x):
    if x is None:
        return "—"
    if float(x).is_integer():
        return f"{int(x):+d}"
    return ("+" if x > 0 else "−") + fmt(abs(x))


def num(x):
    """Бүтін болса бүтін, әйтпесе екі таңбамен."""
    if x is None:
        return "—"
    if isinstance(x, int) or float(x).is_integer():
        return str(int(x))
    return fmt(x)


def dt(value):
    if not value:
        return "—"
    d = datetime.fromisoformat(value)
    return d.strftime("%d.%m %H:%M")


def date_only(value):
    return datetime.fromisoformat(value).strftime("%d.%m.%Y")


def name(mid):
    return MEMBERS[mid]["name"]


def short(mid):
    return MEMBERS[mid]["short"]


def col(cid):
    return COL_NAMES.get(cid, cid or "—")


def ids(lst):
    return ", ".join(lst) if lst else "—"


TREND = {"better": "жақсарды", "worse": "нашарлады", "same": "өзгеріссіз"}


def build_report(project, tasks, metrics):
    COL_NAMES.clear()
    COL_NAMES.update({c["id"]: c["name"] for c in project["columns"]})
    MEMBERS.clear()
    MEMBERS.update({m["id"]: m for m in project["team"]})
    by_id = {t["id"]: t for t in tasks}
    meta = project["meta"]
    S = metrics["sprints"]
    s1, s2 = S["1"], S["2"]
    sp1, sp2 = project["sprints"]
    retro = project["retrospectives"][0]
    action = retro["actions"][0]
    ev = metrics["action_evaluation"]
    cmp_rows = {c["key"]: c for c in metrics["comparison"]}
    cols = {c["id"]: c for c in project["columns"]}
    team = project["team"]
    B = []

    def h1(t): B.append({"type": "h1", "text": t})
    def h2(t): B.append({"type": "h2", "text": t})
    def h3(t): B.append({"type": "h3", "text": t})
    def p(t): B.append({"type": "p", "text": t})
    def bullets(items): B.append({"type": "bullets", "items": items})
    def numbered(items): B.append({"type": "numbered", "items": items})
    def note(t): B.append({"type": "note", "text": t})
    def img(path, caption): B.append({"type": "image", "path": path, "caption": caption})
    def table(headers, rows, caption=None, widths=None):
        B.append({"type": "table", "headers": headers, "rows": rows, "caption": caption, "widths": widths})
    def qa(done, how, result, observed, concl):
        B.append({"type": "qa", "items": [("Не істелді?", done), ("Қалай орындалды?", how), ("Қандай нәтиже алынды?", result),
                                          ("Нені байқадық?", observed), ("Қандай қорытынды жасадық?", concl)]})

    bn1 = s1["bottleneck"]
    bn_stage = bn1["stage"] if bn1 else None
    bn_name = col(bn_stage) if bn_stage else "—"
    t1, t2 = s1["testing"], s2["testing"]
    ct1, ct2, ct2n = s1["cycle_time"], s2["cycle_time"], s2["cycle_time_new"]

    # ------------------------------------------------------------------ 1
    B.append({"type": "title_page", "ministry": meta["ministry"], "university": meta["university"], "faculty": meta["faculty"],
              "kind": f"№{meta['lab_number']} ЗЕРТХАНАЛЫҚ ЖҰМЫС", "discipline": meta["discipline"], "topic": meta["topic"],
              "project": f"Жоба: {project['project']['name']} — кофеханаға арналған веб-сайт",
              "authors": [f"{m['name']} — {m['role']}" for m in team], "group": meta["group"], "teacher": meta["teacher"],
              "city_year": meta["city_year"]})

    # ------------------------------------------------------------------ 2
    h1("1. Зертханалық жұмыстың тақырыбы")
    p(f"**{meta['topic']}.** Жұмыс «{meta['discipline']}» пәні бойынша {project['project']['name']} командалық жобасының "
      f"материалында орындалды.")
    qa("Тақырып бойынша екі апталық спринт жоспарланып, симуляцияланды, Kanban ағыны басқарылды.",
       "Scrum (спринт, мақсат, Review, Retrospective) мен Kanban (баған, WIP лимиті, pull-жүйе, ағын метрикалары) біріктірілген гибрид қолданылды.",
       f"Екі спринт ({date_only(sp1['start'])}–{date_only(sp1['end'])} және {date_only(sp2['start'])}–{date_only(sp2['end'])}) "
       f"бойынша {len(set(sp1['scope']) | set(sp2['scope']))} тапсырманың толық қозғалыс тарихы, метрикалар, графиктер және ретроспектива дайын.",
       "Тақырып тек теория емес, өлшенетін процесс екенін көрсетті: әр шешім метрикамен тексеріледі.",
       "Тақырыптың мазмұны жұмыстың мақсаты мен 5 тапсырмасына толық сәйкес келеді.")

    # ------------------------------------------------------------------ 3
    h1("2. Жұмыстың мақсаты")
    p("**Мақсаты:** CoffeeHouse жобасының мысалында екі қысқа спринтті жоспарлау және орындау, Kanban тақтасы арқылы жұмыс ағынын "
      "басқару, ағын метрикаларын тапсырма тарихынан автоматты есептеу, тар орынды анықтау және ретроспективада қабылданған "
      "бір өзгерістің тиімділігін өлшеу.")
    p("**Міндеттері:**")
    numbered([
        "Жұмыс процесін баптау: Kanban бағандары, WIP лимиттері, ауысу ережелері, DoR және DoD (№1 тапсырма).",
        "Бірінші спринтті жоспарлау және орындау, Sprint Review мен Retrospective өткізу (№2 тапсырма).",
        "Throughput, Average Cycle Time, P85 Cycle Time, WIP, Work Item Age және CFD есептеу, тар орынды анықтау (№3 тапсырма).",
        "Екінші спринтте ретроспектива өзгерісін қолдану және екі спринтті салыстыру (№4 тапсырма).",
        "Ретроспектива хаттамасын және қорытынды есепті дайындау (№5 тапсырма).",
    ])
    qa("Жұмыстың мақсаты мен бес міндеті тұжырымдалды.",
       "Мақсат зертханалық тапсырманың 5 бөлігіне сәйкес бөлінді, әр міндетке нақты нәтиже (артефакт) байланды.",
       "Әр міндеттің нәтижесі Dashboard-та жеке бөлім және есепте жеке тарау ретінде берілген.",
       "Мақсат өлшенетін болуы үшін нәтижелер саннан тұруы керек екені анықталды.",
       "Мақсат толық орындалды (19-бөлімдегі қорытындыны қараңыз).")

    # ------------------------------------------------------------------ 4
    h1("3. Жобаның сипаттамасы")
    p(f"**{project['project']['name']}** — {project['project']['description']} Жобаның негізгі функционалдары:")
    bullets(project["project"]["features"])
    p("Жобаның коды бар репозиторийде (Next.js App Router беттері, API маршруттары, Prisma схемасы) орналасқан. Әр тапсырма "
      "кодтағы нақты файлдарға байланған (мысалы, CH-106 → app/api/menu/route.ts, CH-205 → app/api/orders/route.ts).")
    note(meta["simulation_disclaimer"] + " Тапсырмалардың әр ауысуы нақты уақыт белгісімен (ISO-8601, +05:00) lab09/data/tasks.json "
         "файлында сақталған; Jira немесе GitHub Projects-ке қосылу мүмкіндігі болмағандықтан, тарих жобаның ішінде жүргізілді.")
    qa("Жобаның функционалдары мен техникалық негізі сипатталды, тапсырмалар кодтағы файлдарға байланды.",
       "Product Backlog функционалдар бойынша құрылды: Sprint 1 — құрылым, мәзір, өнім; Sprint 2 — тапсырыс пен брондау; қалғаны — Sprint 3 үміткерлері.",
       f"Product Backlog-та барлығы {len(tasks)} тапсырма: Sprint 1-де {s1['scope_count']}, Sprint 2-де {s2['scope_count']} "
       f"(оның {len(s2['carry_over'])}-еуі ауысқан), Backlog-та {sum(1 for t in tasks if t['sprint'] is None)}.",
       "Адалдық бағдарламасы, өзіммен алып кету және карта функционалдары екі спринтке сыймады — бұл басымдық бойынша дұрыс шешім.",
       "Жоба ауқымы екі апталық спринтке бөлуге ыңғайлы, ал функционалдар арасындағы тәуелділіктер ағынға әсер етеді.")

    # ------------------------------------------------------------------ 5
    h1("4. Команда құрамы және міндеттердің бөлінуі")
    rows = []
    for m in team:
        a, b = s1["per_person"][m["id"]], s2["per_person"][m["id"]]
        rows.append([m["name"], m["role"], "; ".join(m["responsibilities"][:4]) + " т.б.",
                     f"{ids(a['tasks'])}\n({a['sp_total']} SP)", f"{ids(b['tasks'])}\n({b['sp_total']} SP)"])
    table(["Қатысушы", "Рөлі", "Негізгі міндеттері", "Sprint 1 тапсырмалары", "Sprint 2 тапсырмалары"], rows,
          "1-кесте. Команда және тапсырмалардың бөлінуі", [3.2, 2.2, 5.6, 3.0, 3.0])
    for m in team:
        h3(f"{m['name']} — {m['role']} ({m['role_full']})")
        bullets(m["responsibilities"])
    p("**Қатысушылар арасындағы тәуелділіктер** (hard — тәуелділік кемінде Code Review кезеңінде болмайынша жұмыс басталмайды; "
      "soft — mock/келісімшарт бойынша басталады, бірақ тәуелділік аяқталмайынша Done болмайды):")
    dep_rows = []
    for sid in ("1", "2"):
        for tid in S[sid]["scope"]:
            t = by_id[tid]
            if str(t["sprint"]) != sid:
                continue
            for d in t["depends_on"]:
                dt_ = by_id[d["id"]]
                if dt_["assignee"] != t["assignee"]:
                    dep_rows.append([f"Sprint {sid}", f"{tid} ({short(t['assignee'])})", f"{d['id']} ({short(dt_['assignee'])})",
                                     d["type"], d.get("note", "—")])
    table(["Спринт", "Тәуелді тапсырма", "Неге тәуелді", "Түрі", "Түсініктеме"], dep_rows,
          "2-кесте. Әр түрлі адамдардың тапсырмалары арасындағы тәуелділіктер", [1.8, 3.2, 3.2, 1.4, 7.4])
    qa("Үш қатысушыға рөлдеріне сәйкес тапсырмалар бөлінді, адамдар арасындағы тәуелділіктер белгіленді.",
       "Әр адамға әр спринтте 4 тапсырмадан берілді; PM/QA рөлінің тапсырмалары аз SP-мен бағаланды, себебі Назгүл барлық тапсырманың тестілеуіне де жауапты.",
       f"Sprint 1: Назгүл {s1['per_person']['nazgul']['sp_total']} SP, Элеонора {s1['per_person']['eleonora']['sp_total']} SP, "
       f"Нұрбиби {s1['per_person']['nurbibi']['sp_total']} SP. Sprint 2: Назгүл {s2['per_person']['nazgul']['sp_total']} SP, "
       f"Элеонора {s2['per_person']['eleonora']['sp_total']} SP, Нұрбиби {s2['per_person']['nurbibi']['sp_total']} SP.",
       "Frontend жұмыстары Backend API-ге (CH-103 ← CH-106, CH-104 ← CH-107, CH-203 ← CH-205/206), ал QA тестілеуі екеуіне де тәуелді.",
       "Тәуелділіктерді алдын ала белгілеу кешігу қаупін ерте көруге мүмкіндік берді (CH-107 ақауы CH-104-ті кешіктірді).")

    # ------------------------------------------------------------------ 6
    h1("5. Жұмыс процесін баптау")
    p("Команда Scrum мен Kanban-ның гибридін (Scrumban) таңдады: спринттің ұзақтығы — 1 апта (5 жұмыс күні, 09:00–18:00), "
      "спринт мақсаты мен Review/Retrospective — Scrum-нан; бағандар, WIP лимиттері, pull-жүйе және ағын метрикалары — Kanban-нан.")
    table(["Іс-шара", "Уақыты", "Жауапты"], [[c["name"], c["when"], name(c["owner"])] for c in project["ceremonies"]],
          "3-кесте. Scrum іс-шаралары")
    qa("Жұмыс тәртібі, іс-шаралар кестесі және құралдар анықталды (CH-109 тапсырмасы).",
       f"Назгүл (PM) тақта ережелерін жазды, Нұрбиби шолу жасады, команда {dt(by_id['CH-109']['history'][-1]['at'])} стендапта қабылдады.",
       "Бірыңғай тақта, 6 баған, WIP лимиттері, ауысу ережелері, DoR/DoD және тапсырма тарихын жүргізу тәртібі бекітілді.",
       "Бір апталық спринтте әр тапсырма 1–2 күнде аяқталатындай кішірейтілуі керек, әйтпесе ол спринттен асып кетеді.",
       "Процесс өлшенетін болды: әр ауысу уақыт белгісімен тіркеледі, сондықтан метрикалар автоматты есептеледі.")

    # ------------------------------------------------------------------ 7
    h1("6. Kanban тақтасының сипаттамасы")
    table(["Баған", "Кіру шарты", "Шығу шарты"], [[c["name"], c["entry"], c["exit"]] for c in project["columns"]],
          "4-кесте. Kanban бағандары", [3.0, 6.9, 7.1])
    p("**Бағандар арасындағы ауысу ережелері:**")
    table(["Қайдан", "Қайда", "Ереже"], [[col(t["from"]), col(t["to"]), t["rule"]] for t in project["transitions"]],
          "5-кесте. Ауысу ережелері", [2.8, 2.8, 11.4])
    qa("Product Backlog → Ready → In Progress → Code Review → Testing → Done бағандары бар интерактивті тақта құрылды.",
       "Тақта lab09/dashboard ішінде жасалды: тапсырмаларды сүйреп ауыстыруға болады, Ready-ге өткізгенде DoR, Done-ға өткізгенде DoD тексеріледі, WIP лимиті асса ескерту шығады.",
       "Ережеде көрсетілмеген ауысуларға (мысалы, Backlog → Done) тақта рұқсат бермейді; кері ауысулар (Testing → In Progress) rework ретінде тіркеледі.",
       "Code Review мен Testing бағандарының бөлек болуы кезектің қай жерде жиналатынын CFD-да көруге мүмкіндік берді.",
       "Тақта жұмыстың көрінетіндігін қамтамасыз етті және метрикаларды есептеуге дерек көзі болды.")

    # ------------------------------------------------------------------ 8
    h1("7. WIP лимиттері")
    table(["Баған", "WIP лимиті", "Негіздеме"], [[c["name"], str(c["wip"]) if c["wip"] else "∞", c["wip_reason"]] for c in project["columns"]],
          "6-кесте. WIP лимиттері және олардың негіздемесі", [3.0, 2.0, 12.0])
    p(f"Жалпы белсенді жұмыс лимиті (In Progress + Code Review + Testing) = {s1['wip']['limit_total']}. Little заңы бойынша "
      "орташа Cycle Time ≈ орташа WIP / Throughput, сондықтан WIP-ті шектеу жұмыстың тезірек аяқталуына тікелей әсер етеді.")
    lim_rows = []
    for sid in ("1", "2"):
        for c in ["ready", "in_progress", "code_review", "testing"]:
            cs = S[sid]["column_stats"][c]
            lim_rows.append([f"Sprint {sid}", col(c), str(cs["wip_limit"]), str(cs["peak"]), fmt(cs["avg_eod"]), str(cs["violations"]),
                             fmt(cs["over_limit_hours"])])
    table(["Спринт", "Баған", "Лимит", "Шыңы", "Орташа (18:00)", "Бұзылу саны", "Лимиттен асқан уақыт, сағ"], lim_rows,
          "7-кесте. WIP лимиттерінің сақталуы (тарихтан автоматты есептелді)")
    qa("Әр баған үшін WIP лимиті белгіленіп, негізделді және оның сақталуы тарих бойынша тексерілді.",
       "Лимиттер команда сыйымдылығынан шығарылды: 3 әзірлеушіге 3 белсенді тапсырма, 1 тестілеушіге 2 тапсырма, шолушыларға 2 тапсырма.",
       f"Sprint 1-де Testing лимиті {t1['violations']} рет бұзылды (шыңы {t1['peak']}, лимиттен асқан уақыт {fmt(t1['over_limit_hours'])} сағ); "
       f"Sprint 2-де бұзылу саны — {t2['violations']}.",
       "In Progress лимиті екі спринтте де сақталды, ал Testing лимиті тек Sprint 1-де бұзылды — әзірлеушілер жаңа жұмыс бастап, Testing-ке кезек жинады.",
       "WIP лимиті тек жазылып қоймай, бақылануы керек; бұзылу — тар орынның ерте белгісі.")

    # ------------------------------------------------------------------ 9
    h1("8. DoR және DoD")
    h3("Definition of Ready (Ready бағанына кіру шарты)")
    numbered([d["text"] for d in project["dor"]])
    h3("Definition of Done (Done бағанына кіру шарты)")
    numbered([d["text"] for d in project["dod"]])
    scope_all = sorted(set(sp1["scope"]) | set(sp2["scope"]))
    dor_ok = sum(1 for i in scope_all if all(by_id[i]["dor"].values()))
    backlog_items = [t for t in tasks if t["sprint"] is None]
    dor_bad = [t["id"] for t in backlog_items if not all(t["dor"].values())]
    qa("DoR (5 критерий) және DoD (6 критерий) анықталып, тақтаның ауысу ережелеріне енгізілді.",
       "Назгүл критерийлерді ұсынды, команда Sprint Planning-те қабылдады. Тақтада Ready-ге және Done-ға өткізу кезінде чек-лист міндетті.",
       f"Екі спринтке алынған {len(scope_all)} тапсырманың {dor_ok}-і DoR-ға толық сай болды. Backlog-тағы {ids(dor_bad)} тапсырмалары DoR-ға сай емес, сондықтан Ready-ге өткізілмейді.",
       "DoR тапсырманың түсініксіздігінен болатын кідірісті болдырмады, ал DoD-тың «тестілеуден өткен» критерийі CH-107 және CH-201 ақауларын Done-ға жібермеді.",
       "DoR мен DoD — сапа сүзгілері: олар ағынды баяулатпайды, керісінше rework-ті азайтады.")

    # ------------------------------------------------------------------ 10
    def sprint_table(s, label):
        rows = []
        end = datetime.fromisoformat(s["end"])
        for r in s["tasks"]:
            started = r["start"] is not None and datetime.fromisoformat(r["start"]) <= end
            rows.append([r["id"] + (" *" if r["carried_over"] else ""), r["title"], short(r["assignee"]), r["priority"],
                         str(r["story_points"]), dt(r["start"]) if started else "—",
                         dt(r["done"]) if r["completed_in_sprint"] else "—",
                         fmt(r["cycle_time_days"]) if r["cycle_time_days"] is not None else (f"жасы {fmt(r['age_end_days'])}" if r["age_end_days"] is not None else "—"),
                         col(r["status_end"])])
        table(["ID", "Тапсырма", "Орындаушы", "Басымдық", "SP", "Басталды", "Аяқталды", "Cycle Time, күн", "Спринт соңындағы статус"], rows,
              label, [1.5, 4.8, 1.7, 1.6, 0.8, 1.9, 1.9, 1.5, 1.9])

    def daily_table(s, label):
        rows = []
        eod = {c["label"]: c["counts"] for c in s["cfd"][1:]}
        for d in s["daily_log"]:
            moves = [f"{e['time']} {e['task']} → {col(e['to'])}" for e in d["events"] if e["from"] is not None or e["to"] != "backlog"]
            moves += [f"{e['time']} {e['task']} Backlog-қа қосылды" for e in d["events"] if e["from"] is None and e["to"] == "backlog"]
            c = eod[d["label"]]
            rows.append([d["label"], "; ".join(moves) or "—",
                         f"R{c['ready']} · IP{c['in_progress']} · CR{c['code_review']}\nT{c['testing']} · D{c['done']}"])
        table(["Күн", "Тапсырмалардың қозғалысы (уақыт, тапсырма → баған)", "18:00 күйі"], rows, label, [1.9, 11.4, 3.7])

    h1("9. Бірінші спринтті жоспарлау және орындау")
    p(f"**Спринт мерзімі:** {date_only(sp1['start'])} – {date_only(sp1['end'])} (1 апта). **Спринт мақсаты:** «{sp1['goal']}»")
    p(f"Sprint Planning-те ({dt(sp1['start'])}) Product Backlog-тан мақсатқа сәйкес {s1['scope_count']} тапсырма ({s1['sp_scope']} SP) таңдалды. "
      "Ready бағанының лимиті 5 болғандықтан, тапсырмалар Ready-ге бірден емес, орын босаған сайын (pull) DoR тексерілгеннен кейін өткізілді. "
      "Әр тапсырманың User Story және Acceptance Criteria мәтіні А қосымшасында берілген.")
    sprint_table(s1, "8-кесте. Sprint 1 тапсырмалары (уақыттар тарихтан алынды)")
    p("**Апта ішіндегі жұмыс қозғалысы күндер бойынша** (R — Ready, IP — In Progress, CR — Code Review, T — Testing, D — Done):")
    daily_table(s1, "9-кесте. Sprint 1: күнделікті қозғалыс журналы")
    qa("Sprint 1 жоспарланды, мақсат тұжырымдалды, 12 тапсырма үш адамға бөлінді және апта бойы орындалды.",
       "Тапсырмалар pull-жүйемен алынды: әр адам өз тапсырмасын шолуға бергенде ғана келесісін Ready-ден алды; әр ауысу тарихқа жазылды.",
       f"Спринт соңына дейін {s1['throughput']} тапсырма аяқталды ({fmt_pct(s1['completion_pct'])}), {len(s1['not_completed'])} тапсырма аяқталмады: "
       f"{ids([x['id'] + ' (' + col(x['status']) + ')' for x in s1['not_completed']])}.",
       "Дүйсенбі мен сейсенбіде ағын біркелкі болды, бейсенбі күні Testing бағанында кезек пайда болды, ал аяқталған тапсырмалардың "
       f"{s1['throughput_per_day'][-1]['count']}-еуі соңғы күні (жұма) Done-ға жетті.",
       "Жоспар шамадан тыс болмады, бірақ тестілеу кезеңінің сыйымдылығы жоспарда ескерілмеді.")

    # ------------------------------------------------------------------ 11
    h1("10. Бірінші спринт нәтижелері")
    rv = sp1["review"]
    h2("10.1. Sprint Review")
    p(f"**Күні:** {dt(rv['date'])}. **Қатысушылар:** {', '.join(name(x) for x in rv['participants'])}. **Мақсаттың орындалуы:** {rv['goal_status']}")
    p("**Көрсетілген нәтижелер (демо):**")
    bullets(rv["demo"])
    p("**Аяқталмаған жұмыс:**")
    bullets(rv["not_done_explanation"])
    p("**Кері байланыс:**")
    bullets(rv["feedback"])
    h2("10.2. Орындалған және орындалмаған тапсырмалар")
    table(["Көрсеткіш", "Мәні"], [
        ["Жоспарланған тапсырмалар", f"{s1['scope_count']} ({s1['sp_scope']} SP)"],
        ["Орындалған тапсырмалар", f"{s1['throughput']}: {ids(s1['completed'])}"],
        ["Орындалмаған тапсырмалар", ids([x['id'] + ' — ' + col(x['status']) for x in s1['not_completed']])],
        ["Аяқталған тапсырмалар үлесі", fmt_pct(s1["completion_pct"])],
        ["Аяқталған Story Points", f"{s1['sp_done']} / {s1['sp_scope']} ({fmt_pct(s1['sp_completion_pct'])})"],
        ["Rework (кері қайтару)", ids([f"{x['task']} ({dt(x['t'])}, {col(x['from'])} → {col(x['to'])})" for x in s1["rework"]])],
    ], "10-кесте. Sprint 1 қорытындысы", [5, 12])
    h2("10.3. Кедергілер")
    numbered([f"{i['text']} (жауапты: {short(i['owner'])})" for i in sp1["impediments"]])
    h2("10.4. Sprint Retrospective (қысқаша)")
    p(f"Ретроспектива {dt(retro['date'])} өтті; толық хаттама 17-бөлімде. Негізгі тар орын — **{bn_name}**. Қабылданған жалғыз әрекет: "
      f"«{action['title']}» (әрекет иесі — {name(action['owner'])}).")
    qa("Sprint Review өткізілді, орындалған және орындалмаған жұмыс талданды, кедергілер тіркелді, ретроспектива өтті.",
       "Демо нақты беттер мен API-лер арқылы көрсетілді; сандар тапсырма тарихынан алынды.",
       f"Мақсат ішінара орындалды: {s1['throughput']}/{s1['scope_count']} тапсырма, {s1['sp_done']}/{s1['sp_scope']} SP. "
       f"Аяқталмаған {len(s1['not_completed'])} тапсырма Sprint 2-ге ауыстырылды.",
       "Аяқталмаған жұмыстардың екеуі ағынның соңғы кезеңдерінде (Testing, In Progress) тұрды — бұл жұмыстың басталып, бірақ аяқталмағанын көрсетеді.",
       "Жаңа тапсырма бастаудан гөрі бастағанды аяқтау маңыздырақ — бұл ретроспективаның негізгі тақырыбы болды.")

    # ------------------------------------------------------------------ 12
    h1("11. Ағын метрикаларын есептеу")
    p("Барлық метрика lab09/scripts/metrics.py модулінде тапсырма тарихынан автоматты есептелді. Дәл сол алгоритм Dashboard-та "
      "(dashboard/js/metrics.js) JavaScript-те қайталанған; scripts/verify.py екі нәтиженің барлық өрістер бойынша сәйкестігін тексереді.")
    table(["Метрика", "Анықтама / есептеу әдісі"], [
        ["Throughput", metrics["method"]["throughput"]],
        ["Cycle Time", metrics["method"]["cycle_time"]],
        ["P85 Cycle Time", metrics["method"]["p85"]],
        ["WIP", metrics["method"]["wip"]],
        ["Work Item Age", metrics["method"]["age"]],
        ["CFD", metrics["method"]["cfd"]],
    ], "11-кесте. Метрикалардың анықтамасы", [3.2, 13.8])
    h2("11.1. Throughput")
    p(f"Sprint 1-де Done-ға жеткен тапсырмалар: {ids(s1['completed'])}. **Throughput = {s1['throughput']} тапсырма / 5 жұмыс күні "
      f"= {fmt(s1['throughput_avg_per_day'])} тапсырма/күн.** Күндер бойынша: "
      + ", ".join(f"{d['label']} — {d['count']}" for d in s1["throughput_per_day"]) + ".")
    img("charts/throughput_sprint1.png", "1-сурет. Sprint 1: күндік және жинақталған Throughput")
    h2("11.2. Average Cycle Time")
    ct_rows = [[v["id"], dt(next(r["start"] for r in s1["tasks"] if r["id"] == v["id"])),
                dt(next(r["done"] for r in s1["tasks"] if r["id"] == v["id"])), fmt(v["hours"]), fmt(v["days"])] for v in ct1["values"]]
    table(["ID", "In Progress (алғаш)", "Done", "Cycle Time, сағ", "Cycle Time, күн"], ct_rows,
          "12-кесте. Sprint 1: аяқталған тапсырмалардың Cycle Time мәндері (өсу ретімен)")
    p(f"Average Cycle Time = Σ CT / n = {fmt(sum(v['days'] for v in ct1['values']))} / {ct1['n']} = **{fmt(ct1['avg_days'])} күн**. "
      f"Медиана = {fmt(ct1['median_days'])} күн, ең қысқа = {fmt(ct1['min_days'])} күн, ең ұзақ = {fmt(ct1['max_days'])} күн.")
    h2("11.3. P85 Cycle Time")
    p(f"**Қолданылған әдіс — nearest-rank:** k = ⌈0,85 · n⌉ = ⌈0,85 · {ct1['n']}⌉ = ⌈{fmt(0.85 * ct1['n'])}⌉ = {ct1['p85_rank']}. "
      f"Сұрыпталған қатардың {ct1['p85_rank']}-ші мәні — {ct1['values'][ct1['p85_rank'] - 1]['id']}: **P85 = {fmt(ct1['p85_days'])} күн**. "
      f"Мағынасы: Sprint 1 тапсырмаларының 85%-ы {fmt(ct1['p85_days'])} күн ішінде аяқталды. Салыстыру үшін сызықтық интерполяция "
      f"(Excel PERCENTILE.INC) әдісі {fmt(ct1['p85_linear_days'])} күн береді; есепте nearest-rank мәні қолданылады, себебі ол нақты бақыланған мән.")
    img("charts/cycle_time_sprint1.png", "2-сурет. Sprint 1: Cycle Time мәндері, орташа және P85 сызықтары")
    img("charts/cycle_time_distribution.png", "3-сурет. Cycle Time Distribution (0,5 күндік аралықтар)")
    h2("11.4. WIP")
    p(f"Күн соңындағы WIP (In Progress + Code Review + Testing): " + ", ".join(f"{w['label']} — {w['value']}" for w in s1["wip"]["eod"])
      + f". **Орташа WIP (18:00) = {fmt(s1['wip']['avg_eod'])}**, жұмыс уақыты бойынша орташа WIP = {fmt(s1['wip']['tw_avg'])}, "
      f"ең үлкен WIP = {s1['wip']['peak']} (жалпы лимит {s1['wip']['limit_total']}).")
    img("charts/wip_sprint1.png", "4-сурет. Sprint 1: WIP өзгерісі (сағат сайынғы үлгілер)")
    h2("11.5. Work Item Age")
    p("Спринт соңында (" + dt(sp1["end"]) + ") аяқталмаған, бірақ басталған тапсырмалардың жасы: "
      + "; ".join(f"{a['id']} — {fmt(a['age_days'])} күн ({col(a['status'])}, {short(a['assignee'])})" for a in s1["age_end"])
      + ". Басталмаған тапсырма: " + ids([f"{x['id']} ({col(x['status'])})" for x in s1["not_started"]])
      + f" — оның жасы есептелмейді, себебі ол In Progress-ке өтпеген. Екі тапсырманың жасы Average Cycle Time-нан ({fmt(ct1['avg_days'])} күн) "
      "аз болғанымен, демалыс күндері олардың жасын 2 күнге арттырады — бұл Sprint 2-нің Cycle Time-на әсер етеді.")
    img("charts/work_item_age.png", "5-сурет. Спринттер соңындағы Work Item Age")
    table(["Метрика", "Sprint 1 мәні"], [
        ["Throughput", f"{s1['throughput']} тапсырма ({fmt(s1['throughput_avg_per_day'])}/күн)"],
        ["Average Cycle Time", f"{fmt(ct1['avg_days'])} күн"],
        ["P85 Cycle Time (nearest-rank)", f"{fmt(ct1['p85_days'])} күн (k = {ct1['p85_rank']})"],
        ["Орташа WIP (18:00) / шыңы", f"{fmt(s1['wip']['avg_eod'])} / {s1['wip']['peak']}"],
        ["Work Item Age (спринт соңы)", "; ".join(f"{a['id']}: {fmt(a['age_days'])} күн" for a in s1["age_end"])],
        ["Testing (18:00) орташа / шыңы", f"{fmt(t1['avg_eod'])} / {t1['peak']}"],
    ], "13-кесте. Sprint 1 ағын метрикаларының жиыны", [6, 11])
    qa("Sprint 1 бойынша алты ағын метрикасы есептелді және графиктері салынды.",
       "Python коды әр тапсырманың тарихынан In Progress пен Done уақыттарын тауып, CT, P85, WIP, Age және CFD-ны автоматты есептеді.",
       f"Throughput {s1['throughput']}, Average CT {fmt(ct1['avg_days'])} күн, P85 {fmt(ct1['p85_days'])} күн, орташа WIP {fmt(s1['wip']['avg_eod'])}.",
       f"Ең ұзақ CT тапсырмалары (CH-106 — {fmt(next(v['days'] for v in ct1['values'] if v['id'] == 'CH-106'))} күн, CH-110) Testing немесе Code Review кезегінде күткен. "
       "Throughput аптаның соңына шоғырланған.",
       "Метрикалар процестің «қайда күтетінін» көрсетеді: CT-нің едәуір бөлігі жұмысқа емес, кезекке кетті.")

    # ------------------------------------------------------------------ 13
    h1("12. CFD графигін талдау")
    img("charts/cfd_sprint1.png", "6-сурет. Sprint 1: Cumulative Flow Diagram")
    cfd_rows = [[c["label"]] + [str(c["counts"][k]) for k in ["backlog", "ready", "in_progress", "code_review", "testing", "done"]] for c in s1["cfd"]]
    table(["Сәт", "Backlog", "Ready", "In Progress", "Code Review", "Testing", "Done"], cfd_rows,
          "14-кесте. Sprint 1 CFD деректері (әр бағандағы тапсырмалар саны)")
    tseries = [c["counts"]["testing"] for c in s1["cfd"]]
    dseries = [c["counts"]["done"] for c in s1["cfd"]]
    peak_i = max(range(len(tseries)), key=lambda i: tseries[i])
    p(f"CFD-да Testing жолағы (қызыл) {s1['cfd'][peak_i - 1]['label']} мен {s1['cfd'][peak_i]['label']} аралығында "
      f"{tseries[peak_i - 1]}-ден {tseries[peak_i]}-ке дейін кеңейді, ал Done жолағы сол уақытта тек {dseries[peak_i] - dseries[peak_i - 1]} "
      f"тапсырмаға өсті. Кіру (Testing-ке келу) жылдамдығы шығу (Done) жылдамдығынан асып кетті — бұл кезек жиналғанының белгісі. "
      f"Келесі күні Done жолағы күрт {dseries[peak_i + 1] - dseries[peak_i]}-ке өсті: тестілеуші жиналған тапсырмаларды бір күнде «сарқып» шықты.")
    p("In Progress жолағы (сары) спринт бойы тұрақты еніде (3-ке дейін) қалды — бұл WIP лимиті сақталғанын көрсетеді. Code Review жолағы "
      "жіңішке, яғни шолу тар орын болған жоқ. Ready жолағы бірте-бірте азайды, ал спринт соңында Backlog жолағы нөлге жетті.")
    qa("Sprint 1 CFD-і салынып, жолақтардың ені мен еңісі талданды.",
       "CFD спринт басындағы және әр жұмыс күнінің 18:00 кезіндегі нақты күйлерден құрылды (14-кесте).",
       f"Ең кең белсенді жолақ — Testing ({tseries[peak_i]} тапсырма, {s1['cfd'][peak_i]['label']}).",
       "Done жолағының еңісі алғашқы төрт күнде жайпақ, соңғы күні тік — ағын біркелкі емес, жұмыс «толқынмен» аяқталды.",
       "CFD тар орынды визуалды түрде растайды: кезек Testing кезеңінде жиналды.")

    # ------------------------------------------------------------------ 14
    h1("13. Тар орынды анықтау")
    p(f"Тар орын автоматты алгоритммен анықталды: {metrics['method']['bottleneck']}")
    rank_rows = [[col(x["stage"]), str(cols[x["stage"]]["wip"]), fmt(x["peak_ratio"]), fmt(x["avg_ratio"]), str(x["violations"]), fmt(x["over_limit_hours"])]
                 for x in s1["bottleneck_ranking"]]
    table(["Кезең", "WIP лимиті", "Шың / WIP", "Орташа / WIP", "Бұзылу", "Лимиттен асқан уақыт, сағ"], rank_rows,
          "15-кесте. Sprint 1: кезеңдердің жүктемесі (тар орын — бірінші жол)")
    viol = s1["column_stats"]["testing"]["violation_events"]
    p(f"**Нәтиже: тар орын — {bn_name}.** Шың жүктемесі WIP лимитінен {fmt(bn1['peak_ratio'])} есе асты; лимит {len(viol)} рет бұзылды: "
      + "; ".join(f"{dt(v['t'])} — {v['task']} кіргенде {v['count']}/{v['limit']}" for v in viol)
      + f". Sprint 1-де аяқталған тапсырмалар Testing-те орта есеппен {fmt(t1['avg_time_hours'])} сағат, ал Code Review-де {fmt(t1['avg_review_hours'])} сағат болды.")
    p("**Себептері (ретроспективада талданды):**")
    bullets(retro["root_causes"])
    qa("Тар орын метрикалар мен CFD арқылы автоматты анықталып, себептері талданды.",
       "Әр кезең үшін шың жүктемесі, күн соңындағы орташа жүктеме, WIP лимитінің бұзылуы және лимиттен асқан уақыт есептелді.",
       f"Тар орын — {bn_name}: шыңы {t1['peak']} (лимит {cols['testing']['wip']}), күн соңындағы орташа {fmt(t1['avg_eod'])}.",
       "Тестілеу бір адамға (PM рөлін де атқаратын Назгүлге) байланған; әзірлеушілер тапсырманы бергеннен кейін жаңасын бастады.",
       "Тар орынды кеңейту үшін жаңа адам қажет емес — әзірлеушілердің тестілеуге қатысуы және «алдымен аяқта» ережесі жеткілікті деп шешілді.")

    # ------------------------------------------------------------------ 15
    h1("14. Екінші спринтті жоспарлау және орындау")
    p(f"**Спринт мерзімі:** {date_only(sp2['start'])} – {date_only(sp2['end'])} (1 апта). **Спринт мақсаты:** «{sp2['goal']}»")
    p(f"Sprint 2 ауқымы: {s2['scope_count']} тапсырма ({s2['sp_scope']} SP), оның ішінде Sprint 1-ден ауысқан {ids(s2['carry_over'])} "
      "(кестеде * белгісімен). Тапсырмалар зертханалық тапсырмадағы тізімге сәйкес: онлайн тапсырыс интерфейсі (CH-201), Backend API "
      "(CH-205), тапсырыс деректерін сақтау (CH-204), брондау формасы (CH-202), брондау деректерін сақтау (CH-206), API интеграциясы "
      "(CH-203), функционалдық тестілеу (CH-207, CH-208, CH-209).")
    note(f"Ретроспектива әрекеті Sprint 2-де міндетті түрде қолданылды: «{action['title']}». {action['description']}")
    sprint_table(s2, "16-кесте. Sprint 2 тапсырмалары (* — Sprint 1-ден ауысқан)")
    daily_table(s2, "17-кесте. Sprint 2: күнделікті қозғалыс журналы")
    qa("Sprint 2 жоспарланды, ауысқан тапсырмалар мен жаңа функционалдар үш адамға рөлдеріне сәйкес бөлінді, ретроспектива өзгерісі қолданылды.",
       "Дүйсенбі күні алдымен ауысқан CH-108 және CH-104 аяқталды; күн сайын 16:00–17:00 бірлескен тексеру сессиясы өтті; Testing толы болса, жаңа жұмыс басталмады.",
       f"{s2['throughput']} тапсырма аяқталды ({fmt_pct(s2['completion_pct'])}); аяқталмағаны: {ids([x['id'] + ' (' + col(x['status']) + ')' for x in s2['not_completed']])}.",
       f"Әзірлеушілердің тапсырмаларының Testing → Done ауысуларының {fmt_pct(s2['cross_testing']['pct'])}-ында әзірлеуші тексеруге қатысты "
       f"(Sprint 1-де — {fmt_pct(s1['cross_testing']['pct'])}). Throughput күндер бойынша біркелкі: "
       + ", ".join(str(d["count"]) for d in s2["throughput_per_day"]) + ".",
       "Өзгерістің қолданылғаны тарихта тіркелген (Testing → Done ауысуларындағы «by» өрісі) және өлшенеді.")

    # ------------------------------------------------------------------ 16
    h1("15. Екінші спринт нәтижелері")
    rv2 = sp2["review"]
    h2("15.1. Sprint Review")
    p(f"**Күні:** {dt(rv2['date'])}. **Мақсаттың орындалуы:** {rv2['goal_status']}")
    bullets(rv2["demo"])
    p("**Аяқталмаған жұмыс:**")
    bullets(rv2["not_done_explanation"])
    p("**Кері байланыс:**")
    bullets(rv2["feedback"])
    h2("15.2. Кедергілер")
    numbered([f"{i['text']} (жауапты: {short(i['owner'])})" for i in sp2["impediments"]])
    h2("15.3. Sprint 2 метрикалары")
    table(["Метрика", "Sprint 2 мәні"], [
        ["Throughput", f"{s2['throughput']} тапсырма ({fmt(s2['throughput_avg_per_day'])}/күн)"],
        ["Average Cycle Time (барлық аяқталғандар)", f"{fmt(ct2['avg_days'])} күн"],
        ["P85 Cycle Time (nearest-rank)", f"{fmt(ct2['p85_days'])} күн (k = ⌈0,85·{ct2['n']}⌉ = {ct2['p85_rank']})"],
        ["Average / P85 CT — спринт ішінде басталғандар", f"{fmt(ct2n['avg_days'])} / {fmt(ct2n['p85_days'])} күн (n = {ct2n['n']})"],
        ["Орташа WIP (18:00) / шыңы", f"{fmt(s2['wip']['avg_eod'])} / {s2['wip']['peak']}"],
        ["Testing (18:00) орташа / шыңы", f"{fmt(t2['avg_eod'])} / {t2['peak']}"],
        ["Work Item Age (спринт соңы)", "; ".join(f"{a['id']}: {fmt(a['age_days'])} күн ({col(a['status'])})" for a in s2["age_end"]) or "—"],
        ["Аяқталған тапсырмалар / SP үлесі", f"{fmt_pct(s2['completion_pct'])} / {fmt_pct(s2['sp_completion_pct'])}"],
    ], "18-кесте. Sprint 2 ағын метрикалары", [7, 10])
    img("charts/cfd_sprint2.png", "7-сурет. Sprint 2: Cumulative Flow Diagram")
    img("charts/cycle_time_sprint2.png", "8-сурет. Sprint 2: Cycle Time мәндері (сарымен — ауысқан тапсырмалар)")
    img("charts/throughput_sprint2.png", "9-сурет. Sprint 2: Throughput")
    img("charts/wip_sprint2.png", "10-сурет. Sprint 2: WIP өзгерісі")
    bn2 = s2["bottleneck"]
    qa("Sprint 2 Review өткізілді, нәтижелер мен метрикалар есептелді.",
       "Метрикалар Sprint 1-дегідей бірдей кодпен, бірдей анықтамалармен есептелді.",
       f"Throughput {s2['throughput']}, орташа WIP {fmt(s2['wip']['avg_eod'])}, Testing кезегі орташа {fmt(t2['avg_eod'])}; "
       + ("тар орын белгілері (WIP лимитінің бұзылуы) анықталмады." if not bn2 else f"тар орын — {col(bn2['stage'])}."),
       "Sprint 2 CFD-інде жолақтар біркелкі, Testing жолағы жіңішке; Done жолағы күн сайын өсті. Ауысқан 2 тапсырманың CT мәні "
       "(≈ 4 күн) демалыс күндерін қамтыды.",
       "Мақсат негізінен орындалды; бір ғана тапсырма (CH-209) Sprint 3-ке ауысады.")

    # ------------------------------------------------------------------ 17
    h1("16. Екі спринт метрикаларын салыстыру")
    crow = []
    for c in metrics["comparison"]:
        nd = 1 if c["unit"] == "%" else 2
        crow.append([c["label"], c["unit"], num(c["s1"]) if c["unit"] != "%" else fmt_pct(c["s1"]),
                     num(c["s2"]) if c["unit"] != "%" else fmt_pct(c["s2"]),
                     fmt_signed(c["delta"]),
                     fmt_pct(c["pct"], sign=True) if c["pct"] is not None else "—", TREND[c["trend"]]])
    table(["Көрсеткіш", "Бірлік", "Sprint 1", "Sprint 2", "Δ", "Δ, %", "Бағасы"], crow,
          "19-кесте. Екі спринттің салыстырмалы көрсеткіштері (автоматты есептелді)", [6.0, 1.3, 1.8, 1.8, 1.5, 1.8, 2.3])
    img("charts/comparison_metrics.png", "11-сурет. Негізгі көрсеткіштердің салыстыруы")
    img("charts/comparison_cfd.png", "12-сурет. Екі спринттің CFD-і қатар")
    img("charts/comparison_testing.png", "13-сурет. Testing бағанындағы күн соңындағы тапсырмалар саны")
    img("charts/comparison_throughput.png", "14-сурет. Күндік Throughput салыстыруы")
    img("charts/comparison_cycle_time.png", "15-сурет. Cycle Time салыстыруы")
    a_ct, p_ct = cmp_rows["avg_ct"], cmp_rows["p85_ct"]
    carry_ct = [v for v in ct2["values"] if v["id"] in s2["carry_over"]]
    p(f"**Throughput** {s1['throughput']}-ден {s2['throughput']}-ге өсті ({fmt_pct(cmp_rows['throughput']['pct'], sign=True)}), "
      f"**аяқталған тапсырмалар үлесі** {fmt_pct(s1['completion_pct'])}-дан {fmt_pct(s2['completion_pct'])}-ға көтерілді. "
      f"**Орташа WIP** {fmt(s1['wip']['avg_eod'])}-ден {fmt(s2['wip']['avg_eod'])}-ге, **Testing кезегі** {fmt(t1['avg_eod'])}-ден "
      f"{fmt(t2['avg_eod'])}-ге азайды, Testing WIP лимитінің бұзылуы {t1['violations']}-ден {t2['violations']}-ге түсті.")
    p(f"**Cycle Time-ты адал түсіндіру.** Барлық аяқталған тапсырмалар бойынша Average CT {fmt(ct1['avg_days'])} → {fmt(ct2['avg_days'])} күн "
      f"({TREND[a_ct['trend']]}), ал P85 {fmt(ct1['p85_days'])} → {fmt(ct2['p85_days'])} күн ({TREND[p_ct['trend']]}). Себебі — Sprint 1-ден ауысқан "
      + ", ".join(f"{v['id']} ({fmt(v['days'])} күн)" for v in carry_ct)
      + " тапсырмалары Sprint 2-де аяқталды және олардың CT мәніне демалыс күндері (≈ 2 күн) кірді. Анықтама бойынша олар Sprint 2-нің "
      f"Throughput пен CT-іне жатады, сондықтан біз оларды алып тастамадық. Sprint 2 ішінде басталған {ct2n['n']} тапсырма бойынша "
      f"Average CT = {fmt(ct2n['avg_days'])} күн ({fmt_pct(cmp_rows['avg_ct_new']['pct'], sign=True)}), P85 = {fmt(ct2n['p85_days'])} күн "
      f"({fmt_pct(cmp_rows['p85_ct_new']['pct'], sign=True)}). Яғни Sprint 1-де аяқталмай қалған жұмыс Sprint 2-нің метрикаларына «қарыз» болып түсті.")
    qa("Екі спринттің 16 көрсеткіші бір кодпен есептеліп, кесте мен графиктер түрінде салыстырылды.",
       "Салыстыру кестесі (19-кесте) metrics.json-дағы comparison массивінен автоматты құрылды; ±2%-дан аз өзгеріс «өзгеріссіз» деп белгіленді.",
       f"{sum(1 for c in metrics['comparison'] if c['trend'] == 'better')} көрсеткіш жақсарды, "
       f"{sum(1 for c in metrics['comparison'] if c['trend'] == 'worse')} көрсеткіш нашарлады, "
       f"{sum(1 for c in metrics['comparison'] if c['trend'] == 'same')} көрсеткіш өзгеріссіз қалды.",
       "Нашарлаған көрсеткіш (барлық тапсырмалар бойынша P85) ауысқан тапсырмалармен түсіндіріледі; спринтте басталған жұмыс бойынша CT қысқарды.",
       "Ағын тұрақтырақ және болжамдырақ болды: Testing кезегі азайды, Throughput өсті, ал аяқталмаған жұмыстың «бағасы» көрінді.")

    # ------------------------------------------------------------------ 18
    h1("17. Ретроспектива хаттамасы")
    B.extend(retro_blocks(project, metrics))
    qa("Sprint 1 ретроспективасы құрылымдалған хаттамамен өткізілді, дәл бір SMART әрекет қабылданды.",
       f"{retro['format']}. Фасилитатор — {name(retro['facilitator'])}.",
       f"Тар орын — {bn_name}; қабылданған әрекет — «{action['title']}», иесі — {name(action['owner'])}, мерзімі — {dt(action['due'])}.",
       "Көп мәселе болғанымен, бір әрекетке шоғырлану оны орындауға және өлшеуге мүмкіндік берді.",
       "Хаттама 8 сұраққа толық жауап береді және өлшеу әдісін алдын ала бекітеді.")

    # ------------------------------------------------------------------ 19
    h1("18. Қабылданған өзгерістің нәтижесі")
    sup = ev["supporting"]
    table(["Өлшем", "Sprint 1", "Sprint 2", "Өзгеріс"], [
        [f"{ev['metric_name']} (негізгі, SMART)", fmt(ev["before"]), fmt(ev["after"]), "−" + fmt_pct(ev["reduction_pct"])],
        ["SMART шегі (≥30% азаю)", "—", f"≤ {fmt(ev['threshold_value'])}", "орындалды" if ev["achieved"] else "орындалмады"],
        ["Testing WIP лимитінің бұзылуы, рет", str(sup["testing_violations"][0]), str(sup["testing_violations"][1]), ""],
        ["Testing-тегі ең үлкен саны", str(sup["peak_testing"][0]), str(sup["peak_testing"][1]), ""],
        ["Testing кезеңінде болудың орташа уақыты, сағ", fmt(sup["avg_testing_hours"][0]), fmt(sup["avg_testing_hours"][1]),
         fmt_pct((sup["avg_testing_hours"][1] - sup["avg_testing_hours"][0]) / sup["avg_testing_hours"][0] * 100, sign=True)],
        ["Testing → Done ауысуына әзірлеушінің қатысуы", fmt_pct(sup["cross_testing_pct"][0]), fmt_pct(sup["cross_testing_pct"][1]), ""],
    ], "20-кесте. Ретроспектива әрекетінің тиімділігі", [7.5, 2.5, 2.5, 4.5])
    p(f"Есептеу: азаю = (Sprint 1 − Sprint 2) / Sprint 1 · 100% = ({fmt(ev['before'])} − {fmt(ev['after'])}) / {fmt(ev['before'])} · 100% = "
      f"**{fmt_pct(ev['reduction_pct'])}**. Мақсат ≥ {ev['target_reduction_pct']}%. "
      + ("**Әрекет өзінің SMART мақсатына жетті.**" if ev["achieved"] else "**Әрекет SMART мақсатына жетпеді.**"))
    p("Әрекеттің ықпалын адал бағалау үшін шектеулерді де атаймыз: Sprint 2-нің тапсырмалары басқа (тапсырыс пен брондау), "
      "бақылау тек 5 жұмыс күнінен тұрады, ал Testing кезегінің азаюына ауысқан тапсырмалардың дүйсенбі күні бірінші аяқталуы да әсер етті. "
      "Сондықтан нәтиже себеп-салдарды дәлелдемейді, бірақ әрекеттің қолданылғаны тарихта тіркелген (бірлескен тексерулер) және "
      "негізгі көрсеткіш мақсатты бағытта өзгерді.")
    qa("Қабылданған әрекеттің тиімділігі алдын ала бекітілген метрикамен тексерілді.",
       "Sprint 1 және Sprint 2 CFD суреттерінен Testing бағанының күн соңындағы мәндері алынып, орташалары салыстырылды; қосымша 4 көрсеткіш бақыланды.",
       f"Testing кезегі {fmt(ev['before'])} → {fmt(ev['after'])} ({'−' + fmt_pct(ev['reduction_pct'])}); WIP лимитінің бұзылуы {sup['testing_violations'][0]} → {sup['testing_violations'][1]}.",
       "Әзірлеушілердің тестілеуге қатысуы Testing-те күту уақытын қысқартты және ақауларды (CH-201) сол күні табуға көмектесті.",
       "Әрекет тиімді деп танылды және командалық жұмыс келісіміне (working agreement) тұрақты ереже ретінде енгізіледі.")

    # ------------------------------------------------------------------ 20
    h1("19. Қорытынды")
    p(f"№{meta['lab_number']} зертханалық жұмыс барысында CoffeeHouse жобасы бойынша Scrum мен Kanban біріктірілген процесс құрылып, екі "
      "бір апталық спринт симуляцияланды. Барлық бес тапсырма орындалды:")
    numbered([
        f"**Жұмыс процесі бапталды:** 6 бағаннан тұратын Kanban тақтасы, WIP лимиттері (Ready 5, In Progress 3, Code Review 2, Testing 2), "
        "ауысу ережелері, DoR (5 критерий) және DoD (6 критерий).",
        f"**Бірінші спринт** ({s1['scope_count']} тапсырма) орындалды: {s1['throughput']} тапсырма аяқталды ({fmt_pct(s1['completion_pct'])}), "
        "Sprint Review және Retrospective өткізілді.",
        f"**Ағын метрикалары** тапсырма тарихынан автоматты есептелді: Throughput {s1['throughput']}, Average CT {fmt(ct1['avg_days'])} күн, "
        f"P85 {fmt(ct1['p85_days'])} күн (nearest-rank), орташа WIP {fmt(s1['wip']['avg_eod'])}. CFD мен алгоритм тар орынның "
        f"**{bn_name}** кезеңі екенін көрсетті.",
        f"**Екінші спринтте** ретроспектива әрекеті қолданылды: Throughput {s2['throughput']}-ге өсті, аяқталу үлесі {fmt_pct(s2['completion_pct'])}, "
        f"орташа WIP {fmt(s2['wip']['avg_eod'])}, Testing кезегі {fmt(t2['avg_eod'])}.",
        f"**Ретроспектива хаттамасы** дайындалды, дәл бір SMART әрекет қабылданды; оның нәтижесі — Testing кезегінің "
        f"{fmt_pct(ev['reduction_pct'])}-ға азаюы (мақсат ≥ 30%).",
    ])
    p("**Негізгі сабақтар:** (1) WIP лимитін тек белгілеу емес, бақылау керек — бұзылу тар орынның ерте белгісі; (2) бастағанды аяқтау жаңасын "
      "бастаудан маңызды — Sprint 1-де аяқталмаған жұмыс Sprint 2-нің Cycle Time-на «қарыз» болып түсті; (3) тестілеу — бүкіл "
      "команданың жауапкершілігі; (4) метрикаларды код арқылы есептеу нәтижені тексерілетін және қайталанатын етеді.")
    note(meta["simulation_disclaimer"])
    qa("Жұмыстың барлық нәтижелері жинақталып, бағаланды.",
       "Қорытынды сандар есептің алдыңғы бөлімдеріндегі және Dashboard-тағы мәндермен бірдей дерек көзінен (metrics.json) алынды.",
       "Жұмыс істейтін Dashboard, тапсырмалар базасы, метрика коды, графиктер, ретроспектива хаттамасы және DOCX/PDF есеп дайын.",
       "Ағынды басқару шешімдері метрикада бірден көрінеді — бұл Agile-дың эмпиризм қағидасын растайды.",
       "Мақсатқа жетілді; келесі қадам — Sprint 3-те CH-209 аяқтау және адалдық бағдарламасы мен өзіммен алып кету функцияларын іске асыру.")

    # ------------------------------------------------------------------ Қосымшалар
    B.append({"type": "pagebreak"})
    h1("А қосымшасы. Тапсырмалар картасы: User Story және Acceptance Criteria")
    for sid, s in (("1", s1), ("2", s2)):
        h2(f"Sprint {sid}")
        for tid in s["scope"]:
            t = by_id[tid]
            if sid == "2" and t["sprint"] == 1:
                continue
            h3(f"{t['id']} — {t['title']}")
            p(f"**Орындаушы:** {name(t['assignee'])} · **Шолушы:** {name(t['reviewer'])} · **Басымдық:** {t['priority']} · "
              f"**Story Points:** {t['story_points']} · **Тәуелділіктер:** {ids([d['id'] + ' (' + d['type'] + ')' for d in t['depends_on']])}")
            p(f"**User Story:** {t['user_story']}")
            p("**Acceptance Criteria:**")
            numbered(t["acceptance_criteria"])
    h2("Product Backlog (Sprint 3 үміткерлері)")
    table(["ID", "Тапсырма", "Орындаушы", "Басымдық", "SP", "DoR"],
          [[t["id"], t["title"], short(t["assignee"]), t["priority"], str(t["story_points"]),
            "✓" if all(t["dor"].values()) else "✗ (" + ", ".join(k for k, v in t["dor"].items() if not v) + ")"] for t in backlog_items],
          "21-кесте. Қалған Product Backlog", [1.4, 6.6, 2.0, 1.8, 0.9, 4.3])
    h1("Б қосымшасы. Жоба файлдары")
    table(["Файл", "Мазмұны"], [
        ["lab09/data/tasks.json", "Екі спринттің тапсырмалар базасы және қозғалыс тарихы (жалғыз дерек көзі)"],
        ["lab09/data/project.json", "Команда, бағандар, WIP лимиттері, DoR/DoD, спринттер, Review, ретроспектива"],
        ["lab09/scripts/metrics.py", "Метрикаларды есептейтін Python коды"],
        ["lab09/dashboard/js/metrics.js", "Dashboard-тағы бірдей JS метрика қозғалтқышы"],
        ["lab09/scripts/verify.py", "Соңғы тексеру: деректердің сәйкестігі, JS = Python, есеп = Dashboard"],
        ["lab09/output/metrics.json", "Есептелген барлық метрика"],
        ["lab09/output/csv/*.csv", "Тапсырмалар, тарих, CFD және салыстыру CSV форматында"],
        ["lab09/output/charts/*.png", "CFD, Cycle Time, Throughput, WIP, Age және салыстырмалы графиктер"],
        ["lab09/output/report/*", "Осы есептің DOCX, PDF, HTML және Markdown нұсқалары"],
        ["lab09/output/retrospective.md", "Ретроспектива хаттамасы"],
        ["lab09/output/verification.md", "Соңғы тексерудің нәтижесі (verify.py)"],
        ["lab09/dashboard/index.html", "Интерактивті Dashboard (10 бөлім, Kanban тақтасы)"],
        ["lab09/README.md, lab09/run.sh", "Іске қосу нұсқаулығы және бір командалық іске қосу скрипті"],
    ], "22-кесте. Нәтижелер файлдары", [6, 11])
    return B


def retro_blocks(project, metrics):
    """Ретроспектива хаттамасы (есепте де, бөлек файлда да қолданылады)."""
    COL_NAMES.update({c["id"]: c["name"] for c in project["columns"]})
    MEMBERS.update({m["id"]: m for m in project["team"]})
    retro = project["retrospectives"][0]
    action = retro["actions"][0]
    s1 = metrics["sprints"][str(retro["sprint"])]
    bn = s1["bottleneck"]
    out = []
    out.append({"type": "p", "text": f"**Хаттама № {retro['id']}.** Sprint {retro['sprint']} ретроспективасы. **Күні:** {dt(retro['date'])}. "
                                     f"**Фасилитатор:** {name(retro['facilitator'])}. **Қатысушылар:** {', '.join(name(x) for x in retro['participants'])}. "
                                     f"**Форматы:** {retro['format']}."})
    out.append({"type": "h3", "text": "1. Не жақсы орындалды?"})
    out.append({"type": "bullets", "items": retro["went_well"]})
    out.append({"type": "h3", "text": "2. Қандай мәселелер болды?"})
    out.append({"type": "bullets", "items": retro["problems"]})
    out.append({"type": "h3", "text": "3. Қай кезеңде тар орын анықталды?"})
    lim = s1["column_stats"][retro["bottleneck_stage"]]["wip_limit"]
    out.append({"type": "p", "text": f"**{col(retro['bottleneck_stage'])}.** Дәлел (тарихтан автоматты есептелді): шыңы {s1['testing']['peak']} "
                                     f"тапсырма (WIP лимиті {lim}), күн соңындағы орташа {fmt(s1['testing']['avg_eod'])}, лимит {bn['violations']} рет бұзылды, "
                                     f"лимиттен асқан уақыт {fmt(bn['over_limit_hours'])} сағ."})
    out.append({"type": "h3", "text": "4. Неліктен бұл мәселе пайда болды?"})
    out.append({"type": "bullets", "items": retro["root_causes"]})
    out.append({"type": "h3", "text": "5. Қандай өзгеріс қабылданды? (дәл бір негізгі әрекет)"})
    out.append({"type": "p", "text": f"**{action['id']}: {action['title']}.** {action['description']}"})
    out.append({"type": "table", "headers": ["SMART", "Сипаттамасы"],
                "rows": [[k, v] for k, v in action["smart"].items()], "caption": "SMART талдауы", "widths": [1.5, 15.5]})
    out.append({"type": "h3", "text": "6. Әрекет иесі кім?"})
    out.append({"type": "p", "text": f"{name(action['owner'])} ({MEMBERS[action['owner']]['role']})."})
    out.append({"type": "h3", "text": "7. Орындау мерзімі қандай?"})
    out.append({"type": "p", "text": f"Sprint {action['applies_to_sprint']} бойы ({date_only(project['sprints'][1]['start'])} – {date_only(project['sprints'][1]['end'])}); "
                                     f"нәтиже {dt(action['due'])} Sprint Review-де тексеріледі."})
    out.append({"type": "h3", "text": "8. Өзгерістің тиімділігі қалай өлшенеді?"})
    m = action["metric"]
    out.append({"type": "p", "text": f"Негізгі метрика: **{m['name']}**. Мақсат: Sprint 1-мен салыстырғанда кемінде {m['target_reduction_pct']}%-ға азаю, "
                                     f"яғни ≤ {fmt(metrics['action_evaluation']['threshold_value'])}. Дерек көзі: {m['source']}. Формула: "
                                     "(Sprint 1 − Sprint 2) / Sprint 1 · 100%. Қосымша бақыланады: Testing WIP лимитінің бұзылуы, Testing-те болу уақыты, "
                                     "Testing → Done ауысуына әзірлеушінің қатысу үлесі."})
    ev = metrics["action_evaluation"]
    out.append({"type": "note", "text": f"Тексеру нәтижесі (Sprint 2 соңы): {fmt(ev['before'])} → {fmt(ev['after'])}, азаю {fmt_pct(ev['reduction_pct'])} — "
                                        + ("мақсатқа жетті." if ev["achieved"] else "мақсатқа жетпеді.")})
    return out
