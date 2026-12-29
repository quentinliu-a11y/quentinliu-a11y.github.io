// A demo video, played in a layer of its own (§7.11): it grows out of the cover that was
// pressed and goes back into it. The browser's own controls do the playing.
//
// Until a cover is pressed there is no <video> in the document and nothing has been asked of
// any video file. Closing the layer stops the video and lets go of the file. There is never
// more than one video.

import { plain } from '../lib/i18n.js';
import { flipFrom } from '../lib/zoom.js';
import { videoAddresses } from './leaves.js';
import { $, h, lockScroll, reducedMotion, token, EASE } from './dom.js';

/**
 * @param {object} o
 * @param {(key: string, vars?: object) => string} o.t
 * @param {() => string} o.lang
 */
export function createPlayer({ t, lang }) {
  const root = $('.player');
  const frame = $('.pl-frame', root);
  const caption = $('.pl-cap', root);
  const closeButton = $('.lb-close', root);
  const describedBy = $('.pl-desc', root);

  let open = false;
  let run = 0;
  let video = null;
  let cover = null;   // the cover on the page that the frame grew out of
  let opener = null;  // the button that was pressed; the focus goes back to it
  let unlock = null;
  let hushed = [];    // the rest of the page, made inert while the layer is open

  // The focus goes round inside the layer (§7.11). The player's own controls cannot be seen
  // from here, so two stops that pass the focus on stand at the ends: after the last control
  // comes the close button, before the close button comes the video.
  const pass = to => {
    const stop = h('span', { class: 'vh', tabindex: '0', 'aria-hidden': 'true' });
    stop.addEventListener('focus', () => to()?.focus({ preventScroll: true }));
    return stop;
  };
  const stops = [pass(() => video), pass(() => closeButton)];

  /** The transform that puts the frame exactly over the cover on the page; null when that is out of sight. */
  function onCover() {
    const from = cover?.getBoundingClientRect();
    if (!from || from.width === 0 || from.bottom < 0 || from.top > innerHeight) return null;
    const f = flipFrom(from, frame.getBoundingClientRect());
    return `translate(${f.dx}px, ${f.dy}px) scale(${f.scale})`;
  }

  /** A picture of the cover over the frame, for while the frame is on its way. */
  const still = poster => h('img', { class: 'pl-still', src: poster, alt: '' });

  /** Stop the video and give up the file: a video that is only paused may go on downloading. */
  function release() {
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    video = null;
  }

  function settleClosed() {
    for (const el of [root, frame, closeButton, caption]) el.getAnimations().forEach(animation => animation.cancel());
    root.hidden = true;
    frame.replaceChildren();
    for (const stop of stops) stop.remove();
    for (const el of hushed) el.inert = false;
    hushed = [];
    unlock?.();
    unlock = null;
  }

  /**
   * Must be called from the handler of the click itself: only then does the browser take
   * play() as something the visitor asked for.
   * @param {object} clip          an entry of content/videos.js
   * @param {HTMLElement} button   the cover button that was pressed
   */
  function show(clip, button) {
    if (open) hide({ animate: false, restoreFocus: false });
    else if (!root.hidden) settleClosed(); // still on its way out: put it away first
    open = true;
    const mine = ++run;
    opener = button;
    cover = $('.clip-cover', button) ?? button;
    const address = videoAddresses(clip);
    const words = clip.caption[lang()];

    root.setAttribute('aria-label', plain(words));
    caption.replaceChildren(h('span', {}, words), h('span', { class: 'pl-silent' }, ` · ${t('video.silent')}`));
    // No `muted`: without it the browser shows the speaker greyed out, which is the truth
    // (the files have no sound track); with it, a speaker that looks as if it could be turned on.
    video = h('video', {
      controls: true, playsinline: true, preload: 'none', poster: address.poster,
      controlslist: 'nodownload noplaybackrate noremoteplayback', disablepictureinpicture: true,
      'aria-label': t('a11y.video', { caption: plain(words) }),
    });
    // What can be seen, for those who cannot see it, where the content gives it (§10).
    describedBy.textContent = clip.desc?.[lang()] ?? '';
    if (describedBy.textContent) video.setAttribute('aria-describedby', describedBy.id);
    const picture = still(address.poster);
    frame.replaceChildren(video, picture);

    root.prepend(stops[0]);
    root.append(stops[1]);
    root.hidden = false;
    unlock = lockScroll();
    hushed = [...document.body.children].filter(el => el !== root && !el.inert);
    for (const el of hushed) el.inert = true;

    video.src = address.video;
    // Refused (a browser setting, a slow start): the cover stays, the visitor presses play.
    video.play()?.catch(() => {});

    const fade = { duration: token('--t-2'), easing: 'linear' };
    const from = reducedMotion() ? null : onCover();
    if (from) {
      // Grows out of the cover; the page behind it fades to white. On the way it shows the cover.
      frame.animate([{ transform: from }, { transform: 'none' }], { duration: 380, easing: EASE.out });
      root.animate([{ backgroundColor: 'rgba(255, 255, 255, 0)' }, { backgroundColor: '#fff' }], fade);
      for (const el of [closeButton, caption]) el.animate([{ opacity: 0 }, { opacity: 1 }], fade);
      setTimeout(() => { if (mine === run) picture.remove(); }, 380);
    } else {
      root.animate([{ opacity: 0 }, { opacity: 1 }], fade);
      picture.remove();
    }
    // The keys now go to the player: space plays and pauses.
    video.focus({ preventScroll: true });
  }

  async function hide({ animate = true, restoreFocus = true } = {}) {
    if (!open) return;
    open = false;
    const mine = ++run;
    const poster = video?.poster;
    release();
    if (animate) {
      if (poster) frame.replaceChildren(still(poster)); // goes back as the cover it came from
      const fade = { duration: token('--t-2'), easing: 'linear', fill: 'forwards' };
      const back = reducedMotion() ? null : onCover();
      if (back) {
        root.animate([{ backgroundColor: '#fff' }, { backgroundColor: 'rgba(255, 255, 255, 0)' }], { ...fade, delay: 60 });
        for (const el of [closeButton, caption]) el.animate([{ opacity: 1 }, { opacity: 0 }], fade);
        await frame.animate([{ transform: 'none' }, { transform: back }], { duration: 260, easing: EASE.in, fill: 'forwards' }).finished.catch(() => {});
      } else {
        await root.animate([{ opacity: 1 }, { opacity: 0 }], fade).finished.catch(() => {});
      }
      if (mine !== run) return; // opened again in the meantime
    }
    settleClosed();
    if (restoreFocus) opener?.focus({ preventScroll: true });
  }

  closeButton.addEventListener('click', () => hide());
  // The white around the video closes the layer; the video and its caption do not.
  root.addEventListener('click', event => {
    if (open && !frame.contains(event.target) && !caption.contains(event.target) && !closeButton.contains(event.target)) hide();
  });
  // In a background tab nobody is watching. The layer stays open.
  document.addEventListener('visibilitychange', () => { if (document.hidden) video?.pause(); });

  return {
    get isOpen() { return open; },
    open: show,
    close: hide,
  };
}
