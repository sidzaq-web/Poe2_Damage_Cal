# PoE2 damage calculator

A Path of Exile 2 build calculator that runs entirely in the browser. There is no server and no framework to install.

## Run it

**Easiest:** open `PoE2-damage-calculator.html` (the single-file app) in Chrome, Edge or Firefox.

**On the web:** when GitHub Pages is on for this repository (main branch, root folder), `index.html` opens the app in `src`.

**From the source:** browsers block data files when `src/index.html` is opened directly, so start a small local server:

    cd src
    python -m http.server 8000

Then open http://localhost:8000.

## Make the single-file app again

After changing anything in `src`, run:

    python build.py

This puts every script and data file into `PoE2-damage-calculator.html`. It needs Python 3 and nothing else.

## Test before pushing

    pip install playwright
    playwright install chromium
    python tests/test_app.py

This rebuilds the single-file app and checks both versions in a real browser: loading, creating items, weapon sets, buffs, runes, jewels, saving, exporting and the phone layout. Push only when it says "All checks passed."

## Files in src

| File | What it does |
|---|---|
| `index.html` | Page layout, styles, the damage formula (`calc`) and the calculator section |
| `pob.js` | Reads Path of Building codes, items and modifiers, works out defences, compares and exports builds |
| `gear.js` | Gear slots, the change panel, the item box, defaults, delete and undo |
| `sets.js` | Weapon set tabs and the Buffs tab |
| `create.js` | The "Create Custom Item from Text" window and paste anywhere |
| `runes.js` | Rune sockets and the rune picker |
| `jewels.js` | The jewel builder |
| `tree.js` | Passive tree, ascendancies and suggested passives |
| `cond.js` | Conditional bonuses with worst, current and best case |
| `def.js` | The Defence section |
| `tip.js` | Hover boxes, Alt lock and granted skill cards |
| `art.js` | Weapon drawings and item type icons |
| `data.json` | Skills, supports, weapon bases and passive damage lines |
| `gear.json` | Item bases and uniques |
| `buffs.json` | Buffs, curses, marks and banners with their values per level |
| `req.json` | Attributes needed by skill gems, support gems and item bases |
| `runes.json`, `jewels.json`, `skills.json`, `tree.json` | Runes, jewel modifiers, granted skills and the passive tree |
| `example.txt` | The example build |
| `pob-license.txt` | Licence of Path of Building Community |

## Updating for a new game version

The JSON files were made from the Path of Building 2 data for game version 1.0. They do not update by themselves. After a patch, they need to be made again from a newer Path of Building 2.

## Saved data

Your builds and items are saved by the browser you use, on that computer only. The online page and the single-file app each keep their own. To move a build, use "Copy PoB code".

## Credits

Skill, item and passive data come from Path of Building Community (see `src/pob-license.txt`). Game content belongs to Grinding Gear Games. This project is not affiliated with or endorsed by Grinding Gear Games. The weapon drawings and icons are original.
