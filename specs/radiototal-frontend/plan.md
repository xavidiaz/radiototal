# RadioTotal Frontend — Plan

Status: **Approved for tasking**

## Architecture

Static HTML/CSS/JS single-page application. No build step, no framework. ES modules served directly from `src/`.

```
src/
  index.html         ← single entry point
  css/
    variables.css    ← CSS custom properties for both themes
    layout.css       ← grid, hero, breakpoints
    player.css       ← sticky player bar
    components.css   ← header, footer, loading, error
  js/
    app.js           ← init, theme toggle, router bootstrap
    api.js           ← WP REST + RTN API client, sessionStorage cache
    router.js        ← hash-based SPA router
    views/
      home.js        ← hero + continue-listening + news sections
      archive.js     ← year-grouped programme list + pagination
      post.js        ← single post + player trigger
      page.js        ← WP info pages by slug (D-17)
    components/
      player.js      ← SC Widget API controller + UI
      waveform.js    ← waveform fetch + canvas drawing (D-21)
      skeleton.js    ← loading skeletons per view (D-22)
      card.js        ← reusable card renderer
      live-badge.js  ← header live badge + 60s poller (D-12)
      hero.js        ← next-programme hero (D-12, mocked data)
  assets/
    placeholder.svg  ← fallback image
```

## API surface

| Endpoint | Used by |
|---|---|
| `GET /rtn/v1/live` | live-badge.js (polls every 60s) |
| `GET /wp/v2/posts?categories=3,5&search=soundcloud&_embed` | playlist.js, archive.js (D-11) |
| `GET /wp/v2/posts?categories=5&_embed` | home.js |
| `GET /wp/v2/posts/:id?_embed` | post.js |
| `GET /wp/v2/categories?per_page=100` | (optional, categories known by ID) |

## Risks

| Risk | Mitigation |
|---|---|
| CORS blocked | Test before deploy; fallback: same-origin deploy or proxy |
| SC Widget API removed | EC-05 fallback link already specified |
| SoundCloud embed format varies | Parser handles both `<iframe>` and `[soundcloud id=]` shortcode |

## Traceability

| US | FR | Component | Verification |
|---|---|---|---|
| US-01 | FR-01 | live-badge.js | Header badge shows live/off-air on every page; 60s polls |
| US-14 | FR-05 | pages.js, views/page.js, router.js, index.html | Nav + four WP pages render in-app, links rewritten, contact form replaced (D-17) |
| US-13 | — | index.html, components.css | Footer content and links, 320px, not covered by player (D-15) |
| US-12 | — | hero.js, api.js | Hero shows date tile, relative label, title, description, artwork or fallback (mock, D-12, D-13) |
| US-02 | — | — | Removed (D-10) |
| US-03 | FR-02 | home.js, card.js | 6 news cards, excerpts truncated |
| US-04 | FR-03 | post.js, player.js | Full post + player appears for SC posts |
| US-05 | FR-02 | archive.js | Year groups, pagination, button hides on last page |
| US-06 | FR-03 | player.js, waveform.js | Play/pause, waveform seek, volume + mute, playing animation, persist across navigation (D-21) |
| US-07 | — | app.js, variables.css | Toggle persists via localStorage, 200ms transition |
| US-08 | — | layout.css | 320px: single col, no horizontal scroll |
| EC-01–05 | FR-07 | api.js, player.js | Error states + fallbacks |
