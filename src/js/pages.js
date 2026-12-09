/**
 * pages.js — Info pages shown in-app (US-14, D-17)
 *
 * Single source for the router, the header nav and the footer links.
 * `slug` is both the WP page slug and the in-app route (#/<slug>).
 */

export const WP_SITE = 'https://www.radiototalnormal.se';

export const PAGES = Object.freeze([
  { slug: 'om-oss',       label: 'Om oss' },
  { slug: 'bok-film-tv',  label: 'Bok, film & tv' },
  { slug: 'press-bilder', label: 'Press & bilder' },
  { slug: 'kontakta-oss', label: 'Kontakt' },
]);

/** The WP contact form we link to instead of rendering it (D-17) */
export const CONTACT_FORM_URL = `${WP_SITE}/kontakta-oss/`;
export const CONTACT_EMAIL    = 'info@radiototalnormal.se';

export function findPage(slug) {
  return PAGES.find(p => p.slug === slug) || null;
}
