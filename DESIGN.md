# Design system and UI guide

Read this before changing the site. It covers what exists, why it is built that way, and how to extend it without breaking the look.

**Direction:** ink printed on black. One heavy sans, huge rough-edged titles, tiny uppercase labels, a grainy teal backdrop, full-screen photos. Layout and motion are modelled on https://propagande.studio/. Never copy their logo, photos, videos, text or font files.

## Where things live

| File | Holds |
|---|---|
| `app/content.js` | All text, projects, recognitions and links. Most edits belong here |
| `app/page.js` | Server-rendered markup and the SVG ink filters |
| `app/globals.css` | All styles. Mobile first, desktop overrides in the `1024px` block |
| `components/Experience.js` | All behaviour: intro, reveals, pinning, screenshot viewer, link tape, showreel dialog |
| `components/gl.js` | WebGL: backdrop, cursor trail, giant titles |
| `public/media/` | `<slug>.webp` backgrounds, `shots/<slug>-<n>.webp` screenshots, showreel, portrait, `og.jpg` |
| `tools/showreel/` | Source and render script for the showreel |
| `app/fonts/`, `tools/rough-font/` | Rough font for Safari and phones, and its build script |

Stack: Next.js 16 (App Router, static export to `build/`), React 19, GSAP (ScrollTrigger, SplitText), Lenis, raw WebGL1. Plain JavaScript and CSS; no Tailwind, no UI kit, no three.js.

## Foundations

### Scale
`1rem` follows the viewport, so sizes scale together. **Use rem, not px.**

| Viewport | `1rem` |
|---|---|
| below 768px | `min(15px, 2.48756vw)`, about 9.7px at 390 |
| 768 to 1023px | `1.42857vw` |
| 1024px and up | `0.666667vw`, 9.6px at 1440 |

Grid: `.grid` is 4 columns on mobile and 12 from 1024px. Page margin: `1.4rem` mobile, `2rem` desktop.

### Type
Inter Tight only (plus its rough cut for Safari and phones, see Ink edge), as a variable font (`--font`, set in `app/layout.js`). Two weights: **640** for text, **740** for titles.

| Role | Class | Mobile | Desktop |
|---|---|---|---|
| Name | `.giant` | 15.7vw | 16.6vw |
| Project and skill titles | `.case-name`, `.services li` | 6rem | 21.5rem |
| Statement | `.headline` | 3.4rem | 6.5rem |
| Focus and recognitions text | `.focus .c`, `.recognitions .c` | 2rem | 2rem |
| Body and labels | `body` | 1.7rem | 1.7rem |
| Project details | `.case-infos` | 1.2rem | 1.2rem |

Labels are uppercase. Statements and body text are sentence case.

### Colour

| Use | Value |
|---|---|
| Page | `#000`; profile `#0b0b0b`; image fallback `#111` |
| Text | `#fff`; secondary `#ffffffb8` |
| Tape | `#f4f4f4` |
| Viewer dim | `#000000e6` |
| Backdrop, dark to light | about `rgb(1 9 11)`, `rgb(22 64 79)`, `rgb(184 196 190)` (`ramp()` in `gl.js`) |

There is no accent colour. Colour comes from the project photos.

### Ink edge
In Chrome, Edge and Firefox on desktop, text over the page gets a rough printed edge from an SVG filter:

| Filter | Use on |
|---|---|
| `var(--ink-sm)` | Labels, small text, mobile headlines |
| `var(--ink-md)` | Desktop headlines, mobile titles |
| `var(--ink-lg)` | Desktop project and skill titles |

Safari and phones get no filter (`--ink-*` is `none` there): Safari draws SVG filters in software, which froze scrolling for up to half a second and distorted the letters. They use a rough cut of Inter Tight instead (`--face`), with the worn edge built into the letters. `.giant` keeps the clean font, because the canvas adds its own ink. Always use the variables, never `url(#ink-…)` directly.

Put the filter on a **wrapper, never on a `.link`**: the hover tape sticks out past the link and needs the wrapper's padding (see `.start-project`).

### Layers
Backdrop 0, `main` 1, viewer 90 (inside `main`), "Start a project" 100, loader 200.

## Components

**Link** (`<Link>` in `page.js`, class `.link`). On hover, torn tape wipes in at a random angle of up to 4 degrees over 0.8s, then peels off the far side. Listeners sit on `document`, so any element with `.link` gets it. External links open in a new tab.

**Giant title** (`data-ink`). Real text stays in the HTML; a canvas draws the inked version over it. It reveals from noise and the cursor tears it. Expects two: hero, then footer.

