// How far down each entry of the browser's history was scrolled, so that "back" from a project
// returns to the line of the résumé the visitor left (resume-guestbook-spec.md §3.4).
//
// The browser cannot do this by itself here: the views are parts of one document that take
// turns being shown, and at the moment the browser would restore the position, the view it
// belongs to is not on the page yet. So the site keeps the positions and puts them back once
// the view is.
//
// An entry is told from the others by a name kept in its history state (`place`); the positions
// are kept in memory. When the document is put away, the position of the entry being left goes
// into the session's storage, so that a reload comes back to the same line. (Not into the
// history state: Chrome drops a state written while the document is being unloaded.)

const KEY = 'place';

function stored(name) {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return kept && kept.name === name && Number.isFinite(kept.y) && kept.y > 0 ? kept.y : 0;
  } catch { return 0; }
}

/**
 * @param {() => boolean} steady   false while one view is on its way out and the next not yet in:
 *                                 what the page scrolls to then belongs to neither entry
 */
export function createPlaces(steady = () => true) {
  try { history.scrollRestoration = 'manual'; } catch { /* an old browser: it restores as it can */ }
  const seen = new Map();
  let serial = 0;

  /** The name of the entry now shown; a new entry gets one. Never changes the address. */
  function mark() {
    let name = history.state?.place;
    if (typeof name !== 'string') {
      name = `${Date.now().toString(36)}.${serial++}`;
      try { history.replaceState({ ...history.state, place: name }, ''); } catch { /* keep it in memory only */ }
    }
    return name;
  }

  let current = mark();
  const start = stored(current);
  seen.set(current, start);

  addEventListener('scroll', () => { if (steady()) seen.set(current, scrollY); }, { passive: true });
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ name: current, y: seen.get(current) ?? 0 })); } catch { /* not kept */ }
  });

  return {
    /** Where the document was scrolled to when it was put away (a reload); 0 on a first visit. */
    start,
    /** The address has changed: where the entry now shown was left; 0 for one that is new. */
    arrive() {
      current = mark();
      return seen.get(current) ?? 0;
    },
  };
}
