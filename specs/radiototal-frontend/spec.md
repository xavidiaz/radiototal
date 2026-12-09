# RadioTotal Frontend — Spec

Status: **Approved for implementation**

## Scope table

| | |
|---|---|
| **In scope** | Home page (hero + live status + content cards), programme archive, single post view, info pages Om oss / Bok Film TV / Press & bilder / Kontakta oss (D-17), custom audio player, dark/light theme, responsive layout |
| **Out of scope** | User accounts, comments, search, newsletter signup, contact form (link to the WP form instead, D-17), admin/CMS, SEO/SSR, offline support, analytics |
| **Actors** | Listener (anonymous visitor) |
| **Inputs** | WP REST API (posts, categories, media, pages), RTN custom API (live status) |
| **Outputs** | Rendered pages with audio playback |
| **Assumptions** | Swedish-language only. SoundCloud embeds extracted from post `content.rendered` HTML. WP API is public (no auth). Base API URL: `https://www.radiototalnormal.se/wp-json` |

## Glossary

| Term | Definition |
|---|---|
| Programme | A post in WP category "Program" (id=3) or "Nyheter" (id=5) whose content contains SoundCloud — queried as `categories=3,5&search=soundcloud` (D-11) |
| News | A post in WP category "Nyheter" (id=5) |
| Live | The station is currently broadcasting (`/rtn/v1/live` returns `live: true`) |
| Off air | Not broadcasting (`live: false`) |
| Hero | Full-width banner at top of home page showing live status or featured content |

## User stories

**US-01 — See what's on now**
- Acceptance: Header shows a right-aligned live badge on every page: pulsing indicator + "LIVE" when `live: true` (links to the stream when `stream_available`), "INTE LIVE" when `live: false`. Polls `/rtn/v1/live` every 60 seconds (D-12).

**US-02 — Browse latest programmes** — *Removed (D-10)*
- Acceptance: Home page shows ≤8 programme cards (category=3), each with featured image (medium size), title, date. Clicking a card opens single post view.

**US-03 — Browse news**
- Acceptance: Home page shows ≤6 news cards (category=5) with title, date, excerpt (truncated to 120 chars).

**US-04 — View a single post**
- Acceptance: Shows title, date, featured image, full rendered content. If post contains SoundCloud embed, the custom audio player is rendered.

**US-05 — Browse programme archive**
- Acceptance: Archive page lists all Programmes (see Glossary, D-11), grouped by year (descending). Each entry shows title, date, and a play button. Paginated — 20 per page; the next page loads automatically when the end of the list scrolls into view (D-09). Loading stops after the last page; a failed page shows a "Försök igen" button. The archive is reachable from the main menu ("Avsnitt") and from a labelled player button ("Alla avsnitt", icon-only below 480 px) (D-20).

**US-06 — Listen with custom audio player**
- Acceptance: Sticky bottom bar with play/pause, seekable timeline drawn as the track's real waveform (flat line when unavailable), current time/duration, track title, volume control with mute. Icons are SVG; an equalizer animation and play-button pulse show while playing, disabled under reduced motion (D-21). Uses SoundCloud Widget API (`SC.Widget`) controlling a hidden iframe. Player bar is visible from first load and gives access to the playlist panel. On load it restores the last-played episode, otherwise it loads the newest Programme paused (D-12). Before an episode is loaded it shows the idle state ("Välj ett avsnitt", controls disabled) (D-10). There is no close button (D-19). Persists across in-app navigation.

**US-07 — Switch dark/light theme**
- Acceptance: Toggle button in header. Dark theme by default. Preference saved to `localStorage`. Dark: near-black `#0e1014` background, light text. Light: off-white `#fafaf8` background, dark text (D-18). Transition: 200ms ease.

**US-08 — Responsive layout**
- Acceptance: Cards grid: 1 col (<640px), 2 cols (640–1024px), 3–4 cols (>1024px). No horizontal scroll at 320px viewport.

## Functional requirements

- **FR-01** The site SHALL fetch live status from `/rtn/v1/live` on load and every 60s.
- **FR-02** The site SHALL fetch posts from `/wp/v2/posts` with `_embed` to include featured media inline.
- **FR-03** The site SHALL extract SoundCloud embed URLs from post `content.rendered` by parsing `<iframe>` elements whose `src` matches `w.soundcloud.com/player`.
- **FR-04** The site SHALL NOT require authentication to any API.
- **FR-05** The site SHALL use client-side routing (hash-based: `#/`, `#/program`, `#/post/:id`, and info pages `#/om-oss`, `#/bok-film-tv`, `#/press-bilder`, `#/kontakta-oss` — D-17).
- **FR-06** The site SHALL show a loading skeleton shaped like the expected content while API requests are pending (no spinners); skeletons are hidden from assistive technology, the region is marked busy, and the shimmer stops under reduced motion (D-22).
- **FR-07** The site SHALL show an error state ("Kunde inte ladda innehåll") if an API request fails, with a retry button.

## Edge cases

