/**
 * post.js — Single post view (US-04, FR-03, EC-02, EC-03)
 *
 * Renders:
 *  - Back button
 *  - Title, date, category tags
 *  - Featured image (or placeholder)
 *  - Full rendered content (with SC iframe stripped)
 *  - Play button triggering the persistent player (if SC embed found)
 *
 * Also exports `extractSoundCloudUrl` for use by archive.js.
 */

import { fetchPost } from '../api.js';
import { getFeaturedImage, formatDate } from '../components/card.js';
import { loadTrack } from '../components/player.js';
import { skeletonPost, markBusy } from '../components/skeleton.js';

const PLACEHOLDER = 'https://www.radiototalnormal.se/wp-content/uploads/2022/12/cropped-cropped-cropped-cropped-Radio-Totalnormal-Logga-1-e1766328846390.jpg.webp';

/**
 * Extract the SoundCloud track API URL from post HTML content.
 * Handles:
 *  - <iframe src="https://w.soundcloud.com/player/?url=...">
 *  - [soundcloud id='NNNNN'] shortcode
 *
 * @param {string} html — post.content.rendered
 * @returns {string|null} SC API URL or null (EC-02)
 */
export function extractSoundCloudUrl(html) {
  if (!html) return null;

  // ── SC player iframe ──────────────────────────────────────
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const iframe = doc.querySelector('iframe[src*="soundcloud.com/player"]');
  if (iframe) {
    try {
      const src = iframe.getAttribute('src');
      const urlParam = new URL(src, 'https://w.soundcloud.com').searchParams.get('url');
      if (urlParam) return decodeURIComponent(urlParam);
    } catch { /* fall through */ }
  }

  // Decode numeric HTML entities (WP encodes curly quotes as &#8217; &#8242; etc.)
  const decoded = html.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));

  // ── [soundcloud id='NNN'] shortcode ──────────────────────
  // Matches ASCII quotes, curly/right quotes (U+2018/2019) and prime (U+2032)
  const idMatch = decoded.match(/\[soundcloud[^\]]*?\bid=[\u0022\u0027\u2018\u2019\u2032]?(\d+)/i);
  if (idMatch) return `https://api.soundcloud.com/tracks/${idMatch[1]}`;

  // ── [soundcloud url="..."] shortcode ─────────────────────
  const urlAttrMatch = decoded.match(/\[soundcloud[^\]]*?\burl=["'\u2018\u2019]?(https?:\/\/[^\s"'\u2018\u2019\]]+)/i);
  if (urlAttrMatch) return urlAttrMatch[1];

  // ── Bare SoundCloud URL in content ───────────────────────
  // Also matches api.soundcloud.com
  const urlMatch = html.match(/https:\/\/(?:(?:www|api)\.)?soundcloud\.com\/[^\s"'<>]+/);
  if (urlMatch) return urlMatch[0];

  return null;
}

/**
 * Remove SoundCloud embed markup from rendered content to avoid double-player.
 * @param {string} html
 * @returns {string} cleaned HTML
 */
function stripSoundCloudEmbed(html) {
  if (!html) return '';

  // Strip <iframe> SC embeds
  let result = html.replace(/<iframe[^>]*soundcloud\.com\/player[^>]*>[\s\S]*?<\/iframe>/gi, '');

  // Strip [soundcloud ...] shortcodes (raw shortcode in rendered content)
  result = result.replace(/\[soundcloud[^\]]*\]/gi, '');

  // Strip SC URL-only lines (sometimes rendered as plain text)
  result = result.replace(/<p>\s*https?:\/\/(?:www\.)?soundcloud\.com\/[^<]+\s*<\/p>/gi, '');

  return result;
}

/**
 * @param {HTMLElement} container — #app div from router
 * @param {{ id: string }} params
 */
export async function render(container, { id } = {}) {
  if (!id) {
    container.innerHTML = '<div class="error-state"><p class="error-title">Inlägg hittades inte.</p></div>';
    return;
  }

  container.innerHTML = skeletonPost(); // FR-06, D-22
  markBusy(container, true);

  let post;
  try {
    post = await fetchPost(id);
  } catch (err) {
    markBusy(container, false);
    container.innerHTML = `
      <div class="error-state">
        <span class="error-icon">📡</span>
        <p class="error-title">Kunde inte ladda innehåll</p>
        <p class="error-message">${escHtml(err.message || 'Okänt fel')}</p>
        <button class="btn btn-primary retry-btn">Försök igen</button>
      </div>`;
    container.querySelector('.retry-btn')?.addEventListener('click', () => render(container, { id }));
    return;
  }

  markBusy(container, false);
  const scUrl        = extractSoundCloudUrl(post.content?.rendered || '');
  const title        = post.title?.rendered || 'Utan titel';
  const date         = formatDate(post.date);
  const artSrc       = getFeaturedImage(post, 'medium');
  const cleanContent = stripSoundCloudEmbed(post.content?.rendered || '');

  const categories = post._embedded?.['wp:term']?.[0] || [];
  const catLabel   = categories.map(c => escHtml(c.name)).join(' · ') || 'Program';

  container.innerHTML = '';

  /* ── Episode header: artwork + meta ── */
  const header = document.createElement('div');
  header.className = 'post-episode-header';
  header.innerHTML = `
    <div class="post-episode-inner">
      <button class="post-episode-back" aria-label="Gå tillbaka">← Tillbaka</button>
      <div class="post-episode-layout">
        <img class="post-episode-art"
             src="${escHtml(artSrc)}"
             alt="${escHtml(title)}"
             loading="eager"
             referrerpolicy="no-referrer">
        <div class="post-episode-info">
          <span class="post-episode-category">${catLabel}</span>
          <h1 class="post-episode-title">${title}</h1>
          <p class="post-episode-meta">Radio Totalnormal · <time datetime="${post.date}">${date}</time></p>
          ${scUrl ? `
          <button class="post-episode-play-row" aria-label="Spela avsnitt: ${escHtml(title)}">
            <span class="post-episode-play-circle">▶</span>
            <span class="post-episode-play-text">
              <span class="post-episode-play-title">Spela avsnitt</span>
              <span class="post-episode-play-sub">SoundCloud · öppnas i nedre spelaren</span>
            </span>
          </button>` : ''}
        </div>
      </div>
    </div>`;

  header.querySelector('.post-episode-back').addEventListener('click', () => history.back());

  if (scUrl) {
    header.querySelector('.post-episode-play-row').addEventListener('click', () => loadTrack(scUrl, title, artSrc, post.id));
  }

  /* Artwork fallback (EC-03) */
  const art = header.querySelector('.post-episode-art');
  art.onerror = () => { art.onerror = null; art.src = PLACEHOLDER; };

  container.appendChild(header);

  /* ── Show notes (post content) ── */
  if (cleanContent.trim()) {
    const notes = document.createElement('div');
    notes.className = 'post-shownotes';
    notes.innerHTML = `
      <p class="post-shownotes-label">Avsnittsbeskrivning</p>
      <div class="post-content">${cleanContent}</div>`;
    container.appendChild(notes);
  }
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
