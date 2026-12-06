"""Render the authored research report to PDF without modifying experiments."""
import html
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, Preformatted, KeepTogether

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    source = ROOT / "docs/RESEARCH_REPORT.md"
    output = ROOT / "reports/PEDON09_Report.pdf"
    fonts = next((ROOT / ".venv/lib").glob("python*/site-packages/matplotlib/mpl-data/fonts/ttf"))
    pdfmetrics.registerFont(TTFont("Research", str(fonts / "DejaVuSans.ttf")))
    pdfmetrics.registerFont(TTFont("ResearchBold", str(fonts / "DejaVuSans-Bold.ttf")))
    pdfmetrics.registerFontFamily("Research", normal="Research", bold="ResearchBold", italic="Research", boldItalic="ResearchBold")
    styles = getSampleStyleSheet()
    for name in ["Normal", "BodyText", "Title", "Heading1", "Heading2", "Heading3"]:
        styles[name].fontName = "Research"
    styles["BodyText"].fontSize = 9
    styles["BodyText"].leading = 13.3
    styles["BodyText"].spaceAfter = 7
    styles["Title"].fontName = "ResearchBold"
    styles["Title"].fontSize = 25
    styles["Heading2"].fontName = "ResearchBold"
    styles["Heading2"].fontSize = 13
    styles["Heading2"].leading = 18
    styles["Heading2"].keepWithNext = True
    styles["Heading2"].textColor = colors.HexColor("#426b50")
    styles.add(ParagraphStyle("Cell", fontName="Research", fontSize=8, leading=11))
    story, buffer, table_rows, code = [], [], [], []
    in_code = False

    def rich(value: str) -> str:
        value = html.escape(value)
        value = re.sub(r"`([^`]+)`", r"<b>\1</b>", value)
        return value

    def flush() -> None:
        if buffer:
            story.append(Paragraph(rich(" ".join(buffer)), styles["BodyText"]))
            buffer.clear()
        if table_rows:
            count = len(table_rows[0])
            widths = [170, 85, 85, 85, 85] if count == 5 else [145, 275, 90]
            rows = [[Paragraph(rich(cell), styles["Cell"]) for cell in row] for row in table_rows]
            t = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
            t.setStyle(TableStyle([("BACKGROUND", (0,0),(-1,0),colors.HexColor("#e7eee8")),
                                  ("LINEBELOW",(0,0),(-1,0),.7,colors.HexColor("#426b50")),
                                  ("VALIGN",(0,0),(-1,-1),"TOP"),
                                  ("TOPPADDING",(0,0),(-1,-1),7),("BOTTOMPADDING",(0,0),(-1,-1),7),
                                  ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,colors.HexColor("#f6f6f2")])]))
            story.extend([t, Spacer(1,10)])
            table_rows.clear()

    for line in source.read_text().splitlines():
        if line.startswith("```"):
            flush()
            if in_code:
                story.append(Preformatted("\n".join(code), ParagraphStyle("Code",fontName="Research",fontSize=8,leading=12)))
                story.append(Spacer(1,10)); code.clear()
            in_code = not in_code
        elif in_code:
            code.append(line)
        elif line.startswith("!["):
            flush()
            match = re.match(r"!\[(.*?)\]\((.*?)\)",line)
            path = (source.parent / match.group(2)).resolve()
            from PIL import Image as PILImage
            with PILImage.open(path) as im:
                width, height = im.size
            target_width = 510
            target_height = height / width * target_width
            if target_height > 235:
                target_width *= 235 / target_height; target_height = 235
            story.append(KeepTogether([Image(str(path),width=target_width,height=target_height),
                                      Paragraph(rich(match.group(1)), styles["Cell"]), Spacer(1,12)]))
        elif line.startswith("#"):
            flush()
            heading = line.lstrip("# ")
            story.append(Paragraph(rich(heading), styles["Title" if line.startswith("# ") else "Heading2"]))
        elif line.startswith("|"):
            if buffer: flush()
            if not re.match(r"^\|[\s:|-]+\|$",line):
                table_rows.append([v.strip() for v in line.strip("|").split("|")])
        elif re.match(r"^\d+\. ", line):
            flush()
            story.append(Paragraph(rich(line), styles["BodyText"]))
        elif not line.strip():
            flush()
        else:
            if table_rows: flush()
            buffer.append(line)
    flush()

    def footer(canvas, doc):
        canvas.setFont("Research", 8)
        canvas.setFillColor(colors.HexColor("#606960"))
        canvas.drawString(42, 26, "PEDON-09  |  CM3720 research report")
        canvas.drawRightString(A4[0]-42, 26, str(doc.page))

    SimpleDocTemplate(str(output), pagesize=A4, leftMargin=42, rightMargin=42,
                      topMargin=40, bottomMargin=44, title="PEDON-09 Research Report",
                      author="PEDON-09").build(story,onFirstPage=footer,onLaterPages=footer)
    print(output)


if __name__ == "__main__":
    main()
