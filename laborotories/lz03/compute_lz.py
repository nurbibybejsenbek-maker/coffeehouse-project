#!/usr/bin/env python3
"""ЛЗ 1 жиілігі, ЛЗ 3 қаржы моделі және ЛЗ 6 Монте-Карло. Сандар қолмен жазылмайды."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)


def vacancies() -> dict:
    payload = json.loads((DATA / "vacancies.json").read_text(encoding="utf-8"))
    items = payload["items"]
    labels = payload["labels"]
    n = len(items)
    counts = {key: 0 for key in labels}
    for item in items:
        for tag in item["tags"]:
            counts[tag] += 1
    rows = []
    for key, label in labels.items():
        count = counts[key]
        share = count / n
        group = "ядро" if share >= 0.5 else "жиі" if share >= 0.3 else "сирек"
        rows.append({"tag": key, "label": label, "count": count, "share": round(share, 4), "group": group})
    rows.sort(key=lambda row: (-row["count"], row["label"]))
    channels = {}
    for item in items:
        channels[item["channel"]] = channels.get(item["channel"], 0) + 1
    result = {"n": n, "accessed": payload["accessed"], "channels": channels, "rows": rows}
    (OUT / "lz01-frequency.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def finance() -> dict:
    """Coffee House веб-сервисінің 3 жылдық TCO. Әр сан — допущение, тізімде ашық."""
    rate = 3500  # junior сағат, ЛЗ эталонындағы ставка, допущение
    hours = {"ali": 60, "nazgul": 90, "eleonora": 120, "nurbibi": 120}
    build_hours = sum(hours.values())
    build = build_hours * rate
    hosting = 12_000 * 12
    support_hours = 4 * 12
    support = support_hours * rate
    saas_month = 25_000
    saas_3y = saas_month * 36
    # Онлайн тапсырыс жоқ кездегі жоғалту. Допущение: күні 8 жіберілген онлайн тапсырыс,
    # орташа чек 2 800, жарна маржасы 1 644 (docs/week-08). Жұмыс күні 312.
    missed_orders_per_day = 8
    margin = 1644
    days = 312
    inaction_year = missed_orders_per_day * margin * days
    own = {
        "year1": build + hosting,
        "year2": hosting + support,
        "year3": hosting + support,
    }
    own_3y = sum(own.values())
    saas = {"year1": saas_3y / 3, "year2": saas_3y / 3, "year3": saas_3y / 3}
    benefit_year = inaction_year * 0.35  # өз жүйе жоғалтудың 35 %-ын қайтарады, допущение
    benefit_3y = benefit_year * 3
    roi = (benefit_3y - own_3y) / own_3y
    shock_cost = own_3y * 1.3
    shock_benefit = benefit_3y * 0.5
    roi_shock = (shock_benefit - shock_cost) / shock_cost
    result = {
        "assumptions": {
            "rate_kzt_per_hour": rate,
            "hours": hours,
            "hosting_kzt_per_month": 12_000,
            "support_hours_per_month": 4,
            "saas_kzt_per_month": saas_month,
            "missed_orders_per_day": missed_orders_per_day,
            "margin_kzt": margin,
            "working_days": days,
            "benefit_capture": 0.35,
        },
        "build_hours": build_hours,
        "own_kzt": {k: int(v) for k, v in own.items()},
        "own_3y_kzt": int(own_3y),
        "saas_3y_kzt": int(saas_3y),
        "inaction_year_kzt": int(inaction_year),
        "benefit_3y_kzt": int(benefit_3y),
        "roi_3y": round(roi, 4),
        "sensitivity": {
            "cost_plus_30_kzt": int(shock_cost),
            "benefit_half_kzt": int(shock_benefit),
            "roi": round(roi_shock, 4),
        },
    }
    (OUT / "lz03-finance.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def monte_carlo() -> dict:
    history = np.array([4, 6, 0, 7, 5, 2, 6, 9, 4, 5, 0, 6, 7, 4, 5, 1, 6, 5, 9, 3, 4, 6, 5, 8, 2, 5])
    backlog = 42
    runs = 10_000
    rng = np.random.default_rng(42)
    weeks = np.empty(runs, dtype=int)
    for i in range(runs):
        done = 0
        week = 0
        while done < backlog:
            done += int(rng.choice(history))
            week += 1
            if week > 200:
                break
        weeks[i] = week
    start = np.datetime64("2026-10-12")
    def date_at(week_count: int) -> str:
        return str(start + np.timedelta64(int(week_count) * 7, "D"))

    p50 = int(np.percentile(weeks, 50))
    p85 = int(np.percentile(weeks, 85))
    mean_tp = float(history.mean())
    deterministic_weeks = int(np.ceil(backlog / mean_tp))
    result = {
        "seed": 42,
        "runs": runs,
        "backlog": backlog,
        "history": history.tolist(),
        "mean_throughput": round(mean_tp, 2),
        "deterministic_weeks": deterministic_weeks,
        "p50_weeks": p50,
        "p85_weeks": p85,
        "min_weeks": int(weeks.min()),
        "max_weeks": int(weeks.max()),
        "p50_date": date_at(p50),
        "p85_date": date_at(p85),
        "deterministic_date": date_at(deterministic_weeks),
        "percentile_method": "numpy percentile linear, inclusive (Hyndman-Fan type 7)",
    }
    (OUT / "lz06-forecast.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def wsjf() -> dict:
    """SAFe шкаласы: 1, 2, 3, 5, 8, 13. CoD = құн + уақыт + тәуекел. WSJF = CoD / өлшем."""
    items = [
        {"id": "I1", "name": "Тапсырыс ағынын бекіту", "user": 13, "time": 8, "risk": 8, "size": 5},
        {"id": "I2", "name": "Төлем callback идемпотенттігі", "user": 8, "time": 5, "risk": 13, "size": 5},
        {"id": "I3", "name": "Бронь слотының қақтығысы", "user": 8, "time": 5, "risk": 8, "size": 3},
        {"id": "I4", "name": "Пікір модерациясы", "user": 5, "time": 3, "risk": 8, "size": 3},
        {"id": "I5", "name": "kk / ru / en толықтығы", "user": 13, "time": 3, "risk": 5, "size": 3},
        {"id": "I6", "name": "PostgreSQL-ге көшу", "user": 5, "time": 3, "risk": 8, "size": 8},
        {"id": "I7", "name": "Өндірістік эквайринг", "user": 13, "time": 8, "risk": 13, "size": 13},
        {"id": "I8", "name": "Адалдық бағдарламасы", "user": 5, "time": 2, "risk": 2, "size": 13},
        {"id": "I9", "name": "POS интеграциясы", "user": 3, "time": 2, "risk": 3, "size": 13},
        {"id": "I10", "name": "Мониторинг пен кері қайтару жаттығуы", "user": 5, "time": 3, "risk": 5, "size": 5},
    ]
    for item in items:
        item["cod"] = item["user"] + item["time"] + item["risk"]
        item["wsjf"] = round(item["cod"] / item["size"], 2)
    items.sort(key=lambda row: (-row["wsjf"], row["id"]))
    result = {"scale": [1, 2, 3, 5, 8, 13], "items": items}
    (OUT / "lz14-wsjf.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def main() -> None:
    frequency = vacancies()
    money = finance()
    forecast = monte_carlo()
    ranked = wsjf()
    print("vacancies", frequency["n"], "core", [row["label"] for row in frequency["rows"] if row["group"] == "ядро"])
    print("tco", money["own_3y_kzt"], "roi", money["roi_3y"], "shock", money["sensitivity"]["roi"])
    print("p50", forecast["p50_weeks"], forecast["p50_date"], "p85", forecast["p85_weeks"], forecast["p85_date"])
    print("wsjf", [(row["id"], row["wsjf"]) for row in ranked["items"]])


if __name__ == "__main__":
    main()
