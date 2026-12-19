"""Package the built design prototype, offline, with portable design assets."""
import html
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(".")
dist = root / "dist"
template = (dist / "index.html").read_text()
source = (root / "src/screens.ts").read_text()
palette = dict(re.findall(r"\['([^']+)', '(#[0-9A-F]{6})'\]", source))

def inline_js(match):
    code = (dist / match[1].lstrip("/")).read_text().replace("</script", "<\\/script")
    return f"<script type='module'>{code}</script>"

def inline_css(match):
    css = (dist / match[1].lstrip("/")).read_text()
    css = re.sub(r'@import\s*(?:url\([^)]*\)|"[^"]*")\s*;', '', css)
    return f"<style>{css}</style>"

document = re.sub(r'<link[^>]*rel="stylesheet"[^>]*href="(/assets/[^"]+)"[^>]*>', inline_css, template)
document = re.sub(r'<script[^>]*src="(/assets/[^"]+)"[^>]*></script>', inline_js, document)
document = document.replace("<title>Figma Make App</title>", "<title>Skillora · Android Design Review</title>")
document = document.replace(
    "</head>",
    "<style>a[download][href='./skillora-design.zip']{display:none}</style></head>",
)
if "<script type='module'>" not in document or "<style>" not in document:
    raise SystemExit("Could not inline the review prototype")

def diagram(role, rows):
    font = "system-ui,sans-serif"
    nodes = [
        '<rect width="1160" height="510" rx="24" fill="#F5F6FA"/>',
        f'<text x="36" y="58" font-family="{font}" font-size="30" font-weight="700" fill="#182033">Skillora · {role} navigation</text>',
    ]
    for i, row in enumerate(rows):
        y = 90 + 78 * i
        x = 36
        for j, word in enumerate(row):
            label = html.escape(word)
            width = max(95, len(word) * 9 + 26)
            if j:
                nodes.append(f'<path d="M{x-29} {y+23}h20m-6-6 6 6-6 6" fill="none" stroke="#586479" stroke-width="2"/>')
            nodes.append(f'<rect x="{x}" y="{y}" width="{width}" height="46" rx="12" fill="#EEEEFF" stroke="#E5E8F0"/>')
            nodes.append(f'<text x="{x+13}" y="{y+29}" font-family="{font}" font-size="15" font-weight="600" fill="#373779">{label}</text>')
            x += width + 38
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="510" viewBox="0 0 1160 510">' + "".join(nodes) + '</svg>'

flows = {}
flow_source = source.split("export const flows:")[1].split("export const palette")[0]
for role, block in re.findall(r"(Teacher|Student): \[(.*?)\],\n", flow_source):
    flows[role] = [re.findall(r"'([^']+)'", row) for row in re.findall(r"\[([^\[\]]+)\]", block)]
assert set(flows) == {"Teacher", "Student"}

export = root / "public/skillora-design.zip"
export.parent.mkdir(exist_ok=True)
with ZipFile(export, "w", ZIP_DEFLATED) as archive:
    archive.writestr("Skillora/Prototype/index.html", document)
    archive.write("design/REVIEW.md", "Skillora/START-HERE.md")
    archive.write("design/skillora-mark.svg", "Skillora/Assets/skillora-mark.svg")
    archive.writestr("Skillora/Design system/tokens.json", json.dumps({
        "color": palette, "viewport": {"width": 390, "height": 844},
        "typeface": {"mobile": "Roboto", "review": "Inter"},
        "typeSize": {"display": 29, "section": 18, "body": 14, "compact": 12},
        "minimumTarget": 44
    }, indent=2))
    for role, rows in flows.items():
        archive.writestr(f"Skillora/Flows/{role.lower()}-navigation.svg", diagram(role, rows))
assert ZipFile(export).testzip() is None
(dist / export.name).write_bytes(export.read_bytes())
