/**
 * playlist.js — Sliding episode playlist panel attached to the player bar
 *
 * Shows all programme episodes with ISO-week labels and year filter.
 * Reuses episode-row CSS from layout.css; compact overrides in player.css.
 */

import { fetchPosts, fetchPostYears, PROGRAMME_QUERY } from '../api.js';
import { getFeaturedImage, formatDate }      from './card.js';
import { loadTrack, setQueue }               from './player.js';
import { extractSoundCloudUrl }              from '../views/post.js';
import { skeletonEpisodeRows, markBusy }    from './skeleton.js';

const PER_PAGE         = 20;
const PLACEHOLDER      = 'https://www.radiototalnormal.se/wp-content/uploads/2022/12/cropped-cropped-cropped-cropped-Radio-Totalnormal-Logga-1-e1766328846390.jpg.webp';

/* ── State ── */
let selectedYear   = null;
let availableYears = [];
let allEpisodes    = [];
let activeRow      = null;
let currentPage    = 1;
let totalPages     = 1;
let globalIndex    = 0;
/** Bumped on every list reset; responses from an older load are dropped */
let loadSeq        = 0;
let loading        = false;
/** Infinite scroll (D-09): invisible last <li> watched by an IntersectionObserver */
let observer       = null;
const sentinel     = Object.assign(document.createElement('li'), { className: 'list-sentinel' });
sentinel.setAttribute('aria-hidden', 'true');

/* ── DOM refs ── */
let panelEl, yearWrapEl, listEl, loadMoreWrapEl, toggleBtn;

/* ============================================================
   Public init — called once from app.js after initPlayer()
   ============================================================ */
export function initPlaylist() {
  panelEl        = document.getElementById('playlist-panel');
  yearWrapEl     = document.getElementById('playlist-year-wrap');
  listEl         = document.getElementById('playlist-list');
  loadMoreWrapEl = document.getElementById('playlist-load-more-wrap');
  toggleBtn      = document.querySelector('.player-playlist-toggle');
  const closeBtn = document.querySelector('.playlist-panel-close');

  if (!panelEl || !toggleBtn) return;

  toggleBtn.addEventListener('click', () => (panelEl.hidden ? open() : close()));

  // D-10: any element with [data-open-playlist] (e.g. hero buttons) opens the panel
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-open-playlist]')) return;
    e.preventDefault();
    open();
  });

  closeBtn?.addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panelEl.hidden) close();
  });
}

function open() {
  if (!panelEl) return;
  panelEl.hidden = false;
  toggleBtn?.setAttribute('aria-expanded', 'true');
  syncPadding();
  if (allEpisodes.length === 0) startLoad();
}

function close() {
  if (!panelEl) return;
  panelEl.hidden = true;
  toggleBtn?.setAttribute('aria-expanded', 'false');
  syncPadding();
}

function syncPadding() {
  const app     = document.getElementById('app');
  const wrapper = document.getElementById('player-bar');
  if (!app || !wrapper) return;
  // Let DOM repaint first so offsetHeight is accurate
  requestAnimationFrame(() => {
    document.body.style.paddingBottom = `${wrapper.offsetHeight}px`; // see player.js syncAppPadding
  });
}

/* ============================================================
   Episode loading
   ============================================================ */
function startLoad() {
  selectedYear   = null;
  availableYears = [];
  allEpisodes    = [];
  activeRow      = null;
  currentPage    = 1;
  totalPages     = 1;
  globalIndex    = 0;
  loadSeq++;
  loading = false;
  listEl.innerHTML         = '';
  loadMoreWrapEl.innerHTML = '';

  fetchAvailableYears().then(() => renderYearPills()).catch(() => {});
  loadPage();
}

async function loadPage() {
  if (loading) return;
  loading = true;
  const seq = loadSeq;
  // Skeleton rows where the episodes will appear (FR-06, D-22)
  loadMoreWrapEl.innerHTML = '';
  clearSkeleton();
  listEl.insertAdjacentHTML('beforeend', skeletonEpisodeRows(currentPage === 1 ? 6 : 3));
  markBusy(listEl, true);

  let result;
  try {
    const opts = { ...PROGRAMME_QUERY, page: currentPage, perPage: PER_PAGE };
    if (selectedYear) {
      opts.after  = `${selectedYear - 1}-12-31T23:59:59`;
      opts.before = `${selectedYear + 1}-01-01T00:00:00`;
    }
    result = await fetchPosts(opts);
  } catch {
    if (seq !== loadSeq) return; // filter changed while loading
    loading = false;
    clearSkeleton();
    // Failed page (D-09): offer a retry of the same page
    loadMoreWrapEl.innerHTML = '';
    const btn = document.createElement('button');
    btn.className   = 'btn btn-outline';
    btn.style.width = '100%';
    btn.textContent = 'Försök igen';
    btn.addEventListener('click', () => loadPage());
    loadMoreWrapEl.appendChild(btn);
    return;
  }

  if (seq !== loadSeq) return; // filter changed while loading — discard
  loading = false;
  clearSkeleton();
  loadMoreWrapEl.innerHTML = '';
  totalPages = result.totalPages;

  if (currentPage === 1 && result.posts.length === 0) {
    listEl.insertAdjacentHTML('beforeend',
      `<li style="padding:var(--space-4);color:var(--text-secondary)">Inga avsnitt hittades${selectedYear ? ` för ${selectedYear}` : ''}.</li>`);
  }

  for (const post of result.posts) {
    globalIndex++;
    const scUrl = extractSoundCloudUrl(post.content?.rendered || '');
    const ep = {
      id:    post.id,
      title: post.title?.rendered || 'Utan titel',
      date:  post.date,
      thumb: getFeaturedImage(post, 'thumbnail'),
      scUrl,
      index: globalIndex,
    };
    allEpisodes.push(ep);
    listEl.appendChild(buildRow(ep));
  }

  watchSentinel();
  renderYearPills();
}

