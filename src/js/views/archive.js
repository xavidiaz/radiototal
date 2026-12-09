/**
 * archive.js — Programme archive: numbered episode list (US-09, US-10, US-11)
 *
 * Renders:
 *  - Page header with total episode count ("X avsnitt")
 *  - Numbered rows: index · thumbnail · title · date · play button
 *  - Infinite scroll pagination, 20 per page (D-09)
 *  - Clicking play sets the full loaded queue in the player
 */

import { fetchPosts, PROGRAMME_QUERY } from '../api.js';
import { formatDate, getFeaturedImage } from '../components/card.js';
import { loadTrack, setQueue } from '../components/player.js';
import { extractSoundCloudUrl } from './post.js';

const PER_PAGE = 20;
const PLACEHOLDER = 'https://www.radiototalnormal.se/wp-content/uploads/2022/12/cropped-cropped-cropped-cropped-Radio-Totalnormal-Logga-1-e1766328846390.jpg.webp';

/** All loaded episodes (accumulates across pages) */
let allEpisodes = [];
/** Current active row element */
let activeRow   = null;
/** Year filter: null = all years */
let selectedYear = null;
/** Infinite-scroll observer (D-09); replaced on each render */
let observer     = null;

export async function render(container) {
  allEpisodes  = [];
  activeRow    = null;
  selectedYear = null;

  // Page header
  const header = document.createElement('div');
  header.className = 'page-hero';
  header.innerHTML = `
    <div class="page-hero-inner">
      <h1 class="page-hero-title">Program</h1>
      <p class="page-hero-sub" id="episode-count-label">Laddar avsnitt…</p>
    </div>`;
  container.appendChild(header);

  // Year filter pills (populated once oldest year is known)
  const pillsWrap = document.createElement('div');
  pillsWrap.className = 'category-pills-wrap';
  pillsWrap.id = 'year-pills';
  pillsWrap.hidden = true;
  container.appendChild(pillsWrap);

  const main = document.createElement('div');
  main.className = 'container';
  main.style.paddingTop    = 'var(--space-6)';
  main.style.paddingBottom = 'var(--space-16)';
  container.appendChild(main);

  // List element (rows appended here)
  const listEl = document.createElement('ul');
  listEl.className = 'episode-list';
  listEl.id = 'episode-list';
  main.appendChild(listEl);

  let currentPage   = 1;
  let totalPages    = 1;
  let totalEpisodes = 0;
  let globalIndex   = 0;
  let availableYears = [];
  let loading       = false;
  /** Bumped on year change; responses from an older load are dropped */
  let loadSeq       = 0;

  // Infinite scroll (D-09): sentinel after the list, observed against the viewport
  const sentinel = document.createElement('div');
  sentinel.className = 'list-sentinel';
  sentinel.setAttribute('aria-hidden', 'true');
  observer?.disconnect(); // drop the observer from a previous visit
  observer = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting) && !loading && currentPage < totalPages) {
      currentPage++;
      loadPage();
    }
  }, { rootMargin: '0px 0px 200px 0px' });

  // Fetch oldest year in background to build complete year range
  fetchOldestYear().then(() => renderYearPills()).catch(() => {});

  await loadPage();

  async function loadPage() {
    if (loading) return;
    loading = true;
    const seq = loadSeq;
    const spinner = document.createElement('div');
    spinner.className = 'spinner-wrap';
    spinner.innerHTML = '<div class="spinner"></div>';
    main.appendChild(spinner);

    let result;
    try {
      const opts = { ...PROGRAMME_QUERY, page: currentPage, perPage: PER_PAGE };
      if (selectedYear) {
        opts.after  = `${selectedYear - 1}-12-31T23:59:59`;
        opts.before = `${selectedYear + 1}-01-01T00:00:00`;
      }
      result = await fetchPosts(opts);
    } catch (err) {
      spinner.remove();
      if (seq !== loadSeq) return; // filter changed while loading
      loading = false;
      const errEl = document.createElement('div');
      errEl.className = 'error-state';
      errEl.innerHTML = `
        <span class="error-icon">📡</span>
        <p class="error-title">Kunde inte ladda innehåll</p>
        <p class="error-message">${escHtml(err.message || 'Okänt fel')}</p>
        <button class="btn btn-primary retry-btn">Försök igen</button>`;
      errEl.querySelector('.retry-btn')?.addEventListener('click', () => { errEl.remove(); loadPage(); });
      main.appendChild(errEl);
      return;
    }

    spinner.remove();
    if (seq !== loadSeq) return; // filter changed while loading — discard
    loading = false;
    totalPages    = result.totalPages;
    totalEpisodes = result.totalCount ?? totalEpisodes;

    // Update episode count label
    const countLabel = document.getElementById('episode-count-label');
    if (countLabel && result.totalCount != null) {
      countLabel.textContent = selectedYear
        ? `${result.totalCount} avsnitt · ${selectedYear}`
        : `${result.totalCount} avsnitt`;
    }

    // Accumulate episodes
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

  /** Infinite scroll (D-09): load the next page when the list end nears the viewport */
  function watchSentinel() {
    observer.unobserve(sentinel);
    sentinel.remove();
    if (currentPage >= totalPages) return; // last page — stop loading
    listEl.after(sentinel);
    // Re-observing fires a fresh callback, so a short page keeps filling itself
    observer.observe(sentinel);
  }

  /**
   * Build a single episode row (US-09).
   */
  function buildRow(ep) {
    const li = document.createElement('li');
    li.className = 'episode-row';
    li.setAttribute('tabindex', '0');
    li.setAttribute('data-id', ep.id);
    li.setAttribute('aria-label', ep.title);

    const dateStr = formatDate(ep.date);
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
        <span class="episode-title">${ep.title}</span>
        <span class="episode-sub">Radio Totalnormal · <time datetime="${ep.date}">${dateStr}</time></span>
      </div>
      ${playBtn}`;

    // Click anywhere → navigate to post
    li.addEventListener('click', (e) => {
      if (e.target.closest('.episode-play')) return;
      location.hash = `#/post/${ep.id}`;
    });
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') location.hash = `#/post/${ep.id}`;
    });

    // Play button: build queue from playable episodes, start at this one (US-11)
    if (ep.scUrl) {
      const btn = li.querySelector('.episode-play');
      btn?.addEventListener('click', (e) => {
        e.stopPropagation();
        startPlayback(ep, li);
      });
    }

    return li;
  }

  function startPlayback(ep, rowEl) {
    // Build queue from all loaded playable episodes
    const queue = allEpisodes.filter(e => e.scUrl);
    const queueIndex = queue.findIndex(e => e.id === ep.id);

    // Highlight active row
    if (activeRow) activeRow.classList.remove('is-active');
    activeRow = rowEl;
    rowEl.classList.add('is-active');

    // Hand off to player: set queue then load track
    setQueue(queue, queueIndex, (newEp) => {
      // Callback when player advances: highlight the new row
      if (activeRow) activeRow.classList.remove('is-active');
      const newRow = document.querySelector(`[data-id="${newEp.id}"]`);
      if (newRow) {
        activeRow = newRow;
        newRow.classList.add('is-active');
        newRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    loadTrack(ep.scUrl, ep.title, ep.thumb, ep.id);
  }

  function renderYearPills() {
    if (availableYears.length === 0) { pillsWrap.hidden = true; return; }
    pillsWrap.hidden = false;
    const pills = [null, ...availableYears]; // null = "Alla"
    pillsWrap.innerHTML = pills.map(y => {
      const active = selectedYear === y ? ' pill--active' : '';
      return `<button class="pill${active}" data-year="${y ?? ''}">${y ?? 'Alla'}</button>`;
    }).join('');
    pillsWrap.querySelectorAll('.pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.year;
        selectedYear = val ? Number(val) : null;
        resetAndReload();
      });
    });
  }

  function resetAndReload() {
    loadSeq++;
    loading       = false;
    currentPage   = 1;
    totalPages    = 1;
    totalEpisodes = 0;
    globalIndex   = 0;
    allEpisodes   = [];
    activeRow     = null;
    listEl.innerHTML = '';
    const lbl = document.getElementById('episode-count-label');
    if (lbl) lbl.textContent = 'Laddar avsnitt…';
    loadPage();
  }

  async function fetchOldestYear() {
    try {
      const res = await fetchPosts({ ...PROGRAMME_QUERY, perPage: 1, order: 'asc' });
      const oldest = res.posts[0];
      if (!oldest) return;
      const oldestYear = new Date(oldest.date).getFullYear();
      const newestYear = new Date().getFullYear();
      availableYears = [];
      for (let y = newestYear; y >= oldestYear; y--) availableYears.push(y);
    } catch { /* ignore */ }
  }
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** ISO week number (1–53) from a date string */
function isoWeek(dateStr) {
  const d = new Date(dateStr);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
}
