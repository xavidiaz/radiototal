/**
 * app.js — Entry point
 *
 * 1. Applies saved theme (US-07)
 * 2. Wires theme toggle button
 * 3. Initialises the router
 * 4. Initialises the persistent audio player
 */

import { initRouter } from './router.js';
import { initPlayer, getLastPlayed, loadTrack, hasTrack } from './components/player.js';
import { initPlaylist } from './components/playlist.js';
import { initLiveBadge } from './components/live-badge.js';
import { fetchPosts, PROGRAMME_QUERY } from './api.js';
import { getFeaturedImage } from './components/card.js';
import { extractSoundCloudUrl } from './views/post.js';
import { PAGES } from './pages.js';

/**
 * Header nav + footer page links from js/pages.js, and the "Meny" toggle
 * that collapses the nav below 1024 px (US-14, D-17).
 */
function initSiteNav() {
  const nav       = document.getElementById('site-nav');
  const footerNav = document.getElementById('footer-pages');
  const toggle    = document.getElementById('navToggle');

  const links = PAGES.map(p => `<a href="#/${p.slug}" class="nav-link">${p.label.replace('&', '&amp;')}</a>`).join('');
  nav?.insertAdjacentHTML('beforeend', links);
  if (footerNav) footerNav.innerHTML = PAGES.map(p => `<a href="#/${p.slug}">${p.label.replace('&', '&amp;')}</a>`).join('');

  if (!nav || !toggle) return;
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a, button')) setOpen(false); });
  window.addEventListener('hashchange', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#site-nav, #navToggle')) setOpen(false);
  });
}

/**
 * D-12: with no last-played episode, load the newest Programme (paused).
 * Skipped if the user has started something in the meantime.
 */
async function loadLatestProgramme() {
  try {
    const { posts } = await fetchPosts({ ...PROGRAMME_QUERY, perPage: 5 });
    if (hasTrack()) return;
    for (const post of posts) {
      const scUrl = extractSoundCloudUrl(post.content?.rendered || '');
      if (!scUrl) continue; // e.g. an announcement that only mentions SoundCloud
      loadTrack(scUrl, post.title?.rendered || 'Utan titel', getFeaturedImage(post, 'thumbnail'), post.id, 0, false);
      return;
    }
  } catch {
    // stay idle (D-10)
  }
}

/* ============================================================
   Theme (US-07)
   ============================================================ */
const THEME_KEY = 'rtn_theme';
const DEFAULT_THEME = 'dark';

function getStoredTheme() {
  try { return localStorage.getItem(THEME_KEY) || DEFAULT_THEME; }
  catch { return DEFAULT_THEME; }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme;
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

/* ============================================================
   Boot
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme first (before any paint)
  applyTheme(getStoredTheme());

  // Wire theme toggle
  const toggleBtn = document.getElementById('themeToggle');
  if (toggleBtn) toggleBtn.addEventListener('click', toggleTheme);

  // Init persistent player (outside router)
  initPlayer();
  initPlaylist();

  // Autoload last played track in pause — player bar ready before first interaction
  const last = getLastPlayed();
  if (last) loadTrack(last.scUrl, last.title, last.thumb, last.id, last.positionMs, false);
  else      loadLatestProgramme();

  initSiteNav();

  // Footer © year (US-13, D-15)
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Header live badge, polled on every page (US-01, D-12)
  initLiveBadge(document.getElementById('header-live'));

  // Init router (renders first view)
  initRouter();
});
