# PoE2 damage calculator

A Path of Exile 2 build calculator that runs entirely in the browser. There is no server and no framework to install. Log in is optional.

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
| `account.js` | Save build, My builds and log in |
| `config.js` | Log in settings for your own website, empty by default |
| `firebase.js` | Google log in and storage, only loaded when `config.js` is filled in |
| `planner.js` | Saves a build for the Build Planner in the game |
| `supports.js` | The support gem editor in the Skills tab |
| `desktop.js` | Connects the page to the Rust side in the desktop app, does nothing in a browser |
| `tip.js` | Hover boxes, Alt lock and granted skill cards |
| `art.js` | Weapon drawings and item type icons |
| `data.json` | Skills, supports, weapon bases and passive damage lines |
| `gear.json` | Item bases and uniques |
| `buffs.json` | Buffs, curses, marks and banners with their values per level |
| `req.json` | Attributes needed by skill gems, support gems and item bases |
| `ids.json` | The game's own names for passives and gems, used by `planner.js` |
| `gems.json` | What every skill and support gem does, at every level |
| `supports.json` | Support gems and which skills they fit, worked out with Path of Building's rules |
| `runes.json`, `jewels.json`, `skills.json`, `tree.json` | Runes, jewel modifiers, granted skills and the passive tree |
| `example.txt` | The example build |
| `pob-license.txt` | Licence of Path of Building Community |

## Updating for a new game version

The JSON files were made from the Path of Building 2 data for game version 1.0. They do not update by themselves. After a patch, they need to be made again from a newer Path of Building 2.

## Desktop app for Windows

The `desktop` folder turns the same page into a small Windows app with a Rust side ([Tauri](https://tauri.app)). It works offline, loads build links from pobb.in, poe.ninja, Maxroll, pob.codes, poe2db and Pastebin, and saves Build Planner files straight into the game's folder.

- GitHub builds and tests it after every change to `src` or `desktop`. The newest files are in the [`desktop-build` branch](../../tree/desktop-build).
- To build it yourself on Windows you need [Rust](https://rustup.rs), Node and Python:

      python desktop/prepare.py
      cd desktop/app
      npx @tauri-apps/cli@2.13.1 build

- `desktop/core` holds the Rust code for links and files, with tests: `cargo test -p poe2-core` in `desktop`.

## Saved data

"Save build" keeps the whole build: the imported character, gear changes and calculator numbers.

- **Website without log in, and the single-file app:** saved by the browser, on that computer only.
- **Website with log in turned on:** saved in the person's own account, after they log in with Google.
- **Inside Claude:** saved privately for the signed-in person. Visitors who may not save there use their browser instead.

## Use a build in the game

In the Gear tab, press "Save Build Planner file" and put the `.build` file in `Documents\My Games\Path of Exile 2\BuildPlanner`. Then pick it in the Build Planner on the passive tree. It holds the ascendancy, passives, skills and supports. Inside Claude the file comes in a `.zip`, because pages there cannot save `.build` files directly. "Save as .json" gives the same text with another ending.

## Turn on log in

Log in is off until you connect the site to a free Firebase project of your own.

1. Go to https://console.firebase.google.com and create a project.
2. Open **Authentication**, press **Get started**, choose **Google** under sign-in methods and switch it on.
3. In **Authentication > Settings > Authorized domains**, add the address of your site, for example `yourname.github.io` or `yoursite.netlify.app`.
4. Open **Firestore Database** and create a database in production mode.
5. In its **Rules** tab, replace everything with the text of `firestore.rules` and press **Publish**. Do not skip this: it is what keeps each person's builds private.
6. In **Project settings > Your apps**, add a web app and copy the `firebaseConfig` values into `src/config.js`, as the example there shows.
7. Run the tests, push, and open the site. A "Log in" button is now at the top.

The values in `config.js` are not a secret and can be in a public repository.

`src/firebase.js` is `login/firebase-entry.js` packed with the Firebase library (13.5.1). To make it again:

    npm install firebase@13.5.1 esbuild
    npx esbuild login/firebase-entry.js --bundle --minify --format=esm --target=es2020 --outfile=src/firebase.js

## Credits

Skill, item and passive data come from Path of Building Community (see `src/pob-license.txt`). Game content belongs to Grinding Gear Games. This project is not affiliated with or endorsed by Grinding Gear Games. The weapon drawings and icons are original.
