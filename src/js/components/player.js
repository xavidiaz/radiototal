/**
 * player.js — Persistent SoundCloud Widget player (US-06, US-11, EC-05, EC-07)
 *
 * Correct SC Widget flow:
 *  1. First loadTrack():  set iframe.src → SC.Widget(iframe) → bind events → READY fires
 *  2. Subsequent loadTrack(): widget.load(newUrl) on existing widget
 *
 * Queue (US-11):
 *  - setQueue(episodes[], currentIndex, onAdvanceCb) — called by archive.js
 *  - Skip-next button advances through the queue; disabled at last item (EC-07)
 *
 * Public API:
 *   initPlayer()                              — wire UI once from app.js
 *   loadTrack(scUrl, title)                   — load and play a track
 *   setQueue(episodes, index, onAdvanceCb)    — set active playlist
 */

import { createWaveform } from './waveform.js';

let widget    = null;
let isReady   = false;
let isPlaying = false;

/* ── Queue state (US-11) ── */
let queue         = [];   // [{ scUrl, title, id }]
let queueIndex    = -1;   // current position in queue
let onAdvanceCb   = null; // called by archive.js to highlight the new row

/* ── DOM refs ── */
let elBar, elShowLabel, elQueuePos, elTitle, elArtwork;
let elPlayPause, elSkipNext, elSkipBack, elProgress, elTimeCurrent, elTimeTotal, elVolume;
let elMute, elTip;
let scIframe;
let wave = null;       // waveform renderer (D-21)
let volumeBeforeMute = 80;

/* ── Continue-listening state ── */
let currentPostId    = null;
let currentThumb     = '';
let pendingResumeMs  = 0;
let pendingAutoPlay  = true;   // false → pause immediately after seekTo
let seekPausePending = false;  // one-shot: suppress next PLAY event from seekTo
let lastSaveMs       = -Infinity;

/* ============================================================
   Helpers
   ============================================================ */
