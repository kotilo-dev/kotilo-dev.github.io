# kotilo.dev

Source of the Kotilo website, served by GitHub Pages at https://kotilo.dev. One page per public product repository in [kotilo-dev](https://github.com/kotilo-dev):

| Path | Product | Repository |
|---|---|---|
| `/` | Brand home: the five products, approach, FAQ | |
| `/desktop/` | Kotilo Desktop | [kotilo](https://github.com/kotilo-dev/kotilo) |
| `/kit/` | Kotilo Kit | [kotilo-kit](https://github.com/kotilo-dev/kotilo-kit) |
| `/deck/` | Kotilo Deck | [kotilo-deck](https://github.com/kotilo-dev/kotilo-deck) |
| `/newtab/`, `/newtab/privacy/` | Kotilo New Tab | [kotilo-newtab](https://github.com/kotilo-dev/kotilo-newtab) |
| `/shells/` | Kotilo Shells (Zebar Pack) | [kotilo-zebar-pack](https://github.com/kotilo-dev/kotilo-zebar-pack) |
| `/apps/` | Other apps (not part of the Kotilo family) | |

Plain HTML and CSS, no build step; links use root-relative paths (`/assets/…`), so preview with a local server from the repository root (`python -m http.server`). One palette for every page, defined as tokens at the top of `assets/style.css`: a moss-dark base (`#18201c`), bone text and buttons, and colour only where Kotilo Desktop itself uses it, for the agent states (working amber `#e0a64a`, needs-you coral, done blue, idle green). One radius (4 px). The site's copies of the product marks use that palette (the apps' own icons are unchanged). Screenshots come from each product's repository (`assets/img/<product>/`); the Desktop page's images are crops of the screenshots in the [Kotilo wiki](https://github.com/kotilo-dev/kotilo/wiki), and the home page's Mission control shot and the social preview image sit directly in `assets/img/`. `/newtab/privacy/` is a rendered copy of `PRIVACY.md` in the extension repository, which stays the source of truth. The shell scene on the home page is drawn by `assets/home.js`; the Mission control demo on `/desktop/` is `assets/demo.js`. Font: Recursive, one variable family for text, headings and code (its MONO axis), self-hosted under the SIL Open Font License (`assets/fonts/OFL-Recursive.txt`).

Content is licensed under the Apache License 2.0.
