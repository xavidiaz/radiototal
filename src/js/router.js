/**
 * router.js — hash-based SPA router (FR-05)
 *
 * Routes:
 *   #/           → home view
 *   #/program    → archive view
 *   #/post/:id   → single post view
 *   #/<slug>     → WP info page (om-oss, bok-film-tv, press-bilder, kontakta-oss — D-17)
 *
 * The player bar lives OUTSIDE the #app container so it
 * persists across all navigations (US-06).
 */

import { findPage } from './pages.js';
import { skeletonPage, markBusy } from './components/skeleton.js';

const DEFAULT_TITLE = document.title;

/** Lazy-loaded view modules; imported on first visit */
const viewCache = {};

/** Active nav links management */
function updateActiveNav() {
  const hash = location.hash || '#/';
  document.querySelectorAll('.nav-link').forEach((link) => {
    const href = link.getAttribute('href');
    // exact match, or hash starts with the link href (for sub-pages)
    link.classList.toggle('active', hash === href);
  });
}

/** Load and render the view matching the current hash */
async function navigate() {
  const hash = location.hash || '#/';
  const container = document.getElementById('app');
  if (!container) return;

  updateActiveNav();

  // Scroll to top on navigation
  window.scrollTo({ top: 0, behavior: 'instant' });

  // --- Route matching ---
  let viewPath;
  let params = {};

  if (hash === '#/' || hash === '#') {
    viewPath = 'views/home.js';
  } else if (hash === '#/program') {
    location.replace('#/');
    return;
  } else {
    const postMatch = hash.match(/^#\/post\/(\d+)$/);
    const pageSlug  = hash.slice(2);
    if (postMatch) {
      viewPath = 'views/post.js';
      params.id = postMatch[1];
    } else if (findPage(pageSlug)) {
      // Info pages from WP (US-14, D-17)
      viewPath = 'views/page.js';
      params.slug = pageSlug;
    } else {
      // 404 fallback → home
      viewPath = 'views/home.js';
    }
  }
  if (viewPath !== 'views/page.js') document.title = DEFAULT_TITLE;
  // Skeleton while the view module loads (FR-06, D-22)
  container.innerHTML = skeletonPage();
  markBusy(container, true);

  try {
    if (!viewCache[viewPath]) {
      viewCache[viewPath] = await import(`./${viewPath}`);
    }
    const mod = viewCache[viewPath];
    // Clear and render; each view is responsible for its own content
    container.innerHTML = '';
    markBusy(container, false);
    await mod.render(container, params);
  } catch (err) {
    console.error('[router] view failed to load:', err);
    markBusy(container, false);
    container.innerHTML = `
      <div class="error-state">
        <span class="error-icon">📡</span>
        <p class="error-title">Sidan kunde inte laddas</p>
        <p class="error-message">${err.message || 'Okänt fel'}</p>
        <button class="btn btn-primary" onclick="location.reload()">Försök igen</button>
      </div>`;
  }
}

/** Initialise the router; call once from app.js */
export function initRouter() {
  window.addEventListener('hashchange', navigate);
  // Handle initial load
  navigate();
}

/** Programmatic navigation helper */
export function navigate_to(hash) {
  location.hash = hash;
}
