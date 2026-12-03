"""Тапсырмалар базасын, тарихты және метрикаларды CSV форматына экспорттау (Excel үшін UTF-8 BOM)."""
from __future__ import annotations

import csv
from pathlib import Path

from metrics import OUTPUT_DIR, r2

CSV_DIR = OUTPUT_DIR / "csv"


def _write(name, header, rows):
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    path = CSV_DIR / name
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    return path


def export_all(project, tasks, metrics):
    paths = []
    s1, s2 = metrics["sprints"]["1"], metrics["sprints"]["2"]
    st1 = {r["id"]: r for r in s1["tasks"]}
    st2 = {r["id"]: r for r in s2["tasks"]}

    rows = []
    for t in tasks:
        r = st2.get(t["id"]) or st1.get(t["id"])
        rows.append([t["id"], t["title"], t["sprint"] or "", t["assignee"], t["reviewer"], t["priority"], t["story_points"], t["area"],
                     t["user_story"], " | ".join(t["acceptance_criteria"]),
                     " ".join(f"{d['id']}({d['type']})" for d in t["depends_on"]),
                     r["start"] if r else "", r["done"] if r else "",
                     r2(r["cycle_time_days"]) if r and r["cycle_time_days"] is not None else "",
                     st1[t["id"]]["status_end"] if t["id"] in st1 else "", st2[t["id"]]["status_end"] if t["id"] in st2 else "backlog"])
    paths.append(_write("tasks.csv", ["id", "title", "origin_sprint", "assignee", "reviewer", "priority", "story_points", "area", "user_story",
                                      "acceptance_criteria", "depends_on", "start_in_progress", "done", "cycle_time_days",
                                      "status_end_sprint1", "status_end_sprint2"], rows))

    hist = []
    for t in tasks:
        prev = ""
        for i, e in enumerate(sorted(t["history"], key=lambda x: x["at"]), 1):
            hist.append([t["id"], i, prev, e["to"], e["at"], ";".join(e["by"]), e.get("note", "")])
            prev = e["to"]
    paths.append(_write("task_history.csv", ["task_id", "seq", "from_status", "to_status", "at", "by", "note"], hist))

    for s in (s1, s2):
        paths.append(_write(f"sprint{s['id']}_tasks.csv",
                            ["id", "title", "assignee", "priority", "story_points", "carried_over", "start", "done", "completed_in_sprint",
                             "cycle_time_hours", "cycle_time_days", "status_end", "work_item_age_days"],
                            [[r["id"], r["title"], r["assignee"], r["priority"], r["story_points"], r["carried_over"], r["start"] or "",
                              r["done"] or "", r["completed_in_sprint"], r2(r["cycle_time_hours"]) if r["cycle_time_hours"] is not None else "",
                              r2(r["cycle_time_days"]) if r["cycle_time_days"] is not None else "", r["status_end"],
                              r2(r["age_end_days"]) if r["age_end_days"] is not None else ""] for r in s["tasks"]]))
        cols = ["backlog", "ready", "in_progress", "code_review", "testing", "done"]
        paths.append(_write(f"cfd_sprint{s['id']}.csv", ["snapshot", "timestamp"] + cols,
                            [[c["label"], c["t"]] + [c["counts"][k] for k in cols] for c in s["cfd"]]))
        paths.append(_write(f"wip_hourly_sprint{s['id']}.csv", ["timestamp", "label", "wip", "in_progress", "code_review", "testing"],
                            [[h["t"], h["label"], h["wip"], h["in_progress"], h["code_review"], h["testing"]] for h in s["wip"]["hourly"]]))
        paths.append(_write(f"throughput_sprint{s['id']}.csv", ["date", "label", "count", "cumulative", "task_ids"],
                            [[d["date"], d["label"], d["count"], d["cumulative"], " ".join(d["ids"])] for d in s["throughput_per_day"]]))

    paths.append(_write("comparison.csv", ["key", "label", "unit", "sprint1", "sprint2", "delta", "delta_pct", "trend"],
                        [[c["key"], c["label"], c["unit"], r2(c["s1"]) if c["s1"] is not None else "", r2(c["s2"]) if c["s2"] is not None else "",
                          r2(c["delta"]) if c["delta"] is not None else "", r2(c["pct"]) if c["pct"] is not None else "", c["trend"]]
                         for c in metrics["comparison"]]))
    return paths
