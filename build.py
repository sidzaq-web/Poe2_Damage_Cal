"""Packs everything in src into one HTML file that opens with a double-click."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "PoE2-damage-calculator.html"


def safe(text):
    """Keeps text from ending the script element it is placed in."""
    return re.sub(r"</(script)", r"<\\/\1", text, flags=re.I).replace("<!--", "<\\!--")


def main():
    page = (SRC / "index.html").read_text(encoding="utf-8")

    # Data files become text inside the page, and fetch() reads them from there.
    data = {p.name: p.read_text(encoding="utf-8") for p in sorted(SRC.glob("*.json"))}
    data["example.txt"] = (SRC / "example.txt").read_text(encoding="utf-8")
    shim = (
        "<script>(()=>{const F=" + safe(json.dumps(data, ensure_ascii=False)) + ",real=window.fetch?.bind(window);"
        "window.fetch=(u,o)=>{const n=String(u).split('/').pop();"
        "return n in F?Promise.resolve(new Response(F[n])):real(u,o)}})()</script>\n"
    )

    def inline(match):
        name = match.group(1)
        return "<script>\n" + safe((SRC / name).read_text(encoding="utf-8")) + "\n</script>"

    page, count = re.subn(r'<script src="([\w.-]+\.js)"></script>', inline, page)
    if not count:
        raise SystemExit("No script tags were found in index.html.")
    first = page.index("<script")
    page = page[:first] + shim + page[first:]

    licence = (SRC / "pob-license.txt").read_text(encoding="utf-8").replace("--", "- -")
    page += "\n<!-- Data from Path of Building Community. Licence:\n" + licence + "\n-->\n"
    OUT.write_text(page, encoding="utf-8")
    print(f"Wrote {OUT.name}, {OUT.stat().st_size / 1e6:.1f} MB, {count} scripts and {len(data)} data files.")


if __name__ == "__main__":
    main()
