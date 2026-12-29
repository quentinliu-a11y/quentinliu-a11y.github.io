// Language handling without the browser: which language to show, and looking strings up.

export const LANGS = ['zh', 'en', 'de'];
export const HTML_LANG = { zh: 'zh-CN', en: 'en', de: 'de' };
export const DEFAULT_LANG = 'en';

/** Map a browser language tag ("zh-Hant-TW", "de-AT") onto a site language, or null. */
export function matchLang(tag) {
  if (typeof tag !== 'string') return null;
  const primary = tag.trim().toLowerCase().split('-')[0];
  return LANGS.includes(primary) ? primary : null;
}

/**
 * The language to show. The address wins (a shared link says what it means), then the
 * visitor's own earlier choice, then the first browser preference the site speaks.
 */
export function chooseLang({ url = null, stored = null, preferred = [] } = {}) {
  if (LANGS.includes(url)) return url;
  if (LANGS.includes(stored)) return stored;
  for (const tag of preferred ?? []) {
    const lang = matchLang(tag);
    if (lang) return lang;
  }
  return DEFAULT_LANG;
}

/** Look up `key` in `lang` and fill `{name}` placeholders from `vars`. */
export function translate(strings, key, lang, vars = {}) {
  const entry = strings[key];
  if (!entry) throw new Error(`Unknown string "${key}"`);
  const template = entry[lang];
  if (typeof template !== 'string') throw new Error(`String "${key}" has no "${lang}" text`);
  return template.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in vars)) throw new Error(`String "${key}" needs a value for {${name}}`);
    return String(vars[name]);
  });
}

/** Text without the invisible line-breaking hints (soft hyphen, zero-width space). */
export function plain(text) {
  return text.replace(/[\u00ad\u200b]/g, '');
}

/**
 * What follows the name of a link that leaves the site, for screen readers: the words of
 * `a11y.newTab`. English and German set them off with a space, Chinese does not: its bracket
 * brings its own.
 */
export function afterName(note, lang) {
  return (lang === 'zh' ? '' : ' ') + note;
}

const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');

/**
 * Texts that are empty on purpose, as key → languages. The page then shows nothing there.
 * The note on the résumé page says that the résumé is in English; in English there is
 * nothing to say.
 */
export const EMPTY_ON_PURPOSE = { 'resume.note': ['en'] };

/**
 * Problems in a strings table, as readable sentences. Empty when everything is in place.
 * @param {Record<string, object>} strings
 * @param {Record<string, string[]>} [empty]   texts that may be empty, and must then be exactly ''
 */
export function validateStrings(strings, empty = EMPTY_ON_PURPOSE) {
  const errors = [];
  for (const [key, entry] of Object.entries(strings)) {
    if (!entry || typeof entry !== 'object') {
      errors.push(`${key}: expected { ${LANGS.join(', ')} }`);
      continue;
    }
    const allowed = lang => empty[key]?.includes(lang) && entry[lang] === '';
    const missing = LANGS.filter(lang => !allowed(lang) && (typeof entry[lang] !== 'string' || entry[lang].trim() === ''));
    for (const lang of missing) errors.push(`${key}: no text for ${lang}`);
    const written = LANGS.filter(lang => !allowed(lang));
    if (missing.length === 0 && new Set(written.map(lang => placeholders(entry[lang]))).size > 1) {
      errors.push(`${key}: the languages use different {placeholders}`);
    }
  }
  // The list is kept honest: a text that has since been written is taken off it.
  for (const [key, langs] of Object.entries(empty)) {
    if (!(key in strings)) continue;
    for (const lang of langs) if (strings[key]?.[lang] !== '') errors.push(`${key}: listed as empty on purpose in ${lang}, but it has text; take it off the list`);
  }
  return errors;
}
