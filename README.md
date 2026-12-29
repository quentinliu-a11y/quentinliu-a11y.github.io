# quentinliu-a11y.github.io

The personal site of Qiming Liu: five engineering projects kept as folders in a drawer, each
with an A3 figure, a sheet of flaws and fixes and, for one of them, demo videos; a résumé; and
a guestbook. In Chinese, English and German.

It is a static site, served by GitHub Pages from the root of this repository. There is no
framework, no build step and no dependency, and the pages request nothing from other servers
except the guestbook, which reads from `api.github.com`.

## What is where

```
index.html             the one page; the address after # chooses language, view and sheet
                       (#/en/engineer/unicycle/notes)
assets/css/            site.css, and fonts.css (generated)
assets/js/main.js      where the page starts
assets/js/content/     everything that is text or data: interface strings in three languages,
                       projects, notes, videos, the résumé, the guestbook's issue number
assets/js/figures/     the data of the A3 figures (generated)
assets/js/lib/         logic that needs no browser; covered by tests/
assets/js/ui/          what touches the page
assets/img/            illustrations of the figures, the drawer picture, the icon
assets/video/          demo videos and their covers
assets/cv/             the résumé as a PDF
assets/fonts/          the fonts, their licences and where they come from
assets/drawer/         the originals of the drawer picture
docs/design/           the specifications the site is built to, and the layout data of the figures
tools/                 checks, and the scripts that prepare generated files
tests/                 unit tests
```

## Preview

The scripts are ES modules, so the files have to come from a web server, not from the disk:

```
python -m http.server 8000
```

Then open `http://localhost:8000/`.

## Checks

Node.js (version 24 was used); nothing to install.

```
npm run check
```

runs all of these, one after the other:

| Command | What it checks |
|---|---|
| `node --test` | the unit tests |
| `node tools/check-content.mjs` | texts complete in three languages, every file a page names is there, nothing private in the résumé |
| `node tools/sync-figures.mjs --check` | the generated figure data is in step with the layout data in `docs/design/` |
| `node tools/check-figures.mjs` | in a headless Chrome or Edge: no text outside its box on any figure or sheet |
| `node tools/check-fonts.mjs` | every character the site shows is in the font that is meant to draw it |

One more is run by hand, because it compares with a text export of the résumé that is not in
the repository: `node tools/check-resume.mjs --text <file>`.

## After a change

| What changed | Run |
|---|---|
| A text on a figure or beside it (`docs/design/figures/layout/*.json`) | `node tools/sync-figures.mjs` |
| An illustration of a figure | `python tools/build_figure_assets.py` (the originals are not in the repository) |
| The flaws and fixes | `node tools/import-notes.mjs --zh <file> --en <file> --de <file>` |
| The drawer picture (`assets/drawer/states/`) | `python tools/build_drawer_assets.py` |
| **Any text at all**, in any of the files above or in `assets/js/content/` | `python -I tools/build-fonts.py --sources <fonts> --pylib <packages>` |

The last line matters most. The fonts hold only the characters the site shows, so a new
character, above all a Chinese one, has no glyph until the fonts are cut again. The head of
`tools/build-fonts.py` says what the two directories are. `npm run check` fails as long as a
character is missing. Run it after every one of these steps.

Files that say `GENERATED` in their first lines are written by these tools as a whole; change
their source and run the tool, do not edit them.

## The guestbook

The entries are the comments on [issue 1](https://github.com/quentinliu-a11y/quentinliu-a11y.github.io/issues/1)
of this repository. The page reads them from GitHub's public API, without signing in, and
shows them as plain text: the newest 300, at most 600 characters of each. To write, a visitor
follows the link to the issue and comments there with a GitHub account.

- Deleting a comment on GitHub deletes the entry. Hiding a comment, or a comment by a bot,
  keeps it off the page.
- Locking the issue stops new entries; what is there stays readable.
- `issue: null` in `assets/js/content/guestbook.js` closes the guestbook: the page says so
  and sends no request.
- GitHub answers 60 requests an hour per visitor address. The page keeps what it has read for
  five minutes and says so when the limit is reached.

## Fonts

The site serves its own fonts, cut down to the characters it shows: IBM Plex Sans, Cormorant
Garamond, Noto Sans SC and Noto Serif SC, each under the SIL Open Font License 1.1. The
licence texts and a list of what was changed are in `assets/fonts/`; the reasons for the
choice are in `docs/design/typography.md`.
