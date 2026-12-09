/**
 * waveform.js — Real track waveform behind the player timeline (D-21, US-06)
 *
 * Data: the SoundCloud widget's `getCurrentSound().waveform_url`, a JSON
 * file ({ width, height, samples[] }) on wave.sndcdn.com. Missing or failed
 * data → a flat line. Never an invented waveform.
 *
 * Public API:
 *   createWaveform(canvas)  → { load(url), clear(), setProgress(0–1), setHover(0–1|null) }
 */

const BAR_W  = 2;   // CSS px
const GAP    = 1;   // CSS px
const MIN_H  = 2;   // CSS px, so silence is still visible

const cache = new Map(); // waveform_url → Promise<number[] | null>

function fetchSamples(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !Array.isArray(d.samples) || d.samples.length === 0) return null;
        const h = d.height > 0 ? d.height : Math.max(...d.samples);
        return d.samples.map((v) => Math.max(0, Math.min(1, v / h)));
      })
      .catch(() => null));
  }
  return cache.get(url);
}

/** Bucket max → one value per bar, normalised so the loudest bar fills the height */
function resample(samples, bars) {
  const out = new Array(bars);
  const step = samples.length / bars;
  let peak = 0;
  for (let i = 0; i < bars; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let m = 0;
    for (let j = from; j < to && j < samples.length; j++) if (samples[j] > m) m = samples[j];
    out[i] = m;
    if (m > peak) peak = m;
  }
  return peak > 0 ? out.map((v) => v / peak) : out;
}

export function createWaveform(canvas) {
  const ctx = canvas.getContext('2d');
  let samples  = null;  // normalised 0–1, or null → flat line
  let progress = 0;
  let hover    = null;
  let token    = 0;     // drops responses for tracks no longer current
  let frame    = 0;

  function draw() {
    frame = 0;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const css    = getComputedStyle(canvas);
    const played = css.getPropertyValue('--wave-played').trim() || '#d7354f';
    const rest   = css.getPropertyValue('--wave-rest').trim()   || '#8f95a1';
    const preview = css.getPropertyValue('--wave-hover').trim() || played;

    const bars   = Math.max(1, Math.floor((w + GAP) / (BAR_W + GAP)));
    const values = samples ? resample(samples, bars) : null;
    const playX  = progress * w;
    const hoverX = hover == null ? -1 : hover * w;

    for (let i = 0; i < bars; i++) {
      const x = i * (BAR_W + GAP);
      const bh = values ? Math.max(MIN_H, values[i] * h) : MIN_H;
      const y = (h - bh) / 2;
      const mid = x + BAR_W / 2;
      if (mid <= playX) {
        ctx.fillStyle = played; ctx.globalAlpha = 1;
      } else if (mid <= hoverX) {
        ctx.fillStyle = preview; ctx.globalAlpha = 0.85;
      } else {
        ctx.fillStyle = rest; ctx.globalAlpha = values ? 0.45 : 0.4;
      }
      ctx.fillRect(x, y, BAR_W, bh);
    }
    ctx.globalAlpha = 1;
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };

  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(canvas);
  // Colours come from CSS custom properties → redraw when the theme flips
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    async load(url) {
      const t = ++token;
      samples = null;
      canvas.dataset.state = url ? 'loading' : 'flat';
      schedule();
      if (!url) return;
      const s = await fetchSamples(url);
      if (t !== token) return;
      samples = s;
      canvas.dataset.state = s ? 'ready' : 'flat';
      schedule();
    },
    clear() { token++; samples = null; progress = 0; hover = null; canvas.dataset.state = 'flat'; schedule(); },
    setProgress(p) { const v = Math.max(0, Math.min(1, p || 0)); if (v !== progress) { progress = v; schedule(); } },
    setHover(p) { hover = p; schedule(); },
  };
}
