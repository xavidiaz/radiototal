/**
 * hero.js — Home hero: next broadcast (US-12, D-12, D-13)
 *
 * Layout: eyebrow + relative label · calendar tile with weekday/date/time ·
 * title · description | square artwork (programme image, or placeholder).
 * Data: fetchNextProgramme() — currently MOCKED in api.js.
 */

import { fetchNextProgramme } from '../api.js';

const FALLBACK_ART = 'assets/placeholder.svg';
const FREQUENCY    = '101,1 MHz';
const TIME_ZONE    = 'Europe/Stockholm';

/** D-14: shown wherever mock data is rendered (data carries `mock: true`) */
const DEMO_TAG = '<span class="demo-tag" title="Exempeldata – ersätts när riktig data finns">Demo</span>';

export async function renderHero(container) {
  let next = null;
  try { next = await fetchNextProgramme(); } catch { /* generic hero below */ }
  renderHeroContent(container, next);
}

/**
 * Render hero markup for a next-programme object (or null → generic hero).
 * Exported so the layout can be exercised with any data.
 */
export function renderHeroContent(container, next, now = new Date()) {
  const art = next?.image || FALLBACK_ART;

  const body = next
    ? `
        <p class="hero-eyebrow">
          Nästa sändning<span class="hero-eyebrow-rel">${escHtml(relativeLabel(next.date, now))}</span>${next.mock ? DEMO_TAG : ''}
        </p>
        <div class="hero-when">
          ${dateTile(next.date)}
          <div class="hero-when-text">
            <time class="hero-when-day" datetime="${escHtml(next.date)}T${escHtml(next.start)}">${escHtml(weekdayDate(next.date))}</time>
            <span class="hero-when-time">kl ${escHtml(dot(next.start))}–${escHtml(dot(next.end))} · ${FREQUENCY}</span>
          </div>
        </div>
        <h1 class="hero-title">${escHtml(next.title)}</h1>
        <p class="hero-subtitle">${escHtml(next.description)}</p>`
    : `
        <p class="hero-eyebrow">Samhällsradio · Stockholm</p>
        <h1 class="hero-title">Radio Totalnormal</h1>
        <p class="hero-subtitle">Torsdagar i udda veckor kl 14–15:30 på ${FREQUENCY}.</p>`;

  container.innerHTML = `
    <div class="hero-inner">
      <div class="hero-content">${body}</div>
      <div class="hero-art-wrap${next?.image ? '' : ' is-fallback'}">
        <img class="hero-art" src="${escHtml(art)}" alt="" width="280" height="280"
             referrerpolicy="no-referrer">
      </div>
    </div>`;

  // Fallback if the programme image fails to load (D-13)
  const img = container.querySelector('.hero-art');
  img.addEventListener('error', () => {
    if (img.src.endsWith(FALLBACK_ART)) return;
    img.src = FALLBACK_ART;
    img.parentElement.classList.add('is-fallback'); // hidden on stacked layout
  }, { once: true });
}

/* ── Formatting helpers ───────────────────────────────────── */

/** 'YYYY-MM-DD' → Date at UTC noon (safe for calendar-only formatting) */
function calDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function fmt(iso, opts) {
  return new Intl.DateTimeFormat('sv-SE', { ...opts, timeZone: 'UTC' }).format(calDate(iso));
}

function dateTile(iso) {
  const month = fmt(iso, { month: 'short' }).replace('.', '').toUpperCase();
  return `
    <div class="hero-date-tile" aria-hidden="true">
      <span class="hero-date-month">${escHtml(month)}</span>
      <span class="hero-date-day">${escHtml(fmt(iso, { day: 'numeric' }))}</span>
    </div>`;
}

/** "Torsdag 17 december" */
function weekdayDate(iso) {
  const s = fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "I dag" / "I morgon" / "Om 8 dagar", counted in Stockholm calendar days */
function relativeLabel(iso, now) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now); // YYYY-MM-DD
  const days  = Math.round((calDate(iso) - calDate(today)) / 86_400_000);
  if (days <= 0) return 'I dag';
  if (days === 1) return 'I morgon';
  return `Om ${days} dagar`;
}

const dot = (hhmm) => hhmm.replace(':', '.');

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