**Backdrop**. A grainy woven field that drifts and clears after the hero. It also draws the showreel screen and the plane mark behind Skills. `keep` in `Experience.js` lists the text boxes the light grain must avoid, each with a brightness cap. It must hold **exactly six** entries, matching `uKeep[6]` in the shader.

**Cursor trail**. One small canvas shared by backdrop and titles. Heals in about two seconds.

**Project** (`.case`). Full-screen photo with slow parallax, title, thumbnail strip, details and "See live" (only when a `url` is set).

**Screenshot viewer** (`.viewer`). Rules worth keeping:
- Nothing covers the screenshot. Thumbnails drop into a filmstrip below it.
- The current thumbnail is outlined; a counter shows `Name 2/6`.
- Opens after a 90ms pause, so crossing the strip does not trigger it.
- Stays open over the image or filmstrip. Closes 300ms after the pointer leaves, or on Close, Esc, scrolling, or a click outside.
- Left and right arrows step and wrap. Touch: tap to open, tap the filmstrip to change.
- The viewer is `aria-hidden`; the strip's own buttons are the accessible version.

**Showreel** (`#tv`, `<dialog id="showreel">`). Silent preview in the page, full player in a native dialog.

**Pinned section** (`data-pin` with a `.shade` child). Desktop only: holds still and darkens while the next section slides over it.

**Profile lines**. Desktop only: they follow the cursor at slightly different speeds.

## Motion

| Moment | Values |
|---|---|
| Line reveal (`data-lines`) | y 120% to 0, 1.2s `expo.out`, stagger 0.08, at `top 88%` |
| Letters on scroll (`data-chars`) | y 110%, tilted 70 degrees, scrubbed |
| Project title letters | y 110%, 1.2s `expo.out`, stagger 0.06, at `top 80%` |
| Thumbnails arriving | from both sides, 0.8s `expo.out`, centre out |
| Viewer opening | grows from the thumbnail, 1s `expo.out`, blur 14px to 0 |
| Viewer changing image | 0.6s `power3.out` crossfade, blur 18px to 0 |

Default to `expo.out`. No bounce or elastic. Animate transform, opacity, clip-path and filter, not layout.

With `prefers-reduced-motion`: no smooth scroll, reveals or tape (links underline instead), and the backdrop is still. Without JavaScript all content is still visible. Keep both true.

## Common changes

**Edit text or recognitions:** `app/content.js`. Figures there are public ones, with sources in a comment. Do not add numbers without a source, and do not claim authorship of ERC-8183.

**Add a project:**
1. Add a `project(slug, name, role, year, company, shots, url)` line in `content.js`, where `shots` is the number of screenshots.
2. Add `public/media/<slug>.webp`, about 2000x1300, dark enough at the top for a white title, and a portrait crop for phones, 880x1300, as `<slug>-small.webp`.
3. Add `public/media/shots/<slug>-1.webp` and so on, 1280x960 (4:3). Four to six fit best.
4. Update the project list in `tools/showreel/reel.html` and render again.

**Add a section:** number its label (`/07`), use `.grid`, add its small text to the `--ink-sm` selector list in `globals.css`, and use `data-lines` for reveals. Add it to `NAV` in `page.js`.

**Render the showreel** (needs Chrome and ffmpeg):

    npm i --no-save playwright-core
    node tools/showreel/render.mjs

It overwrites `showreel.mp4`, `showreel-preview.mp4` (the small one playing in the page) and `showreel.jpg`, unless you pass another output folder.

**Change the rough font:** edit the wobble in `CUTS` in `tools/rough-font/build.py` and run it; the steps are at the top of the file. It covers basic Latin only, so other characters fall back to clean Inter Tight. Add them to `CHARS`.

**Change the domain:** `site.url` in `content.js`, the sitemap line in `public/robots.txt`, and the link inside the resume PDF.

## Before you call a change done

- `npm run build` passes. It writes to `build/`.
- Check real mobile Safari (Xcode's iPhone simulator works), not just a narrow Chrome window.
- Check 1440 and 390 wide, reduced motion, and keyboard only.
- Run axe. The last run had 0 violations.
- Scrolling stays near 60fps.
- Hover every link type: header, "See live", footer, email.
- After editing `page.js` with a tab open, reload fully. Animated elements can lose their setup in a hot update.

## Photos

Free Unsplash photos: Virtuals by jonakoh, Mednefits by Brandon Holmes, Lumi by Jonathan Gong, Accenture by Paweł Szymankiewicz, showreel opening by CHUTTERSNAP. Screenshots are of public pages, captured in December 2026.

## Known gaps

- Tested in Chrome and the iPhone simulator. Firefox and Android phones are unchecked.
- Accenture shows its public site, not the actual work.
- The large image in the viewer cannot be swiped.
- The layout is very close to Propagande's. Making it more distinct is worthwhile.
