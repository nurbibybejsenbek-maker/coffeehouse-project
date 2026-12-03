"""№9 зертханалық жұмыстың соңғы тексерісі.

    lab09/.venv/bin/python lab09/scripts/verify.py

Тексеріледі: тапсырмалар тарихының дұрыстығы (хронология, ауысу ережелері, DoR,
тәуелділіктер, жұмыс уақыты), екі спринттің бір-бірімен сәйкестігі, ретроспективада
дәл бір әрекет, JS = Python метрикалары, CSV тарихынан қайта есептеу, есептегі
сандар = Dashboard сандары, барлық нәтиже файлдарының бар-жоғы.
Нәтиже output/verification.md файлына жазылады. Кемінде бір тексеріс өтпесе, exit code = 1.
"""
from __future__ import annotations

import copy
import csv
import json
import math
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import metrics as M  # noqa: E402

REPORT_DIR = M.OUTPUT_DIR / "report"
REPORT_BASENAME = "Lab09_CoffeeHouse_Report"
DASH_DATA = M.ROOT / "dashboard" / "data" / "lab9-data.js"
LATE_STATES = {"code_review", "testing", "done"}

results: list[tuple[bool, str, str]] = []


def check(ok: bool, title: str, detail: str = ""):
    results.append((bool(ok), title, detail))


def deep_diff(a, b, path="m", out=None, tol=1e-9):
    out = [] if out is None else out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                out.append(f"{path}.{k} (жоқ)")
            else:
                deep_diff(a[k], b[k], f"{path}.{k}", out, tol)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            out.append(f"{path} (ұзындық {len(a)} ≠ {len(b)})")
        for i, (x, y) in enumerate(zip(a, b)):
            deep_diff(x, y, f"{path}[{i}]", out, tol)
    elif isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool) and not isinstance(b, bool):
        if not math.isclose(a, b, rel_tol=tol, abs_tol=tol):
            out.append(f"{path} ({a} ≠ {b})")
    elif isinstance(a, str) and isinstance(b, str) and a != b:
        try:
            if datetime.fromisoformat(a) == datetime.fromisoformat(b):
                return out
        except ValueError:
            pass
        out.append(f"{path} ({a!r} ≠ {b!r})")
    elif type(a) is not type(b) or (not isinstance(a, (str, int, float)) and a != b):
        out.append(f"{path} ({a!r} ≠ {b!r})")
    return out


def count_leaves(x):
    if isinstance(x, dict):
        return sum(count_leaves(v) for v in x.values())
    if isinstance(x, list):
        return sum(count_leaves(v) for v in x)
    return 1


def comparable(m):
    return {"sprints": m["sprints"], "comparison": m["comparison"], "action_evaluation": m["action_evaluation"]}


def fmt(x, nd=2):
    if x is None:
        return "—"
    if float(x).is_integer():
        return str(int(x))
    return f"{M.r2(x):.{nd}f}".replace(".", ",")


