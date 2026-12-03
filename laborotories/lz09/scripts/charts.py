"""metrics.json негізінде есепке арналған PNG графиктерін салу."""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Patch  # noqa: E402
from matplotlib.ticker import MaxNLocator  # noqa: E402

from metrics import OUTPUT_DIR, load_data, r2  # noqa: E402

CHART_DIR = OUTPUT_DIR / "charts"
STACK = ["done", "testing", "code_review", "in_progress", "ready", "backlog"]
plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 10,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.grid": True,
    "grid.alpha": 0.25,
    "figure.dpi": 110,
    "savefig.dpi": 160,
    "savefig.bbox": "tight",
})
S_COLORS = {"1": "#94a3b8", "2": "#6366f1"}


TREND_TEXT = {"better": "✓ жақсарды", "worse": "✗ нашарлады", "same": "≈ өзгеріссіз"}
TREND_COLOR = {"better": "#15803d", "worse": "#b91c1c", "same": "#475569"}


def fmt(x, nd=2):
    if x is None:
        return "—"
    if isinstance(x, int) or float(x).is_integer() and nd != 1:
        return str(int(x))
    return f"{r2(x):.{nd}f}".replace(".", ",")


def col_meta(project):
    return {c["id"]: c for c in project["columns"]}


def save(fig, name):
    CHART_DIR.mkdir(parents=True, exist_ok=True)
    path = CHART_DIR / name
    fig.savefig(path)
    plt.close(fig)
    return path


def draw_cfd(ax, s, cols, title, annotate_bottleneck=True):
    labels = [c["label"] for c in s["cfd"]]
    x = list(range(len(labels)))
    ys = [[c["counts"][k] for c in s["cfd"]] for k in STACK]
    ax.stackplot(x, ys, labels=[cols[k]["name"] for k in STACK], colors=[cols[k]["color"] for k in STACK], alpha=0.9, step=None)
    ax.set_xticks(x, labels)
    ax.set_ylabel("Тапсырмалар саны")
    ax.set_ylim(0, s["scope_count"] + 0.5)
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title(title, fontweight="bold")
    bn = s.get("bottleneck")
    if annotate_bottleneck and bn:
        stage = bn["stage"]
        idx = max(range(len(s["cfd"])), key=lambda i: s["cfd"][i]["counts"][stage])
        below = sum(s["cfd"][idx]["counts"][k] for k in STACK[: STACK.index(stage)])
        mid = below + s["cfd"][idx]["counts"][stage] / 2
        ax.annotate(f"Тар орын: {cols[stage]['name']}\n{s['cfd'][idx]['counts'][stage]} тапсырма (WIP лимиті {cols[stage]['wip']})",
                    xy=(idx, mid), xytext=(max(idx - 2.6, 0.2), s["scope_count"] - 1.2),
                    arrowprops=dict(arrowstyle="->", color="#111827", lw=1.2),
                    fontsize=9, bbox=dict(boxstyle="round", fc="white", ec="#f43f5e"))


def chart_cfd(project, s):
    cols = col_meta(project)
    fig, ax = plt.subplots(figsize=(9, 4.8))
    draw_cfd(ax, s, cols, f"{s['name']}: Cumulative Flow Diagram (күн соңындағы суреттер)")
    ax.legend(loc="upper left", bbox_to_anchor=(1.01, 1), frameon=False)
    return save(fig, f"cfd_sprint{s['id']}.png")


