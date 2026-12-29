# Ean Han Lim, portfolio

Next.js, statically exported to `build/` (the folder Netlify publishes).

    npm install
    npm run dev     # http://localhost:3000
    npm run build   # writes build/

- `app/content.js`: all text, projects and links. Project images live in `public/media/`.
- `app/page.js`: the page markup (server-rendered).
- `components/Experience.js`: scrolling, reveals and pinning (GSAP, Lenis).
- `components/gl.js`: the WebGL backdrop and ink titles.
- `DESIGN.md`: the design system. Read it before changing the UI.
- `tools/showreel/`: source for the showreel video.

Layout and motion are modelled on https://propagande.studio/. Code, text and media are not theirs.
