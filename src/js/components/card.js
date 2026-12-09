/**
 * card.js — Reusable card renderer (US-02, US-03)
 *
 * Exports:
 *   renderProgrammeCard(post)  → <article> element
 *   renderNewsCard(post)       → <article> element
 *   skeletonCards(n)           → DocumentFragment with n skeleton cards
 */

const PLACEHOLDER = 'https://www.radiototalnormal.se/wp-content/uploads/2022/12/cropped-cropped-cropped-cropped-Radio-Totalnormal-Logga-1-e1766328846390.jpg.webp';

/**
 * Format a WP date string as Swedish long date.
 * "2025-01-15T14:00:00" → "15 januari 2025"
 */
export function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  return new Intl.DateTimeFormat('sv-SE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

/**
 * Extract featured image URL from embedded WP post.
 * Falls back to placeholder if not present (EC-03).
 */
export function getFeaturedImage(post, size = 'medium') {
  try {
    const media = post._embedded?.['wp:featuredmedia']?.[0];
    if (!media) return PLACEHOLDER;
    // Try requested size first, then source_url
    return (
      media.media_details?.sizes?.[size]?.source_url ||
      media.source_url ||
      PLACEHOLDER
    );
  } catch {
    return PLACEHOLDER;
  }
}

/**
 * Strip HTML tags and truncate to maxLen characters.
 */
export function truncateExcerpt(html, maxLen = 120) {
  const text = html.replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, ' ').trim();
  return text.length > maxLen ? text.slice(0, maxLen).trimEnd() + '…' : text;
}

/**
 * Render a programme card (image + title + date + play overlay).
 * @param {object} post — WP post with _embedded
 * @returns {HTMLElement}
 */
export function renderProgrammeCard(post) {
  const img = getFeaturedImage(post, 'medium');
  const title = post.title?.rendered || 'Utan titel';
  const date = formatDate(post.date);
  const id = post.id;

  const article = document.createElement('article');
  article.className = 'card';
  article.setAttribute('role', 'article');
  article.setAttribute('tabindex', '0');
  article.setAttribute('aria-label', title);
  article.innerHTML = `
    <div class="card-image-wrap square">
      <img class="card-image" src="${img}" alt="${escHtml(title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
      <div class="card-play-overlay" aria-hidden="true">
        <span class="card-play-btn">▶</span>
      </div>
    </div>
    <div class="card-body">
      <span class="card-category">Program</span>
      <h3 class="card-title">${title}</h3>
      <time class="card-date" datetime="${post.date}">${date}</time>
    </div>`;

  const go = () => { location.hash = `#/post/${id}`; };
  article.addEventListener('click', go);
  article.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); });
  return article;
}

/**
 * Render a news card (title + date + excerpt, no large image).
 * @param {object} post — WP post with _embedded
 * @returns {HTMLElement}
 */
export function renderNewsCard(post) {
  const img = getFeaturedImage(post, 'thumbnail');
  const title = post.title?.rendered || 'Utan titel';
  const date = formatDate(post.date);
  const excerpt = truncateExcerpt(post.excerpt?.rendered || '');
  const id = post.id;

  const article = document.createElement('article');
  article.className = 'card';
  article.setAttribute('role', 'article');
  article.setAttribute('tabindex', '0');
  article.setAttribute('aria-label', title);
  article.innerHTML = `
    <div class="card-image-wrap">
      <img class="card-image" src="${img}" alt="${escHtml(title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
    </div>
    <div class="card-body">
      <span class="card-category">Nyheter</span>
      <h3 class="card-title">${title}</h3>
      <p class="card-excerpt">${escHtml(excerpt)}</p>
      <time class="card-date" datetime="${post.date}">${date}</time>
    </div>`;

  const go = () => { location.hash = `#/post/${id}`; };
  article.addEventListener('click', go);
  article.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); });
  return article;
}

/**
 * Create n skeleton card placeholders for loading state (FR-06).
 * @param {number} n
 * @returns {DocumentFragment}
 */
export function skeletonCards(n = 4) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'skeleton-card';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton-body">
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line--short skeleton"></div>
        <div class="skeleton skeleton-line--xshort skeleton"></div>
      </div>`;
    frag.appendChild(el);
  }
  return frag;
}

/** Escape HTML special characters */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