function clearSkeleton() {
  listEl.querySelectorAll('.episode-row.is-skeleton').forEach((r) => r.remove());
  markBusy(listEl, false);
}

/* ============================================================
   Infinite scroll (D-09) — sentinel at the end of the list
   ============================================================ */
function watchSentinel() {
  observer ??= new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting) && !loading && currentPage < totalPages) {
      currentPage++;
      loadPage();
    }
  }, { root: listEl, rootMargin: '0px 0px 200px 0px' });

  observer.unobserve(sentinel);
  sentinel.remove();
  if (currentPage >= totalPages) return; // last page — stop loading
  listEl.appendChild(sentinel);
  // Re-observing fires a fresh callback, so a short list keeps filling itself
  observer.observe(sentinel);
}

function buildRow(ep) {
  const li = document.createElement('li');
  li.className = 'episode-row';
  li.setAttribute('data-id', ep.id);
  li.setAttribute('tabindex', '0');
  li.setAttribute('aria-label', ep.title);

  const playBtn = ep.scUrl
    ? `<button class="episode-play" aria-label="Spela ${escHtml(ep.title)}">▶</button>`
    : `<span class="episode-play-placeholder" aria-hidden="true"></span>`;

  li.innerHTML = `
    <span class="episode-num">v.${isoWeek(ep.date)}</span>
    <img class="episode-thumb"
         src="${escHtml(ep.thumb)}"
         alt=""
         loading="lazy"
         referrerpolicy="no-referrer"
         onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
    <div class="episode-info">
      <span class="episode-title">${escHtml(ep.title)}</span>
      <span class="episode-sub">${formatDate(ep.date)}</span>
    </div>
    ${playBtn}`;

  li.addEventListener('click', (e) => {
    if (e.target.closest('.episode-play')) return;
    location.hash = `#/post/${ep.id}`;
    close();
  });
  li.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { location.hash = `#/post/${ep.id}`; close(); }
  });

  if (ep.scUrl) {
    li.querySelector('.episode-play').addEventListener('click', (e) => {
      e.stopPropagation();
      startPlayback(ep, li);
    });
  }

  return li;
}

function startPlayback(ep, rowEl) {
  const queue      = allEpisodes.filter(e => e.scUrl);
  const queueIndex = queue.findIndex(e => e.id === ep.id);

  if (activeRow) activeRow.classList.remove('is-active');
  activeRow = rowEl;
  rowEl.classList.add('is-active');

  setQueue(queue, queueIndex, (newEp) => {
    if (activeRow) activeRow.classList.remove('is-active');
    const newRow = listEl.querySelector(`[data-id="${newEp.id}"]`);
    if (newRow) {
      activeRow = newRow;
      newRow.classList.add('is-active');
      newRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  loadTrack(ep.scUrl, ep.title, ep.thumb, ep.id);
}

/* ============================================================
   Year filter
   ============================================================ */
function renderYearPills() {
  if (availableYears.length === 0) { yearWrapEl.hidden = true; return; }
  yearWrapEl.hidden = false;
  const pills = [null, ...availableYears];
  yearWrapEl.innerHTML = pills.map(y => {
    const active = selectedYear === y ? ' pill--active' : '';
    return `<button class="pill pill--sm${active}" data-year="${y ?? ''}">${y ?? 'Alla'}</button>`;
  }).join('');
  yearWrapEl.querySelectorAll('.pill').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedYear = btn.dataset.year ? Number(btn.dataset.year) : null;
      resetAndReload();
    });
  });
}

function resetAndReload() {
  currentPage  = 1;
  totalPages   = 1;
  globalIndex  = 0;
  allEpisodes  = [];
  activeRow    = null;
  loadSeq++;
  loading = false;
  listEl.innerHTML         = '';
  loadMoreWrapEl.innerHTML = '';
  renderYearPills(); // move the active highlight immediately
  loadPage();
}

/** Only years that actually contain programmes (archive has gaps, e.g. 2019–2024) */
async function fetchAvailableYears() {
  try {
    availableYears = await fetchPostYears(PROGRAMME_QUERY);
  } catch { /* ignore — pills stay hidden */ }
}

/* ============================================================
   Helpers
   ============================================================ */
function isoWeek(dateStr) {
  const d   = new Date(dateStr);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
