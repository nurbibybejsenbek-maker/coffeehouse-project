"""Есеп блоктарын Markdown, HTML, DOCX және PDF форматтарына шығару."""
from __future__ import annotations

import html
import re
from pathlib import Path

import matplotlib

BOLD_RE = re.compile(r"\*\*(.+?)\*\*")


def split_bold(text):
    """'a **b** c' → [('a ', False), ('b', True), (' c', False)]"""
    parts, pos = [], 0
    for m in BOLD_RE.finditer(text):
        if m.start() > pos:
            parts.append((text[pos:m.start()], False))
        parts.append((m.group(1), True))
        pos = m.end()
    if pos < len(text):
        parts.append((text[pos:], False))
    return parts


def inline_html(text):
    return "".join(f"<strong>{html.escape(t)}</strong>" if b else html.escape(t) for t, b in split_bold(text)).replace("\n", "<br>")


# ---------------------------------------------------------------- Markdown
def render_markdown(blocks):
    out = []
    for b in blocks:
        t = b["type"]
        if t == "title_page":
            out += [f"<div align=\"center\">\n\n{b['ministry']}  \n{b['university']}  \n{b['faculty']}\n\n"
                    f"# {b['kind']}\n\n**Пән:** {b['discipline']}  \n**Тақырыбы:** {b['topic']}  \n{b['project']}\n\n"
                    f"**Орындағандар:**  \n" + "  \n".join(b["authors"]) + f"\n\n**Топ:** {b['group']}  \n**Тексерген:** {b['teacher']}\n\n"
                    f"{b['city_year']}\n\n</div>\n\n---\n"]
        elif t == "h1":
            out.append(f"\n## {b['text']}\n")
        elif t == "h2":
            out.append(f"\n### {b['text']}\n")
        elif t == "h3":
            out.append(f"\n#### {b['text']}\n")
        elif t == "p":
            out.append(b["text"] + "\n")
        elif t == "note":
            out.append("> " + b["text"].replace("\n", "\n> ") + "\n")
        elif t == "qa":
            out.append("| Сұрақ | Жауап |\n|---|---|\n" + "\n".join(f"| **{q}** | {a} |" for q, a in b["items"]) + "\n")
        elif t == "bullets":
            out.append("\n".join(f"- {i}" for i in b["items"]) + "\n")
        elif t == "numbered":
            out.append("\n".join(f"{n}. {i}" for n, i in enumerate(b["items"], 1)) + "\n")
        elif t == "table":
            if b.get("caption"):
                out.append(f"*{b['caption']}*\n")
            esc = lambda s: str(s).replace("|", "\\|").replace("\n", "<br>")
            out.append("| " + " | ".join(esc(h) for h in b["headers"]) + " |\n|" + "---|" * len(b["headers"]) + "\n"
                       + "\n".join("| " + " | ".join(esc(c) for c in r) + " |" for r in b["rows"]) + "\n")
        elif t == "image":
            out.append(f"![{b['caption']}](../{b['path']})\n\n*{b['caption']}*\n")
        elif t == "pagebreak":
            out.append("\n---\n")
    return "\n".join(out)


# ---------------------------------------------------------------- HTML
HTML_CSS = """
body{font-family:-apple-system,'Segoe UI',Roboto,'DejaVu Sans',Arial,sans-serif;max-width:980px;margin:0 auto;padding:32px;color:#0f172a;line-height:1.55;background:#fff}
h1{font-size:1.45rem;border-bottom:2px solid #6366f1;padding-bottom:6px;margin-top:2.2rem}
h2{font-size:1.18rem;margin-top:1.6rem;color:#312e81}h3{font-size:1.02rem;margin-top:1.2rem;color:#1e293b}
table{border-collapse:collapse;width:100%;margin:8px 0 4px;font-size:.86rem}th,td{border:1px solid #cbd5e1;padding:5px 7px;vertical-align:top;text-align:left;white-space:pre-line}
th{background:#eef2ff}.caption{font-style:italic;color:#475569;font-size:.85rem;margin:2px 0 14px}
.qa{background:#f8fafc}.qa th{width:210px;background:#f1f5f9}
.note{border-left:4px solid #f59e0b;background:#fffbeb;padding:10px 14px;margin:12px 0;border-radius:6px}
figure{margin:14px 0;text-align:center}figure img{max-width:100%;border:1px solid #e2e8f0;border-radius:6px}
figcaption{font-style:italic;color:#475569;font-size:.85rem}
.title{text-align:center;min-height:90vh;display:flex;flex-direction:column;justify-content:space-between;padding:20px 0;border-bottom:1px dashed #cbd5e1;margin-bottom:30px}
.title .kind{font-size:1.7rem;font-weight:700;margin-top:60px}.title .topic{font-size:1.2rem;font-weight:600;margin:14px auto;max-width:720px}
.title .authors{text-align:right;margin-top:40px}
@media print{.title{min-height:auto;page-break-after:always}h1{page-break-after:avoid}figure,table{page-break-inside:avoid}}
"""


