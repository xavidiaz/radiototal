/**
 * page.js — WP info pages (US-14, D-17)
 *
 * Fetches a page by slug and shows it in the app's theme:
 *  - drops the page's own <style>/<script> (restyled via .wp-page CSS)
 *  - replaces the contact form with a link to the WP form + e-mail (D-17)
 *  - rewrites links to in-app pages, opens external links in a new tab
 */

import { fetchPageBySlug } from '../api.js';
import { skeletonPage, markBusy } from '../components/skeleton.js';
import { PAGES, WP_SITE, CONTACT_FORM_URL, CONTACT_EMAIL, findPage } from '../pages.js';

/**
 * @param {HTMLElement} container — #app
 * @param {{ slug: string }} params
 */
export async function render(container, { slug } = {}) {
  const meta = findPage(slug);
  document.title = `${meta?.label ?? 'Radio Totalnormal'} — Radio Totalnormal`;
  container.innerHTML = skeletonPage();
  markBusy(container, true);

  let page;
  try {
    page = await fetchPageBySlug(slug);
    if (!page) throw new Error('Sidan hittades inte');
  } catch (err) {
    markBusy(container, false);
    container.innerHTML = `
      <div class="error-state">
        <span class="error-icon">📡</span>
        <p class="error-title">Kunde inte ladda innehåll</p>
        <p class="error-message">${escHtml(err.message || 'Okänt fel')}</p>
        <button class="btn btn-primary retry-btn">Försök igen</button>
      </div>`;
    container.querySelector('.retry-btn')?.addEventListener('click', () => render(container, { slug }));
    return;
  }

  markBusy(container, false);
  const article = document.createElement('article');
  article.className = 'wp-page';
  article.append(...cleanContent(page.content?.rendered || '').childNodes);

  // Pages without the structured top block get a plain title header
  if (!article.querySelector('.rtn2026-top')) {
    const h = document.createElement('header');
    h.className = 'rtn2026-top';
    h.innerHTML = `<div class="rtn2026-top-inner"><div><h1>${page.title?.rendered ?? escHtml(meta?.label)}</h1></div></div>`;
    article.prepend(h);
  }

  container.innerHTML = '';
  container.appendChild(article);
}

/* ============================================================
   Content cleaning
   ============================================================ */
function cleanContent(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;

  // Page-scoped CSS/JS from WP — the app styles this markup itself
  root.querySelectorAll('style, script, link, noscript').forEach(el => el.remove());

  // D-17: contact form → link to the WP form (reCAPTCHA is bound to the WP domain)
  root.querySelectorAll('.wpcf7').forEach((el) => {
    const box = doc.createElement('div');
    box.className = 'wp-page-contact';
    box.innerHTML = `
      <a class="btn btn-primary" href="${CONTACT_FORM_URL}" target="_blank" rel="noopener" data-keep-href>Skicka meddelande ↗</a>
      <p>Formuläret öppnas på radiototalnormal.se. Du kan också mejla
        <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>`;
    el.replaceWith(box);
  });

  // Images: no referrer (as elsewhere in the app), lazy, no fixed sizes
  root.querySelectorAll('img').forEach((img) => {
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.setAttribute('loading', 'lazy');
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.removeAttribute('sizes');
  });

  // Links: in-app routes for our pages, new tab for everything external
  root.querySelectorAll('a[href]:not([data-keep-href])').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    let url;
    try { url = new URL(href, WP_SITE); } catch { return; }
    const slug = url.pathname.replace(/^\/|\/$/g, '');
    if (url.origin === new URL(WP_SITE).origin && PAGES.some(p => p.slug === slug)) {
      a.setAttribute('href', `#/${slug}`);
      a.removeAttribute('target');
      return;
    }
    a.setAttribute('href', url.href);
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener');
  });

  // In-page anchors (#boken) would clash with the hash router → scroll instead
  root.querySelectorAll('a[href^="#"]:not([href^="#/"])').forEach((a) => {
    const id = a.getAttribute('href').slice(1);
    a.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  return root;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
