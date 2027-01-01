"""Opens the finished Windows app and checks that it works, by driving its real window."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

EXE, SHOT = Path(sys.argv[1]).resolve(), sys.argv[2]
# The folder the game makes in Documents, so the Build Planner file has somewhere to go.
docs = subprocess.run(["powershell", "-NoProfile", "-Command", "[Environment]::GetFolderPath('MyDocuments')"], capture_output=True, text=True, check=True).stdout.strip()
game = Path(docs) / "My Games" / "Path of Exile 2"
game.mkdir(parents=True, exist_ok=True)


def check(what, ok, info=""):
    print("PASS" if ok else "FAIL", what, "" if ok else info, flush=True)
    if not ok:
        raise SystemExit(1)


begin = time.time()
app = subprocess.Popen([str(EXE)], env={**os.environ, "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS": "--remote-debugging-port=9333"})
try:
    with sync_playwright() as p:
        for _ in range(60):
            try:
                browser = p.chromium.connect_over_cdp("http://127.0.0.1:9333")
                if browser.contexts and browser.contexts[0].pages:
                    break
            except Exception:
                pass
            time.sleep(0.5)
        page = browser.contexts[0].pages[0]
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.wait_for_selector(".wsb", timeout=30000)
        print(f"Window ready after {time.time() - begin:.1f} s at {page.url}", flush=True)
        page.wait_for_timeout(1500)
        check("the example build shows its DPS", page.inner_text("#bar").split()[0] == "2,883", page.inner_text("#bar")[:80])
        check("the fonts are inside the app", page.evaluate("document.fonts.load('600 20px \"Grenze Gotisch\"').then(f => f.length)") == 1)
        page.click("#gbp")
        page.wait_for_function("document.querySelector('#gxm').textContent")
        made = sorted((game / "BuildPlanner").glob("*.build"))
        check("the Build Planner file is in the game's folder", len(made) == 1 and len(json.loads(made[0].read_text(encoding="utf-8"))["passives"]) > 50, page.inner_text("#gxm"))
        check("the app says so", "game's Build Planner folder" in page.inner_text("#gxm"), page.inner_text("#gxm"))
        page.fill("#pcode", "https://pobb.in/this-build-does-not-exist-000")
        page.click("#pgo")
        page.wait_for_function("document.querySelector('#perr').textContent", timeout=40000)
        said = page.inner_text("#perr")
        print("A link with no build says:", said, flush=True)
        check("Rust answers for a link", any(w in said for w in ("no build behind", "did not give", "could not be reached")), said)
        check("other addresses are refused", page.evaluate("window.__TAURI__.core.invoke('open_link', {url: 'https://example.com/'}).then(() => 'opened', e => e)") == "That link cannot be opened from here.")
        page.reload()
        page.wait_for_selector(".wsb", timeout=30000)
        page.wait_for_timeout(1500)
        page.screenshot(path=SHOT)
        check("no script errors", not errors, errors[:3])
finally:
    app.kill()
