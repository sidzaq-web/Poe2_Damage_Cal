"""Checks the app in a real browser before a push.

    pip install playwright
    playwright install chromium
    python tests/test_app.py

Exits with 1 if anything fails.
"""
import functools
import http.server
import io
import json
import re
import subprocess
import sys
import threading
import zipfile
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
    page.wait_for_selector(".wsb", timeout=20000)
    return page, errors


def create(page, text):
    page.locator("[data-new]").first.click()
    page.fill("#mx", text)
    page.wait_for_timeout(350)
    page.click("#mc")
    page.wait_for_timeout(150)


FAKE_LOGIN = """export function start(config, onUser) {
  const key = u => 'fake-' + u, read = () => JSON.parse(localStorage.getItem(key(who)) || '{}');
  let who = localStorage.getItem('fake-who');
  const write = o => localStorage.setItem(key(who), JSON.stringify(o)), tell = () => onUser(who ? {id: who, name: who} : null);
  setTimeout(tell);
  return {
    login: async () => { who = window.nextUser || 'ann'; localStorage.setItem('fake-who', who); tell(); },
    logout: async () => { who = null; localStorage.removeItem('fake-who'); tell(); },
    list: async () => Object.entries(read()).map(([id, b]) => ({...b, id})),
    put: async (id, b) => { if (window.failPut) throw {code: 'permission-denied'}; write({...read(), [id]: b}); },
    del: async id => { const o = read(); delete o[id]; write(o); }};
}"""
FAKE_CLAUDE = """(() => {const docs = new Map(), subs = [];
  const send = () => subs.forEach(f => f({metadata: {fromCache: false}, docs: [...docs].map(([id, d]) => ({id, data: () => d}))}));
  const db = {collection: path => (window.dbPath = path, {doc: id => ({set: async b => { docs.set(id, b); send(); }, delete: async () => { docs.delete(id); send(); }}), onSnapshot: f => { subs.push(f); setTimeout(send); }})};
  window.claude = {use: async n => n === 'db' ? db : n === 'downloads' ? {save: async f => { window.saved = {name: f.filename, bytes: typeof f.data === 'string' ? f.data : [...new Uint8Array(await f.data.arrayBuffer())]}; return {status: 'saved'}; }} : n === 'user' ? {id: async () => 'me1', can: async () => window.canSave ?? null} : null};
})()"""


PLAN_XML = """<PathOfBuilding2><Build ascendClassName="Acolyte of Chayula"/><Tree activeSpec="1"><Spec nodes="74,144,328,1347,44683">
<WeaponSet1 nodes="144"/><WeaponSet2 nodes="328"/></Spec></Tree><Skills activeSkillSet="1"><SkillSet id="1">
<Skill enabled="true" mainActiveSkill="1"><Gem enabled="true" gemId="Metadata/Items/Gem/SkillGemIceShot" skillId="IceShotPlayer"/>
<Gem enabled="true" gemId="Metadata/Items/Gem/SupportGemEmbitter" skillId="SupportEmbitterPlayer"/><Gem enabled="false" gemId="Metadata/Items/Gems/SupportGemExecuteThree" skillId="x"/></Skill>
<Skill enabled="false"><Gem enabled="true" gemId="Metadata/Items/Gem/SkillGemSnipe" skillId="SnipePlayer"/></Skill></SkillSet></Skills>
<Items activeItemSet="1"><Item id="1">Rarity: RARE
{enchant}Allocates Inescapable Cold
</Item><ItemSet id="1"><Slot name="Amulet" itemId="1"/></ItemSet></Items></PathOfBuilding2>"""


