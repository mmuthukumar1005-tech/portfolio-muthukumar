# Muthukumar M — Interactive 3D Portfolio

Interactive 3D portfolio built with HTML5, CSS3, vanilla JavaScript, and Three.js, showcasing Digital Marketing, SEO, Data Analytics, and Full-Stack Web projects.

## Files
- `index.html` — Portfolio structure, interactive sections, and ATS-ready resume modal
- `styles.css` — Obsidian & amber 3D visual system, responsive layout, and animations
- `swarm-intro.js` — Canvas 2D swarm-cursor build entrance: named cursor agents scan, frame, draw, type, and fill a live preview of the hero before revealing the real page
- `swarm-sections.js` — Per-section swarm builds: as each section scrolls into view, named cursor agents construct its real layout on an opaque canvas overlay, then hand over to the live DOM
- `script.js` — Interactive hero triggers, 3D skill spectrum capsules, Web Audio synth, and particle canvases

## Entrance animation
- 14 named cursor agents on desktop (10 on mobile) assemble the hero preview in phases — scan, frame, capsules, headline, CTAs, polish, reveal — then fade into the real page.
- Press `Esc` or click **Skip build** to skip immediately.
- Click/tap the intro to pause and gather the swarm around your pointer; click again to resume.
- With `prefers-reduced-motion: reduce`, the intro is skipped automatically.

## Section swarm builds
- Every section after the hero — About, Disciplines, Experience, Skills & Credentials, FAQ, and Contact/Footer — builds in the same way the first time it scrolls into view: the real content is measured, hidden under a section-sized canvas, drawn layer by layer by the colored swarm cursors (headings, cards, controls, fields, text), polished, and then revealed as the live, interactive DOM.
- Each build shows a small HUD chip with the section name, `N AGENTS · done/total LAYERS`, a progress bar, and `CLICK / ESC TO SKIP`.
- Press `Esc`, click/tap the overlay, or simply scroll past a section to skip/finish it early — hidden content never blocks reading or scrolling.
- Builds run one at a time; scrolling to another section queues it (the section that fills most of the viewport goes first).
- After the entrance intro is replayed (footer or hero replay button), every section is re-armed and builds again on scroll.
- With `prefers-reduced-motion: reduce`, sections render immediately with no overlay animation.
