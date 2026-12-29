// What the guestbook page shows for a state of the guestbook (lib/guestbook.js), worked out
// without the page: which picture is on the paper, what stands beside it, how many entries
// are shown at a time, and what is read out. The page (ui/guestbook.js) only builds elements
// from this.

/** Entries shown at first, and added by each press of "show more". */
export const BATCH = 20;

/** How many entries are on the paper at first: a batch, or all of them if there are fewer. */
export function firstCount(total, size = BATCH) {
  return Math.max(0, Math.min(size, total));
}

/** How many more the "show more" button would bring: a batch, or what is left. 0: no button. */
export function moreCount(total, shown, size = BATCH) {
  return Math.max(0, Math.min(size, total - shown));
}

/**
 * The picture for a state.
 *
 *   paper     'message'   one large line, perhaps a sentence under it (closed, empty, limited, error)
 *             'waiting'   the placeholders: a request is under way and there is nothing to show yet
 *             'list'      the entries
 *   title     with 'message': key of the large line
 *   text      with 'message': key of the sentence under it, or null
 *   time      with 'message': the moment that sentence names ({time}), ms since 1970, or null
 *   retry     with 'message': the paper carries a "try again" button
 *   actions   the write button and the refresh button are there (not while the guestbook is closed)
 *   fetchedAt when what is shown was read, for the note beside the paper; null: no note
 *   notice    null, or what the line above old entries says: { fetchedAt, resetAt }.
 *             resetAt is set when GitHub said when it will answer again.
 *   partial   only the newest entries were read: say so under the last one
 */
export function layoutOf(state) {
  const base = { paper: 'message', title: null, text: null, time: null, retry: false, actions: true, fetchedAt: null, notice: null, partial: false };
  switch (state?.status) {
    case 'loading':
      return { ...base, paper: 'waiting' };
    case 'ready':
    case 'empty': {
      const shown = state.status === 'ready'
        ? { paper: 'list', partial: state.partial === true }
        : { title: 'guestbook.empty.title', text: 'guestbook.empty.text' };
      const notice = state.stale
        ? { fetchedAt: state.fetchedAt, resetAt: state.problem === 'limited' && Number.isFinite(state.resetAt) ? state.resetAt : null }
        : null;
      return { ...base, ...shown, fetchedAt: Number.isFinite(state.fetchedAt) ? state.fetchedAt : null, notice };
    }
    case 'limited': {
      // The sentence names the time GitHub gave. Without one there is only the large line.
      const time = Number.isFinite(state.resetAt) ? state.resetAt : null;
      return { ...base, title: 'guestbook.limited.title', text: time === null ? null : 'guestbook.limited.text', time };
    }
    case 'error':
      return { ...base, title: 'guestbook.error.title', text: 'guestbook.error.text', retry: true };
    default: // 'closed', and anything this module does not know
      return { ...base, title: 'guestbook.closed.title', actions: false };
  }
}

/**
 * Sentences said one after the other, as one text for a screen reader. A line that ends
 * without a full stop (the large lines on the paper do) is given one, so that the voice
 * pauses before the next.
 */
export function inOneBreath(sentences, lang) {
  const zh = lang === 'zh';
  return sentences
    .map((sentence, i) => (i < sentences.length - 1 && !/[.!?…。！？]$/.test(sentence) ? sentence + (zh ? '。' : '.') : sentence))
    .join(zh ? '' : ' ');
}

/**
 * What is read out once a request has come back (or, for a closed guestbook, on arriving):
 * a list of { key, time? , n? } to be said one after the other. Nothing while waiting.
 *   - old entries after a failed refresh: the line above them
 *   - entries: how many were read
 *   - otherwise the one or two sentences on the paper
 */
export function announcementOf(state) {
  const layout = layoutOf(state);
  if (layout.paper === 'waiting') return [];
  if (layout.notice) {
    const said = [{ key: 'guestbook.stale', time: layout.notice.fetchedAt }];
    if (layout.notice.resetAt !== null) said.push({ key: 'guestbook.staleLimited', time: layout.notice.resetAt });
    return said;
  }
  if (layout.paper === 'list') return [{ key: 'a11y.guestbookLoaded', n: state.entries.length }];
  const said = [{ key: layout.title }];
  if (layout.text) said.push(layout.time === null ? { key: layout.text } : { key: layout.text, time: layout.time });
  return said;
}
