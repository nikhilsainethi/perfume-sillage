# SILLAGE — An Atlas of Scent

**Live: [nikhilsainethi.github.io/perfume-sillage](https://nikhilsainethi.github.io/perfume-sillage/)**

A premium discovery, cataloging, and comparison tool for fragrance enthusiasts — an interactive editorial portfolio for *reading the trail a fragrance leaves behind*. Not an e-commerce site: no prices, no carts, just three connected acts — **Discover, Browse, Compare** — driven by one shared filter state.

> Warm-ivory editorial light theme · 382 scents (356 originals + 26 inspired "dupes") across 57 houses · note-matching engine · cinematic fanning carousel · original↔inspired comparison map · **a WebGL note constellation and a full composition studio**.

## The four acts

1. **Discover — the Notes Engine.** Compose a scent profile from an orbitable **3D note constellation** (WebGL, capability-gated) or the radial 2D fragrance wheel. Results rank live by olfactory relevance — a note in the *heart* counts for more than one that merely flickers on *top*.
2. **Browse — the Fanning Carousel.** Matching perfumes arrange into a 3D fan of bottles. Click a side card to glide it to centre, drag/swipe, trackpad-scroll, or use the arrows; click the active card to open its full profile.
3. **Compare — the Olfactory Matrix.** Pair **any two scents** — an original with its interpretation, a flanker with its parent, or two rivals. Matching notes are physically connected with drawn bézier lines across two pyramids, the two performance profiles sit side by side, and a count of the notes they share, layer by layer, tells you *where the interpretation lands and where it drifts*.
4. **The Atelier — compose your own** (`/#/atelier`). Pull notes from the constellation into a living top/heart/base pyramid with per-note intensity. The atlas reads your blend live: an editorial character line, accord profile, projected performance, seasons, **harmony guidance learned from the catalog itself** (pair affinities + balance cautions), and *your place in the atlas* — nearest real scents with a full one-click comparison. Bottle creations to **My Shelf** (`/#/shelf`, persisted locally, export/import) and **share them as links** (`/#/c/<code>` — the URL is the database, no backend).

## Stack

React 18 · TypeScript · Vite · Tailwind CSS v3 · Framer Motion · Zustand · Three.js (react-three-fiber, lazy-loaded & capability-gated) · react-router · lz-string · Vitest

## Architecture

```
src/
├─ domain/        types, pure matching & comparison logic
├─ data/          notes dictionary, compact catalog + builder, relationships
├─ store/         Zustand store + memoized selectors
├─ features/      discover · carousel · detail · compare
├─ shared/        ui, motion tokens, hooks
└─ styles/        design tokens (CSS variables)
```

- **Catalog** is authored compactly in `src/data/catalogData.ts`; intensities, accords and each bottle's accent are **derived** in the builder (`src/data/perfumes.ts`) — no hand-maintained accord tables to drift.
- **Integrity** is enforced by `scripts/validate-catalog.mjs` (every note id and dupe link must resolve).
- **Imagery**: every perfume has a picture shot on the same plaster stage. 32 are real photographs (`public/bottles/photo/`, credited in `src/data/photoCredits.ts` and on `/#/credits`). The rest are flacons rendered in Blender: the shape is the concentration, the liquid colour is the leading family, and the name is live text over the label. Sources are in `scripts/bottles/`.
- **Landing** (`src/features/home/Landing.tsx`): a bottle lands in a white room, its colour floods the set, and scrolling turns it into the next one while the word on the wall becomes a note in that bottle. One rendered sequence in `public/landing/`: `w` for wide windows, `t` for phones; frames 1 to 60 play on a clock, then 36 per turn follow the scroll. To change the words, bottles or colours, edit `words.mjs` and `landing.py` in `scripts/bottles/`, render, then encode with `landing-frames.mjs`. Keep `STOPS` in the component in step with them.
- **Product banner** (`src/features/banner/`, shown at `/#/banner` for embedding): one flacon that turns into four perfumes. 144 rendered frames in `public/banner/`, played by a timer or dragged by hand. Videos and stills for sharing are in `assets/banners/sillage-turn/`. To change the perfumes, edit `STOPS` in the component and the shapes and labels in `scripts/bottles/morph.py` and `labels.mjs`, then render again, encode with `banner-frames.mjs` and record with `record-banner.mjs`. When embedding `/#/banner`, give it at least 600px of height.
- **Tokens** (`src/styles/tokens.css`) come in three layers: raw values, what they are for, and per component. Components never read the first layer.

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
node scripts/validate-catalog.mjs   # validate catalog integrity
```

## Credits & licensing

- **Bottle photography:** Wikimedia Commons and Flickr, cut out and set on the site's own backdrop. Author, licence and source for every picture are in `src/data/photoCredits.ts` and shown on the Credits page. Share-alike pictures stay under their licence. Do not add a photograph without a traceable licence.
- **Interface components:** GlareHover, RubberSegment, DepthCarousel and AccordionGallery are adapted from [React Bits](https://reactbits.dev) by David Haz, MIT + Commons Clause (`src/shared/reactbits/LICENSE.md`).
- **Catalog data:** curated hand-authored core, expanded with a normalized import from the [Parfumo Perfume Database 59k](https://www.kaggle.com/datasets/ibrahimqasimi/parfumo-perfume-database-59k-fragrances) (Kaggle, CC0) — reputable houses only, full pyramids, strong community engagement. Popularity shortlist originally informed by the [Kaggle "Perfume Dataset"](https://www.kaggle.com/datasets/ayushghawana/perfume-dataset) (CC BY 4.0).
- Fragrance names and brands are referenced for editorial/educational purposes; trademarks belong to their respective owners.

🤖 Built with [Claude Code](https://claude.com/claude-code).