def chart_cycle_time(project, s):
    ct = s["cycle_time"]
    vals = ct["values"]
    fig, ax = plt.subplots(figsize=(9, 4.4))
    carry = set(s["carry_over"])
    colors = ["#f59e0b" if v["id"] in carry else "#6366f1" for v in vals]
    bars = ax.bar([v["id"] for v in vals], [v["days"] for v in vals], color=colors)
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 0.04, fmt(v["days"]), ha="center", fontsize=8)
    ax.axhline(ct["avg_days"], color="#10b981", ls="--", lw=1.5, label=f"Орташа = {fmt(ct['avg_days'])} күн")
    ax.axhline(ct["p85_days"], color="#f43f5e", ls=":", lw=1.8, label=f"P85 (nearest-rank, k={ct['p85_rank']}) = {fmt(ct['p85_days'])} күн")
    ax.set_ylabel("Cycle Time, күн")
    ax.set_ylim(0, max(v["days"] for v in vals) * 1.45)
    ax.set_title(f"{s['name']}: аяқталған тапсырмалардың Cycle Time мәндері (өсу ретімен)", fontweight="bold")
    handles, _ = ax.get_legend_handles_labels()
    handles.append(Patch(color="#6366f1", label="Спринт ішінде басталған"))
    if carry:
        handles.append(Patch(color="#f59e0b", label="Sprint 1-ден ауысқан тапсырма"))
    ax.legend(handles=handles, frameon=False, loc="upper left", ncol=2)
    plt.setp(ax.get_xticklabels(), rotation=35, ha="right")
    return save(fig, f"cycle_time_sprint{s['id']}.png")


def chart_ct_distribution(s1, s2):
    fig, ax = plt.subplots(figsize=(9, 4.2))
    edges = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5]
    labels = [f"{fmt(a,1)}–{fmt(b,1)}" for a, b in zip(edges[:-1], edges[1:])]
    width = 0.4
    for off, s in ((-width / 2, s1), (width / 2, s2)):
        counts = [0] * (len(edges) - 1)
        for v in s["cycle_time"]["values"]:
            for i in range(len(edges) - 1):
                if edges[i] <= v["days"] < edges[i + 1]:
                    counts[i] += 1
        ax.bar([i + off for i in range(len(counts))], counts, width=width, color=S_COLORS[str(s["id"])], label=s["name"])
    ax.set_xticks(range(len(labels)), labels)
    ax.set_xlabel("Cycle Time аралығы, күн")
    ax.set_ylabel("Тапсырмалар саны")
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title("Cycle Time Distribution: екі спринт", fontweight="bold")
    ax.legend(frameon=False)
    return save(fig, "cycle_time_distribution.png")


def chart_throughput(s):
    fig, ax = plt.subplots(figsize=(8.5, 4.2))
    days = s["throughput_per_day"]
    x = [d["label"] for d in days]
    bars = ax.bar(x, [d["count"] for d in days], color="#22c55e", label="Күндік throughput")
    for b, d in zip(bars, days):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 0.08, str(d["count"]), ha="center")
    ax2 = ax.twinx()
    ax2.plot(x, [d["cumulative"] for d in days], color="#111827", marker="o", label="Жинақталған")
    ax2.set_ylim(0, s["scope_count"])
    ax2.set_ylabel("Жинақталған саны")
    ax2.grid(False)
    ax.set_ylabel("Аяқталған тапсырмалар / күн")
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title(f"{s['name']}: Throughput = {s['throughput']} тапсырма / 5 күн", fontweight="bold")
    h1, l1 = ax.get_legend_handles_labels()
    h2, l2 = ax2.get_legend_handles_labels()
    ax.legend(h1 + h2, l1 + l2, frameon=False, loc="upper left")
    return save(fig, f"throughput_sprint{s['id']}.png")


def chart_wip(project, s):
    cols = col_meta(project)
    h = s["wip"]["hourly"]
    x = list(range(len(h)))
    fig, ax = plt.subplots(figsize=(10, 4.4))
    keys = ["in_progress", "code_review", "testing"]
    ax.stackplot(x, [[p[k] for p in h] for k in keys], labels=[cols[k]["name"] for k in keys],
                 colors=[cols[k]["color"] for k in keys], alpha=0.85, step="post")
    ax.step(x, [p["testing"] for p in h], where="post", color="#9f1239", lw=1.2)
    ax.axhline(s["wip"]["limit_total"], color="#111827", ls="--", lw=1, label=f"Жалпы WIP лимиті = {s['wip']['limit_total']}")
    ax.axhline(cols["testing"]["wip"], color="#f43f5e", ls=":", lw=1.5, label=f"Testing WIP лимиті = {cols['testing']['wip']}")
    ticks = [i for i, p in enumerate(h) if p["t"][11:16] == "09:00"]
    ax.set_xticks(ticks, [h[i]["label"].split(" ")[0] + " " + h[i]["label"].split(" ")[1] for i in ticks])
    for t in ticks[1:]:
        ax.axvline(t - 0.5, color="#cbd5e1", lw=0.8)
    ax.set_ylabel("Тапсырмалар саны")
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title(f"{s['name']}: WIP өзгерісі (сағат сайын, 09:00–18:00). Орташа WIP = {fmt(s['wip']['tw_avg'])}, шыңы = {s['wip']['peak']}",
                 fontweight="bold")
    ax.legend(loc="upper left", bbox_to_anchor=(1.01, 1), frameon=False)
    return save(fig, f"wip_sprint{s['id']}.png")


