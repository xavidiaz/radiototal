/**
 * api.js — WP REST API + RTN custom API client
 *
 * All fetches:
 *  - append _embed where appropriate (FR-02, D-05)
 *  - cache successful responses in sessionStorage (EC-04)
 *  - return cached data on failure, else throw
 *  - require no authentication (FR-04)
 */

const BASE = 'https://www.radiototalnormal.se/wp-json';

/**
 * What counts as a Programme (D-11): a post in "Program" (3) or "Nyheter" (5)
 * whose content mentions SoundCloud. Since 2019 episodes are posted as Nyheter.
 * Every episode list and the year filter must use this — do not redefine it.
 */
export const PROGRAMME_QUERY = Object.freeze({ category: [3, 5], search: 'soundcloud' });

/** Serialise a URL + params to a cache key */
function cacheKey(url) {
  return `rtn_cache_${url}`;
}

/** Try to read a sessionStorage cache entry; returns parsed JSON or null */
function readCache(url) {
  try {
    const raw = sessionStorage.getItem(cacheKey(url));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Write to sessionStorage cache; ignores quota errors */
function writeCache(url, data) {
  try {
    sessionStorage.setItem(cacheKey(url), JSON.stringify(data));
  } catch {
    // QuotaExceededError — silently skip
  }
}

/**
 * Core fetch wrapper.
 * @returns {{ data: any, headers: Headers }} on success
 * Throws on network error when no cache is available.
 */
async function apiFetch(url) {
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    writeCache(url, { data, totalPages: res.headers.get('X-WP-TotalPages'), totalCount: res.headers.get('X-WP-Total') });
    return { data, headers: res.headers };
  } catch (err) {
    const cached = readCache(url);
    if (cached) {
      console.warn(`[api] offline — serving cache for ${url}`);
      return {
        data: cached.data,
        headers: { get: (k) => k === 'X-WP-TotalPages' ? cached.totalPages : k === 'X-WP-Total' ? cached.totalCount : null },
      };
    }
    throw err;
  }
}

/* ============================================================
   Public API
   ============================================================ */

/**
 * Fetch live-on-air status.
 * Returns object with at least { live: boolean, programme?: string,
 *   stream_available?: boolean, next_programme?: string }
 */
export async function fetchLiveStatus() {
  const url = `${BASE}/rtn/v1/live`;
  const { data } = await apiFetch(url);
  return data;
}

/**
 * Fetch a page of posts.
 * @param {{ category?: number|number[], search?: string, page?: number, perPage?: number }} opts
 * @returns {{ posts: object[], totalPages: number }}
 */
export async function fetchPosts({ category, search = null, page = 1, perPage = 10, after = null, before = null, order = 'desc' } = {}) {
  const params = new URLSearchParams({
    _embed: '1',
    page: String(page),
    per_page: String(perPage),
    orderby: 'date',
    order,
  });
  if (category) params.set('categories', String(category));
  if (search)   params.set('search', search);
  if (after)    params.set('after', after);
  if (before)   params.set('before', before);

  const url = `${BASE}/wp/v2/posts?${params}`;
  const { data, headers } = await apiFetch(url);
  const totalPages = parseInt(headers.get('X-WP-TotalPages') ?? '1', 10) || 1;
  const totalCount = parseInt(headers.get('X-WP-Total') ?? '0', 10) || 0;
  return { posts: data, totalPages, totalCount };
}

/**
 * Fetch the distinct years that have at least one matching post.
 * Requests only the `date` field (100 per page) to keep payloads small.
 * @param {{ category: number|number[], search?: string }} query — e.g. PROGRAMME_QUERY
 * @returns {number[]} years, newest first
 */
export async function fetchPostYears({ category, search = null }) {
  const years = new Set();
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    const params = new URLSearchParams({
      _fields: 'date',
      per_page: '100',
      page: String(page),
      categories: String(category),
      ...(search ? { search } : {}),
    });
    const { data, headers } = await apiFetch(`${BASE}/wp/v2/posts?${params}`);
    totalPages = parseInt(headers.get('X-WP-TotalPages') ?? '1', 10) || 1;
    for (const p of data) years.add(new Date(p.date).getFullYear());
  }
  return [...years].sort((a, b) => b - a);
}

/**
 * Fetch a single post by ID.
 * @param {number|string} id
 * @returns {object} WP post with _embedded data
 */
export async function fetchPost(id) {
  const url = `${BASE}/wp/v2/posts/${id}?_embed`;
  const { data } = await apiFetch(url);
  return data;
}

/**
 * Fetch all categories.
 * @returns {object[]}
 */
export async function fetchCategories() {
  const url = `${BASE}/wp/v2/categories?per_page=100`;
  const { data } = await apiFetch(url);
  return data;
}

/* ============================================================
   Next programme — MOCK (D-12)
   ============================================================ */

/** Published schedule: Thursdays in odd ISO weeks, 14:00–15:30 Stockholm time */
const SCHEDULE = { weekday: 4, start: '14:00', end: '15:30', timeZone: 'Europe/Stockholm' };

/** ISO week number of a UTC-midnight date */
function isoWeekUTC(d) {
  const t = new Date(d);
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
}

/**
 * Next broadcast slot whose end has not passed, in Stockholm time.
 * @param {Date} now
 * @returns {string} 'YYYY-MM-DD' (Stockholm calendar date)
 */
export function nextBroadcastDate(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: SCHEDULE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map(p => [p.type, p.value]),
  );
  const nowHHMM = `${parts.hour}:${parts.minute}`;
  const day = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
  for (let i = 0; i < 21; i++) {
    const isSlot = day.getUTCDay() === SCHEDULE.weekday && isoWeekUTC(day) % 2 === 1;
    if (isSlot && (i > 0 || nowHHMM < SCHEDULE.end)) return day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return day.toISOString().slice(0, 10); // unreachable: an odd-week Thursday occurs within 14 days
}

/**
 * Fetch the next programme. MOCK until a real source exists (D-12):
 * the live endpoint's `next_programme` is currently always null.
 * Replace the body with an API call; keep the return shape.
 * @returns {Promise<{ date: string, start: string, end: string, title: string, description: string, image: string|null, mock: boolean }>}
 */
export async function fetchNextProgramme() {
  return {
    date: nextBroadcastDate(),
    start: SCHEDULE.start,
    end: SCHEDULE.end,
    title: 'Vinterljus – om att må bra när det är mörkt',
    description: 'Vi pratar om hur mörker och kyla påverkar måendet, delar lyssnarnas bästa knep för att ta sig igenom vintern och spelar musik som värmer. Ring eller sms:a in under sändningen!',
    image: null, // no artwork yet → hero shows assets/placeholder.svg (D-13)
    mock: true,
  };
}

/**
 * Fetch a WP page by slug (D-17).
 * @param {string} slug
 * @returns {Promise<{ id: number, title: { rendered: string }, content: { rendered: string }, link: string } | null>}
 */
export async function fetchPageBySlug(slug) {
  const params = new URLSearchParams({ slug, _fields: 'id,title,content,link,modified' });
  const { data } = await apiFetch(`${BASE}/wp/v2/pages?${params}`);
  return Array.isArray(data) && data.length ? data[0] : null;
}