def planner(browser, url, label):
    """The file for the Build Planner in the game."""
    page, errors = open_app(browser, url)
    with page.expect_download() as got:
        page.click("#gbp")
    text = Path(got.value.path()).read_text(encoding="utf-8")
    plan = json.loads(text)
    check(f"{label}: planner file ends in .build", got.value.suggested_filename.endswith(".build"), got.value.suggested_filename)
    check(f"{label}: planner file has passives and skills", len(plan["passives"]) > 100 and plan["skills"][0]["id"].startswith("Metadata/"))
    with page.expect_download() as got:
        page.click("#gbj")
    check(f"{label}: the .json file holds the same", got.value.suggested_filename.endswith(".json") and Path(got.value.path()).read_text(encoding="utf-8") == text)
    plan = page.evaluate("x => Planner.make(x, 'T')", PLAN_XML)
    sets = [x.get("weapon_set") for x in plan["passives"]]
    check(f"{label}: planner weapon sets, anoint and start point", sets == [None, None, None, 1, 2], plan["passives"])
    check(f"{label}: planner skips what is switched off", plan["ascendancy"] == "Monk3" and plan["skills"] == [{"id": "Metadata/Items/Gem/SkillGemIceShot", "support_skills": [{"id": "Metadata/Items/Gem/SupportGemEmbitter"}]}], plan["skills"])
    check(f"{label}: planner has no script errors", not errors, errors[:2])
    page.close()


def penetration(browser, url):
    """Each element has its own card, and the parts add up to the total."""
    page, errors = open_app(browser, url)
    read = """() => [...document.querySelectorAll('.pn')].map(c => [c.querySelector('.pnh b').textContent, parseFloat(c.querySelector('strong').lastChild.textContent), [...c.querySelectorAll('li b')].reduce((s, x) => s + parseFloat(x.textContent), 0)])"""
    check("penetration: one card per element", [x[0] for x in page.evaluate(read)] == ["Fire", "Cold", "Lightning", "Chaos"])
    before = page.evaluate(read)
    page.click('[data-slot="Ring 1"]')
    create(page, "Test Ring\nSapphire Ring\nDamage Penetrates 15% Cold Resistance\nDamage Penetrates 6% Elemental Resistances")
    after = page.evaluate(read)
    check("penetration: a new ring adds to the right elements", [round(b[1] - a[1]) for a, b in zip(before, after)] == [6, 21, 6, 0], after)
    check("penetration: the sources add up", all(abs(x[1] - x[2]) < 0.2 for x in after), after)
    check("penetration: no script errors", not errors, errors[:2])
    page.close()


def load(page, code, answer="#lwr"):
    """Load a build, and answer the question about the one on screen if it comes up."""
    page.fill("#pcode", code)
    page.click("#pgo")
    page.wait_for_timeout(700)
    asked = page.locator("#lw").is_visible()
    if asked:
        page.click(answer)
    page.wait_for_timeout(1500)
    return asked


def save_first(browser, url):
    """Loading a build asks before it replaces one that is not saved."""
    page, errors = open_app(browser, url)
    gloom = (ROOT / "tests" / "gloomform.txt").read_text().strip()
    first = page.evaluate("JSON.parse(localStorage.getItem('poe2dmg.v1')).pob")
    check("save first: an unchanged example does not ask", not load(page, gloom))
    who = page.evaluate("document.querySelector('#psk').selectedOptions[0].text.split(' (')[0]")
    asked = load(page, first, "#lwc")
    check("save first: a build that is not saved asks", asked)
    check("save first: Cancel keeps it", page.evaluate("document.querySelector('#psk').selectedOptions[0].text.split(' (')[0]") == who and "still here" in page.inner_text("#perr") and page.input_value("#pcode"))
    page.click("#pgo")
    page.wait_for_selector("#lw[open]")
    page.fill("#lwn", "My gloom")
    page.click("#lws")
    page.wait_for_timeout(1500)
    check("save first: Save and load does both", page.evaluate("document.querySelector('#psk').selectedOptions[0].text.split(' (')[0]") != who and "(1)" in page.inner_text("#mb"), page.evaluate("document.querySelector('#psk').selectedOptions[0].text.split(' (')[0]"))
    page.click("#mb")
    page.click("#list [data-o]")
    page.wait_for_selector("#lw[open]")
    page.click("#lwr")
    page.wait_for_function("!document.querySelector('#bd').open")
    page.wait_for_timeout(1500)
    check("save first: opening a saved build asks too", page.evaluate("document.querySelector('#psk').selectedOptions[0].text.split(' (')[0]") == who)
    page.reload()
    page.wait_for_selector(".wsb")
    page.wait_for_timeout(800)
    page.locator(".wsb").nth(1).click()
    page.wait_for_timeout(300)
    check("save first: a saved build does not ask, even after a reload and only looking around", not load(page, first))
    page.click("#mb")
    page.click("#list [data-o]")
    page.wait_for_selector("#lw[open]")
    page.click("#lwr")
    page.wait_for_timeout(1500)
    page.click('[data-slot="Ring 1"]')
    page.click("#goff") if page.locator("#goff").count() else create(page, "Odd Ring\nSapphire Ring\n+20 to maximum Life")
    page.fill("#pcode", first)
    page.click("#pgo")
    page.wait_for_selector("#lw[open]")
    check("save first: a changed build asks again, with its own name", page.input_value("#lwn") == "My gloom" and page.inner_text("#lws") == "Replace it and load")
    page.click("#lwc")
    check("save first: no script errors", not errors, errors[:2])
    page.close()


