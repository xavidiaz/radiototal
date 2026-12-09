/**
 * skeleton.js — Loading skeletons shaped like the content they stand in for (FR-06, D-22)
 *
 * Each skeleton reuses the real layout classes (hero-inner, post-episode-layout,
 * wp-page, episode-row …) so nothing jumps when the content arrives.
 * Placeholder blocks are aria-hidden; a visually hidden "Laddar…" is announced
 * and the caller's region is marked aria-busy via markBusy().
 *
 * Public API:
 *   markBusy(el, busy)           — toggle aria-busy on a loading region
 *   skeletonPage()               — generic page / info page (router, page.js)
 *   skeletonHero()               — hero inner content (home.js)
 *   skeletonPost()               — episode page (post.js)
 *   skeletonEpisodeRows(n)       — <li> rows for the playlist panel
 */

const LOADING = '<span class="sr-only">Laddar…</span>';

/** A shimmering block; w/h are CSS lengths */
const sk = (cls = '', style = '') =>
  `<span class="skeleton ${cls}"${style ? ` style="${style}"` : ''}></span>`;

const lines = (widths, cls = 'skeleton-line') => widths.map((w) => sk(cls, `width:${w}`)).join('');

export function markBusy(el, busy) {
  if (!el) return;
  if (busy) el.setAttribute('aria-busy', 'true');
  else el.removeAttribute('aria-busy');
}

export function skeletonPage() {
  return `
    ${LOADING}
    <div class="wp-page sk-page" aria-hidden="true">
      <div class="sk-stack">
        ${sk('skeleton-line skeleton-line--kicker', 'width:120px')}
        ${sk('skeleton-line skeleton-line--h1', 'width:min(70%, 460px)')}
        ${lines(['92%', '78%'], 'skeleton-line skeleton-line--lead')}
      </div>
      <div class="sk-card">
        ${sk('skeleton-line skeleton-line--h2', 'width:40%')}
        ${lines(['100%', '96%', '88%', '64%'])}
      </div>
      <div class="sk-card">
        ${lines(['100%', '90%', '72%'])}
      </div>
    </div>`;
}

export function skeletonHero() {
  return `
    ${LOADING}
    <div class="hero-inner" aria-hidden="true">
      <div class="hero-content sk-stack">
        ${sk('skeleton-line', 'width:210px')}
        <div class="hero-when">
          ${sk('sk-date-tile')}
          <div class="sk-stack sk-stack--tight">
            ${sk('skeleton-line', 'width:170px')}
            ${sk('skeleton-line skeleton-line--sm', 'width:140px')}
          </div>
        </div>
        ${sk('skeleton-line skeleton-line--h1', 'width:min(90%, 560px)')}
        ${sk('skeleton-line skeleton-line--h1', 'width:min(55%, 340px)')}
        ${lines(['min(100%, 480px)', 'min(92%, 440px)', 'min(60%, 300px)'])}
      </div>
      <div class="hero-art-wrap is-fallback">
        ${sk('sk-hero-art')}
      </div>
    </div>`;
}

export function skeletonPost() {
  return `
    ${LOADING}
    <div class="post-episode-header" aria-hidden="true">
      <div class="post-episode-inner">
        ${sk('skeleton-line', 'width:80px;height:22px;margin-bottom:var(--space-6)')} <!-- matches .post-episode-back -->
        <div class="post-episode-layout">
          ${sk('sk-post-art')}
          <div class="post-episode-info">
            ${sk('skeleton-line skeleton-line--sm', 'width:70px')}
            ${sk('skeleton-line skeleton-line--h1', 'width:min(85%, 420px)')}
            ${sk('skeleton-line skeleton-line--sm', 'width:200px')}
            ${sk('sk-play-row')}
          </div>
        </div>
      </div>
    </div>
    <div class="post-shownotes" aria-hidden="true">
      <div class="sk-stack">
        ${sk('skeleton-line skeleton-line--sm', 'width:140px')}
        ${lines(['100%', '97%', '93%', '99%', '70%'])}
      </div>
    </div>`;
}

export function skeletonEpisodeRows(n = 6) {
  let html = '';
  for (let i = 0; i < n; i++) {
    html += `
      <li class="episode-row is-skeleton" aria-hidden="true">
        ${sk('skeleton-line skeleton-line--sm', 'width:32px;justify-self:end')}
        ${sk('sk-thumb')}
        <div class="episode-info sk-stack sk-stack--tight">
          ${sk('skeleton-line', `width:${[82, 64, 74, 58, 88, 70][i % 6]}%`)}
          ${sk('skeleton-line skeleton-line--sm', 'width:90px')}
        </div>
        ${sk('sk-play')}
      </li>`;
  }
  return html;
}