def render_html(blocks, img_prefix="../", standalone=True, title="Есеп"):
    out = []
    for b in blocks:
        t = b["type"]
        if t == "title_page":
            out.append(f"""<section class="title"><div>{html.escape(b['ministry'])}<br>{html.escape(b['university'])}<br>{html.escape(b['faculty'])}</div>
<div><div class="kind">{html.escape(b['kind'])}</div><div>Пән: «{html.escape(b['discipline'])}»</div>
<div class="topic">Тақырыбы: {html.escape(b['topic'])}</div><div>{html.escape(b['project'])}</div></div>
<div class="authors"><b>Орындағандар:</b><br>{'<br>'.join(html.escape(a) for a in b['authors'])}<br><br><b>Топ:</b> {html.escape(b['group'])}<br><b>Тексерген:</b> {html.escape(b['teacher'])}</div>
<div>{html.escape(b['city_year'])}</div></section>""")
        elif t in ("h1", "h2", "h3"):
            out.append(f"<{t}>{html.escape(b['text'])}</{t}>")
        elif t == "p":
            out.append(f"<p>{inline_html(b['text'])}</p>")
        elif t == "note":
            out.append(f"<div class=\"note\">{inline_html(b['text'])}</div>")
        elif t == "qa":
            out.append("<table class=\"qa\">" + "".join(f"<tr><th>{html.escape(q)}</th><td>{inline_html(a)}</td></tr>" for q, a in b["items"]) + "</table>")
        elif t == "bullets":
            out.append("<ul>" + "".join(f"<li>{inline_html(i)}</li>" for i in b["items"]) + "</ul>")
        elif t == "numbered":
            out.append("<ol>" + "".join(f"<li>{inline_html(i)}</li>" for i in b["items"]) + "</ol>")
        elif t == "table":
            out.append("<table><thead><tr>" + "".join(f"<th>{html.escape(str(h))}</th>" for h in b["headers"]) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{inline_html(str(c))}</td>" for c in r) + "</tr>" for r in b["rows"]) + "</tbody></table>")
            if b.get("caption"):
                out.append(f"<div class=\"caption\">{html.escape(b['caption'])}</div>")
        elif t == "image":
            out.append(f"<figure><img src=\"{img_prefix}{b['path']}\" alt=\"{html.escape(b['caption'])}\"><figcaption>{html.escape(b['caption'])}</figcaption></figure>")
        elif t == "pagebreak":
            out.append("<div style=\"page-break-after:always\"></div>")
    body = "\n".join(out)
    if not standalone:
        return body
    return f"<!doctype html><html lang=\"kk\"><head><meta charset=\"utf-8\"><title>{html.escape(title)}</title><style>{HTML_CSS}</style></head><body>{body}</body></html>"


# ---------------------------------------------------------------- DOCX
def render_docx(blocks, path: Path, base_dir: Path):
    from docx import Document
    from docx.enum.section import WD_ORIENT  # noqa: F401
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Cm, Pt, RGBColor

    doc = Document()
    sec = doc.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21.0)
    sec.left_margin, sec.right_margin, sec.top_margin, sec.bottom_margin = Cm(2.5), Cm(1.5), Cm(2.0), Cm(2.0)
    text_width_cm = 21.0 - 2.5 - 1.5

    def set_font(style, size, bold=None, color=None):
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        rpr = style.element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.append(rfonts)
        for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rfonts.set(qn(a), "Times New Roman")
        if bold is not None:
            style.font.bold = bold
        if color is not None:
            style.font.color.rgb = color

    set_font(doc.styles["Normal"], 12)
    doc.styles["Normal"].paragraph_format.space_after = Pt(4)
    doc.styles["Normal"].paragraph_format.line_spacing = 1.15
    for lvl, size in ((1, 15), (2, 13), (3, 12)):
        st = doc.styles[f"Heading {lvl}"]
        set_font(st, size, True, RGBColor(0x11, 0x18, 0x27))
        st.paragraph_format.space_before = Pt(14 if lvl == 1 else 10)
        st.paragraph_format.space_after = Pt(6)
        st.paragraph_format.keep_with_next = True

    # бет нөмірі
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = fp.add_run()
    for tag, txt in (("begin", None), (None, "PAGE"), ("end", None)):
        if tag:
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), tag)
        else:
            el = OxmlElement("w:instrText")
            el.set(qn("xml:space"), "preserve")
            el.text = txt
        run._r.append(el)
    sec.different_first_page_header_footer = True

    def add_runs(par, text, size=None, bold_all=False, italic=False):
        for t, b in split_bold(text):
            r = par.add_run(t)
            r.bold = b or bold_all
            r.italic = italic
            if size:
                r.font.size = Pt(size)

    def shade(cell, hex_color):
        tcpr = cell._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd")
        shd.set(qn("w:val"), "clear")
        shd.set(qn("w:color"), "auto")
        shd.set(qn("w:fill"), hex_color)
        tcpr.append(shd)

    def set_repeat_header(row):
        trpr = row._tr.get_or_add_trPr()
        el = OxmlElement("w:tblHeader")
        el.set(qn("w:val"), "true")
        trpr.append(el)

    def cell_text(cell, text, size=9.5, bold=False):
        cell.paragraphs[0].text = ""
        lines = str(text).split("\n")
        for i, line in enumerate(lines):
            par = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
            par.paragraph_format.space_after = Pt(0)
            par.paragraph_format.line_spacing = 1.0
            add_runs(par, line, size=size, bold_all=bold)

    def add_table(headers, rows, widths=None, header_fill="E0E7FF", size=9.5):
        n = len(headers) if headers else len(rows[0])
        tbl = doc.add_table(rows=0, cols=n)
        tbl.style = "Table Grid"
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        if widths:
            total = sum(widths)
            ws = [Cm(w / total * text_width_cm) for w in widths]
        else:
            ws = [Cm(text_width_cm / n)] * n
        if headers:
            hr = tbl.add_row()
            set_repeat_header(hr)
            for i, h in enumerate(headers):
                cell_text(hr.cells[i], h, size, True)
                shade(hr.cells[i], header_fill)
        for r in rows:
            rr = tbl.add_row()
            for i, c in enumerate(r):
                cell_text(rr.cells[i], c, size)
        for row in tbl.rows:
            for i, c in enumerate(row.cells):
                c.width = ws[i]
        return tbl

    toc_inserted = False
    for b in blocks:
        t = b["type"]
        if t == "title_page":
            for line in (b["ministry"], b["university"], b["faculty"]):
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_runs(par, line, 13)
            for _ in range(6):
                doc.add_paragraph()
            par = doc.add_paragraph()
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_runs(par, b["kind"], 20, True)
            for line, size, bold in ((f"Пән: «{b['discipline']}»", 14, False), (f"Тақырыбы: {b['topic']}", 15, True), (b["project"], 13, False)):
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_runs(par, line, size, bold)
            for _ in range(5):
                doc.add_paragraph()
            par = doc.add_paragraph()
            par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            add_runs(par, "Орындағандар:", 13, True)
            for a in b["authors"]:
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                par.paragraph_format.space_after = Pt(0)
                add_runs(par, a, 13)
            for line in (f"Топ: {b['group']}", f"Тексерген: {b['teacher']}"):
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                add_runs(par, line, 13)
            for _ in range(4):
                doc.add_paragraph()
            par = doc.add_paragraph()
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_runs(par, b["city_year"], 13)
            doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
            # мазмұны
            doc.add_heading("Мазмұны", level=1)
            for h in [x["text"] for x in blocks if x["type"] == "h1"]:
                par = doc.add_paragraph(h)
                par.paragraph_format.space_after = Pt(1)
            doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
            toc_inserted = True
        elif t in ("h1", "h2", "h3"):
            doc.add_heading(b["text"], level=int(t[1]))
        elif t == "p":
            par = doc.add_paragraph()
            par.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            add_runs(par, b["text"])
        elif t == "note":
            tbl = add_table(None, [[b["text"]]], [1], size=10.5)
            shade(tbl.rows[0].cells[0], "FEF3C7")
            doc.add_paragraph()
        elif t == "qa":
            tbl = add_table(None, [[q, a] for q, a in b["items"]], [3.6, 13.4], size=10)
            for row in tbl.rows:
                shade(row.cells[0], "F1F5F9")
                for r in row.cells[0].paragraphs[0].runs:
                    r.bold = True
            doc.add_paragraph()
        elif t in ("bullets", "numbered"):
            for n, item in enumerate(b["items"], 1):
                par = doc.add_paragraph()
                par.paragraph_format.left_indent = Cm(0.9)
                par.paragraph_format.first_line_indent = Cm(-0.5)
                par.paragraph_format.space_after = Pt(2)
                add_runs(par, (f"{n}) " if t == "numbered" else "• ") + item)
        elif t == "table":
            add_table(b["headers"], b["rows"], b.get("widths"))
            if b.get("caption"):
                par = doc.add_paragraph()
                par.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_runs(par, b["caption"], 10, italic=True)
        elif t == "image":
            par = doc.add_paragraph()
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            par.paragraph_format.keep_with_next = True
            par.add_run().add_picture(str(base_dir / b["path"]), width=Cm(min(16.0, text_width_cm)))
            cap = doc.add_paragraph()
            cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_runs(cap, b["caption"], 10, italic=True)
        elif t == "pagebreak":
            doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    assert toc_inserted
    doc.save(str(path))


