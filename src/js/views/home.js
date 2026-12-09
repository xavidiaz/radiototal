/**
 * home.js — Home page view (US-03, US-12). Programme list removed (D-10).
 *
 * Renders:
 *  1. Hero — next broadcast (hero.js, D-12)
 *  2. "Fortsätt lyssna" — resume last played episode (if any)
 *  3. "Nyheter" — ≤6 news cards
 */

import { fetchPosts } from '../api.js';
import { renderHero } from '../components/hero.js';
import { renderNewsCard, skeletonCards } from '../components/card.js';
import { skeletonHero, markBusy } from '../components/skeleton.js';
import { loadTrack, getLastPlayed, clearLastPlayed } from '../components/player.js';

const CATEGORY_NEWS    = 5;
const PLACEHOLDER = 'https://www.radiototalnormal.se/wp-content/uploads/2022/12/cropped-cropped-cropped-cropped-Radio-Totalnormal-Logga-1-e1766328846390.jpg.webp';


export async function render(container) {

  // ── Hero ───────────────────────────────────────────────────
  const heroSection = document.createElement('section');
  heroSection.className = 'hero';
  heroSection.setAttribute('aria-label', 'Nästa sändning');
  heroSection.innerHTML = skeletonHero(); // FR-06, D-22
  markBusy(heroSection, true);
  container.appendChild(heroSection);

  // ── Continue listening (from localStorage) ─────────────────
  const last = getLastPlayed();
  if (last) {
    const contSection = document.createElement('section');
    contSection.className = 'page-section continue-section';
    contSection.setAttribute('aria-label', 'Fortsätt lyssna');
    contSection.innerHTML = `
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Fortsätt lyssna</h2>
        </div>
        <div class="continue-row" id="continue-row">
          <img class="continue-thumb" src="${escHtml(last.thumb || PLACEHOLDER)}" alt=""
               referrerpolicy="no-referrer" width="60" height="60"
               onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
          <div class="continue-info">
            <span class="continue-title">${escHtml(last.title)}</span>
            <span class="continue-sub">Radio Totalnormal · ${last.positionMs > 0 ? formatTime(last.positionMs / 1000) + ' spelat' : 'Inte startat'}</span>
          </div>
          <button class="continue-play" aria-label="Fortsätt spela ${escHtml(last.title)}">▶</button>
          <button class="continue-dismiss" aria-label="Ta bort">✕</button>
        </div>
      </div>`;
    container.appendChild(contSection);
    contSection.querySelector('.continue-play')?.addEventListener('click', () => {
      loadTrack(last.scUrl, last.title, last.thumb, last.id, last.positionMs);
    });
    contSection.querySelector('.continue-dismiss')?.addEventListener('click', () => {
      clearLastPlayed();
      contSection.remove();
    });
  }

  // ── News section ───────────────────────────────────────────
  const newsSection = document.createElement('section');
  newsSection.className = 'page-section';
  newsSection.style.background = 'var(--bg-surface)';
  newsSection.style.transition  = 'background-color var(--transition)';
  newsSection.setAttribute('aria-labelledby', 'nyheter-heading');
  newsSection.innerHTML = `
    <div class="container">
      <div class="section-header">
        <h2 class="section-title" id="nyheter-heading">Nyheter</h2>
      </div>
      <div class="card-grid card-grid--news" id="news-grid" aria-live="polite"></div>
    </div>`;
  container.appendChild(newsSection);

  // Show skeleton cards while loading (FR-06)
  const newsGrid = document.getElementById('news-grid');
  if (newsGrid) { newsGrid.appendChild(skeletonCards(6)); markBusy(newsGrid, true); }

  // Parallel fetch
  const [, newsResult] = await Promise.allSettled([
    renderHero(heroSection).finally(() => markBusy(heroSection, false)),
    fetchPosts({ category: CATEGORY_NEWS, perPage: 6, page: 1 }),
  ]);

  // ── News cards ─────────────────────────────────────────────
  if (newsGrid) {
    newsGrid.innerHTML = '';
    markBusy(newsGrid, false);
    if (newsResult.status === 'fulfilled') {
      const { posts } = newsResult.value;
      if (posts.length === 0) {
        newsGrid.innerHTML = '<p class="empty-state">Inga nyheter hittades.</p>';
      } else {
        posts.forEach((p) => newsGrid.appendChild(renderNewsCard(p)));
      }
    } else {
      newsGrid.innerHTML = errorHtml(() => render(container));
    }
  }
}

/* ============================================================
   Helpers
   ============================================================ */
function errorHtml(retryFn) {
  const id = `retry_${Math.random().toString(36).slice(2)}`;
  setTimeout(() => document.getElementById(id)?.addEventListener('click', retryFn), 0);
  return `
    <div class="error-state">
      <span class="error-icon">📡</span>
      <p class="error-title">Kunde inte ladda innehåll</p>
      <p class="error-message">Kontrollera din internetanslutning och försök igen.</p>
      <button id="${id}" class="btn btn-primary">Försök igen</button>
    </div>`;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(secs) {
  if (!isFinite(secs) || isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