def shield_skill(browser, url):
    """Shield Wall works with every armoured shield, and its damage comes from the shield."""
    page, errors = open_app(browser, url)
    load(page, (ROOT / "tests" / "shieldwall.txt").read_text())
    check("shield: a Tower Shield is accepted", "Shield Wall needs a" not in page.inner_text(".rq"), page.inner_text(".rq")[:200])
    page.check("#nrq")
    page.wait_for_timeout(300)
    check("shield: same DPS as Path of Building (107.8)", abs(float(page.inner_text("#bar").split()[0].replace(",", "")) - 107.8) < 1, page.inner_text("#bar")[:60])
    page.click('[data-slot="Weapon 2"]')
    for name, base, works in (("Test Crest", "Blazon Crest Shield", True), ("Test Targe", "Hardwood Targe", True), ("Test Buckler", "Leather Buckler", False)):
        create(page, f"{name}\n{base}\n+5 to maximum Life")
        text = page.inner_text(".rq")
        check(f"shield: {base} {'works' if works else 'is refused'}", ("Shield Wall needs a" not in text) == works, text[:160])
    check("shield: no script errors", not errors, errors[:2])
    page.close()


def gem_cards(browser, url):
    """Pointing at a gem shows what it does. A tap does the same on a phone."""
    page, errors = open_app(browser, url)
    page.click('[data-tab="skills"]')
    page.wait_for_timeout(700)
    gems = page.locator(".gm li[data-gem]")
    texts = []
    for i in range(gems.count()):
        gems.nth(i).hover()
        page.wait_for_timeout(40)
        texts.append(page.inner_text("#tip"))
    check("gem cards: every gem has a description", all(len(t) > 80 and "No description" not in t and "Loading" not in t for t in texts), texts[:1])
    check("gem cards: a skill shows its numbers for its real level", "Numbers are for skill level 20" in texts[0] and "Attack damage: 250% of base" in texts[0], texts[0])
    check("gem cards: supports say what they change", any("Support gem" in t and "Supported Skills" in t for t in texts))
    gems.nth(0).hover()
    page.keyboard.down("Alt")
    page.mouse.move(5, 5)
    check("gem cards: Alt keeps the card open", page.locator("#tip").is_visible())
    page.keyboard.up("Alt")
    page.locator("[data-se]").first.click()
    page.locator("[data-sa]").first.hover()
    page.wait_for_timeout(100)
    check("gem cards: they work in the support list too", "Support gem" in page.inner_text("#tip"))
    check("gem cards: no script errors", not errors, errors[:2])
    page.close()
    context = browser.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True)
    page = context.new_page()
    page.goto(url)
    page.wait_for_selector(".wsb")
    page.tap('[data-tab="skills"]')
    page.locator(".gmn").first.tap()
    page.wait_for_timeout(700)
    check("gem cards: a tap opens one on a phone", page.locator("#tip").is_visible() and "Attack damage" in page.inner_text("#tip"))
    context.close()