# ---------------------------------------------------------------- PDF
def render_pdf(blocks, path: Path, base_dir: Path):
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_RIGHT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import (Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table,
                                    TableStyle)
    from reportlab.platypus.tableofcontents import TableOfContents

    font_dir = Path(matplotlib.__file__).parent / "mpl-data" / "fonts" / "ttf"
    pdfmetrics.registerFont(TTFont("DejaVu", str(font_dir / "DejaVuSans.ttf")))
    pdfmetrics.registerFont(TTFont("DejaVu-Bold", str(font_dir / "DejaVuSans-Bold.ttf")))
    pdfmetrics.registerFont(TTFont("DejaVu-Oblique", str(font_dir / "DejaVuSans-Oblique.ttf")))
    pdfmetrics.registerFont(TTFont("DejaVu-BoldOblique", str(font_dir / "DejaVuSans-BoldOblique.ttf")))
    from reportlab.pdfbase.pdfmetrics import registerFontFamily
    registerFontFamily("DejaVu", normal="DejaVu", bold="DejaVu-Bold", italic="DejaVu-Oblique", boldItalic="DejaVu-BoldOblique")

    body = ParagraphStyle("body", fontName="DejaVu", fontSize=9.6, leading=13.2, alignment=TA_JUSTIFY, spaceAfter=4)
    small = ParagraphStyle("small", fontName="DejaVu", fontSize=7.6, leading=9.6)
    small_b = ParagraphStyle("small_b", parent=small, fontName="DejaVu-Bold")
    cap = ParagraphStyle("cap", fontName="DejaVu-Oblique", fontSize=8.4, leading=11, alignment=TA_CENTER, textColor=colors.HexColor("#475569"), spaceAfter=8)
    H = {
        "h1": ParagraphStyle("h1", fontName="DejaVu-Bold", fontSize=13.5, leading=17, spaceBefore=12, spaceAfter=7, textColor=colors.HexColor("#1e1b4b")),
        "h2": ParagraphStyle("h2", fontName="DejaVu-Bold", fontSize=11.5, leading=15, spaceBefore=9, spaceAfter=5, textColor=colors.HexColor("#312e81")),
        "h3": ParagraphStyle("h3", fontName="DejaVu-Bold", fontSize=10.2, leading=13.5, spaceBefore=7, spaceAfter=4),
    }
    center = ParagraphStyle("center", parent=body, alignment=TA_CENTER, fontSize=11, leading=15)
    right = ParagraphStyle("right", parent=body, alignment=TA_RIGHT, fontSize=10.5, leading=14)

    def P(text, style=body):
        return Paragraph(inline_html(str(text)).replace("<strong>", "<b>").replace("</strong>", "</b>").replace("<br>", "<br/>"), style)

    page_w, page_h = A4
    lm, rm = 2.3 * cm, 1.6 * cm
    avail = page_w - lm - rm

    class Doc(SimpleDocTemplate):
        def afterFlowable(self, flowable):
            if isinstance(flowable, Paragraph) and flowable.style.name == "h1":
                self.notify("TOCEntry", (0, flowable.getPlainText(), self.page))

    def on_page(canvas, doc):
        if doc.page > 1:
            canvas.setFont("DejaVu", 8)
            canvas.setFillColor(colors.HexColor("#64748b"))
            canvas.drawCentredString(page_w / 2, 1.1 * cm, str(doc.page))
            canvas.drawString(lm, page_h - 1.2 * cm, "CoffeeHouse · №9 зертханалық жұмыс")

    story = []
    grid = TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3.5), ("RIGHTPADDING", (0, 0), (-1, -1), 3.5),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
    ])

    def widths_for(n, widths):
        if widths:
            total = sum(widths)
            return [w / total * avail for w in widths]
        return [avail / n] * n

    for b in blocks:
        t = b["type"]
        if t == "title_page":
            story += [P(b["ministry"], center), P(b["university"], center), P(b["faculty"], center), Spacer(1, 5 * cm),
                      P(f"**{b['kind']}**", ParagraphStyle("k", parent=center, fontSize=18, leading=24)), Spacer(1, 0.4 * cm),
                      P(f"Пән: «{b['discipline']}»", center),
                      P(f"**Тақырыбы: {b['topic']}**", ParagraphStyle("t", parent=center, fontSize=13, leading=18)),
                      P(b["project"], center), Spacer(1, 4 * cm), P("**Орындағандар:**", right)]
            story += [P(a, right) for a in b["authors"]]
            story += [Spacer(1, 0.3 * cm), P(f"**Топ:** {b['group']}", right), P(f"**Тексерген:** {b['teacher']}", right),
                      Spacer(1, 3.5 * cm), P(b["city_year"], center), PageBreak()]
            toc = TableOfContents()
            toc.levelStyles = [ParagraphStyle("toc1", fontName="DejaVu", fontSize=9.6, leading=14, leftIndent=0)]
            story += [Paragraph("Мазмұны", ParagraphStyle("toc_title", parent=H["h1"])), toc, PageBreak()]
        elif t in H:
            story.append(Paragraph(html.escape(b["text"]), H[t]))
        elif t == "p":
            story.append(P(b["text"]))
        elif t == "note":
            tb = Table([[P(b["text"])]], colWidths=[avail])
            tb.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fffbeb")),
                                    ("LINEBEFORE", (0, 0), (0, -1), 3, colors.HexColor("#f59e0b")),
                                    ("LEFTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
            story += [tb, Spacer(1, 6)]
        elif t == "qa":
            qs = ParagraphStyle("qa", parent=body, fontSize=8.8, leading=11.6, alignment=0, spaceAfter=0)
            qb = ParagraphStyle("qab", parent=qs, fontName="DejaVu-Bold")
            tb = Table([[P(q, qb), P(a, qs)] for q, a in b["items"]], colWidths=widths_for(2, [3.6, 13.4]))
            st = TableStyle(grid.getCommands() + [("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9"))])
            tb.setStyle(st)
            story += [Spacer(1, 3), tb, Spacer(1, 8)]
        elif t in ("bullets", "numbered"):
            ls = ParagraphStyle("li", parent=body, leftIndent=14, firstLineIndent=-10, spaceAfter=2)
            for n, item in enumerate(b["items"], 1):
                story.append(P((f"{n}) " if t == "numbered" else "• ") + item, ls))
        elif t == "table":
            n = len(b["headers"])
            data = [[P(h, small_b) for h in b["headers"]]] + [[P(c, small) for c in r] for r in b["rows"]]
            tb = Table(data, colWidths=widths_for(n, b.get("widths")), repeatRows=1)
            tb.setStyle(TableStyle(grid.getCommands() + [("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e0e7ff"))]))
            story.append(tb)
            if b.get("caption"):
                story.append(P(b["caption"], cap))
            else:
                story.append(Spacer(1, 6))
        elif t == "image":
            ip = base_dir / b["path"]
            iw, ih = ImageReader(str(ip)).getSize()
            w = min(avail, 16.5 * cm)
            h = w * ih / iw
            if h > 11 * cm:
                h = 11 * cm
                w = h * iw / ih
            story.append(KeepTogether([Image(str(ip), width=w, height=h), P(b["caption"], cap)]))
        elif t == "pagebreak":
            story.append(PageBreak())

    doc = Doc(str(path), pagesize=A4, leftMargin=lm, rightMargin=rm, topMargin=1.8 * cm, bottomMargin=1.8 * cm,
              title="CoffeeHouse — №9 зертханалық жұмыс", author="Естемес Н., Жаукарбекова Э., Бейсенбек Н.")
    doc.multiBuild(story, onFirstPage=on_page, onLaterPages=on_page)
