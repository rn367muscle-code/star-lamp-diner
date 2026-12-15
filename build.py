"""Build a standalone offline page. Python 3, standard library only."""
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / "src"
page = (src / "template.html").read_text(encoding="utf-8")
scripts = ["data", "game", "audio", "art", "windows", "ui"]
for token, files in [("/*STYLE*/", ["style.css"]), ("/*GAME*/", [s + ".js" for s in scripts])]:
    assert page.count(token) == 1
    page = page.replace(token, "\n".join((src / f).read_text(encoding="utf-8") for f in files))
out = root / "index.html"
out.write_text(page, encoding="utf-8")
print("Built index.html", out.stat().st_size, "bytes")