def desktop_hooks(browser, url):
    """The page inside the desktop app, with a stand-in for its Rust side."""
    code = (ROOT / "tests" / "gloomform.txt").read_text().strip()
    context = browser.new_context()
    context.add_init_script("""window.calls = []; window.__TAURI__ = {core: {invoke: async (c, a) => { window.calls.push([c, a]);
      if (c === 'load_link') { if (/bad/.test(a.link)) throw 'There is no build behind that link.'; return %s; }
      if (c === 'save_build') return {name: a.name + '.build', folder: 'C:/x', in_game: true}; }}}""" % json.dumps(code))
    page = context.new_page()
    page.goto(url)
    page.wait_for_selector(".wsb")
    page.wait_for_timeout(600)
    page.click("#gbp")
    page.wait_for_function("document.querySelector('#gxm').textContent")
    saved = page.evaluate("window.calls.find(c => c[0] === 'save_build')[1]")
    check("desktop: the planner file goes through Rust", "passives" in json.loads(saved["text"]) and saved["json"] is False and "Build Planner folder" in page.inner_text("#gxm"))
    load(page, "https://pobb.in/bad")
    check("desktop: a dead link is explained", "no build behind" in page.inner_text("#perr"))
    before = page.inner_text("#bar")
    load(page, "https://poe.ninja/poe2/pob/1a2b")
    check("desktop: a link loads its build", page.inner_text("#bar") != before and not page.inner_text("#perr"), page.inner_text("#perr"))
    page.click("#njo")
    check("desktop: poe.ninja opens in the normal browser", page.evaluate("window.calls.at(-1)")[0] == "open_link" and len(context.pages) == 1)
    context.close()


def other_build(browser, url):
    """Items you added stay with their build, and can be brought back."""
    page, errors = open_app(browser, url)
    gloom = (ROOT / "tests" / "gloomform.txt").read_text().strip()
    first = page.evaluate("JSON.parse(localStorage.getItem('poe2dmg.v1')).pob")
    row = page.locator("#gr .it[data-i]").filter(has_text="Old Test Bow")

    def swap(code):
        load(page, code)
        page.click('[data-slot="Weapon 1"]')
        page.wait_for_timeout(300)

    swap(first)
    create(page, "Old Test Bow\nShortbow\nAdds 5 to 9 Physical Damage")
    check("other build: the new bow is in the list", row.count() == 1)
    swap(first)
    check("other build: loading the same build keeps it", row.count() == 1)
    swap(gloom)
    check("other build: it is gone from another build", row.count() == 0)
    page.click("#gob")
    check("other build: one button brings it back", row.count() == 1 and page.locator("#gob").count() == 0)
    check("other build: no script errors", not errors, errors[:2])
    page.close()


def supports(browser, url):
    """Support gems can be changed on a skill, and every number follows."""
    page, errors = open_app(browser, url)
    ready = "!document.querySelector('#sl').textContent.includes('Working out')"
    start = dps(page)
    page.click('[data-tab="skills"]')
    page.locator("[data-se]").first.click()
    page.wait_for_function(ready)
    check("supports: five slots", page.locator("[data-ss]").count() == 5)
    names = page.locator(".sds b").all_inner_texts()
    page.locator("[data-sa]:not(:disabled)").first.click()
    page.wait_for_function(ready)
    better = dps(page)
    check("supports: the best gem raises the DPS at once", better > start, (start, better))
    gained = [float(x.rstrip("%").replace("−", "-").replace("+", "")) for x in page.locator("[data-sa]:not(:disabled) i").all_inner_texts()]
    check("supports: the list is sorted by damage", gained == sorted(gained, reverse=True), gained[:5])
    page.reload()
    page.wait_for_selector(".wsb")
    page.wait_for_timeout(600)
    check("supports: kept after a reload", dps(page) == better, dps(page))
    page.evaluate("() => { navigator.clipboard.writeText = () => Promise.reject() }")
    page.click("#gexp")
    page.wait_for_function("document.querySelector('#gxt').value")
    code = page.input_value("#gxt")
    page.click('[data-tab="skills"]')
    page.locator("[data-se]").first.click()
    page.wait_for_function(ready)
    page.locator("[data-sx]").first.click()
    page.wait_for_function(ready)
    check("supports: a gem can be removed", "Empty slot" in page.locator(".sds b").all_inner_texts())
    page.click("[data-sr]")
    page.wait_for_function(ready)
    check("supports: the build's own gems come back", page.locator(".sds b").all_inner_texts() == names and dps(page) == start, dps(page))
    load(page, code)
    check("supports: the exported code has the new gem", abs(dps(page) / better - 1) < 0.001, (dps(page), better))
    check("supports: no script errors", not errors, errors[:2])
    page.close()


