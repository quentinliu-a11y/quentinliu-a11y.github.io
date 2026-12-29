// Every piece of interface text, the three languages side by side.
// Proofreaders: edit the text between the quotes and nothing else.
//
//  - {n}, {m}, {title}, {page}, {caption}, {name}, {time} are filled in by the site; keep them as they are.
//  - \u00a0 is a no-break space: the two words either side of it stay on one line.
//  - \u200b marks a place where a line may break (used in the Chinese question so that it
//    breaks after “一个” and nowhere else). \u00ad is a soft hyphen: a place where a long
//    German word may be hyphenated.
//  - English and German: sentence case; typographic quotes (“ ” and „ “) and apostrophes (’).

export const STRINGS = {
  /* ---- home ---- */
  'home.question': {
    zh: '你想认识一个\u200b怎样的我？',
    en: 'Which side of me would you like to meet?',
    de: 'Welche Seite von mir darf es sein?',
  },
  // The two choices on the home page; also the two links next to the name on inner pages.
  'facet.engineer': {
    zh: '航空航天工程师',
    en: 'Aerospace engineer',
    de: 'Luft- und Raumfahrttechnik',
  },
  'facet.indie': {
    zh: '独立开发者',
    en: 'Indie developer',
    de: 'Indie-Entwicklung',
  },

  /* ---- the "coming soon" page ---- */
  'soon.title': {
    zh: '敬请期待',
    en: 'Coming soon',
    de: 'Demnächst hier',
  },
  'soon.body': {
    zh: '这层抽屉还空着，作品正在整理。',
    en: 'This drawer is still empty. The projects are on their way.',
    de: 'Diese Schublade ist noch leer. Die Projekte werden gerade einsortiert.',
  },
  'soon.link': {
    zh: '先认识工程师的那一面',
    en: 'Meet the aerospace engineer',
    de: 'Zur Luft- und Raumfahrttechnik',
  },

  /* ---- project links ---- */
  'link.paper': {
    zh: '阅读论文',
    en: 'Read the paper',
    de: 'Paper lesen',
  },
  'link.code': {
    zh: '查看代码',
    en: 'View the code',
    de: 'Code ansehen',
  },

  // Turns to the sheet with the demo videos, in a project that has some.
  'link.demo': {
    zh: '演示视频',
    en: 'Watch the demos',
    de: 'Demovideos ansehen',
  },

  /* ---- the sheets in a project's folder ---- */
  // The name of the first sheet. (The second is named by 'notes.heading', the third by
  // 'a11y.videos'.) Names are read out, and are part of the labels further down.
  'sheet.figure': {
    zh: '示意图',
    en: 'Diagram',
    de: 'Schaubild',
  },

  /* ---- flaws and fixes of a project: the second sheet ---- */
  // A heading, and its two halves on their own for where the two sentences of a note sit side
  // by side: the two shorter ones must be the same two words as in the heading.
  'notes.heading': {
    zh: '不足与改进',
    en: 'Issues and fixes',
    de: 'Schwächen und Verbesserungen',
  },
  'notes.col.flaw': {
    zh: '不足',
    en: 'Issues',
    de: 'Schwächen',
  },
  'notes.col.fix': {
    zh: '改进',
    en: 'Fixes',
    de: 'Verbesserungen',
  },

  /* ---- demo videos ---- */
  // Follows the caption of a video ("Indoor test · No sound"): the videos have no sound
  // track, and this tells the visitor that nothing is broken.
  'video.silent': {
    zh: '无声',
    en: 'No sound',
    de: 'Ohne Ton',
  },

  /* ---- position in the project list, on the phone handle ---- */
  'count': {
    zh: '{n} / {m}',
    en: '{n} / {m}',
    de: '{n} / {m}',
  },

  /* ---- browser tab titles ---- */
  'title.home': {
    zh: 'Qiming Liu',
    en: 'Qiming Liu',
    de: 'Qiming Liu',
  },
  // {page} is the short name of the project, or the name of the indie side.
  'title.page': {
    zh: '{page} · Qiming Liu',
    en: '{page} · Qiming Liu',
    de: '{page} · Qiming Liu',
  },

  /* ---- read aloud by screen readers only ---- */
  'a11y.skip': {
    zh: '跳到正文',
    en: 'Skip to content',
    de: 'Zum Inhalt springen',
  },
  'a11y.home': {
    zh: 'Qiming Liu，回到首页',
    en: 'Qiming Liu, home',
    de: 'Qiming Liu, zur Startseite',
  },
  'a11y.lang': {
    zh: '语言',
    en: 'Language',
    de: 'Sprache',
  },
  'a11y.projects': {
    zh: '项目',
    en: 'Projects',
    de: 'Projekte',
  },
  'a11y.zoom': {
    zh: '放大查看示意图',
    en: 'Enlarge the diagram',
    de: 'Schaubild vergrößern',
  },
  // The second sheet can be enlarged too. The words in quotes are 'notes.heading'.
  'a11y.zoomNotes': {
    zh: '放大查看“不足与改进”',
    en: 'Enlarge “Issues and fixes”',
    de: '„Schwächen und Verbesserungen“ vergrößern',
  },
  // The stack of sheets, and turning them. {name} is the name of the sheet that the button
  // leads to, or of the sheet now on top; {n} of {m} its place in the stack.
  'a11y.sheets': {
    zh: '项目资料',
    en: 'Documents',
    de: 'Unterlagen',
  },
  'a11y.nextSheet': {
    zh: '下一页：{name}',
    en: 'Next page: {name}',
    de: 'Nächstes Blatt: {name}',
  },
  'a11y.prevSheet': {
    zh: '上一页：{name}',
    en: 'Previous page: {name}',
    de: 'Vorheriges Blatt: {name}',
  },
  'a11y.sheetStatus': {
    zh: '第 {n} 页，共 {m} 页：{name}',
    en: 'Page {n} of {m}: {name}',
    de: 'Blatt {n} von {m}: {name}',
  },
  'a11y.sheet': {
    zh: '《{title}》的 A3 示意图',
    en: 'A3 diagram of “{title}”',
    de: 'A3-Schaubild zu „{title}“',
  },
  'a11y.close': {
    zh: '关闭',
    en: 'Close',
    de: 'Schließen',
  },
  'a11y.openDrawer': {
    zh: '打开项目抽屉',
    en: 'Open the project drawer',
    de: 'Projektschublade öffnen',
  },
  'a11y.status': {
    zh: '第 {n} 项，共 {m} 项：{title}',
    en: 'Project {n} of {m}: {title}',
    de: 'Projekt {n} von {m}: {title}',
  },
  // Read before each of the two sentences of a note; the sentence follows directly, so English
  // and German end with a space and Chinese with a full-width colon.
  'notes.flaw': {
    zh: '不足：',
    en: 'Issue: ',
    de: 'Schwäche: ',
  },
  'notes.fix': {
    zh: '改进：',
    en: 'Fix: ',
    de: 'Verbesserung: ',
  },
  'a11y.videos': {
    zh: '演示视频',
    en: 'Demo videos',
    de: 'Demovideos',
  },
  // {caption} is the caption of the video, {n} its running time in seconds.
  'a11y.play': {
    zh: '播放视频：{caption}，{n} 秒',
    en: 'Play video: {caption}, {n} seconds',
    de: 'Video abspielen: {caption}, {n} Sekunden',
  },
  'a11y.video': {
    zh: '{caption}（无声视频）',
    en: '{caption} (silent video)',
    de: '{caption} (Video ohne Ton)',
  },
  // Not in the visual spec: the enlarged sheet can also be zoomed from the keyboard.
  'a11y.zoomIn': {
    zh: '放大到两倍',
    en: 'Zoom in to 200%',
    de: 'Auf 200\u00a0% vergrößern',
  },
  'a11y.zoomOut': {
    zh: '恢复为适合屏幕的大小',
    en: 'Fit to screen',
    de: 'An Bildschirm anpassen',
  },

  /* ---- the two entries in the header that lead to the résumé and the guestbook; also the
     heading of each of those pages and its name in the title of the window ---- */
  'nav.resume': {
    zh: '简历',
    en: 'Résumé',
    de: 'Lebenslauf',
  },
  'nav.guestbook': {
    zh: '留言板',
    en: 'Guestbook',
    de: 'Gästebuch',
  },

  /* ---- the résumé page. The résumé itself is in content/resume.js and is not translated. ---- */
  // English has no note: there the résumé is in the language of the page anyway.
  'resume.note': {
    zh: '简历只有英文版。',
    en: '',
    de: 'Der Text steht im englischen Original.',
  },
  'resume.pdf': {
    zh: '下载 PDF',
    en: 'Download PDF',
    de: 'PDF herunterladen',
  },

  /* ---- the guestbook page ---- */
  // {time} is a time of day, with the day in front when it is not today (formatClock in
  // lib/guestbook.js). German writes "Uhr" in the sentence; the time itself never carries it.
  'guestbook.note': {
    zh: '留言存放在 GitHub 上，写留言需要 GitHub 账号。打开本页时，你的浏览器会直接从 GitHub 读取留言。',
    en: 'Messages are stored on GitHub, and you need a GitHub account to write one. When you open this page, your browser loads them directly from GitHub.',
    de: 'Die Einträge liegen bei GitHub; zum Schreiben braucht man ein GitHub-Konto. Beim Öffnen dieser Seite lädt der Browser sie direkt von GitHub.',
  },
  'guestbook.write': {
    zh: '去 GitHub 留言',
    en: 'Write on GitHub',
    de: 'Auf GitHub schreiben',
  },
  'guestbook.refresh': {
    zh: '刷新',
    en: 'Refresh',
    de: 'Aktualisieren',
  },
  'guestbook.fetched': {
    zh: '读取于 {time}',
    en: 'Loaded {time}',
    de: 'Stand: {time}\u00a0Uhr',
  },
  'guestbook.loading': {
    zh: '正在读取留言…',
    en: 'Loading messages…',
    de: 'Einträge werden geladen\u00a0…',
  },
  'guestbook.empty.title': {
    zh: '还没有留言',
    en: 'No messages yet',
    de: 'Noch keine Einträge',
  },
  'guestbook.empty.text': {
    zh: '欢迎写下第一条。',
    en: 'Be the first to write one.',
    de: 'Die erste Zeile ist noch frei.',
  },
  'guestbook.closed.title': {
    zh: '留言板尚未开放',
    en: 'The guestbook is not open yet',
    de: 'Das Gästebuch ist noch nicht eröffnet',
  },
  'guestbook.limited.title': {
    zh: '暂时读不到留言',
    en: 'Messages are unavailable for now',
    de: 'Die Einträge sind gerade nicht abrufbar',
  },
  'guestbook.limited.text': {
    zh: 'GitHub 限制了读取次数，{time} 之后可以再试。',
    en: 'GitHub limits how often messages can be loaded. Try again after {time}.',
    de: 'GitHub begrenzt die Zahl der Abrufe. Ab {time}\u00a0Uhr geht es wieder.',
  },
  'guestbook.error.title': {
    zh: '留言没有读取成功',
    en: 'Messages could not be loaded',
    de: 'Die Einträge konnten nicht geladen werden',
  },
  'guestbook.error.text': {
    zh: '请检查网络后再试。',
    en: 'Check your connection and try again.',
    de: 'Bitte die Verbindung prüfen und erneut versuchen.',
  },
  'guestbook.retry': {
    zh: '再试一次',
    en: 'Try again',
    de: 'Erneut versuchen',
  },
  'guestbook.stale': {
    zh: '最近一次刷新没有成功，下面是 {time} 读取的留言。',
    en: 'The last refresh failed. These messages are from {time}.',
    de: 'Die letzte Aktualisierung ist fehlgeschlagen. Zu sehen ist der Stand von {time}\u00a0Uhr.',
  },
  'guestbook.staleLimited': {
    zh: '{time} 之后可以再刷新。',
    en: 'You can refresh again after {time}.',
    de: 'Ab {time}\u00a0Uhr lässt sich wieder aktualisieren.',
  },
  'guestbook.partial': {
    zh: '这里只显示最新的 300 条。',
    en: 'Only the latest 300 messages are shown here.',
    de: 'Hier stehen nur die neuesten 300\u00a0Einträge.',
  },
  'guestbook.all': {
    zh: '在 GitHub 上查看全部',
    en: 'View all on GitHub',
    de: 'Alle auf GitHub ansehen',
  },
  'guestbook.owner': {
    zh: '站长',
    en: 'Host',
    de: 'Qiming Liu',
  },
  'guestbook.readMore': {
    zh: '在 GitHub 上查看全文',
    en: 'Read in full on GitHub',
    de: 'Auf GitHub weiterlesen',
  },
  'guestbook.showMore': {
    zh: '再显示 {n} 条',
    en: 'Show {n} more',
    de: 'Noch {n} anzeigen',
  },

  // For screen readers only, on those two pages. a11y.newTab follows the name of a link that
  // leaves the site; English and German get a space in front of it, Chinese does not.
  'a11y.pages': {
    zh: '更多页面',
    en: 'More pages',
    de: 'Weitere Seiten',
  },
  'a11y.resume': {
    zh: 'Qiming Liu 的简历',
    en: 'Qiming Liu’s résumé',
    de: 'Lebenslauf von Qiming Liu',
  },
  'a11y.project': {
    zh: '查看项目：{name}',
    en: 'View project: {name}',
    de: 'Zum Projekt: {name}',
  },
  'a11y.newTab': {
    zh: '（在新标签页打开）',
    en: '(opens in a new tab)',
    de: '(öffnet in neuem Tab)',
  },
  'a11y.author': {
    zh: '{name} 的 GitHub 主页',
    en: '{name} on GitHub',
    de: '{name} auf GitHub',
  },
  'a11y.guestbookLoaded': {
    zh: '已读取 {n} 条留言',
    en: 'Messages loaded: {n}',
    de: 'Einträge geladen: {n}',
  },
};

// The language switcher. Each name is written in its own language and stays the same
// whichever language the site is showing.
//   full:  on desktop and tablet      short: on phones      label: read by screen readers
export const LANGUAGE_NAMES = {
  zh: { full: '中文', short: '中文', label: '简体中文' },
  en: { full: 'English', short: 'EN', label: 'English' },
  de: { full: 'Deutsch', short: 'DE', label: 'Deutsch' },
};
