# Coo-Down

A level-based pigeon-scaring game: drag across each scene to shoo every pigeon away and unlock the next one.

Sets so far:

- **Cables de luz** — pigeons lined up along sagging power lines.
- **Tejados** — a staggered night-time rooftop skyline.
- **Balcones** — a building facade with three balcony railings.

Each level is a set of "perches" (line segments) that pigeons are distributed along. Clearing a level shows a 3-star completion screen and unlocks the next set; progress is saved in `localStorage`.

## Mobile / PWA

The build is installable (web manifest + icons) and works offline after the first visit via a small service worker (`public/sw.js`). Fonts are bundled, so there are no external requests. Settings (music, effects, vibration, reset progress) live behind the ⚙️ button on the level menu.

## Development

```sh
bun install
bun run dev
```

## Built with

- Vite
- TypeScript
- React
- Tailwind CSS

## Scripts
`bun run typecheck` · `bun run test` · `bun run build` · `bun run build:itch` (itch.io zip). See `docs/PUBLISHING.md`.