def save_as(page, name):
    page.click("#sv")
    page.fill("#bn", name)
    page.click("#save")
    page.wait_for_function("!document.querySelector('#save').disabled")
    return page.inner_text("#msg2")


def accounts(browser, url):
    """Saved builds and log in, with stand-ins for Google and Claude."""
    page, errors = open_app(browser, url)
    check("builds: no log in button when it is not set up", page.locator("#lin").is_hidden())
    start = dps(page)
    page.locator(".sl button").nth(1).click()
    page.click("#goff")
    page.wait_for_timeout(300)
    changed = dps(page)
    check("builds: saves in this browser", "in this browser" in save_as(page, "Empty <b>slot</b>"))
    page.click("#bx")
    page.click("#gback")
    page.wait_for_timeout(300)
    check("builds: the defaults are back before opening", dps(page) == start != changed, (start, changed))
    page.reload()
    page.wait_for_selector(".wsb")
    page.click("#mb")
    check("builds: the name is shown as text", page.inner_text("#list li b") == "Empty <b>slot</b>")
    page.click("#list [data-o]")
    page.wait_for_selector("#lw[open]")
    page.click("#lwr")
    page.wait_for_function("!document.querySelector('#bd').open")
    page.wait_for_timeout(1200)
    check("builds: opening one brings its gear and DPS back", dps(page) == changed, (dps(page), changed))
    page.click("#sv")
    check("builds: the same name says Replace", page.inner_text("#save") == "Replace")
    page.click("#list [data-rm]")
    check("builds: delete asks first", page.locator("#list li").count() == 1)
    page.click("#list [data-rm]")
    page.wait_for_timeout(100)
    check("builds: and then deletes", page.locator("#list li").count() == 0)
    check("builds: no script errors", not errors, errors[:2])
    page.close()

    context = browser.new_context(viewport={"width": 390, "height": 844})
    context.route("**/config.js", lambda r: r.fulfill(content_type="text/javascript", body="window.LOGIN={apiKey:'x'}"))
    context.route("**/firebase.js", lambda r: r.fulfill(content_type="text/javascript", body=FAKE_LOGIN))
    page = context.new_page()
    page.goto(url)
    page.wait_for_selector(".wsb")
    page.wait_for_selector("#lin:not([hidden])")
    save_as(page, "Before login")
    page.click("#blog")
    page.wait_for_selector("[data-mv]")
    page.click("[data-mv]")
    page.wait_for_timeout(200)
    check("login: a browser build moves to the account", page.locator("[data-o=acct]").count() == 1 and page.locator("[data-o=local]").count() == 0)
    check("login: saves to the account", "in your account" in save_as_open(page, "Ann build"))
    page.evaluate("window.failPut = true")
    check("login: a refused save is reported", "did not accept" in save_as_open(page, "Refused") and page.locator("[data-o=acct]").count() == 2)
    page.reload()
    page.wait_for_selector(".wsb")
    page.click("#mb")
    page.wait_for_selector("[data-o=acct]")
    check("login: still there after a reload", page.locator("[data-o=acct]").count() == 2)
    check("login: fits a phone", page.evaluate("document.documentElement.scrollWidth") <= 390)
    page.click("#bx")
    page.click("#lin")
    page.wait_for_timeout(200)
    check("login: logging out hides the builds", page.inner_text("#mb") == "My builds" and page.inner_text("#lin") == "Log in")
    page.evaluate("window.nextUser = 'bob'")
    page.click("#lin")
    page.wait_for_timeout(300)
    check("login: another person does not see them", page.locator("#list li").count() == 0 and "bob" in page.inner_text("#awho"))
    context.close()

    context = browser.new_context()
    context.add_init_script(FAKE_CLAUDE)
    page = context.new_page()
    page.goto(url)
    page.wait_for_selector(".wsb")
    page.wait_for_function("document.querySelector('#awho').textContent")
    check("Claude: saves to the person's private data", "in your account" in save_as(page, "Mine") and page.evaluate("window.dbPath") == "data/users/me1" and page.locator("[data-o=acct]").count() == 1)
    page.click("#bx")
    page.click("#gbp")
    page.wait_for_function("window.saved")
    saved = page.evaluate("window.saved")
    packed = zipfile.ZipFile(io.BytesIO(bytes(saved["bytes"])))
    check("Claude: the planner file comes in a working zip", packed.testzip() is None and packed.namelist()[0].endswith(".build") and "passives" in json.loads(packed.read(packed.namelist()[0])), saved["name"])
    context.close()
    context = browser.new_context()
    context.add_init_script(FAKE_CLAUDE + ";window.canSave=false")
    page = context.new_page()
    page.goto(url)
    page.wait_for_selector(".wsb")
    check("Claude: a visitor who may not save uses the browser", "in this browser" in save_as(page, "Visitor"))
    context.close()


