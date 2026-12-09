# Radio Totalnormal — frontend demo

A single-page web app for [Radio Totalnormal](https://www.radiototalnormal.se), a community radio programme on mental health broadcast on Stockholms närradio 101,1 MHz. It reads the station's public WordPress API and plays episodes through SoundCloud.

This is a **demo**. Content marked with a dashed **DEMO** tag is mock data (see [Demo data](#demo-data)).

## Features

- **Home:** hero with the next broadcast (date, title, description), live/off-air badge, latest news.
- **Player:** sticky bottom bar that persists across pages, with seek, 30 s rewind, next episode, volume, a "continue listening" position and a playlist panel with year filter and infinite scroll. It loads the newest episode by default.
- **Episode pages:** a full post with show notes and a play button.
- **Info pages:** *Om oss*, *Bok, film & tv*, *Press & bilder* and *Kontakt*, loaded live from WordPress and restyled to match the app.
- **Dark and light themes:** all text meets WCAG 2.1 AA contrast in both.
- **Responsive** from 320 px phones to desktop.

## Run it locally

There's no build step and there are no dependencies. Serve the `src/` folder with any static web server, then open the printed address:

```sh
cd src
npx serve .                 # or: bunx serve .
# or: python3 -m http.server 8000
```

Opening `index.html` straight from disk (`file://`) won't work, because ES modules need to be served over HTTP.

## How it works

| | |
|---|---|
| Stack | Vanilla JavaScript (ES modules), plain CSS, hash router (`#/…`) |
| Content | WordPress REST API at `https://www.radiototalnormal.se/wp-json` (public, no auth) |
| Live status | `/rtn/v1/live` on the same API |
| Audio | SoundCloud Widget API controlling a hidden iframe |
| Episodes | Posts in categories *Program* (3) or *Nyheter* (5) that contain a SoundCloud embed |

```
src/
├── index.html
├── css/        variables.css (theme tokens), layout.css, components.css, player.css
├── js/
│   ├── app.js        boot: nav, theme, player, router
│   ├── router.js     hash routes → views
│   ├── api.js        WordPress / live API calls
│   ├── pages.js      list of info pages
│   ├── components/   player, playlist, hero, live badge, cards
│   └── views/        home, post, page (info pages), archive
└── assets/
```

## Demo data

| What | Status |
|---|---|
| Next broadcast in the hero | **Mock.** The date is calculated from the schedule (Thursdays in odd weeks, 14:00–15:30), but the title and description are invented. The live API doesn't provide the next programme yet. |
| Footer (schedule, "Tre sätt att lyssna", partners) | Hard-coded copy from the website. |
| Everything else (episodes, news, info pages, live status) | Live data from radiototalnormal.se. |

## Specs and decisions

The project is spec-driven. Requirements, design, tasks and the decision log are in [`specs/radiototal-frontend/`](specs/radiototal-frontend/):

- [`spec.md`](specs/radiototal-frontend/spec.md): user stories and acceptance criteria
- [`plan.md`](specs/radiototal-frontend/plan.md): design and traceability
- [`tasks.md`](specs/radiototal-frontend/tasks.md): task list and status
- [`decisions.md`](specs/radiototal-frontend/decisions.md): decisions D-01 … D-19

Contributors and coding agents follow [`AGENTS.md`](AGENTS.md).
