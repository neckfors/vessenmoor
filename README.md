# Vessenmoor

An original dark isometric action role-playing game for the browser. It installs as an app and works offline.
One wizard, a village that is running out of people, and a crypt under its sunken bell tower.

**Play: https://neckfors.github.io/vessenmoor/** (needs a browser with WebGL 2)

Every picture, animation and sound was made in code for this game: the models are built and rendered by Python in
Blender, and the sound and music are synthesized while you play.

## What is in it

- A campfire start screen where you wake the wizard, name them and set out. Saves are kept in the browser.
- The village: a smith, a herbalist and a bellkeeper who trade, repair, heal and identify unknown things.
- Three levels, laid out anew each time and mostly unlit, each with its own dead, stronger champions among them, and one that is worse than the rest:
  - *Under the chapel*: the crypt.
  - *The Drowned Ossuary*: flooded bone vaults where the drowned leave foul pools, wretches climb out of the water and the Abbess sings in her choir.
  - *The Kiln*: furnace halls and ash pits, worked by ashen swordsmen and stokers, where the Kilnfather guards an iron door that has not been opened.
- Spells learned from tomes, a staff for when the mana runs out, levels and attribute points.
- Loot with prefixes and suffixes. Most of it is plain, some of it is cursed, and magic must be identified first.
- Inventory with worn gear and a belt, and a minimap.
- Walls that stand between you and the room turn see-through.
- Short film scenes when you arrive, go below and meet the worst of it (any key skips them).
- "Watch" on the start screen: the game plays itself, for a stand or a big screen. Any key stops it.

## Run

`node serve.mjs`, then open http://localhost:8123. There is nothing to install or build.

## Controls

| Action | Mouse and keys | Touch |
| --- | --- | --- |
| Walk, attack, talk, open | left click (hold to keep going), arrow keys also walk | stick and action buttons, or tap |
| Cast the readied spell | right click, Ctrl and click, or hold F | spell button |
| Read, drink, put on or take off | double-click it in the bag, or point at it and press E (right click works too) | tap twice |
| Drink or read from the belt | 1 to 8 | tap the belt |
| Show the names of things on the floor | hold Alt, click a name to pick it up | name plate button |
| Zoom | wheel, + and -, 0 resets, or the slider in the menu | two fingers |
| Inventory, character, spell book, map | I, C, S, M (Tab also shows the map) | buttons on screen |
| Close or menu | Esc | menu button |

## Files

- `js/core.js`, `gl.js`, `world.js`, `assets.js`, `fx.js`: shared helpers, the WebGL renderer with its light and shadow, effects
- `js/dungeon.js`, `deep.js`, `village.js`: the crypt generator, its lower levels and the village map
- `js/rules.js`, `loot.js`, `shop.js`, `spells.js`: numbers, items, trade and magic
- `js/foes.js`, `foes2.js`, `dread.js`, `combat.js`, `game.js`: enemies, the frights of the crypt, fighting, input and the game loop
- `js/cine.js`, `demo.js`: film scenes and the self-playing demo
- `js/sound.js`, `sound2.js`, `music.js`: everything you hear
- `js/ui.js` to `ui4.js`, `labels.js`, `style.css`: panels, start screen, menus and the names on the floor
- `js/pwa.js`, `sw.js`: installation, offline use and updates (raise `VERSION` in `sw.js` for each release)
- `assets/`: rendered sprites with normal maps, and panels
- `art/`: the Python that models, animates and renders those assets in Blender (`wizard.py` is the hero, `campfilm.py` the campfire strips)
- `mockup/`: early previews of the look, not used by the game

## Support

If you like the app, you can support the author on [PayPal](https://paypal.me/neckfors). Thank you!