def save_as_open(page, name):
    page.fill("#bn", name)
    page.click("#save")
    page.wait_for_function("!document.querySelector('#save').disabled")
    return page.inner_text("#msg2")


def set_dps(page, n):
    text = page.inner_text(f'.wsb[data-ws="{n}"] > b').replace(",", "")
    return float(text.split()[0]) if text[0].isdigit() else 0


def sets(page, label):
    """Weapon sets and buffs. Starts and ends on weapon set 1 with only set 1 filled."""
    one = set_dps(page, 1)
    page.click('[data-ws="2"]')
    create(page, "Big Bow\nGemini Bow\nQuality: 20\nAdds 300 to 400 Physical Damage\n200% increased Physical Damage")
    two = set_dps(page, 2)
    check(f"{label}: a weapon in set 2 has its own DPS", two > one == set_dps(page, 1), f"{one} and {two}")
    check(f"{label}: the bar follows the set on screen", dps(page) == two, dps(page))
    page.click('[data-ws="1"]')
    check(f"{label}: set 1 keeps its weapon", dps(page) == one, dps(page))
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector(".wsb")
    page.wait_for_timeout(600)
    first = page.locator(".wsb").first
    check(f"{label}: the highest DPS set opens first", first.get_attribute("data-ws") == "2" == page.get_attribute('.wsb[aria-pressed="true"]', "data-ws"))

    # A curse cast from set 2 gets its level from the weapon in set 2.
    page.click('[data-slot="Weapon 1"]')
    create(page, "Curse Wand\nWithered Wand\n+5 to Level of all Spell Skills")
    page.click('[data-ws="1"]')
    page.click('[data-tab="buffs"]')
    page.select_option("#bfq", "Elemental Weakness")
    page.click("#bfa")
    page.wait_for_timeout(200)
    check(f"{label}: a buff from set 2 raises set 1 DPS", dps(page) > one, dps(page))
    check(f"{label}: the buff uses set 2's level", "Level 25" in page.inner_text(".bf"), page.inner_text(".bf")[:80])
    page.uncheck('.bf input[type="checkbox"]')
    page.wait_for_timeout(200)
    check(f"{label}: switching the buff off removes it", dps(page) == one, dps(page))
    page.click("#bfr")
    page.click('[data-tab="gear"]')