- **EC-01** Live endpoint returns `live: true` but `stream_available: false` — header badge shows "LIVE · 101,1 MHz" without a stream link (D-12).
- **EC-02** Post has no SoundCloud embed — no audio player for that post.
- **EC-03** Post has no featured image (`featured_media: 0`) — show placeholder image.
- **EC-04** API unreachable — show cached content if available in `sessionStorage`; otherwise error state.
- **EC-05** SoundCloud widget fails to load — show fallback link "Lyssna på SoundCloud".

## Non-functional requirements

- **NFR-01** First contentful paint SHALL be under 2s on 3G (no framework, small bundle).
- **NFR-02** All text SHALL be in Swedish.
- **NFR-03** Total JS payload SHALL be under 50 KB (uncompressed, excluding SoundCloud SDK).
- **NFR-04** All text SHALL meet WCAG 2.1 AA contrast (4.5:1; 3:1 for large text) in both themes; disabled controls are exempt (D-18).
## New user stories (approved 2026-12-08)

**US-09 — Episode list (numbered rows)**
As a listener, I want the programme archive to show episodes as compact numbered rows — index, thumbnail, title, date — so I can scan many episodes quickly without scrolling through a wide card grid.
- Acceptance: Archive page renders a numbered list. Each row: sequential number (1, 2, 3…), 60×60 px square thumbnail (`referrerpolicy="no-referrer"`, fallback to placeholder), episode title (bold), date (Swedish long format). Active/playing row is visually highlighted. Clicking a row navigates to `#/post/:id` AND triggers the player if the post has a SoundCloud embed. Pagination loads automatically on scroll (D-09).

**US-10 — Episode count header**
As a listener, I want to see how many episodes exist so I know the size of the back-catalogue.
- Acceptance: Above the episode list, display "X avsnitt" where X is the `X-WP-Total` count from the API response. Total runtime is NOT shown (audio duration not available from WP API without loading each SC embed).

**US-11 — Enhanced mini-player: skip-next and queue position**
As a listener, I want to skip to the next episode in the list I'm browsing and see my position in the queue, so I can keep listening without returning to the archive.
- Acceptance: Player bar shows: show label ("RADIO TOTALNORMAL") + position indicator ("3/22") in accent colour; episode title; elapsed/total time; filled progress bar; play/pause button; skip-next button (⏭). Clicking skip-next loads the next track in the active queue. Queue is set when user starts playback from the archive list. Queue persists until a new queue is explicitly started. Skip-next is disabled (greyed) when already on the last episode.

## New edge cases

- **EC-06** Episode in archive has no SoundCloud embed — row still clickable (navigates to post) but has no play button and does not join the queue.
- **EC-07** Queue reaches the last episode and user clicks skip-next — button is disabled; no looping.

## New user stories (approved 2026-12-09)

**US-12 — See the next broadcast in the hero**
As a listener, I want the home hero to tell me when the next broadcast is and what it is about.
- Acceptance: Hero shows "Nästa sändning" with a relative label ("I dag" / "I morgon" / "Om N dagar"), a calendar tile (day + month), the weekday, date and time (Swedish, e.g. "Torsdag 17 december", "kl 14.00–15.30 · 101,1 MHz"), the programme title, a description, and square artwork — the programme image, or `assets/placeholder.svg` when it has none or it fails to load; the fallback is hidden below 768 px. No buttons (D-13). While data is mocked, a "DEMO" tag is shown (D-14). Data comes from `fetchNextProgramme()`, currently mocked (D-12): the date is the next Thursday in an odd ISO week (Europe/Stockholm) whose 15:30 end has not passed.

**US-13 — Footer: how to listen and take part** (approved 2026-12-09)
As a listener, I want the footer to tell me when and where the show is broadcast and the ways to listen, so I can tune in, come as audience or get in touch.
- Acceptance: Footer on every page with: "Lyssna, delta, var med" — intro, Live & publik (odd weeks), Repris i närradion (even weeks), Plats (Fountain House, Götgatan 38, Stockholm) with "Hitta hit" (map), and "Kontakta oss"; "Tre sätt att lyssna" — Lyssna när du vill (opens the playlist), Kom som publik (map), Lyssna i närradion (narradio.se); a horizontal partner banner (Fountain House Stockholm, Socialpolitik, Socialstyrelsen — each linked); "© <current year> Radio Totalnormal". Compact three-column layout on wide screens (D-16). Content hard-coded (D-15). Usable at 320 px, not hidden behind the player bar.

**US-14 — Read about the station** (approved 2026-12-09)
As a listener or journalist, I want to read about Radio Totalnormal, its book/film/TV work and press material, and find how to contact them.
- Acceptance: Header nav (collapsing to a "Meny" button below 1024 px) links to Hem, Om oss, Bok, film & tv, Press & bilder, Kontakt; the footer links to the same pages. Each page is fetched live from WP by slug and shown in the app's theme with loading and error states (FR-06, FR-07). Links to these pages inside content open in-app. The contact page shows its text plus a "Skicka meddelande" link to the WP form and `info@radiototalnormal.se` instead of the form (D-17).