def chart_age(project, s1, s2):
    fig, axes = plt.subplots(1, 2, figsize=(10, 3.6))
    cols = col_meta(project)
    for ax, s in zip(axes, (s1, s2)):
        items = s["age_end"]
        if items:
            ax.barh([i["id"] for i in items], [i["age_days"] for i in items], color=[cols[i["status"]]["color"] for i in items])
            for j, i in enumerate(items):
                ax.text(i["age_days"] + 0.03, j, f"{fmt(i['age_days'])} күн · {cols[i['status']]['name']}", va="center", fontsize=9)
            ax.set_xlim(0, max(i["age_days"] for i in items) * 1.9)
        ax.set_title(f"{s['name']} соңы: Work Item Age", fontweight="bold")
        ax.set_xlabel("Жасы, күн")
    return save(fig, "work_item_age.png")


def chart_compare_metrics(comparison):
    keys = ["throughput", "avg_ct", "p85_ct", "avg_wip_eod", "avg_eod_testing", "completion_pct"]
    rows = {c["key"]: c for c in comparison}
    fig, axes = plt.subplots(2, 3, figsize=(11, 6.2))
    for ax, k in zip(axes.flat, keys):
        c = rows[k]
        vals = [c["s1"], c["s2"]]
        bars = ax.bar(["Sprint 1", "Sprint 2"], vals, color=[S_COLORS["1"], S_COLORS["2"]])
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, b.get_height(), fmt(v, 1 if c["unit"] == "%" else 2), ha="center", va="bottom", fontsize=9)
        pct = f"{c['pct']:+.1f}%".replace(".", ",") if c["pct"] is not None else ""
        ax.set_title(f"{c['label']}\n{pct} {TREND_TEXT[c['trend']]}", fontsize=9.5, fontweight="bold",
                     color=TREND_COLOR[c["trend"]])
        ax.set_ylabel(c["unit"])
        ax.set_ylim(0, max(vals) * 1.25)
    fig.suptitle("Екі спринттің негізгі көрсеткіштері", fontweight="bold", fontsize=12)
    fig.tight_layout()
    return save(fig, "comparison_metrics.png")


def chart_compare_testing(project, s1, s2, ev):
    fig, ax = plt.subplots(figsize=(9, 4.2))
    x = list(range(1, 6))
    for s in (s1, s2):
        vals = [d["value"] for d in s["testing"]["eod"]]
        ax.plot(x, vals, marker="o", lw=2, color=S_COLORS[str(s["id"])], label=f"{s['name']} (орташа {fmt(s['testing']['avg_eod'])})")
    ax.axhline(project["columns"][4]["wip"], color="#f43f5e", ls=":", label="Testing WIP лимиті = 2")
    ax.axhline(ev["threshold_value"], color="#10b981", ls="--", label=f"SMART мақсат: орташа ≤ {fmt(ev['threshold_value'])} (−30%)")
    ax.set_xticks(x, [f"{i}-күн" for i in x])
    ax.set_ylabel("Testing бағанындағы тапсырмалар (18:00)")
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title(f"Testing кезегі: {fmt(ev['before'])} → {fmt(ev['after'])} (−{fmt(ev['reduction_pct'],1)}%)", fontweight="bold")
    ax.legend(frameon=False)
    return save(fig, "comparison_testing.png")