def unequip(page, label):
    """Empties the helmet slot, keeps it empty over a refresh, then puts the helmet back."""
    page.click('[data-slot="Helmet"]')
    name = page.inner_text('[data-slot="Helmet"] b')
    pool = page.inner_text("#bH")
    page.click("#goff")
    page.wait_for_timeout(200)
    slot = lambda: page.inner_text('[data-slot="Helmet"] b')
    check(f"{label}: unequip empties the slot", slot() == "Empty" and page.locator("#goff").count() == 0, slot())
    check(f"{label}: unequip changes the hit pool", page.inner_text("#bH") != pool, page.inner_text("#bH"))
    page.click("#gdf")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector(".wsb")
    page.wait_for_timeout(600)
    check(f"{label}: an empty default survives a refresh", slot() == "Empty", slot())
    page.click('[data-slot="Helmet"]')
    page.locator("#gr .it[data-i]").first.click()
    page.wait_for_timeout(200)
    page.click("#gdf")
    check(f"{label}: the item can be put on again", slot() == name, slot())
    page.click('[data-slot="Weapon 1"]')


def needs(page, label):
    """A weapon of the wrong type, or too few attributes, must stop the skill."""
    text = lambda: page.inner_text("#bar")
    page.click("#gback") if page.is_enabled("#gback") else None
    good = dps(page)
    create(page, "Wrong Wand\nWithered Wand")
    page.wait_for_timeout(200)
    check(f"{label}: a wrong weapon type stops the skill", "No DPS" in text() and "needs a Bow" in text(), text())
    page.click("#gone")
    check(f"{label}: the right weapon works again", dps(page) == good, dps(page))
    create(page, "Heavy Bow\nGemini Bow\n+200 Strength Requirement\n900% increased Dexterity Requirement")
    page.wait_for_timeout(200)
    check(f"{label}: missing attributes stop the skill", "No DPS" in text() and "Dexterity" in text(), text())
    page.check("#nrq")
    page.wait_for_timeout(200)
    check(f"{label}: requirements can be ignored", "No DPS" not in text(), text())
    page.uncheck("#nrq")
    page.click("#gone")
    check(f"{label}: the skill works after going back", dps(page) == good, dps(page))


def who(page, label):
    page.click('[data-tab="skills"]')
    gems = page.inner_text(".gmg")
    check(f"{label}: the skill list shows skills and supports", "Lightning Arrow" in gems and "Elemental Armament I" in gems and page.locator(".gm .gi").count() >= 2, gems)
    chips = page.locator(".gm .gdp").first.inner_text()
    check(f"{label}: the main skill shows its DPS on its card", f"{dps(page):,} DPS" in chips, chips)
    check(f"{label}: skills say which weapon set they work in", "Weapon set 1" in chips, chips)
    page.click('[data-tab="gear"]')
    line = page.inner_text(".who")
    check(f"{label}: level and class are shown", line == "Level 90 Ranger" and page.locator("#pnm").count() == 0, line)


def when_hit(page, label):
    """Shadow Illusion has no attack speed: its DPS is damage per explosion times hits taken."""
    load(page, (ROOT / "tests" / "gloomform.txt").read_text())
    page.wait_for_timeout(1800)
    chosen = page.locator("#psk option:checked").inner_text()
    check(f"{label}: Shadow Illusion is picked over the main skill", "Shadow Illusion" in chosen, chosen)
    check(f"{label}: an import opens the highest DPS skill", "(highest DPS)" in chosen, chosen)
    page.check("#nrq")
    page.wait_for_timeout(200)
    hit = int(page.locator(".tre b").first.inner_text().replace(",", ""))
    rate = float(page.input_value("#trh"))
    check(f"{label}: hits per second follow cooldown recovery", abs(rate - 4.29) < 0.02, rate)
    check(f"{label}: DPS is damage per explosion times hits", abs(dps(page) / (hit * 30 / 7) - 1) < 0.01, f"{hit} x {rate}, {dps(page)}")
    page.fill("#trh", "10")
    page.press("#trh", "Enter")
    page.wait_for_timeout(200)
    check(f"{label}: the hit rate can be typed", abs(dps(page) / (hit * 10) - 1) < 0.01, dps(page))


