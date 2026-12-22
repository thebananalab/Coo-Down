# Publishing Coo-Down

Status legend: ✅ verified in this repo · ⚠️ scaffolding/instructions only, not tested on the real store.

## 0. Pre-flight (all channels)
- ✅ `bun run typecheck && bun run test && bun run build`
- Test on a real iPhone (Safari) and a real Android (Chrome): swipe feel, haptics, audio unlock, safe areas, install-to-home-screen.
- Replace placeholder metadata (OG URL in `index.html`, `public/manifest.webmanifest`) with the final domain.
- Privacy page: `public/privacy.html` (served at `/privacy.html`).

## 1. GitHub Pages (free, live in minutes) — ✅ workflow exists
Repo → Settings → Pages → Source: **GitHub Actions**, then merge to `main`. URL: `https://<user>.github.io/Coo-Down/`.

## 2. itch.io (recommended first public launch) — ✅ zip builds
```bash
bun run build:itch      # → coo-down-itch.zip (relative asset paths)
```
Create project → Kind: **HTML** → upload zip → "This file will be played in the browser" → viewport 450×800 (or fullscreen button on), mobile-friendly on. ⚠️ the service worker only registers over https/localhost; inside itch's iframe it is harmless if it fails.

## 3. Web portals (Poki, CrazyGames, Newgrounds) — ⚠️
Apply with a playable URL (itch/Pages). Poki requires its SDK; on CrazyGames it is optional for the basic launch, but links to a playable web version are not allowed (needs a build without challenge links). Both review submissions; expect to add the SDK calls in `GameBoard` start/finish. Rev-share model, big reach for casual/mobile browsers.

## 4. Google Play — ⚠️
One-time developer fee (~US$25). Wrap the PWA as a Trusted Web Activity:
```bash
npx @bubblewrap/cli init --manifest https://<domain>/manifest.webmanifest
npx @bubblewrap/cli build
```
or use pwabuilder.com. Needs HTTPS domain + `assetlinks.json`, 512 px icon (present), privacy policy URL, new personal accounts must complete closed testing before production.

## 5. App Store — ⚠️
Apple Developer Program (~US$99/yr). Wrap with Capacitor:
```bash
bun add @capacitor/core @capacitor/cli @capacitor/ios && npx cap init && npx cap add ios
bun run build && npx cap copy ios && npx cap open ios   # needs macOS + Xcode
```
Pure web wrappers risk rejection under 4.2 "minimum functionality"; haptics/offline/achievements help — consider Game Center later.

## 6. Steam — ⚠️
Steamworks partner account + per-app fee (~US$100), store page + "coming soon" period, build review. Package the web build with Electron or Tauri, optional `steamworks.js` for achievements (ids in `src/lib/achievements.ts` map 1:1). A touch/swipe game is a weak fit for desktop Steam; a mouse-sweep mode is natural, but consider this the last channel.

## 7. Marketing loop
Share card (in-game Share button) · 15 s vertical clips of big combos · Daily Challenge as the return hook · post on r/WebGames, r/incremental_games, TikTok/Shorts.

Full launch plan, calendar and copy: `docs/VIRAL.md`.