# ------------------------------------------------------------------ data checks
def check_data(project, tasks):
    by_id = {t["id"]: t for t in tasks}
    team = {m["id"] for m in project["team"]}
    allowed = {(r["from"], r["to"]) for r in project["transitions"]}
    ws, we = project["workday"]["start"], project["workday"]["end"]

    bad_order, bad_trans, bad_hours, bad_people = [], [], [], []
    for t in tasks:
        hist = t["history"]
        times = [M.parse_ts(e["at"]) for e in hist]
        if times != sorted(times) or len(set(times)) != len(times):
            bad_order.append(t["id"])
        if hist[0]["to"] != "backlog":
            bad_trans.append(f"{t['id']}: бірінші күй {hist[0]['to']}")
        for prev, e in zip(hist, hist[1:]):
            if (prev["to"], e["to"]) not in allowed:
                bad_trans.append(f"{t['id']}: {prev['to']}→{e['to']}")
        for at, e in zip(times, hist):
            hm = at.strftime("%H:%M")
            if at.weekday() >= 5 or not (ws <= hm <= we):
                bad_hours.append(f"{t['id']} {e['at']}")
            if not e["by"] or not set(e["by"]) <= team:
                bad_people.append(f"{t['id']} {e['at']}")
    check(not bad_order, "Әр тапсырманың тарихы хронологиялық ретте, уақыттар қайталанбайды", ", ".join(bad_order) or f"{len(tasks)} тапсырма")
    check(not bad_trans, "Барлық ауысу Kanban ережелерімен рұқсат етілген, тарих Product Backlog-тан басталады",
          ", ".join(bad_trans) or f"{sum(len(t['history']) - 1 for t in tasks)} ауысу тексерілді")
    check(not bad_hours, "Барлық оқиға жұмыс күндері 09:00–18:00 аралығында", ", ".join(bad_hours[:5]))
    check(not bad_people, "Әр оқиғаның орындаушысы — команда мүшесі", ", ".join(bad_people[:5]))

    rev = [t["id"] for t in tasks if t["reviewer"] == t["assignee"] or t["reviewer"] not in team or t["assignee"] not in team]
    check(not rev, "Әр тапсырмада орындаушы мен шолушы — әртүрлі команда мүшелері", ", ".join(rev) or "барлығы дұрыс")

    dor_ids = [d["id"] for d in project["dor"]]
    dor_bad = [t["id"] for t in tasks if M.first_at(t, "ready") and not all(t["dor"].get(k) for k in dor_ids)]
    dor_blocked = [t["id"] for t in tasks if not all(t["dor"].get(k) for k in dor_ids)]
    check(len(dor_ids) == 5 and not dor_bad, "Ready бағанына өткен әр тапсырма DoR-дың 5 критерийін толық орындайды",
          ", ".join(dor_bad) or f"DoR орындалмаған тапсырмалар Backlog-та қалды: {', '.join(dor_blocked) or '—'}")
    check(len(project["dod"]) == 6, "DoR — 5 критерий, DoD — 6 критерий", f"DoR {len(dor_ids)}, DoD {len(project['dod'])}")

    hard_bad, soft_bad, n_deps = [], [], 0
    for t in tasks:
        ip, dn = M.first_at(t, "in_progress"), M.first_at(t, "done")
        for d in t["depends_on"]:
            n_deps += 1
            dep = by_id.get(d["id"])
            if dep is None:
                hard_bad.append(f"{t['id']}→{d['id']} (жоқ)")
                continue
            if d["type"] == "hard" and ip and M.status_at(dep, ip) not in LATE_STATES:
                hard_bad.append(f"{t['id']}→{d['id']}")
            if d["type"] == "soft" and dn:
                ddn = M.first_at(dep, "done")
                if ddn is None or ddn > dn:
                    soft_bad.append(f"{t['id']}→{d['id']}")
    check(not hard_bad, "«Hard» тәуелділіктер: тапсырма басталғанда тәуелді тапсырма кемінде Code Review-да", ", ".join(hard_bad) or f"{n_deps} тәуелділік тексерілді")
    check(not soft_bad, "«Soft» тәуелділіктер: тапсырма тәуелді тапсырмадан бұрын Done болмайды", ", ".join(soft_bad) or "бұзылу жоқ")
    owners = {by_id[d["id"]]["assignee"] for t in tasks for d in t["depends_on"] if by_id[d["id"]]["assignee"] != t["assignee"]}
    check(len(owners) == 3, "Тәуелділіктер адамдар арасында (үш қатысушы да біреуге тәуелді немесе біреуді күттіреді)",
          ", ".join(sorted(owners)))


