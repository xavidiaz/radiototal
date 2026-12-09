# RadioTotal Frontend — Decisions

## D-01 — No build tooling
**Decision:** Vanilla JS with ES modules served directly; no bundler or transpiler.
**Rationale:** NFR-01 demands fast FCP with minimal bundle; NFR-03 caps at 50 KB JS. No framework overhead.
**Rejected:** Vite (unnecessary complexity for this scope).

## D-02 — Hash-based routing
**Decision:** `location.hash` for client-side routing (`#/`, `#/program`, `#/post/:id`).
**Rationale:** Works with any static file server without server-side route config. Keeps audio player alive (FR-05).
**Rejected:** History API (requires server 404→index.html config).

## D-03 — sessionStorage caching
**Decision:** Cache API responses in `sessionStorage` keyed by URL.
**Rationale:** EC-04 requires graceful degradation when API is unreachable within a session.
**Rejected:** Service Worker (out of scope, no offline support required).

## D-04 — SoundCloud Widget API (not direct audio)
**Decision:** Use SC Widget API controlling a hidden iframe.
**Rationale:** SoundCloud's `<iframe>` embed is the only public way to play SC tracks; direct audio URLs are not publicly available.
**Fallback:** EC-05 direct link if Widget API unavailable.

## D-05 — `_embed` on all post fetches
**Decision:** Always append `?_embed` to post API calls.
**Rationale:** FR-02 explicitly requires this to avoid N+1 media requests.

## D-06 — Archive as numbered episode list (approved 2026-12-08)
**Decision:** Replace the year-grouped archive list with a Pocket Casts–style numbered episode row list. Home page card grid unchanged.
**Rationale:** Reference design ($$IMG1$$) shows this pattern is fast to scan and familiar to podcast listeners. Year groupings are removed in favour of a simple sequential number.
**Who approved:** User, 2026-12-08.
**Rejected:** Grid/list toggle (adds UI complexity without clear benefit for this audience).

## D-07 — No total runtime display (approved 2026-12-08)
**Decision:** Show episode count only ("X avsnitt"); omit total runtime.
**Rationale:** Audio duration requires loading each SC embed widget individually — O(n) network requests, unacceptable for 300+ episodes. WP API does not expose duration.
**Rejected:** Fetching via SC API (too slow), hard-coding (would go stale).

## D-08 — Queue built from archive list (approved 2026-12-08)
**Decision:** When a user starts playback from the archive, the full set of loaded episodes with SC embeds becomes the active queue. Skip-next advances through it. No global queue editor UI.
**Rationale:** Matches the reference app's implicit playlist model. Keeps implementation simple.

## D-09 — Infinite scroll replaces "Ladda fler" (approved 2026-12-08)
**Decision:** Episode lists (archive view and player playlist panel) load the next page of 20 automatically when the end of the list scrolls within ~200 px of view (IntersectionObserver on a sentinel). The "Ladda fler" button is removed. If a page fails to load, a "Försök igen" button is shown in its place.
**Rationale:** User request — fewer clicks when browsing the back-catalogue.
**Supersedes:** "Ladda fler" button in US-05 and US-09.
**Who approved:** User, 2026-12-08.
**Rejected:** Keeping the button alongside auto-load (redundant).

## D-10 — Remove "Senaste programmen" from home; player bar always visible (approved 2026-12-08)
**Decision:** The home page no longer shows the latest-programmes list. The player bar is visible from first load in an idle state ("Välj ett avsnitt", playback controls disabled) so the ☰ playlist panel is always reachable. Closing the player returns it to idle instead of hiding it. Hero "Senaste program" buttons open the playlist panel instead of linking to `#/program`.
**Rationale:** User request. Without the home list, the playlist panel is the only way to browse episodes, so it must be reachable for first-time visitors.
**Supersedes:** US-02; the "Player appears when user clicks play" clause of US-06.
**Who approved:** User, 2026-12-08.
**Rejected:** Restoring the `#/program` archive as the entry point; removing the section with no other entry point.