def chart_compare_cfd(project, s1, s2):
    cols = col_meta(project)
    fig, axes = plt.subplots(1, 2, figsize=(13, 4.6), sharey=True)
    draw_cfd(axes[0], s1, cols, "Sprint 1: CFD")
    draw_cfd(axes[1], s2, cols, "Sprint 2: CFD", annotate_bottleneck=False)
    axes[1].legend(loc="upper left", bbox_to_anchor=(1.01, 1), frameon=False)
    return save(fig, "comparison_cfd.png")


def chart_compare_throughput(s1, s2):
    fig, ax = plt.subplots(figsize=(9, 4))
    x = list(range(1, 6))
    w = 0.38
    for off, s in ((-w / 2, s1), (w / 2, s2)):
        vals = [d["count"] for d in s["throughput_per_day"]]
        bars = ax.bar([i + off for i in x], vals, width=w, color=S_COLORS[str(s["id"])], label=f"{s['name']} (барлығы {s['throughput']})")
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, v + 0.05, str(v), ha="center", fontsize=9)
    ax.set_xticks(x, [f"{i}-күн" for i in x])
    ax.set_ylabel("Аяқталған тапсырмалар")
    ax.yaxis.set_major_locator(MaxNLocator(integer=True))
    ax.set_title("Күндік Throughput: екі спринт", fontweight="bold")
    ax.legend(frameon=False)
    return save(fig, "comparison_throughput.png")


def chart_compare_ct(s1, s2):
    fig, ax = plt.subplots(figsize=(9, 4.4))
    groups = [("Sprint 1", s1["cycle_time"], S_COLORS["1"]), ("Sprint 2\n(барлығы)", s2["cycle_time"], S_COLORS["2"]),
              ("Sprint 2\n(спринтте басталғандар)", s2["cycle_time_new"], "#a5b4fc")]
    for i, (name, ct, color) in enumerate(groups):
        ys = [v["days"] for v in ct["values"]]
        xs = [i + (j - len(ys) / 2) * 0.025 for j in range(len(ys))]
        ax.scatter(xs, ys, color=color, s=50, edgecolor="#1f2937", zorder=3)
        ax.hlines(ct["avg_days"], i - 0.3, i + 0.3, color="#10b981", lw=2)
        ax.hlines(ct["p85_days"], i - 0.3, i + 0.3, color="#f43f5e", lw=2, ls=":")
        ax.text(i + 0.32, ct["avg_days"], f"орт. {fmt(ct['avg_days'])}", va="center", fontsize=8, color="#047857")
        ax.text(i + 0.32, ct["p85_days"], f"P85 {fmt(ct['p85_days'])}", va="center", fontsize=8, color="#be123c")
    ax.set_xticks(range(len(groups)), [g[0] for g in groups])
    ax.set_xlim(-0.5, len(groups) - 0.2)
    ax.set_ylabel("Cycle Time, күн")
    ax.set_title("Cycle Time салыстыруы (жасыл — орташа, қызыл — P85)", fontweight="bold")
    return save(fig, "comparison_cycle_time.png")


def build_all(metrics=None):
    project, _ = load_data()
    if metrics is None:
        metrics = json.loads((OUTPUT_DIR / "metrics.json").read_text(encoding="utf-8"))
    s1, s2 = metrics["sprints"]["1"], metrics["sprints"]["2"]
    paths = []
    for s in (s1, s2):
        paths += [chart_cfd(project, s), chart_cycle_time(project, s), chart_throughput(s), chart_wip(project, s)]
    paths += [chart_ct_distribution(s1, s2), chart_age(project, s1, s2), chart_compare_metrics(metrics["comparison"]),
              chart_compare_testing(project, s1, s2, metrics["action_evaluation"]), chart_compare_cfd(project, s1, s2),
              chart_compare_throughput(s1, s2), chart_compare_ct(s1, s2)]
    return paths


if __name__ == "__main__":
    for p in build_all():
        print(p.relative_to(OUTPUT_DIR.parent))