def check_sprints(project, tasks, metrics):
    s1p, s2p = project["sprints"]
    s1, s2 = metrics["sprints"]["1"], metrics["sprints"]["2"]
    for s in (s1, s2):
        info = ", ".join(f"{m['short']}: {s['per_person'][m['id']]['task_count']} тапсырма" for m in project["team"])
        active = all(any(m["id"] in e["by"] for d in s["daily_log"] for e in d["events"]) for m in project["team"])
        check(all(s["per_person"][m["id"]]["task_count"] > 0 for m in project["team"]) and active,
              f"{s['name']}: үш қатысушының да тапсырмасы және қозғалыс тарихында белсенділігі бар", info)
    nc = sorted(x["id"] for x in s1["not_completed"])
    check(nc == sorted(s2p.get("carry_over", [])), "Sprint 1 аяқталмаған тапсырмалары = Sprint 2-ге ауысқан тапсырмалар", ", ".join(nc))
    check(set(s2p.get("carry_over", [])) <= set(s2p["scope"]), "Ауысқан тапсырмалар Sprint 2 ауқымына кірген", ", ".join(s2p["carry_over"]))
    gap = [f"{t['id']} {e['at']}" for t in tasks for e in t["history"]
           if M.parse_ts(s1p["end"]) < M.parse_ts(e["at"]) < M.parse_ts(s2p["start"]) and e["to"] != "backlog"]
    check(not gap, "Спринттер арасында (демалыс күндері) ағын қозғалысы жоқ", ", ".join(gap) or f"{s1p['end']} – {s2p['start']}")
    late = [f"{t['id']} {e['at']}" for t in tasks for e in t["history"] if M.parse_ts(e["at"]) > M.parse_ts(s2p["end"])]
    check(not late, "Sprint 2 аяқталғаннан кейін сақталған оқиға жоқ (тікелей тақта өзгерістері метрикаға әсер етпейді)", ", ".join(late))
    backlog = [t["id"] for t in tasks if t["sprint"] is None]
    in_scope = set(s1p["scope"]) | set(s2p["scope"])
    check(not (set(backlog) & in_scope) and all(M.status_at(by_id_t, M.parse_ts(s2p["end"])) in ("backlog", "ready")
                                                 for by_id_t in tasks if by_id_t["id"] in backlog),
          "Sprint 3 Product Backlog тапсырмалары спринттерге кірмеген және басталмаған", ", ".join(backlog))

    retro = project["retrospectives"][0]
    acts = retro["actions"]
    a = acts[0] if acts else {}
    smart = a.get("smart", {})
    check(len(acts) == 1 and s2p.get("policy_change") == a.get("id"),
          "Ретроспективада дәл бір негізгі әрекет және ол Sprint 2-де қолданылған", f"әрекет саны {len(acts)}, policy_change = {s2p.get('policy_change')}")
    check(a.get("owner") == "nazgul" and all(smart.get(k) for k in "SMART"),
          "Әрекеттің жауаптысы — Естемес Назгүл, SMART-тың 5 компоненті толтырылған", f"owner = {a.get('owner')}, SMART = {''.join(k for k in 'SMART' if smart.get(k))}")
    ev = metrics["action_evaluation"]
    recomputed = (s1["testing"]["avg_eod"] - s2["testing"]["avg_eod"]) / s1["testing"]["avg_eod"] * 100
    check(math.isclose(recomputed, ev["reduction_pct"]) and ev["achieved"] == (recomputed >= ev["target_reduction_pct"]),
          "Әрекеттің нәтижесі метрика арқылы тексерілген (Testing кезегінің азаюы)",
          f"{fmt(ev['before'])} → {fmt(ev['after'])}, −{fmt(recomputed, 1)}% (мақсат ≥{ev['target_reduction_pct']}%), "
          f"{'орындалды' if ev['achieved'] else 'орындалмады'}")