def tree(page, label):
    """The passive tree has its own tab. Removing a passive there must move the numbers."""
    check(f"{label}: the tree is hidden on the Gear tab", not page.is_visible("#tcv"))
    page.click('[data-tab="tree"]')
    page.wait_for_selector("#trk .it")
    box = page.locator("#tcv").bounding_box()
    check(f"{label}: the tree opens in its own tab", box and box["width"] > 200 and "passive points used" in page.inner_text("#tpt"), box)
    before = dps(page)
    page.select_option("#tmd", "rem")
    page.wait_for_timeout(400)
    page.locator("#trk .it[data-n]").first.click()
    page.click("#tgo")
    page.wait_for_timeout(400)
    changed = "with your changes" in page.inner_text("#bar")
    check(f"{label}: the tree stays open after a change", changed and page.is_visible("#tcv"), page.inner_text("#bar"))
    page.click("#tun")
    page.wait_for_timeout(300)
    check(f"{label}: undo puts the passive back", dps(page) == before, dps(page))
    page.click('[data-tab="gear"]')


def scales(page, label):
    """Lines like "per 5 of your lowest Attribute" follow the character's own attributes."""
    create(page, "Clever Ring\nRuby Ring\n5% increased Damage per 5 of your lowest Attribute")
    row = page.locator(".cr", has_text="lowest Attribute")
    check(f"{label}: a lowest attribute line reads the character", "117" in row.inner_text() and "23 times" in row.inner_text(), row.inner_text())
    create(page, "Clever Belt\nHeavy Belt\n+40 to all Attributes")
    check(f"{label}: it follows new gear", "157" in row.inner_text() and "31 times" in row.inner_text(), row.inner_text())
    page.click("#gback")


def run(browser, url, label):
    page, errors = open_app(browser, url)
    base = dps(page)
    hidden = page.evaluate("PoB.tree().then(t => [...t.values()].filter(n => ['Devotion to the King', 'Archon of Chayula'].includes(n.n)).length)")
    check(f"{label}: hidden ascendancy passives are on the tree", hidden == 2, hidden)
    check(f"{label}: example build shows 2,883 DPS", base == 2883, base)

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
    page.wait_for_selector("#lw[open]")
    page.click("#lwr")
    page.wait_for_timeout(1500)
    again = dps(page)
    check(f"{label}: exported code loads with the same DPS", abs(again / runed - 1) < 0.01, f"{runed} and {again}")
    check(f"{label}: pasting a code shows no error", page.text_content("#perr") == "", page.text_content("#perr"))

    page.fill("#pcode", "not a real code")
    page.click("#pgo")
    page.wait_for_timeout(300)
    check(f"{label}: a bad code is refused with a message", page.text_content("#perr") != "")

    tree(page, label)
    sets(page, label)
    unequip(page, label)
    needs(page, label)
    scales(page, label)
    who(page, label)
    when_hit(page, label)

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

        penetration(browser, root + "src/")
        supports(browser, root + "src/")
        other_build(browser, root + "src/")
        shield_skill(browser, root + "src/")
        gem_cards(browser, root + "src/")
        desktop_hooks(browser, root + "src/")
        save_first(browser, root + "src/")
        accounts(browser, root + "src/")
        planner(browser, root + "src/", "Web app")
        planner(browser, SINGLE.as_uri(), "Single file")

        page = browser.new_page()
        page.goto(root)
        page.wait_for_url("**/src/", timeout=10000)
        check("start page opens the app", True)
        page.close()

        page, errors = open_app(browser, root + "src/", 390)
        width = page.evaluate("document.documentElement.scrollWidth")
        check("phone: nothing runs off the side", width <= 390, width)
        for tab, target in (("skills", ".gmg"), ("tree", "#tcv"), ("buffs", ".bfp"), ("def", "#dkey"), ("cond", ".csec"), ("calc", "#tot"), ("gear", "#pick")):
            page.click(f'[data-tab="{tab}"]')
            others = [t for t in ("#dkey", "#tot", "#tcv", "#pick") if t != target and page.locator(t).count() and page.locator(t).is_visible()]
            shown = tab == "cond" or page.locator(target).first.is_visible()
            width = page.evaluate("document.documentElement.scrollWidth")
            check(f"phone: the {tab} tab shows only its own section and fits", shown and not others and width <= 390, (shown, others, width))
        check("phone: no script errors", not errors, errors[:2])
        browser.close()
    server.shutdown()

    print(f"\n{len(failed)} failed." if failed else "\nAll checks passed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
