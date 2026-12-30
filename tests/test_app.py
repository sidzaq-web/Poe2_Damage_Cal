"""Checks the app in a real browser before a push.

    pip install playwright
    playwright install chromium
    python tests/test_app.py

Exits with 1 if anything fails.
"""
import functools
import http.server
import re
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SINGLE = ROOT / "PoE2-damage-calculator.html"
BOW = "Test Bow\nGemini Bow\nQuality: 20\nAdds 40 to 70 Physical Damage\n150% increased Physical Damage"
PASTE = """t => {
  const d = new DataTransfer(); d.setData('text', t);
  document.body.dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true}));
}"""
failed = []


def check(name, ok, detail=""):
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"  ({detail})"))
    if not ok:
        failed.append(name)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def dps(page):
    return int(re.match(r"[\d,]+", page.inner_text("#bar").strip())[0].replace(",", ""))


def open_app(browser, url, width=1280):
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector("#trk .it", timeout=20000)
    return page, errors


def create(page, text):
    page.locator("[data-new]").first.click()
    page.fill("#mx", text)
    page.wait_for_timeout(350)
    page.click("#mc")
    page.wait_for_timeout(150)


def run(browser, url, label):
    page, errors = open_app(browser, url)
    base = dps(page)
    check(f"{label}: example build shows 2,300 DPS", base == 2300, base)

    create(page, BOW)
    bow = dps(page)
    check(f"{label}: a created weapon changes DPS", bow != base, bow)
    page.click("#gdf")
    page.wait_for_timeout(150)
    check(f"{label}: set as default keeps the weapon", dps(page) == bow, dps(page))

    page.click('[data-rs="add"]')
    page.click('[data-rs="0"]')
    page.wait_for_selector("#rl .it[data-n]")
    check(f"{label}: rune list opens", page.locator("#rl .it[data-n]").count() > 50)
    page.locator("#rl .it[data-n]").nth(1).click()
    page.wait_for_timeout(200)
    runed = dps(page)
    check(f"{label}: best rune raises DPS", runed > bow, f"{bow} to {runed}")

    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector(".rs")
    page.wait_for_timeout(600)
    check(f"{label}: changes survive a refresh", dps(page) == runed, dps(page))

    # Refusing the clipboard makes the page show the code, which can then be read here.
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {value: {writeText: () => Promise.reject()}, configurable: true})")
    page.click("#gexp")
    page.wait_for_function("document.querySelector('#gxt').value.length > 500")
    code = page.input_value("#gxt")
    page.evaluate(PASTE, code)
    page.wait_for_timeout(1500)
    again = dps(page)
    check(f"{label}: exported code loads with the same DPS", abs(again / runed - 1) < 0.01, f"{runed} and {again}")
    check(f"{label}: pasting a code shows no error", page.text_content("#perr") == "", page.text_content("#perr"))

    page.fill("#pcode", "not a real code")
    page.click("#pgo")
    page.wait_for_timeout(300)
    check(f"{label}: a bad code is refused with a message", page.text_content("#perr") != "")

    create(page, "Rarity: Rare\nTest Gem\nEmerald\n3% increased Attack Speed")
    check(f"{label}: a jewel can be created", not page.locator("#mk").evaluate("e => e.open"))
    check(f"{label}: no script errors", not errors, errors[:2])
    page.close()


def main():
    built = SINGLE.read_bytes() if SINGLE.exists() else b""
    subprocess.run([sys.executable, str(ROOT / "build.py")], check=True)
    check("single-file app was up to date with src", built == SINGLE.read_bytes(), "it is rebuilt now, commit it")

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    root = f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        run(browser, root + "src/", "Web app")
        run(browser, SINGLE.as_uri(), "Single file")

        page = browser.new_page()
        page.goto(root)
        page.wait_for_url("**/src/", timeout=10000)
        check("start page opens the app", True)
        page.close()

        page, errors = open_app(browser, root + "src/", 390)
        width = page.evaluate("document.documentElement.scrollWidth")
        check("phone: nothing runs off the side", width <= 390, width)
        check("phone: no script errors", not errors, errors[:2])
        browser.close()
    server.shutdown()

    print(f"\n{len(failed)} failed." if failed else "\nAll checks passed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