# ------------------------------------------------------------------ metric checks
def check_metrics(project, tasks, metrics):
    saved = json.loads((M.OUTPUT_DIR / "metrics.json").read_text(encoding="utf-8"))
    diff = deep_diff(comparable(metrics), comparable(saved))
    check(not diff, "output/metrics.json деректерден қайта есептелген нәтижемен бірдей (қолмен өзгертілмеген)",
          "; ".join(diff[:3]) or f"{count_leaves(comparable(metrics))} өріс")

    try:
        out = subprocess.run(["node", str(M.ROOT / "scripts" / "js_metrics.cjs")], capture_output=True, text=True, check=True, timeout=60).stdout
        js = json.loads(out)
        diff = deep_diff(comparable(metrics), comparable(js))
        check(not diff, "Dashboard JS қозғалтқышы (metrics.js) = Python қозғалтқышы (metrics.py)",
              "; ".join(diff[:3]) or f"{count_leaves(comparable(metrics))} өріс, айырмашылық 0")
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as e:
        check(False, "Dashboard JS қозғалтқышы (metrics.js) = Python қозғалтқышы (metrics.py)", f"Node.js іске қосылмады: {e}")

    hist = {}
    with (M.OUTPUT_DIR / "csv" / "task_history.csv").open(encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            hist.setdefault(row["task_id"], []).append({"to": row["to_status"], "at": row["at"], "by": row["by"].split(";"), "note": row["note"]})
    tasks_csv = copy.deepcopy(tasks)
    for t in tasks_csv:
        t["history"] = hist.get(t["id"], [])
    diff = deep_diff(comparable(metrics), comparable(M.compute_all(project, tasks_csv)))
    check(not diff, "CSV тарихынан (task_history.csv) қайта есептелген метрикалар бірдей", "; ".join(diff[:3]) or "айырмашылық 0")

    text = DASH_DATA.read_text(encoding="utf-8")
    payload = json.loads(text[text.index("=") + 1:].rstrip().rstrip(";"))
    diff = deep_diff(comparable(metrics), comparable(payload["pyMetrics"]))
    check(not diff and payload["tasks"] == tasks and payload["project"] == project,
          "Dashboard-қа енгізілген деректер (lab9-data.js) ағымдағы деректер мен метрикаларға сәйкес", "; ".join(diff[:3]) or f"жасалған: {payload['generated_at']}")

    s1, s2 = metrics["sprints"]["1"], metrics["sprints"]["2"]
    ct = s1["cycle_time"]
    hours = sorted(v["hours"] for v in ct["values"])
    k = math.ceil(0.85 * len(hours))
    check(math.isclose(hours[k - 1] / 24, ct["p85_days"]) and k == ct["p85_rank"],
          "P85 nearest-rank әдісімен есептелген (k = ⌈0,85·n⌉)", f"Sprint 1: n = {len(hours)}, k = {k}, P85 = {fmt(ct['p85_days'])} күн")
    for s in (s1, s2):
        cfd_ok = all(sum(c["counts"].values()) == s["scope_count"] for c in s["cfd"]) and \
            all(a["counts"]["done"] <= b["counts"]["done"] for a, b in zip(s["cfd"], s["cfd"][1:]))
        check(cfd_ok and s["cfd"][-1]["counts"]["done"] - s["cfd"][0]["counts"]["done"] == s["throughput"],
              f"{s['name']}: CFD күн сайынғы сандардан құрылған, Done жолағы кемімейді, өсімі = Throughput",
              f"{len(s['cfd'])} сурет, Throughput = {s['throughput']}")
    return s1, s2


def check_report(metrics):
    s1, s2 = metrics["sprints"]["1"], metrics["sprints"]["2"]
    ev = metrics["action_evaluation"]
    needles = [
        f"Throughput = {s1['throughput']} тапсырма",
        f"{fmt(s1['cycle_time']['avg_days'])} күн",
        f"P85 = {fmt(s1['cycle_time']['p85_days'])} күн",
        f"{fmt(s2['cycle_time']['p85_days'])} күн",
        f"{fmt(s2['cycle_time_new']['avg_days'])} күн",
        f"{ev['reduction_pct']:.1f}%".replace(".", ","),
        f"Орташа WIP (18:00) = {fmt(s1['wip']['avg_eod'])}",
    ]
    md = (REPORT_DIR / f"{REPORT_BASENAME}.md").read_text(encoding="utf-8")
    html = (REPORT_DIR / f"{REPORT_BASENAME}.html").read_text(encoding="utf-8")
    import html as html_lib
    html_text = html_lib.unescape(re.sub(r"<[^>]+>", "", html))
    miss = [n for n in needles if n not in md or n not in html_text]
    check(not miss, "Есептегі негізгі сандар Dashboard метрикаларымен бірдей (MD, HTML)", "; ".join(miss) or " · ".join(needles))
    disclaimer = "Бұл зертханалық жұмыстағы екі спринттің жұмысы демонстрациялық ортада симуляцияланды"
    check(disclaimer in md, "Есепте симуляция туралы ескерту бар", disclaimer + "…")
    h1 = re.findall(r"^## (\d+)\. ", md, flags=re.M)
    check(len(h1) == 19 and h1 == [str(i) for i in range(1, 20)], "Есеп құрылымы: титул беті + 19 нөмірленген бөлім = 20 бөлім",
          f"нөмірленген бөлімдер: {len(h1)}")

    from docx import Document
    doc = Document(str(REPORT_DIR / f"{REPORT_BASENAME}.docx"))
    doc_text = "\n".join(p.text for p in doc.paragraphs) + "\n" + "\n".join(
        c.text for tb in doc.tables for r in tb.rows for c in r.cells)
    images = len(doc.inline_shapes)
    miss = [n for n in needles if n not in doc_text]
    check(not miss and images >= 15, "DOCX ашылады, графиктер мен кестелер бар, сандар сәйкес",
          "; ".join(miss) or f"{len(doc.tables)} кесте, {images} сурет")

    import pypdfium2 as pdfium
    pdf = pdfium.PdfDocument(str(REPORT_DIR / f"{REPORT_BASENAME}.pdf"))
    pdf_text = "\n".join(pdf[i].get_textpage().get_text_range() for i in range(len(pdf)))
    pdf_norm = re.sub(r"\s+", " ", pdf_text)
    miss = [n for n in needles if n not in pdf_norm]
    check(len(pdf) >= 20 and not miss, "PDF ашылады, сандар сәйкес", "; ".join(miss) or f"{len(pdf)} бет")


def check_files():
    expected = [
        "data/project.json", "data/tasks.json",
        "scripts/metrics.py", "scripts/charts.py", "scripts/export_csv.py", "scripts/build.py", "scripts/verify.py",
        "dashboard/index.html", "dashboard/js/app.js", "dashboard/js/metrics.js", "dashboard/css/styles.css",
        "dashboard/vendor/chart.umd.min.js", "dashboard/data/lab9-data.js",
        "output/metrics.json", "output/retrospective.md",
        *[f"output/report/{REPORT_BASENAME}.{e}" for e in ("md", "html", "docx", "pdf")],
        *[f"output/csv/{n}.csv" for n in ("tasks", "task_history", "sprint1_tasks", "sprint2_tasks", "cfd_sprint1", "cfd_sprint2",
                                          "wip_hourly_sprint1", "wip_hourly_sprint2", "throughput_sprint1", "throughput_sprint2", "comparison")],
        *[f"output/charts/{n}.png" for n in ("cfd_sprint1", "cfd_sprint2", "cycle_time_sprint1", "cycle_time_sprint2",
                                             "throughput_sprint1", "throughput_sprint2", "wip_sprint1", "wip_sprint2",
                                             "cycle_time_distribution", "work_item_age", "comparison_metrics", "comparison_testing",
                                             "comparison_cfd", "comparison_throughput", "comparison_cycle_time")],
    ]
    missing = [p for p in expected if not (M.ROOT / p).is_file() or (M.ROOT / p).stat().st_size == 0]
    check(not missing, "Барлық нәтиже файлы бар және бос емес", ", ".join(missing) or f"{len(expected)} файл")


def main():
    project, tasks = M.load_data()
    metrics = M.compute_all(project, tasks)
    steps = [("data", lambda: check_data(project, tasks)), ("sprints", lambda: check_sprints(project, tasks, metrics)),
             ("metrics", lambda: check_metrics(project, tasks, metrics)), ("report", lambda: check_report(metrics)),
             ("files", check_files)]
    for name, fn in steps:
        try:
            fn()
        except Exception as e:  # тексерістің өзі құласа да, есепке жазылады
            check(False, f"Тексеріс блогы «{name}» орындалмады", f"{type(e).__name__}: {e}")

    passed = sum(ok for ok, _, _ in results)
    lines = ["# Соңғы тексеру нәтижесі — №9 зертханалық жұмыс (CoffeeHouse)", "",
             f"Тексерілген уақыт: {datetime.now(timezone.utc).isoformat(timespec='seconds')}  ",
             f"Нәтиже: **{passed} / {len(results)}** тексерістен өтті.", "",
             "| # | Нәтиже | Тексеріс | Мәлімет |", "|---|---|---|---|"]
    for i, (ok, title, detail) in enumerate(results, 1):
        lines.append(f"| {i} | {'✅' if ok else '❌'} | {title} | {detail.replace('|', '/')} |")
    (M.OUTPUT_DIR / "verification.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    for ok, title, detail in results:
        print(f"{'✓' if ok else '✗'} {title}" + (f"  [{detail}]" if detail else ""))
    print(f"\n{passed}/{len(results)} тексерістен өтті → output/verification.md")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
