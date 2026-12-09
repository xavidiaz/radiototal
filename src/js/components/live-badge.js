/**
 * live-badge.js — Header live status badge (US-01, EC-01, D-12)
 *
 * Polls /rtn/v1/live on start and every 60 seconds (FR-01), on every page.
 * Exports:
 *   initLiveBadge(el)  — render into the header slot and start polling (once, from app.js)
 */

import { fetchLiveStatus } from '../api.js';

const POLL_MS = 60_000;
let _pollInterval = null;

export function initLiveBadge(el) {
  if (!el || _pollInterval !== null) return;
  renderBadge(el, null); // "INTE LIVE" until the first response
  update(el);
  _pollInterval = setInterval(() => update(el), POLL_MS);
}

async function update(el) {
  try {
    renderBadge(el, await fetchLiveStatus());
  } catch {
    // keep the last known state on failure
  }
}

function renderBadge(el, status) {
  const isLive    = !!status?.live;
  const frequency = formatFrequency(status?.frequency);

  if (!isLive) {
    el.innerHTML = `
      <span class="live-badge live-badge--off" role="status">
        <span class="live-dot" aria-hidden="true"></span>INTE LIVE
      </span>`;
    return;
  }

  if (status.stream_available && status.stream_url) {
    el.innerHTML = `
      <a class="live-badge" role="status" href="${escHtml(status.stream_url)}"
         target="_blank" rel="noopener" title="Lyssna live">
        <span class="live-dot" aria-hidden="true"></span>LIVE
      </a>`;
    return;
  }

  // EC-01: live on air but no stream
  el.innerHTML = `
    <span class="live-badge" role="status" title="Live i etern">
      <span class="live-dot" aria-hidden="true"></span>LIVE<span class="live-freq"> · ${escHtml(frequency)}</span>
    </span>`;
}

/** API returns "101,1"; show "101,1 MHz" */
function formatFrequency(f) {
  const s = String(f || '101,1');
  return /mhz/i.test(s) ? s : `${s} MHz`;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
