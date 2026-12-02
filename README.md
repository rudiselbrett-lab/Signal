# Island Conquest

A turn-based strategy game for the browser. You and three computer rivals race to control a fictional island of 25 provinces. Everything is in one file (`index.html`). There's no build step and no dependencies, and it plays on phones (portrait or landscape) and on desktop.

## Play locally
Double-click `index.html`, or open it in any modern browser. Progress saves to `localStorage`, so refreshing the page won't lose your game.

## Host it for free (GitHub Pages)
1. Push this repo to GitHub.
2. Go to **Settings → Pages → Build and deployment**, set Source to **Deploy from a branch**, then choose the branch and `/ (root)`.
3. After about a minute your game is live at `https://<user>.github.io/<repo>/`.

Netlify Drop (drag `index.html` onto app.netlify.com/drop) and Cloudflare Pages also work.

## Rules in brief
- **Collect:** each province yields resources. Plains give food and gold, forest gives food and stone, mountains give stone, hills give gold.
- **Build:** Farm (+3 food), Mine (+stone or +gold by terrain), Barracks (train up to 5 troops a turn), Wonder (4 stages, one per turn).
- **Fight:** attacker's troops + d6 against defender's troops + d6 + 1. The win chance is shown before you commit.
- **Landing truce:** no attacks during turns 1 to 3. Crown Hollow, the province in the centre, starts held by brigands.
- **Win:** hold 18 of 25 provinces, complete a Wonder, or be the last realm standing.

## Dev tools (`tools/`, not needed to play)
- `genmap.js` generates the map: D4-symmetric seeds, relaxed, clipped to the coastline, borders roughened. Its output is baked into `index.html`.
- `sim.js` and `real.js` play thousands of AI-only games headless, using the rules engine pulled from `index.html`, to check game length and fairness.
