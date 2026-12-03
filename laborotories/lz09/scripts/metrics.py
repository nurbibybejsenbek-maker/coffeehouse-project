"""CoffeeHouse №9 зертханалық жұмыс: ағын метрикаларын есептеу модулі.

Барлық метрика тек data/tasks.json ішіндегі қозғалыс тарихынан есептеледі.
Ешбір нәтиже қолмен енгізілмейді. Дәл осы алгоритм dashboard/js/metrics.js-те
JavaScript-те қайталанған; scripts/verify.py екі нәтижені салыстырады.

Анықтамалар:
  Cycle Time  = t(алғаш Done) − t(алғаш In Progress), күнтізбелік уақыт.
  Throughput  = спринт терезесінде [start; end] Done күйіне жеткен тапсырмалар саны.
  P85         = nearest-rank әдісі: k = ⌈0,85·n⌉, сұрыпталған қатардың k-шы мәні.
  WIP         = In Progress + Code Review + Testing бағандарындағы тапсырмалар саны.
  Work Item Age = t(өлшеу сәті) − t(алғаш In Progress), аяқталмаған тапсырмалар үшін.
  CFD         = әр жұмыс күнінің 18:00 кезіндегі әр бағандағы тапсырмалар саны.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "output"

COLUMN_ORDER = ["backlog", "ready", "in_progress", "code_review", "testing", "done"]
WIP_STATES = ["in_progress", "code_review", "testing"]
FLOW_STAGES = ["ready", "in_progress", "code_review", "testing"]
WEEKDAYS_KK = ["Дс", "Сс", "Ср", "Бс", "Жм", "Сн", "Жк"]
SAMPLE_STEP_MIN = 15
BACKWARD = {("testing", "in_progress"), ("code_review", "in_progress"), ("ready", "backlog")}
SAME_TOLERANCE_PCT = 2.0  # |өзгеріс| < 2% болса, көрсеткіш «өзгеріссіз» деп саналады


def parse_ts(value: str) -> datetime:
    return datetime.fromisoformat(value)


def r2(x):
    """Екі таңбаға дейін дөңгелектеу (half-up), JS-тегі r2 функциясымен бірдей."""
    if x is None:
        return None
    return math.floor(x * 100 + 0.5) / 100


def hours_between(a: datetime, b: datetime) -> float:
    return (b - a).total_seconds() / 3600.0


def iso(dt: datetime) -> str:
    return dt.isoformat()


def day_label(day: str) -> str:
    d = datetime.fromisoformat(day)
    return f"{WEEKDAYS_KK[d.weekday()]} {d.strftime('%d.%m')}"


def load_data():
    project = json.loads((DATA_DIR / "project.json").read_text(encoding="utf-8"))
    tasks = json.loads((DATA_DIR / "tasks.json").read_text(encoding="utf-8"))["tasks"]
    return project, tasks


def events_of(task):
    evs = [(parse_ts(e["at"]), e) for e in task["history"]]
    evs.sort(key=lambda x: x[0])
    return evs


def status_at(task, t: datetime):
    st = None
    for at, e in events_of(task):
        if at <= t:
            st = e["to"]
        else:
            break
    return st


def first_at(task, state: str):
    for at, e in events_of(task):
        if e["to"] == state:
            return at
    return None


def counts_at(tasks, t: datetime):
    c = {col: 0 for col in COLUMN_ORDER}
    for task in tasks:
        st = status_at(task, t)
        if st is not None:
            c[st] += 1
    return c


def percentile_nearest_rank(values, p):
    if not values:
        return None, None
    s = sorted(values)
    k = max(1, math.ceil(p / 100.0 * len(s)))
    return s[k - 1], k


def percentile_linear(values, p):
    if not values:
        return None
    s = sorted(values)
    pos = (len(s) - 1) * p / 100.0
    lo, hi = math.floor(pos), math.ceil(pos)
    return s[lo] + (s[hi] - s[lo]) * (pos - lo)


def median(values):
    if not values:
        return None
    s = sorted(values)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def ct_stats(items):
    """items: [(task_id, ct_hours)]"""
    hours = [h for _, h in items]
    if not hours:
        return {"n": 0, "avg_days": None, "median_days": None, "p85_days": None, "p85_rank": None,
                "p85_linear_days": None, "min_days": None, "max_days": None, "values": []}
    p85, k = percentile_nearest_rank(hours, 85)
    srt = sorted(items, key=lambda x: (x[1], x[0]))
    return {
        "n": len(hours),
        "avg_days": sum(hours) / len(hours) / 24,
        "median_days": median(hours) / 24,
        "p85_days": p85 / 24,
        "p85_rank": k,
        "p85_linear_days": percentile_linear(hours, 85) / 24,
        "min_days": min(hours) / 24,
        "max_days": max(hours) / 24,
        "values": [{"id": i, "hours": h, "days": h / 24} for i, h in srt],
    }


def working_samples(sprint, step_min=SAMPLE_STEP_MIN, include_end=False, workday=("09:00", "18:00")):
    out = []
    for day in sprint["days"]:
        t = parse_ts(f"{day}T{workday[0]}:00+05:00")
        end = parse_ts(f"{day}T{workday[1]}:00+05:00")
        while t < end or (include_end and t == end):
            out.append(t)
            t += timedelta(minutes=step_min)
    return out


def snapshot_times(sprint, workday_end="18:00"):
    snaps = [(parse_ts(sprint["start"]), "Басы")]
    for day in sprint["days"]:
        snaps.append((parse_ts(f"{day}T{workday_end}:00+05:00"), day_label(day)))
    return snaps


def compute_sprint(project, tasks, sprint):
    by_id = {t["id"]: t for t in tasks}
    members = {m["id"]: m for m in project["team"]}
    devs = {m["id"] for m in project["team"] if "Frontend" in m["role"] or "Backend" in m["role"]}
    wip_limits = {c["id"]: c["wip"] for c in project["columns"]}
    scope = [by_id[i] for i in sprint["scope"]]
    start, end = parse_ts(sprint["start"]), parse_ts(sprint["end"])
    workday = (project["workday"]["start"], project["workday"]["end"])
    carry = set(sprint.get("carry_over", []))

    # --- тапсырмалар кестесі ---
    rows = []
    completed, ct_all, ct_new = [], [], []
    for t in scope:
        ip, dn = first_at(t, "in_progress"), first_at(t, "done")
        done_in = dn is not None and start <= dn <= end
        st_end = status_at(t, end)
        ct_h = hours_between(ip, dn) if (ip and dn) else None
        age_h = hours_between(ip, end) if (ip and st_end in WIP_STATES) else None
        row = {
            "id": t["id"], "title": t["title"], "assignee": t["assignee"], "priority": t["priority"],
            "story_points": t["story_points"], "carried_over": t["id"] in carry,
            "start": iso(ip) if ip else None, "done": iso(dn) if dn else None,
            "completed_in_sprint": done_in, "status_end": st_end,
            "started_in_sprint": ip is not None and ip >= start,
            "cycle_time_hours": ct_h if done_in else None,
            "cycle_time_days": (ct_h / 24) if (done_in and ct_h is not None) else None,
            "age_end_hours": age_h, "age_end_days": (age_h / 24) if age_h is not None else None,
        }
        rows.append(row)
        if done_in:
            completed.append(t["id"])
            ct_all.append((t["id"], ct_h))
            if row["started_in_sprint"]:
                ct_new.append((t["id"], ct_h))

    # --- throughput ---
    tp_days, cum = [], 0
    for day in sprint["days"]:
        n = sum(1 for r in rows if r["completed_in_sprint"] and r["done"][:10] == day)
        cum += n
        tp_days.append({"date": day, "label": day_label(day), "count": n, "cumulative": cum,
                        "ids": [r["id"] for r in rows if r["completed_in_sprint"] and r["done"][:10] == day]})

    # --- CFD (күн соңындағы суреттер) ---
    cfd = []
    for ts, label in snapshot_times(sprint, workday[1]):
        cfd.append({"t": iso(ts), "label": label, "counts": counts_at(scope, ts)})
    eod = cfd[1:]

    # --- 15 минуттық жұмыс уақыты үлгілері (time-weighted орташа) ---
    samples = [counts_at(scope, s) for s in working_samples(sprint, workday=workday)]
    hourly = []
    for s in working_samples(sprint, step_min=60, include_end=True, workday=workday):
        c = counts_at(scope, s)
        hourly.append({"t": iso(s), "label": f"{day_label(s.date().isoformat())} {s.strftime('%H:%M')}",
                       "wip": sum(c[x] for x in WIP_STATES), **{x: c[x] for x in WIP_STATES}})

    # --- оқиғаларға негізделген шың және WIP лимиті бұзылыстары ---
    win_events = []
    for t in scope:
        for at, e in events_of(t):
            if start < at <= end:
                win_events.append((at, t["id"], e))
    win_events.sort(key=lambda x: (x[0], x[1]))
    check_times = [start] + sorted({at for at, _, _ in win_events})
    peaks = {c: 0 for c in COLUMN_ORDER}
    for ct in check_times:
        c = counts_at(scope, ct)
        for col in COLUMN_ORDER:
            peaks[col] = max(peaks[col], c[col])
    peak_wip = max(sum(counts_at(scope, ct)[x] for x in WIP_STATES) for ct in check_times)
    violations = {c: [] for c in COLUMN_ORDER}
    for at, tid, e in win_events:
        lim = wip_limits.get(e["to"])
        if lim is not None:
            n = counts_at(scope, at)[e["to"]]
            if n > lim:
                violations[e["to"]].append({"t": iso(at), "task": tid, "count": n, "limit": lim})

    column_stats = {}
    for col in COLUMN_ORDER:
        lim = wip_limits.get(col)
        column_stats[col] = {
            "wip_limit": lim,
            "peak": peaks[col],
            "avg_eod": sum(s["counts"][col] for s in eod) / len(eod),
            "tw_avg": sum(s[col] for s in samples) / len(samples),
            "violations": len(violations[col]),
            "violation_events": violations[col],
            "over_limit_hours": (sum(1 for s in samples if lim is not None and s[col] > lim) * SAMPLE_STEP_MIN / 60),
        }

    # --- тар орынды автоматты анықтау ---
    scored = []
    for col in ["in_progress", "code_review", "testing"]:
        cs = column_stats[col]
        lim = cs["wip_limit"]
        scored.append({"stage": col, "peak_ratio": cs["peak"] / lim, "avg_ratio": cs["avg_eod"] / lim,
                       "violations": cs["violations"], "over_limit_hours": cs["over_limit_hours"]})
    scored.sort(key=lambda x: (x["peak_ratio"], x["avg_ratio"], x["violations"]), reverse=True)
    bottleneck = scored[0] if scored[0]["peak_ratio"] > 1 or scored[0]["violations"] > 0 else None

    # --- Testing кезеңінде болу уақыты (спринтте аяқталғандар) ---
    stage_time = {}
    for t in scope:
        evs = events_of(t)
        acc = {c: 0.0 for c in COLUMN_ORDER}
        for i, (at, e) in enumerate(evs):
            nxt = evs[i + 1][0] if i + 1 < len(evs) else end
            if nxt > at:
                acc[e["to"]] += hours_between(at, min(nxt, max(end, at)))
        stage_time[t["id"]] = acc
    testing_times = [stage_time[i]["testing"] for i in completed]
    review_times = [stage_time[i]["code_review"] for i in completed]

    # --- Work Item Age ---
    age_end = [{"id": r["id"], "status": r["status_end"], "age_hours": r["age_end_hours"],
                "age_days": r["age_end_days"], "assignee": r["assignee"]}
               for r in rows if r["age_end_hours"] is not None]
    not_started = [{"id": r["id"], "status": r["status_end"]} for r in rows
                   if r["start"] is None or parse_ts(r["start"]) > end]
    aging_daily = []
    for snap in eod:
        ts = parse_ts(snap["t"])
        items = []
        for t in scope:
            st = status_at(t, ts)
            ip = first_at(t, "in_progress")
            if st in WIP_STATES and ip and ip <= ts:
                items.append({"id": t["id"], "status": st, "age_days": hours_between(ip, ts) / 24})
        aging_daily.append({"label": snap["label"], "t": snap["t"], "items": items})

    # --- rework және бірлескен тестілеу ---
    rework = []
    cross_total, cross_with_dev = 0, 0
    for at, tid, e in win_events:
        prev = None
        for at2, e2 in events_of(by_id[tid]):
            if at2 < at:
                prev = e2["to"]
        if (prev, e["to"]) in BACKWARD:
            rework.append({"task": tid, "t": iso(at), "from": prev, "to": e["to"], "note": e.get("note", "")})
        if prev == "testing" and e["to"] == "done" and by_id[tid]["assignee"] in devs:
            cross_total += 1
            if any(p in devs for p in e["by"]):
                cross_with_dev += 1

    # --- қатысушылар бойынша ---
    per_person = {}
    for mid in members:
        own = [r for r in rows if r["assignee"] == mid]
        own_done = [r for r in own if r["completed_in_sprint"]]
        tests = sum(1 for at, tid, e in win_events if e["to"] == "done" and mid in e["by"])
        reviews = sum(1 for at, tid, e in win_events if e["to"] == "testing" and mid in e["by"])
        per_person[mid] = {
            "tasks": [r["id"] for r in own], "task_count": len(own),
            "done": [r["id"] for r in own_done], "done_count": len(own_done),
            "sp_total": sum(r["story_points"] for r in own),
            "sp_done": sum(r["story_points"] for r in own_done),
            "avg_ct_days": (sum(r["cycle_time_hours"] for r in own_done) / len(own_done) / 24) if own_done else None,
            "testing_participations": tests, "reviews": reviews,
        }

    # --- күндер бойынша қозғалыс журналы ---
    daily_log = []
    for day in sprint["days"]:
        evs = []
        for t in tasks:
            prev = None
            for at, e in events_of(t):
                if at.date().isoformat() == day:
                    evs.append({"t": iso(at), "time": at.strftime("%H:%M"), "task": t["id"], "title": t["title"],
                                "from": prev, "to": e["to"], "by": e["by"], "note": e.get("note", "")})
                prev = e["to"]
        evs.sort(key=lambda x: (x["t"], x["task"]))
        daily_log.append({"date": day, "label": day_label(day), "events": evs})

    sp_scope = sum(t["story_points"] for t in scope)
    sp_done = sum(r["story_points"] for r in rows if r["completed_in_sprint"])
    return {
        "id": sprint["id"], "name": sprint["name"], "goal": sprint["goal"],
        "start": sprint["start"], "end": sprint["end"], "days": sprint["days"],
        "scope": sprint["scope"], "scope_count": len(scope), "carry_over": sorted(carry),
        "tasks": rows,
        "completed": completed,
        "not_completed": [{"id": r["id"], "status": r["status_end"]} for r in rows if not r["completed_in_sprint"]],
        "throughput": len(completed),
        "throughput_per_day": tp_days,
        "throughput_avg_per_day": len(completed) / len(sprint["days"]),
        "completion_pct": len(completed) / len(scope) * 100,
        "sp_scope": sp_scope, "sp_done": sp_done, "sp_completion_pct": sp_done / sp_scope * 100,
        "cycle_time": ct_stats(ct_all),
        "cycle_time_new": ct_stats(ct_new),
        "cfd": cfd,
        "wip": {
            "eod": [{"label": s["label"], "value": sum(s["counts"][x] for x in WIP_STATES)} for s in eod],
            "avg_eod": sum(sum(s["counts"][x] for x in WIP_STATES) for s in eod) / len(eod),
            "tw_avg": sum(sum(s[x] for x in WIP_STATES) for s in samples) / len(samples),
            "peak": peak_wip,
            "limit_total": sum(wip_limits[x] for x in WIP_STATES),
            "hourly": hourly,
        },
        "testing": {
            "eod": [{"label": s["label"], "value": s["counts"]["testing"]} for s in eod],
            "avg_eod": column_stats["testing"]["avg_eod"],
            "tw_avg": column_stats["testing"]["tw_avg"],
            "peak": column_stats["testing"]["peak"],
            "violations": column_stats["testing"]["violations"],
            "over_limit_hours": column_stats["testing"]["over_limit_hours"],
            "avg_time_hours": (sum(testing_times) / len(testing_times)) if testing_times else None,
            "avg_review_hours": (sum(review_times) / len(review_times)) if review_times else None,
        },
        "column_stats": column_stats,
        "bottleneck": bottleneck,
        "bottleneck_ranking": scored,
        "age_end": age_end,
        "not_started": not_started,
        "aging_daily": aging_daily,
        "rework": rework,
        "cross_testing": {"dev_done": cross_total, "with_dev": cross_with_dev,
                          "pct": (cross_with_dev / cross_total * 100) if cross_total else 0.0},
        "per_person": per_person,
        "daily_log": daily_log,
        "stage_time_hours": stage_time,
    }


COMPARISON_DEFS = [
    ("throughput", "Throughput (аяқталған тапсырмалар)", "дана", "higher", lambda s: s["throughput"]),
    ("avg_ct", "Average Cycle Time", "күн", "lower", lambda s: s["cycle_time"]["avg_days"]),
    ("p85_ct", "P85 Cycle Time (nearest-rank)", "күн", "lower", lambda s: s["cycle_time"]["p85_days"]),
    ("avg_ct_new", "Average Cycle Time — спринт ішінде басталғандар", "күн", "lower", lambda s: s["cycle_time_new"]["avg_days"]),
    ("p85_ct_new", "P85 Cycle Time — спринт ішінде басталғандар", "күн", "lower", lambda s: s["cycle_time_new"]["p85_days"]),
    ("avg_wip_eod", "Орташа WIP (күн соңы)", "дана", "lower", lambda s: s["wip"]["avg_eod"]),
    ("avg_wip_tw", "Орташа WIP (жұмыс уақыты бойынша)", "дана", "lower", lambda s: s["wip"]["tw_avg"]),
    ("peak_wip", "Ең үлкен WIP", "дана", "lower", lambda s: s["wip"]["peak"]),
    ("avg_eod_testing", "Testing: күн соңындағы орташа саны", "дана", "lower", lambda s: s["testing"]["avg_eod"]),
    ("peak_testing", "Testing: ең үлкен саны", "дана", "lower", lambda s: s["testing"]["peak"]),
    ("testing_violations", "Testing WIP лимитінің бұзылуы", "рет", "lower", lambda s: s["testing"]["violations"]),
    ("avg_testing_hours", "Testing кезеңінде болудың орташа уақыты", "сағ", "lower", lambda s: s["testing"]["avg_time_hours"]),
    ("completion_pct", "Аяқталған тапсырмалар үлесі", "%", "higher", lambda s: s["completion_pct"]),
    ("sp_completion_pct", "Аяқталған Story Points үлесі", "%", "higher", lambda s: s["sp_completion_pct"]),
    ("cross_testing_pct", "Testing → Done ауысуына әзірлеушінің қатысуы", "%", "higher", lambda s: s["cross_testing"]["pct"]),
    ("rework", "Rework (кері қайтару) саны", "рет", "lower", lambda s: len(s["rework"])),
]


def compare(s1, s2):
    rows = []
    for key, label, unit, better, fn in COMPARISON_DEFS:
        a, b = fn(s1), fn(s2)
        delta = (b - a) if (a is not None and b is not None) else None
        pct = (delta / a * 100) if (delta is not None and a not in (0, None)) else None
        improved = None
        if delta is not None and delta != 0:
            improved = (delta < 0) if better == "lower" else (delta > 0)
        if improved is None or (pct is not None and abs(pct) < SAME_TOLERANCE_PCT):
            trend = "same"
        else:
            trend = "better" if improved else "worse"
        rows.append({"key": key, "label": label, "unit": unit, "better": better,
                     "s1": a, "s2": b, "delta": delta, "pct": pct, "improved": improved, "trend": trend})
    return rows


def evaluate_action(project, sprints):
    retro = project["retrospectives"][0]
    action = retro["actions"][0]
    m = action["metric"]
    s1 = sprints[str(retro["sprint"])]
    s2 = sprints[str(action["applies_to_sprint"])]
    before, after = s1["testing"]["avg_eod"], s2["testing"]["avg_eod"]
    reduction = (before - after) / before * 100 if before else None
    return {
        "action_id": action["id"], "metric_id": m["id"], "metric_name": m["name"],
        "before": before, "after": after, "reduction_pct": reduction,
        "target_reduction_pct": m["target_reduction_pct"],
        "achieved": reduction is not None and reduction >= m["target_reduction_pct"],
        "threshold_value": before * (1 - m["target_reduction_pct"] / 100),
        "supporting": {
            "testing_violations": [s1["testing"]["violations"], s2["testing"]["violations"]],
            "peak_testing": [s1["testing"]["peak"], s2["testing"]["peak"]],
            "avg_testing_hours": [s1["testing"]["avg_time_hours"], s2["testing"]["avg_time_hours"]],
            "cross_testing_pct": [s1["cross_testing"]["pct"], s2["cross_testing"]["pct"]],
        },
    }


def compute_all(project=None, tasks=None):
    if project is None or tasks is None:
        project, tasks = load_data()
    sprints = {str(s["id"]): compute_sprint(project, tasks, s) for s in project["sprints"]}
    return {
        "method": {
            "cycle_time": "Cycle Time = t(алғаш Done) − t(алғаш In Progress); күнтізбелік уақыт, күнмен (сағат / 24).",
            "throughput": "Throughput = спринт терезесінде [басы; соңы] Done күйіне жеткен тапсырмалар саны.",
            "p85": "P85 — nearest-rank әдісі: k = ⌈0,85 · n⌉, өсу ретімен сұрыпталған Cycle Time қатарының k-шы мәні. Салыстыру үшін сызықтық интерполяция (Excel PERCENTILE.INC) мәні де беріледі.",
            "wip": "WIP = In Progress + Code Review + Testing. Күн соңындағы мән 18:00-дегі сурет бойынша; жұмыс уақыты бойынша орташа — 09:00–18:00 аралығындағы 15 минуттық үлгілердің орташасы.",
            "age": "Work Item Age = өлшеу сәті − алғаш In Progress уақыты (аяқталмаған тапсырмалар үшін).",
            "cfd": "CFD — спринт басындағы және әр жұмыс күнінің 18:00 кезіндегі әр бағандағы тапсырмалар саны (спринт ауқымындағы тапсырмалар бойынша).",
            "bottleneck": "Тар орын: In Progress, Code Review, Testing кезеңдерінің ішінен шың жүктемесінің WIP лимитіне қатынасы (peak / WIP) ең үлкен кезең; тең болса — күн соңындағы орташа жүктеме / WIP.",
        },
        "sprints": sprints,
        "comparison": compare(sprints["1"], sprints["2"]),
        "action_evaluation": evaluate_action(project, sprints),
    }


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    result = compute_all()
    (OUTPUT_DIR / "metrics.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    for sid, s in result["sprints"].items():
        ct = s["cycle_time"]
        print(f"Sprint {sid}: throughput={s['throughput']}  avgCT={r2(ct['avg_days'])}d  P85={r2(ct['p85_days'])}d  "
              f"WIP(eod)={r2(s['wip']['avg_eod'])}  Testing(eod)={r2(s['testing']['avg_eod'])}  "
              f"bottleneck={s['bottleneck']['stage'] if s['bottleneck'] else '-'}")
    ev = result["action_evaluation"]
    print(f"Әрекет: {ev['before']:.2f} → {ev['after']:.2f}  (−{ev['reduction_pct']:.1f}%, мақсат ≥{ev['target_reduction_pct']}%)  "
          f"{'ОРЫНДАЛДЫ' if ev['achieved'] else 'ОРЫНДАЛМАДЫ'}")


if __name__ == "__main__":
    main()
