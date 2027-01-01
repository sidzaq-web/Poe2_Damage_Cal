"""Copies the web app into desktop/dist and swaps Google Fonts for the font files in desktop/fonts, so the app works offline."""
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
DIST = HERE / "dist"
shutil.rmtree(DIST, ignore_errors=True)
shutil.copytree(HERE.parent / "src", DIST, ignore=shutil.ignore_patterns("firebase.js"))
shutil.copytree(HERE / "fonts", DIST / "fonts")
page = DIST / "index.html"
html, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', '<link rel="stylesheet" href="fonts/fonts.css">', page.read_text(encoding="utf-8"))
if n != 1:
    raise SystemExit("The Google Fonts line was not found in src/index.html")
page.write_text(re.sub(r'<link rel="preconnect"[^>]*>\n?', "", html), encoding="utf-8")
print("Ready:", DIST)
