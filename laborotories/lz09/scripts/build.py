"""№9 зертханалық жұмыстың барлық нәтижесін бір командамен жасау.

    lab09/.venv/bin/python lab09/scripts/build.py

1. data/*.json → metrics.json (метрикалар тарихтан есептеледі)
2. CSV экспорт
3. PNG графиктер
4. Есеп: DOCX, PDF, HTML, Markdown + ретроспектива хаттамасы
5. Dashboard деректер файлы (dashboard/data/lab9-data.js)
"""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import charts  # noqa: E402
import export_csv  # noqa: E402
import metrics as M  # noqa: E402
import renderers  # noqa: E402
import report_content  # noqa: E402

REPORT_DIR = M.OUTPUT_DIR / "report"
DASH_DATA = M.ROOT / "dashboard" / "data" / "lab9-data.js"
REPORT_BASENAME = "Lab09_CoffeeHouse_Report"


def main():
    project, tasks = M.load_data()
    metrics = M.compute_all(project, tasks)
    M.OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    (M.OUTPUT_DIR / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    print("✓ metrics.json")

    for p in export_csv.export_all(project, tasks, metrics):
        print("✓", p.relative_to(M.ROOT))

    for p in charts.build_all(metrics):
        print("✓", p.relative_to(M.ROOT))

    blocks = report_content.build_report(project, tasks, metrics)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    md = renderers.render_markdown(blocks)
    (REPORT_DIR / f"{REPORT_BASENAME}.md").write_text(md, encoding="utf-8")
    (REPORT_DIR / f"{REPORT_BASENAME}.html").write_text(
        renderers.render_html(blocks, img_prefix="../", title="CoffeeHouse — №9 зертханалық жұмыс"), encoding="utf-8")
    renderers.render_docx(blocks, REPORT_DIR / f"{REPORT_BASENAME}.docx", M.OUTPUT_DIR)
    renderers.render_pdf(blocks, REPORT_DIR / f"{REPORT_BASENAME}.pdf", M.OUTPUT_DIR)
    for ext in ("md", "html", "docx", "pdf"):
        print("✓", (REPORT_DIR / f"{REPORT_BASENAME}.{ext}").relative_to(M.ROOT))

    retro = [{"type": "h1", "text": "Sprint 1 ретроспективасының хаттамасы — CoffeeHouse"}] + report_content.retro_blocks(project, metrics)
    (M.OUTPUT_DIR / "retrospective.md").write_text(renderers.render_markdown(retro), encoding="utf-8")
    print("✓ output/retrospective.md")

    DASH_DATA.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "project": project,
        "tasks": tasks,
        "pyMetrics": metrics,
        "reportHtml": renderers.render_html(blocks, img_prefix="../output/", standalone=False),
        "reportFiles": {ext: f"../output/report/{REPORT_BASENAME}.{ext}" for ext in ("pdf", "docx", "html", "md")},
    }
    DASH_DATA.write_text("// build.py арқылы автоматты жасалған файл. Қолмен өзгертпеңіз.\nwindow.LAB9_DATA = "
                         + json.dumps(payload, ensure_ascii=False) + ";\n", encoding="utf-8")
    print("✓", DASH_DATA.relative_to(M.ROOT))


if __name__ == "__main__":
    main()
