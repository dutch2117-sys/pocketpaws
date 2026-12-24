# Pocket Paws 1.0

A cozy, landscape-first pixel-art virtual pet and learning game for children. No advertising, accounts, paid purchases, or network services are required. Coins are earned in the game.

## Play

- Choose a player profile, then adopt a puppy or kitten and pick its breed and name.
- Feed, water, bathe (soap, rinse, dry), brush, play, let it rest, and visit the vet when it feels unwell.
- Explore parks with taps or the directional buttons. Collect items and complete walks.
- Earn coins and XP through care, nine mini-games, walks, tricks, and milestones.
- Shop for apparel, customizable jerseys, furniture, home backgrounds, and new parks. Owned items can be switched freely.
- Unlock extra pet slots and species as the player advances. Pets age only during active play.
- Parent settings offer adaptive or manual learning difficulty, independent audio levels, and save export/import.

The game keeps progress in local browser storage on each device. Existing v0.1 and v0.2 saves migrate automatically. Export a save periodically to protect progress. Offline play works after the service worker has cached the game; keep the app open while its first download finishes. No needs or age advance while it is closed.

## Hosting

GitHub Pages: deploy from `main`, root directory. No build step or dependencies. The manifest requests landscape orientation when supported by the browser.

## Development

- `index.html`: interface and styles
- `content.js`: catalog, unlocks, species, settings data
- `game.js`: saves, movement, sprites, care, profiles and addition
- `activities.js`: parks, shop, outfit rendering, remaining games, parent settings and milestones
- `assets/`: original pixel artwork and generated audio
- `sw.js`: offline cache; update the cache version and query versions as needed when releasing changes
- `tests/smoke.cjs`: mocked DOM functional tests; run from the repository root with `node tests/smoke.cjs`

The smoke tests do not replace real iPad/Safari playtesting.
