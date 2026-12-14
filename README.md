# Randomizer

A fair random picker. Build lists, import JSON, spin a wheel, roll a reel, shuffle cards or reveal a winner.

- Winner chosen with `crypto.getRandomValues` and rejection sampling, then the animation lands on it
- Multiple lists, weights, no-repeat mode, history with stats, JSON import and export
- Installable PWA with offline support, light and dark themes, six accent presets
- Data stays in your browser (localStorage)

## Develop

    npm install
    npm run dev
    npm run build

## Icons

    npm run icons

## Deploy (Cloudflare Workers, static assets)

Build command `npm run build`, deploy command `npx wrangler deploy`. Assets are served from `./dist` with single-page-app fallback (see `wrangler.jsonc`).
# randomizerciapfrmtyzp
