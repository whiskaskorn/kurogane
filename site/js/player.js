// Плеер: своё управление поверх обычного <video>
import { $, icon, plate, choose, toast } from './ui.js';
import { t } from './i18n.js';
import { settings } from './store.js';

const SRC = 'media/demo.mp4'; // один демо-ролик вместо всех серий
const OPENING = [2, 11]; // где в ролике «заставка», секунды
const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
export const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Если сервер не отдаёт файл частями, перемотка не работает: тогда берём ролик целиком
let whole;
const fetchWhole = () =>
  (whole ??= fetch(SRC)
    .then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    })
    .then((b) => URL.createObjectURL(b))
    .catch((e) => {
      whole = null;
      throw e;
    }));

// on: { time(доля, остановились ли), end(), next(), prev(), dub() }
export function createPlayer(root, on) {
  const stop = new AbortController(),
    sig = { signal: stop.signal };
  let ep = null,
    hideT,
    endT,
    tapT,
    lastTap = 0,
    kind = '',
    wantPos = 0,
    live = true;
  root.innerHTML = `<video playsinline preload="metadata" src="${SRC}"></video>
  <div class="still"></div>
  <button class="start" data-p="toggle" aria-label="${t('play')}">${icon('play')}</button>
  <div class="mid"><button data-p="back" aria-label="${t('back10')}">${icon('back')}</button><button data-p="toggle" class="tg" aria-label="${t('pause')}">${icon('pause')}</button><button data-p="fwd" aria-label="${t('fwd10')}">${icon('fwd')}</button></div>
  <button class="skip" data-p="skip" hidden>${t('skipOp')}</button>
  <div class="ctl"><input type="range" class="seek" min="0" max="1000" value="0" aria-label="${t('seek')}"><output class="tip" hidden></output>
    <div><button data-p="toggle" class="tg" aria-label="${t('play')}">${icon('play')}</button><button data-p="next" aria-label="${t('next')}">${icon('next')}</button><span class="clock">0:00</span><span class="gap"></span>
    <span class="vol"><button data-p="mute" aria-label="${t('mute')}">${icon('sound')}</button><input type="range" min="0" max="100" value="100" aria-label="${t('volume')}"></span>
    <button data-p="dub" class="pdub">${icon('voice')}<span></span></button><button data-p="speed" class="speed" aria-label="${t('speed')}">1×</button><button data-p="pip" aria-label="${t('pip')}" hidden>${icon('pip')}</button><button data-p="full" aria-label="${t('full')}">${icon('full')}</button></div></div>
  <div class="over" hidden></div>`;
  const q = (s) => root.querySelector(s),
    v = q('video'),
    seek = q('.seek'),
    over = q('.over'),
    vol = q('.vol input'),
    skip = q('.skip'),
    tip = q('.tip');
  if (document.pictureInPictureEnabled) q('[data-p=pip]').hidden = false;

  const wake = () => {
    root.classList.add('ui');
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      if (!v.paused && !root.matches(':focus-within:has(:focus-visible)')) root.classList.remove('ui');
    }, 2600);
  };
  const paint = () => {
    const d = v.duration || 0,
      f = d ? v.currentTime / d : 0;
    if (document.activeElement !== seek || !seek.matches(':active')) seek.value = f * 1000;
    seek.style.setProperty('--v', f * 100 + '%');
    seek.style.setProperty(
      '--b',
      (d && v.buffered.length ? (v.buffered.end(v.buffered.length - 1) / d) * 100 : 0) + '%',
    );
    seek.setAttribute('aria-valuetext', clock(v.currentTime));
    q('.clock').textContent = `${clock(v.currentTime)} / ${clock(d)}`;
    const op = v.currentTime >= OPENING[0] && v.currentTime < OPENING[1] && root.classList.contains('started');
    if (op && settings.get().autoSkip && !v.paused) v.currentTime = OPENING[1];
    else skip.hidden = !op;
  };
  const state = () => {
    const p = v.paused;
    root.classList.toggle('playing', !p);
    root.querySelectorAll('.tg').forEach((b) => {
      b.innerHTML = icon(p ? 'play' : 'pause');
      b.setAttribute('aria-label', t(p ? 'play' : 'pause'));
    });
  };
  const fail = () => {
    over.hidden = false;
    over.innerHTML = `<b>${t('errVideo')}</b><button data-p="retry">${t('retry')}</button>`;
  };
  const clear = () => {
    clearInterval(endT);
    over.hidden = true;
    over.innerHTML = '';
  };
  const play = () => {
    clear();
    root.classList.add('started');
    return v.play().catch((e) => {
      if (e.name === 'NotSupportedError') fail();
      else if (e.name === 'NotAllowedError') {
        root.classList.remove('started');
      }
    });
  };
  const swap = () => {
    if (v.src.startsWith('blob:')) return false;
    fetchWhole().then(
      (u) => {
        if (!live) return;
        const go = root.classList.contains('started');
        v.src = u;
        if (go) play();
      },
      () => live && fail(),
    );
    return true;
  };
  const jump = (s) => {
    v.currentTime = Math.min(Math.max(0, v.currentTime + s), (v.duration || 0) - 0.1);
    paint();
    wake();
  };
  const toggle = () => {
    v.paused ? play() : v.pause();
    wake();
  };
  const full = () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (root.requestFullscreen)
      root
        .requestFullscreen()
        .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
        .catch(() => {});
    else v.webkitEnterFullscreen?.(); // iPhone умеет только системный полный экран
  };
  const act = {
    toggle,
    full,
    back: () => jump(-10),
    fwd: () => jump(10),
    next: () => on.next(),
    dub: () => on.dub(),
    skip: () => {
      v.currentTime = OPENING[1];
      play();
    },
    mute: () => {
      v.muted = !v.muted;
    },
    pip: () =>
      (document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture()).catch(
        () => {},
      ),
    speed: () =>
      choose(
        t('speed'),
        '',
        SPEEDS.map((s) => ({ v: s, b: s + '×', on: s === v.playbackRate })),
        (s) => {
          v.playbackRate = s;
          q('.speed').textContent = s + '×';
        },
      ),
    retry: () => {
      clear();
      v.load();
      play();
    },
    stay: () => {
      clear();
      wake();
    },
    again: () => {
      v.currentTime = 0;
      play();
    },
  };
  root.addEventListener('pointerdown', (e) => (kind = e.pointerType), { ...sig, capture: true });
  root.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-p]');
      if (b) {
        e.stopPropagation();
        return act[b.dataset.p]();
      }
      if (e.target.closest('.ctl,.over')) return;
      if (kind !== 'touch') return toggle();
      // пальцем: касание показывает управление, двойное по краю мотает
      const now = Date.now(),
        r = root.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width;
      if (now - lastTap < 320 && (x < 0.36 || x > 0.64)) {
        clearTimeout(tapT);
        jump(x < 0.5 ? -10 : 10);
      } else {
        const shown = root.classList.contains('ui');
        tapT = setTimeout(() => {
          if (!root.classList.contains('started')) play();
          else if (shown && !v.paused) root.classList.remove('ui');
          else wake();
        }, 230);
      }
      lastTap = now;
    },
    sig,
  );
  root.addEventListener(
    'dblclick',
    (e) => {
      if (kind !== 'touch' && !e.target.closest('.ctl,button')) full();
    },
    sig,
  );
  root.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') wake();
    },
    sig,
  );
  seek.addEventListener(
    'input',
    () => {
      if (v.duration) {
        v.currentTime = (seek.value / 1000) * v.duration;
        paint();
        wake();
      }
    },
    sig,
  );
  seek.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !v.duration) return;
      const r = seek.getBoundingClientRect(),
        f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      tip.hidden = false;
      tip.textContent = clock(f * v.duration);
      tip.style.left = f * 100 + '%';
    },
    sig,
  );
  seek.addEventListener('pointerleave', () => (tip.hidden = true), sig);
  vol.addEventListener(
    'input',
    () => {
      v.volume = vol.value / 100;
      v.muted = false;
    },
    sig,
  );
  v.addEventListener(
    'volumechange',
    () => {
      q('[data-p=mute]').innerHTML = icon(v.muted || !v.volume ? 'mute' : 'sound');
      vol.value = v.muted ? 0 : v.volume * 100;
      vol.style.setProperty('--v', vol.value + '%');
    },
    sig,
  );
  let saved = 0;
  const tell = (stopped) => v.duration && on.time(Math.min(1, v.currentTime / v.duration), stopped);
  v.addEventListener(
    'timeupdate',
    () => {
      paint();
      if (Math.abs(v.currentTime - saved) > 2) {
        saved = v.currentTime;
        tell(false);
      }
    },
    sig,
  );
  for (const e of ['progress', 'seeked']) v.addEventListener(e, paint, sig);
  for (const e of ['play', 'pause'])
    v.addEventListener(
      e,
      () => {
        state();
        wake();
        if (e === 'pause' && !v.ended) tell(true);
      },
      sig,
    );
  v.addEventListener(
    'loadedmetadata',
    () => {
      if (v.seekable.length && v.seekable.end(0) < v.duration - 1 && swap()) return;
      v.currentTime = wantPos * v.duration;
      paint();
    },
    sig,
  );
  v.addEventListener(
    'error',
    () => {
      if (live && !swap()) fail();
    },
    sig,
  );
  v.addEventListener(
    'ended',
    () => {
      const n = on.end();
      root.classList.add('ui');
      over.hidden = false;
      if (!n) {
        over.innerHTML = `<button data-p="again">${t('again')}</button>`;
        return;
      }
      if (!settings.get().autoNext) {
        over.innerHTML = `<b>${n}</b><button data-p="next">${t('next')}</button>`;
        return;
      }
      let s = 7;
      const show = () =>
        (over.innerHTML = `<b>${t('nextIn')} <span>${s}</span></b><p>${n}</p><div><button data-p="next">${t('playNow')}</button><button data-p="stay">${t('cancel')}</button></div>`);
      show();
      clearInterval(endT);
      endT = setInterval(() => {
        if (--s) over.querySelector('span').textContent = s;
        else {
          clearInterval(endT);
          on.next();
        }
      }, 1000);
    },
    sig,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]') ||
        e.target.matches('input:not([type=range]),textarea,select')
      )
        return;
      const k = e.code,
        onBtn = e.target.matches('button,a');
      if ((k === 'Space' && !onBtn) || k === 'KeyK') toggle();
      else if (k === 'ArrowLeft' && e.target.type !== 'range') jump(-5);
      else if (k === 'ArrowRight' && e.target.type !== 'range') jump(5);
      else if (k === 'KeyF') full();
      else if (k === 'KeyM') act.mute();
      else if (k === 'KeyN') on.next();
      else return;
      e.preventDefault();
    },
    sig,
  );
  if ('mediaSession' in navigator)
    for (const [k, f] of [
      ['play', play],
      ['pause', () => v.pause()],
      ['nexttrack', () => on.next()],
      ['previoustrack', () => on.prev()],
    ])
      try {
        navigator.mediaSession.setActionHandler(k, f);
      } catch {}

  return {
    // pos: доля серии, с которой начать; keep: сменили озвучку, время не трогаем
    load({ id, title, note, dub, pos = 0, auto, keep }) {
      q('.pdub span').textContent = dub;
      if ('mediaSession' in navigator && window.MediaMetadata)
        navigator.mediaSession.metadata = new MediaMetadata({
          title: note,
          artist: title,
          artwork: [{ src: new URL(`img/a/${id}.webp`, location.href).href }],
        });
      if (keep) return;
      clear();
      v.pause();
      wantPos = pos;
      saved = 0;
      root.classList.remove('started');
      q('.still').innerHTML = plate(id, { size: '-b', share: Math.max(pos, 0.0), eager: true });
      if (v.readyState) {
        v.currentTime = pos * v.duration;
        paint();
      }
      state();
      if (auto) play();
    },
    at: (s) => {
      v.currentTime = Math.min(s, (v.duration || s + 1) - 0.1);
      play();
      root.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    length: () => v.duration || 0,
    destroy() {
      live = false;
      if (v.currentTime > 1 && !v.ended) tell(true);
      clear();
      clearTimeout(hideT);
      clearTimeout(tapT);
      stop.abort();
      v.pause();
      v.removeAttribute('src');
      v.load();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
  };
}