function formatTime(secs) {
  if (!isFinite(secs) || isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function syncAppPadding() {
  const app     = document.getElementById('app');
  const wrapper = document.getElementById('player-bar');
  if (!app) return;
  const h = !elBar?.hasAttribute('hidden') ? (wrapper?.offsetHeight || 0) : 0;
  // Pad the end of the page (after the footer), not #app — otherwise the
  // fixed bar covers the footer (US-13)
  document.body.style.paddingBottom = h > 0 ? `${h}px` : '0';
}

function setVisible(show) {
  if (!elBar) return;
  if (show) elBar.removeAttribute('hidden');
  else      elBar.setAttribute('hidden', '');
  syncAppPadding();
}

/**
 * Idle state (D-10): no track loaded. The bar stays visible so the ☰
 * playlist is reachable; playback controls are disabled.
 */
function setIdle(idle) {
  if (!elBar) return;
  elBar.classList.toggle('is-idle', idle);
  for (const el of [elPlayPause, elSkipBack, elProgress]) if (el) el.disabled = idle;
  if (!idle) return;
  elBar.classList.remove('is-loading');
  if (elTitle)   elTitle.textContent = 'Välj ett avsnitt';
  if (elArtwork) elArtwork.hidden = true;
  resetProgress();
  wave?.clear();
}

function setPlayState(playing) {
  isPlaying = playing;
  elBar?.classList.toggle('is-playing', playing); // icons + animation (D-21)
  elPlayPause?.setAttribute('aria-label', playing ? 'Pausa' : 'Spela');
}

/** Progress in one place: range value (0–100) + waveform */
function setProgress(fraction) {
  if (elProgress) elProgress.value = String(fraction * 100);
  wave?.setProgress(fraction);
}

/** Ask the widget for the current sound's waveform (D-21) */
function loadWaveform() {
  if (!wave) return;
  wave.load(null); // flat line while loading
  widget?.getCurrentSound((s) => wave.load(s?.waveform_url || null));
}

function updateMuteUI() {
  if (!elMute || !elVolume) return;
  const v = parseFloat(elVolume.value);
  const muted = v === 0;
  elMute.setAttribute('aria-pressed', String(muted));
  elMute.setAttribute('aria-label', muted ? 'Slå på ljudet' : 'Stäng av ljudet');
  elMute.dataset.level = muted ? '0' : v < 50 ? '1' : '2';
  elVolume.style.setProperty('--vol', `${v}%`); // filled part of the slider
}

function resetProgress() {
  wave?.setProgress(0);
  if (elProgress)    elProgress.value = '0';
  if (elTimeCurrent) elTimeCurrent.textContent = '0:00';
  if (elTimeTotal)   { elTimeTotal.textContent = '0:00'; elTimeTotal.dataset.dur = ''; }
}

/** Update queue position indicator and skip-next button state */
function updateQueueUI() {
  if (!elQueuePos || !elSkipNext) return;
  if (queue.length > 0 && queueIndex >= 0) {
    elQueuePos.textContent = `${queueIndex + 1}/${queue.length}`;
    elQueuePos.hidden = false;
    elSkipNext.disabled = queueIndex >= queue.length - 1; // EC-07
  } else {
    elQueuePos.hidden = true;
    elSkipNext.disabled = true;
  }
}

/** Widget display options shared by the initial iframe src and widget.load() */
const WIDGET_OPTS = {
    show_artwork: 'false',
    buying: 'false',
    liking: 'false',
    download: 'false',
    sharing: 'false',
    show_comments: 'false',
    show_playcount: 'false',
    show_user: 'false',
    hide_related: 'true',
    visual: 'false',
    color: '#e94560',
};

function buildEmbedUrl(scUrl, autoPlay = true) {
  const params = new URLSearchParams({
    url: scUrl,
    auto_play: autoPlay ? 'true' : 'false',
    ...WIDGET_OPTS,
  });
  return `https://w.soundcloud.com/player/?${params}`;
}

/** Fetch the real track duration from the widget and show it as total time */
function refreshDuration() {
  widget?.getDuration((durMs) => {
    if (!(durMs > 0) || !elTimeTotal) return;
    const durS = Math.floor(durMs / 1000);
    elTimeTotal.textContent = formatTime(durS);
    elTimeTotal.dataset.dur = String(durS);
  });
}

/* ============================================================
   SC Widget binding
   ============================================================ */
function bindWidget() {
  if (!window.SC || !scIframe) return;
  widget  = SC.Widget(scIframe);
  isReady = false;

  widget.bind(SC.Widget.Events.READY, () => {
    isReady = true;
    refreshDuration(); // show total even when loaded paused (D-12 default)
    loadWaveform();
    elBar?.classList.remove('is-loading');
    if (pendingResumeMs > 0) {
      const ms = pendingResumeMs;
      pendingResumeMs = 0;
      widget.seekTo(ms);
      if (!pendingAutoPlay) seekPausePending = true;
      // Update progress bar immediately without waiting for PLAY_PROGRESS
      widget.getDuration((durMs) => {
        if (durMs > 0 && elProgress && elTimeCurrent && elTimeTotal) {
          setProgress(ms / durMs);
          elTimeCurrent.textContent = formatTime(ms / 1000);
          const durS = Math.floor(durMs / 1000);
          elTimeTotal.textContent = formatTime(durS);
          elTimeTotal.dataset.dur = String(durS);
        }
      });
    }
  });

  widget.bind(SC.Widget.Events.PLAY, () => {
    // Player was closed while a track was still loading — don't start playing
    if (elBar?.classList.contains('is-idle')) { widget.pause(); return; }
    if (seekPausePending) {
      seekPausePending = false;
      widget.pause();
      return; // keep UI in paused state
    }
    setPlayState(true);
    refreshDuration();
    saveLastPlayed({ positionMs: 0 });
  });
  widget.bind(SC.Widget.Events.PAUSE,  () => setPlayState(false));
  widget.bind(SC.Widget.Events.FINISH, () => {
    setPlayState(false);
    // Auto-advance queue on finish
    skipNext(true);
  });

  widget.bind(SC.Widget.Events.PLAY_PROGRESS, (e) => {
    if (!elProgress || !elTimeCurrent) return;
    if (elBar?.classList.contains('is-idle')) return; // late event after close
    // relativePosition = played fraction (0–1). loadedProgress is the
    // *buffered* fraction and must not be used to derive duration.
    const posMs = e.currentPosition;
    const rel   = e.relativePosition;
    if (rel >= 0) setProgress(rel);
    elTimeCurrent.textContent = formatTime(posMs / 1000);
    if (!elTimeTotal.dataset.dur) refreshDuration();
    if (posMs - lastSaveMs > 5000) {
      lastSaveMs = posMs;
      saveLastPlayed({ positionMs: posMs });
    }
  });
}

/* ============================================================
   EC-05 Fallback
   ============================================================ */
function showFallback(scUrl, title) {
  if (!elBar) return;
  setVisible(true);
  elBar.innerHTML = `
    <div class="player-meta">
      <span class="player-show-label">Radio Totalnormal</span>
    </div>
    <span class="player-title">${escHtml(title)}</span>
    <div class="player-controls">
      <span class="player-fallback">
        <a class="sc-fallback" href="${escHtml(scUrl)}" target="_blank" rel="noopener">
          🎵 Lyssna på SoundCloud ↗
        </a>
      </span>
    </div>`;
}

/* ============================================================
   Public: setQueue (US-11)
   ============================================================ */
export function setQueue(episodes, index, advanceCb) {
  queue       = episodes;
  queueIndex  = index;
  onAdvanceCb = advanceCb ?? null;
  updateQueueUI();
}

/* ============================================================
   Skip-next (US-11, EC-07)
   ============================================================ */
function skipNext(autoAdvance = false) {
  if (queue.length === 0 || queueIndex >= queue.length - 1) return; // EC-07
  queueIndex++;
  const ep = queue[queueIndex];
  updateQueueUI();
  if (elTitle)     elTitle.textContent = ep.title;
  if (elShowLabel) elShowLabel.textContent = 'Radio Totalnormal';
  currentPostId = ep.id ?? null;
  currentThumb  = ep.thumb || '';
  lastSaveMs    = -Infinity;
  pendingAutoPlay = true; // skip-next always resumes playback
  if (elArtwork) { elArtwork.src = currentThumb; elArtwork.hidden = !currentThumb; }
  resetProgress();
  if (onAdvanceCb) onAdvanceCb(ep);
  _doLoad(ep.scUrl, ep.title);
}

/* ============================================================
   Public: loadTrack
   ============================================================ */
export function loadTrack(scUrl, title, imgSrc = '', postId = null, resumeMs = 0, autoPlay = true) {
  if (!scUrl) return;
  currentPostId   = postId;
  currentThumb    = imgSrc || '';
  pendingResumeMs = resumeMs;
  pendingAutoPlay = autoPlay;
  lastSaveMs      = -Infinity;
  setIdle(false);
  if (elArtwork) { elArtwork.src = currentThumb; elArtwork.hidden = !currentThumb; }

  if (elTitle)     elTitle.textContent = title;
  if (elShowLabel) elShowLabel.textContent = 'Radio Totalnormal';
  elBar?.classList.add('is-loading');
  setVisible(true);
  setPlayState(false);
  resetProgress();

  if (!window.SC) {
    setTimeout(() => {
      if (window.SC) _doLoad(scUrl, title, autoPlay);
      else showFallback(scUrl, title);
    }, 1500);
    return;
  }

  _doLoad(scUrl, title, autoPlay);
}

function _doLoad(scUrl, title, autoPlay = true) {
  const embedUrl = buildEmbedUrl(scUrl, autoPlay);
  if (scIframe) scIframe.dataset.scUrl = scUrl;
  wave?.load(null); // don't show the previous track's waveform while loading

  if (widget && isReady) {
    elBar?.classList.add('is-loading');
    // widget.load() takes the *track* URL, not a player embed URL —
    // passing embedUrl nested it (?url=https://w.soundcloud.com/player/?url=…) → 404.
    widget.load(scUrl, {
      ...WIDGET_OPTS,
      auto_play: autoPlay,
      callback: () => {
        elBar?.classList.remove('is-loading');
        refreshDuration();
        loadWaveform();
        if (pendingResumeMs > 0) {
          const ms = pendingResumeMs;
          pendingResumeMs = 0;
          widget.seekTo(ms);
          if (!pendingAutoPlay) seekPausePending = true;
          widget.getDuration((durMs) => {
            if (durMs > 0 && elProgress && elTimeCurrent && elTimeTotal) {
              setProgress(ms / durMs);
              elTimeCurrent.textContent = formatTime(ms / 1000);
              const durS = Math.floor(durMs / 1000);
              elTimeTotal.textContent = formatTime(durS);
              elTimeTotal.dataset.dur = String(durS);
            }
          });
        }
      },
    });
  } else {
    scIframe.src = embedUrl;
    setTimeout(bindWidget, 100);
  }
}

/* ============================================================
   initPlayer — wire UI controls once from app.js
   ============================================================ */
export function initPlayer() {
  elBar         = document.querySelector('.player-bar');
  elShowLabel   = document.querySelector('.player-show-label');
  elQueuePos    = document.querySelector('.player-queue-pos');
  elTitle       = document.querySelector('.player-title');
  elPlayPause   = document.querySelector('.player-play-pause');
  elSkipNext    = document.querySelector('.player-skip-next');
  elSkipBack    = document.querySelector('.player-skip-back');
  elProgress    = document.querySelector('.player-progress');
  elTimeCurrent = document.querySelector('.player-time-current');
  elTimeTotal   = document.querySelector('.player-time-total');
  elVolume      = document.querySelector('.player-volume');
  scIframe      = document.getElementById('sc-widget');
  elArtwork     = document.querySelector('.player-artwork');
  elMute        = document.querySelector('.player-mute');
  elTip         = document.querySelector('.player-wave-tip');
  const canvas  = document.querySelector('.player-wave');

  if (!elBar) return;
  if (canvas?.getContext) wave = createWaveform(canvas);
  if (elVolume)   elVolume.value   = '80';
  if (elSkipNext) elSkipNext.disabled = true;
  if (elQueuePos) elQueuePos.hidden   = true;
  if (elArtwork)  elArtwork.hidden    = true;

  elPlayPause?.addEventListener('click', () => {
    if (!widget || !isReady) return;
    isPlaying ? widget.pause() : widget.play();
  });

  elSkipNext?.addEventListener('click', () => skipNext());

  elSkipBack?.addEventListener('click', () => {
    if (!widget || !isReady) return;
    const dur = parseFloat(elTimeTotal?.dataset.dur ?? '0');
    if (dur <= 0) return;
    const pct = parseFloat(elProgress?.value ?? '0') / 100;
    widget.seekTo(Math.max(0, pct * dur * 1000 - 30_000));
  });

  elProgress?.addEventListener('input', () => {
    if (!widget || !isReady) return;
    const dur = parseFloat(elTimeTotal?.dataset.dur ?? '0');
    if (dur <= 0) return;
    const fraction = parseFloat(elProgress.value) / 100;
    wave?.setProgress(fraction);
    widget.seekTo(fraction * dur * 1000);
  });

  // Hover preview on the waveform: lighter bars + time tip (D-21)
  elProgress?.addEventListener('pointermove', (e) => {
    if (elProgress.disabled) return;
    const r = elProgress.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    wave?.setHover(f);
    const dur = parseFloat(elTimeTotal?.dataset.dur ?? '0');
    if (elTip && dur > 0 && e.pointerType === 'mouse') {
      elTip.textContent = formatTime(f * dur);
      elTip.style.left = `${f * 100}%`;
      elTip.hidden = false;
    }
  });
  elProgress?.addEventListener('pointerleave', () => {
    wave?.setHover(null);
    if (elTip) elTip.hidden = true;
  });

  const applyVolume = () => {
    updateMuteUI();
    if (widget && isReady) widget.setVolume(parseFloat(elVolume.value));
  };
  elVolume?.addEventListener('input', applyVolume);
  elMute?.addEventListener('click', () => {
    if (!elVolume) return;
    const v = parseFloat(elVolume.value);
    if (v > 0) { volumeBeforeMute = v; elVolume.value = '0'; }
    else elVolume.value = String(volumeBeforeMute || 80);
    applyVolume();
  });
  updateMuteUI();

  // D-10: bar is always visible; start idle so the ☰ playlist is reachable
  setIdle(true);
  setVisible(true);

  // Bar height changes (artwork, wrapping on mobile, playlist panel) —
  // keep the page's bottom padding in step so nothing hides behind it
  const wrapper = document.getElementById('player-bar');
  if (wrapper && 'ResizeObserver' in window) new ResizeObserver(syncAppPadding).observe(wrapper);
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   Private: throttled progress save to localStorage
   ============================================================ */
function saveLastPlayed({ positionMs }) {
  if (!currentPostId) return;
  try {
    const title = elTitle?.textContent || '';
    const scUrl = scIframe?.dataset.scUrl || '';
    localStorage.setItem('rtn_last_played', JSON.stringify({
      id: currentPostId, scUrl, title, thumb: currentThumb, positionMs,
    }));
  } catch { /* private browsing */ }
}

/* ============================================================
   Public: continue-listening helpers
   ============================================================ */
export function getLastPlayed() {
  try {
    const raw = localStorage.getItem('rtn_last_played');
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p.id || !p.scUrl) return null;
    return p; // { id, scUrl, title, thumb, positionMs }
  } catch { return null; }
}

export function clearLastPlayed() {
  try { localStorage.removeItem('rtn_last_played'); } catch { /* ignore */ }
}

/** True once any track has been loaded (i.e. the player is not idle) */
export function hasTrack() {
  return !!elBar && !elBar.classList.contains('is-idle');
}
