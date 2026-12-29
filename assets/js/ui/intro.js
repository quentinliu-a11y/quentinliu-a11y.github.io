// The opening (§8.1): HELLO in the middle of a white page, then it travels to where the name
// is and dissolves on the way while the home page fades in.

import { INTRO, INTRO_REDUCED, capHeight, helloFlight } from '../lib/intro.js';
import { BRAND, renderBrandSlot } from './brand.js';
import { $, $$, h, reducedMotion, wait } from './dom.js';

/** Resolves once what HELLO and the name are drawn with is ready, or after INTRO.fontWait. */
function assetsReady(hello) {
  const pending = [];
  if (BRAND.hello.kind === 'text') pending.push(document.fonts.load('300 100px "Site Hello"', BRAND.hello.text));
  if (BRAND.name.kind === 'text') pending.push(document.fonts.load('500 30px "Site Name"', BRAND.name.text));
  for (const img of [...$$('img', hello), ...$$('.name-slot img')]) pending.push(img.decode());
  return Promise.race([Promise.allSettled(pending), wait(INTRO.fontWait)]);
}

const span = ({ start, end }) => ({ delay: start, duration: end - start });

/**
 * Play the opening on the home page. Expects <html class="intro-pending"> (set by the inline
 * script in index.html), which keeps the home page transparent until the animations take over.
 * Resolves when it has finished or was skipped.
 */
export async function playIntro() {
  const root = document.documentElement;
  const slot = h('span', { class: 'hello-slot' });
  renderBrandSlot(slot, BRAND.hello);
  const hello = h('div', { class: 'hello', 'aria-hidden': 'true' }, slot);
  document.body.append(hello);

  await assetsReady(hello);

  const name = $('.name');
  const lang = $('.lang');
  const more = $('.pages'); // the entries to the résumé and the guestbook come and go with the languages
  const rising = $$('.home .rise');
  const animations = [];
  const play = (el, keyframes, timing) => animations.push(el.animate(keyframes, { fill: 'both', ...timing }));

  if (reducedMotion()) {
    const { hold, cross, total } = INTRO_REDUCED;
    play(hello, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: hold.end / total }, { opacity: 0, offset: 1 }], { duration: total });
    for (const el of [name, lang, more, ...rising]) play(el, [{ opacity: 0 }, { opacity: 1 }], span(cross));
  } else {
    const { ease } = INTRO;
    const nameSlot = $('.name-slot');
    const flight = helloFlight({
      hello: slot.getBoundingClientRect(),
      name: nameSlot.getBoundingClientRect(),
      helloCap: capHeight(BRAND.hello, { fontSize: parseFloat(getComputedStyle(slot).fontSize), boxHeight: slot.offsetHeight }),
      nameCap: capHeight(BRAND.name, { fontSize: parseFloat(getComputedStyle(nameSlot).fontSize), boxHeight: nameSlot.offsetHeight }),
    });
    const { fadeIn, fadeOut, move } = INTRO.hello;
    play(hello, [
      { opacity: 0, offset: 0, easing: ease.out },
      { opacity: 1, offset: fadeIn.end / fadeOut.end },
      { opacity: 1, offset: fadeOut.start / fadeOut.end, easing: ease.helloOut },
      { opacity: 0, offset: 1 },
    ], { duration: fadeOut.end });
    play(hello, [
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${flight.dx}px, ${flight.dy}px) scale(${flight.scale})` },
    ], { ...span(move), easing: ease.inOut });
    for (const el of [lang, more]) play(el, [{ opacity: 0 }, { opacity: 1 }], { ...span(INTRO.lang), easing: ease.out });
    play(name, [{ opacity: 0 }, { opacity: 1 }], { ...span(INTRO.name), easing: ease.out });
    rising.forEach((el, i) => play(el,
      [{ opacity: 0, transform: `translateY(${INTRO.riseBy}px)` }, { opacity: 1, transform: 'none' }],
      { ...span(INTRO.rise[Math.min(i, INTRO.rise.length - 1)]), easing: ease.out }));
  }
  // The animations now hold everything in its starting state; the class has done its job.
  root.classList.remove('intro-pending');

  /* Any click, touch, key or wheel jumps to the end, and does nothing else. */
  let swallowClick = null;
  const skip = event => {
    for (const animation of animations) animation.finish();
    if (event.type === 'keydown') {
      // Leave browser shortcuts alone (reload, dev tools, …); swallow ordinary keys.
      if (event.ctrlKey || event.metaKey || event.altKey || /^F\d+$/.test(event.key)) return;
    }
    if (event.type === 'pointerdown') {
      // The click that completes this press must not follow a link.
      swallowClick = click => { click.preventDefault(); click.stopPropagation(); };
      addEventListener('click', swallowClick, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', swallowClick, true), 700);
    }
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
  };
  const triggers = ['pointerdown', 'keydown', 'wheel'];
  for (const type of triggers) addEventListener(type, skip, { capture: true, passive: false });

  await Promise.all(animations.map(a => a.finished.catch(() => {})));

  for (const type of triggers) removeEventListener(type, skip, true);
  hello.remove();
  // Hand the page back to plain CSS.
  for (const animation of animations) animation.cancel();
}