## D-11 — Programme = Program or Nyheter post containing SoundCloud (approved 2026-12-08)
**Decision:** Episode lists (playlist panel, archive) query `categories=3,5&search=soundcloud` instead of `categories=3`. The query is defined once in `api.js` (`PROGRAMME_QUERY`) and used by every episode list and by the year filter.
**Rationale:** Since 2019 the site posts episodes in "Nyheter" (5), not "Program" (3), so 2019–2024 showed no episodes. Measured 2026-12-08: category 3 alone = 337 posts (none 2019–2024); categories 3+5 with `search=soundcloud` = 291 posts covering every year with audio. One server-side query keeps pagination and the year filter correct.
**Trade-off accepted:** "Program" posts without SoundCloud (e.g. all 12 from 2008) no longer appear; they were unplayable. SoundCloud tracks never posted on the website (~half of 569) remain out of reach.
**Who approved:** User, 2026-12-08.
**Rejected:** Merging two queries (complex pagination); manual recategorisation (ongoing work); SoundCloud API as source (credentials + new dependency).

## D-12 — Live status in header; hero shows next programme (mock); player defaults to latest show (approved 2026-12-09)
**Decision:**
1. The live badge moves from the hero to the header, right-aligned before the theme toggle, on every page. Not live: "INTE LIVE". Live with stream: "LIVE", linking to the stream. Live without stream: "LIVE · 101,1 MHz" (EC-01). Polls `/rtn/v1/live` every 60 s from app start.
2. The hero shows the next broadcast: date + time, title, description, and the "Senaste program" button (opens the playlist, D-10).
3. Next-programme data is **mocked** in `api.js` `fetchNextProgramme()` until a real source exists. Title/description are fixed mock text; the date is computed from the published schedule — Thursdays in odd ISO weeks, 14:00–15:30, Europe/Stockholm — so it never shows a past date.
4. On load, if no last-played episode exists, the player loads the newest Programme (D-11 query) paused. If the user starts a track before it arrives, the default is skipped. The idle state (D-10) remains for when the player is closed or the default cannot be loaded.
**Rationale:** User request.
**Supersedes:** Live badge and live/off-air hero copy in US-01; idle-on-first-load clause from D-10.
**Who approved:** User, 2026-12-09.
**Open:** Real source for next-programme data (the live endpoint's `next_programme` is currently `null`).

## D-13 — Hero redesign: no button, date tile, artwork with fallback (approved 2026-12-09)
**Decision:** The hero drops the "Senaste program" button (the always-visible player's ☰ remains the playlist entry, D-10). It shows a calendar tile (day + month), weekday/date, time and frequency, a relative label ("I dag" / "I morgon" / "Om N dagar", Stockholm calendar days), title and description, and square artwork on the right. Artwork uses the programme's `image`; if missing or failing to load it falls back to `assets/placeholder.svg`. The mock (D-12) has `image: null`.
**Rationale:** User request: remove the button and improve the hero, with a fallback image.
**Supersedes:** The "Senaste program" button in US-12 and D-12 item 2.
**Who approved:** User, 2026-12-09.
**Amendment (2026-12-09, user):** On the stacked layout (< 768 px) the fallback artwork is hidden; a real programme image is still shown.

## D-14 — Demo data is visibly tagged (approved 2026-12-09)
**Decision:** Any data object served by a mock carries `mock: true` (convention, set in `api.js`). Any component rendering such data shows a "DEMO" tag (`.demo-tag`, dashed amber pill, tooltip "Exempeldata – ersätts när riktig data finns"). Currently only the next-programme hero (D-12) uses mock data. The tag disappears automatically once a real source returns objects without `mock`.
**Rationale:** User request: make it obvious which content is demo data.
**Who approved:** User, 2026-12-09.

## D-15 — Site footer, hard-coded for now (approved 2026-12-09)
**Decision:** Replace the one-line footer with the "Lyssna, delta, var med" / "Tre sätt att lyssna" footer supplied by the user, hard-coded in `index.html` (only the © year is set by JS). Text matches WP page 2105 (front page, modified 2026-10-29). Links: "Hitta hit" → Google Maps (Fountain House, Götgatan 38); "Kontakta oss" → WP `/kontakta-oss/` (contact form stays out of scope); "Till programarkivet" → opens the playlist panel (the app's programme archive, D-10); "Lyssna i Stockholm Närradio" → narradio.se; Socialstyrelsen logo → socialstyrelsen.se. Images are the site's own uploads (smallest available sizes).
**Not tagged DEMO (D-14):** this is real content, only not fetched live.
**Rationale:** The content exists in WP only inside the front page's block layout (fragile to parse, 25 KB per visit) and the Socialstyrelsen logo only in the theme footer, which the REST API does not expose.
**Rejected (for now):** Parsing page 2105; outdated WP pages 2490 (2014) and 64 (2010).
**Open:** A dedicated source (a plain "Sidfot" WP page or `/rtn/v1/footer`) would allow fetching it.
**Who approved:** User, 2026-12-09.

## D-16 — Compact footer + partner banner (approved 2026-12-09)
**Decision:** Amends D-15. The footer is one three-column block (join text | schedule & place | three ways to listen, with 40 px icons; the audience photo becomes a 40 px thumbnail), followed by a full-width horizontal partner banner "I samarbete med och med stöd av" and a single © line. All copy stays verbatim. Partners, as shown in the live site's theme footer on 2026-12-09: Fountain House Stockholm (→ fountainhouse.se), Socialpolitik (→ socialpolitik.com), Socialstyrelsen (→ socialstyrelsen.se). Logos sit on uniform white tiles so dark-on-white logos stay legible in both themes.
**Rationale:** User request: more compact footer; sponsors missing; sponsors as a horizontal banner.
**Open:** Whether partners exist beyond the three on the live site (Fanzingo appears only in a 2014 page and is not included).
**Who approved:** User, 2026-12-09.

## D-17 — Info pages from WP, site navigation, partner roles (approved 2026-12-09)
**Decision:**
1. Four WP pages are shown in-app, fetched live by slug (`/wp/v2/pages?slug=…`), at `#/om-oss`, `#/bok-film-tv`, `#/press-bilder`, `#/kontakta-oss`. The page list lives in one module (`js/pages.js`) used by router, header nav and footer.
2. Rendering: the pages' own `<style>`/`<script>` are dropped; their `rtn2026-*` markup and legacy prose are restyled with the app's theme (dark/light). Links to these WP pages are rewritten to the in-app routes.
3. Contact form stays out of scope: the WP form uses reCAPTCHA bound to the WP domain, so in-app submission would fail. The form is replaced by a "Skicka meddelande" link to the WP contact page plus `info@radiototalnormal.se` (published on the Bok Film TV page).
4. Header nav lists Hem + the four pages; below 1024 px it collapses into a "Meny" button with a dropdown.
5. Footer: "Kontakta oss" goes to `#/kontakta-oss`; a page-links row is added; the partner banner labels roles as stated on the Om oss page (modified 2026-09-15): "Drivs av" Föreningen Socialpolitisk Debatt (Socialpolitik logo), "Med stöd av" Socialstyrelsen, "I samarbete med" Fountain House Stockholm.
**Rationale:** User request: pages were missing; improve. Pages are actively maintained in WP (2026-06/09), so fetching keeps them current.
**Supersedes:** Footer banner label from D-16.
**Who approved:** User, 2026-12-09.

## D-18 — Fresh visual style + WCAG AA contrast in both themes (approved 2026-12-09)
**Decision:** Refresh the theme tokens and global styling:
- Dark: neutral near-black (`#0e1014` bg, `#15181e` surface, `#1b1f27` card) replacing navy/blue (`#1a1a2e`, `#0f3460`). Light: warm off-white (`#fafaf8` bg, `#f1f1ed` surface, white cards).
- Accent split into `--accent` (fill, `#d7354f`, white text 4.65:1), `--accent-text` (text: `#ff7d90` dark / `#a81d34` light) and `--accent-soft` (tints). All red text uses `--accent-text`.
- Muted/secondary text, live green and demo amber per theme chosen so every text pair is ≥ 4.5:1 on bg, surface, card and hover surfaces (computed 2026-12-09).
- Modern touches: system UI font stack, tighter heading tracking, larger radii, hairline borders, glass header/player, softer shadows, neutral hero with accent glow.
**Rationale:** User request: more modern/fresh style; check readability. After: 0 failing groups in either theme (same audit, home/post/om-oss/press/playlist). Audit 2026-12-09 found 22 (dark) / 27 (light) failing text/background groups, from four root causes: dim muted text, accent used as text, white on accent, a red-on-red button.
**Supersedes:** US-07 theme colours (`#1a1a2e` dark bg).
**Who approved:** User, 2026-12-09.

## D-19 — No close (✕) button in the player (approved 2026-12-09)
**Decision:** Remove the player's ✕ close button, including the one in the SoundCloud fallback view. The bar is always visible (D-10) and always holds an episode once one is loaded (D-12), so closing has no use. The idle state stays only for the moment before the first episode loads.
**Rationale:** User request (screenshot 2026-12-09). Without ✕ the ☰ button wrapped to its own row on phones, so below 480px the volume slider is hidden (phones use hardware volume keys) and ☰ sits at the end of the controls row.
**Supersedes:** D-10's "closing it returns to the idle state".
**Who approved:** User, 2026-12-09.

## D-20 — Make the episode archive easy to find (approved 2026-12-09)
**Decision:** The playlist panel is the episode archive. Two more ways in:
1. The player's ☰ button gets a visible label, "Alla avsnitt", from 480 px up. Below 480 px it stays icon-only, because the controls row is full (D-19); its accessible name is "Alla avsnitt" at every width.
2. The main menu (header and Meny dropdown) gets "Avsnitt" right after "Hem". It opens the playlist panel and isn't a route.
**Rationale:** User feedback: without knowing the site, the archive behind ☰ is hard to find. Options 3 (hero call to action) and 4 (an archive page at `#/avsnitt`) are deferred.
**Who approved:** User, 2026-12-09.

## D-21 — Player redesign: icons, real waveform, playing animation (approved 2026-12-09)
**Decision:**
- **Icons:** inline SVG icons replace the emoji buttons (⏮ ▶ ⏸ ⏭ 🔊 ☰), which render differently per device. The rewind button shows "30". The speaker button toggles mute and its icon reflects the volume.
- **Waveform:** the timeline shows the track's real waveform. The data comes from the `waveform_url` the SoundCloud widget reports (`getCurrentSound`): JSON from `wave.sndcdn.com` with ~1800 samples, fetchable cross-origin (checked 2026-12-09). The played part uses `--accent`; the rest is muted. Hovering previews the seek position and time. The range input stays on top, invisible, for keyboard, screen-reader and pointer seeking. If the waveform is missing or fails, a flat line is drawn; no invented waveform.
- **Playing animation:** equalizer bars next to the show label and a soft pulse on the play button, only while playing. Both are disabled under `prefers-reduced-motion`.
- **Layout:** one row from 1024 px (now playing · controls · waveform · volume/playlist). Two rows below that.
**Rationale:** User request (2026-12-09): prettier buttons, a waveform behind the timeline, animation while playing, in the spirit of Mixcloud and SoundCloud (the general style, not a copy of either).
**Amends D-19:** the volume slider is hidden below 640 px (was 480 px). On phones the controls row would otherwise squeeze the waveform to ~110 px.
**Risk:** `wave.sndcdn.com` isn't a documented public API. It may change, in which case the flat-line fallback is shown.
**Who approved:** User, 2026-12-09.

## D-22 — Skeleton loading everywhere (approved 2026-12-09)
**Decision:** Every load that currently shows a spinner shows a skeleton instead: grey placeholder blocks shaped like the content on its way, with a soft shimmer.
- **Views:** a generic page skeleton while a view loads (router) and on info pages; a hero skeleton (date tile, title, text, artwork); an episode-page skeleton (artwork, title, meta, play row, show notes).
- **Lists:** player playlist rows (first load, and the next page under infinite scroll); the home news cards keep their existing skeleton.
- **Player:** the waveform area shimmers while its data loads.
- **Accessibility:** skeletons are `aria-hidden`; the loading region gets `aria-busy="true"` and a visually hidden "Laddar…". Under `prefers-reduced-motion` the shimmer stops.
**Rationale:** User request (2026-12-09). Skeletons keep the layout steady and show what's coming, which feels faster than a centred spinner.
**Who approved:** User, 2026-12-09.
