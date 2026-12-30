# SILLAGE — An Atlas of Scent

**Live: [nikhilsainethi.github.io/perfume-sillage](https://nikhilsainethi.github.io/perfume-sillage/)**

Sillage is a perfume reference library. Explore 382 fragrances, compare their published notes, or build a blend from the 108 notes in the collection.

## Exploring the collection

- **Home** (`/#/`) opens with four original Sillage bottles. Scroll, swipe over a bottle, use a two-finger horizontal trackpad gesture or use the arrows to change families. Tap a bottle to see matching perfumes. The four main actions lead to Finder, the note explorer, a comparison and the Atelier.
- **Gallery** shows the 370 photographed bottles on Home and at the top of **Discover** (`/#/discover`). Swipe or drag the image or its title, scroll horizontally on a trackpad or use Shift with a mouse wheel. Flick to advance or drag through several bottles. Tap the centre bottle to open its journal. The arrows and keyboard controls remain available. Pick a note below to jump to matches, then refine the search with the wheel, list or 3D view on supported devices.
- **Library** (`/#/library`) opens the sortable index. Hover or focus a row for a larger preview on a wide screen. Search by perfume, house, perfumer or note. Grid and Fan are alternate views of the same results.
- **Journal** (`/#/s/shalimar`) shows a perfume’s story, top, heart and base notes, performance, related scents and photograph credits. Choose Scent profile to explore the main families by selecting a coloured symbol or its name. Left and right arrows step through the current selection. Escape closes it. Save a perfume with its bookmark or copy a direct link.
- **Compare** pairs any two perfumes. The count measures shared notes on their published lists. Some notes also move between layers.
- **Atelier** (`/#/atelier`) lets you blend notes, adjust their intensity and share the result as a link. **My shelf** (`/#/shelf`) stores saved perfumes and editable blends locally in this browser. Import and export apply to blends.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v3 · Framer Motion · Zustand · React Router · Three.js · Vanta.js · Lucide · Vitest · Playwright

## Display and motion

The Gallery pairs Bodoni Moda with Jost, the Journal pairs Newsreader with Instrument Sans, and the Index pairs Outfit with Work Sans. Fontsource serves the variable fonts locally. The existing plaster, ink and cobalt palette lives in `src/styles/tokens.css`.

- Home combines a ray-traced bottle with interactive lighting. The cap lifts, the atomizer releases a plume and a wave expands from the measured position of the nozzle. The next bottle turns through a sequence of Blender camera views before returning to a high-resolution exposure. WebGL 2 draws the refraction. An SVG colour transfer keeps the same lighting when the GPU effect is unavailable. Only the current family requests turn and spray assets.
- Pause stops the ambient motion. Reduced motion and data saver skip the pinned scroll range, the WebGL program and all turn and spray downloads. The four choices remain available through the arrows and swipes. The navigation transition uses the browser's View Transitions API when available.
- The opening preloads the first cap and pump only on animated visits to Home. Touchscreens use 12 lighter camera views per turn, desktops use 30, and both share the full-size still. Gallery photos load as the reader approaches them.
- `useGallerySwipe.ts` tracks finger and trackpad displacement and uses a damped spring to centre the selected photograph. The small counter movement provides visual feedback. Touch selections also request a single 10 ms vibration when the browser supports it. Reduced motion disables the spring and vibration. Vertical scrolling and pinch zoom stay native.
- `ScentTrail` projects a rotating field of droplets around the bottle for 3.4 seconds on open, change or replay. `ScentProfile` shares the same family weights and colours. It pauses when offscreen and offers a manual pause. The keyboard-accessible legend also works with the orbit stopped.
- The [Magic UI Smooth Cursor](https://magicui.design/docs/components/smooth-cursor) arrow rotates with mouse velocity. Text fields retain the native caret. Mobile devices keep native touch gestures. Gallery names, landing families and selected profile labels morph in place. Bottle images come into focus as they load. Reduced motion skips all of these effects.
- The profile and transitions take inspiration from [Orbiting Circles](https://magicui.design/docs/components/orbiting-circles), [Floating 3D Particles](https://magicui.design/docs/components/floating-3d-particles), and [Morphing Text](https://magicui.design/docs/components/morphing-text).
- The motion studies included [Fluid Glass](https://reactbits.dev/components/fluid-glass), [Ripple Distortion](https://reactbits.dev/animations/ripple-distortion), [Blur Fade](https://magicui.design/docs/components/blur-fade) and [Container Scroll](https://ui.aceternity.com/components/container-scroll-animation). The optical shader and atomizer animation are custom to Sillage.
- `src/components/ui/3d-card.tsx` adapts the free [Aceternity 3D Card](https://ui.aceternity.com/components/3d-card-effect), installed with `npx shadcn@latest add @aceternity/3d-card`. Keep the local pointer and markup changes when updating it. The bottle tilts only with a precise hover pointer. Touch keeps native vertical scrolling and single-tap opening.
- `src/features/discover/NoteBand.tsx` loads [Vanta Waves](https://github.com/tengbao/vanta) near the note shortcuts on Home and Discover. The background is optional. It stops when paused, offscreen or in a hidden tab. Reduced motion, data saver and unavailable WebGL use the static surface.
- `src/shared/motion/carryBottle.ts` moves the bottle between a visible card and the journal using the browser’s View Transition API when available. The journal also works without that API.

## Architecture

```
src/
├─ domain/        types, pure matching & comparison logic
├─ data/          notes dictionary, compact catalog + builder, relationships
├─ store/         Zustand store + memoized selectors
├─ features/      home · discover · carousel · detail · compare
├─ shared/        ui, motion tokens, hooks
└─ styles/        design tokens (CSS variables)
```

- **Catalog** is authored compactly in `src/data/catalogData.ts`; intensities, accords and each bottle's accent are **derived** in the builder (`src/data/perfumes.ts`) — no hand-maintained accord tables to drift.
- **Integrity** is enforced by `scripts/validate-catalog.mjs` (every note id and dupe link must resolve).
- **Bottle images** cover 370 of 382 perfumes. The journal and comparison captions link to the full-size files so readers can see the original colours and zoom in. Nine illustrated entries link to product pages with photos. Three unconfirmed listings have illustrations only. The illustrated bottles use shape for concentration and colour for the leading family. Blender sources live in `scripts/bottles/`.
- **Landing** (`src/features/home/`) defines the family copy and dye curves in `editions.ts`, sequences the cap, spray and turn in `atomizer.ts`, `Vapour.tsx` and `FlaconTurn.tsx`, and draws the liquid in `liquid.ts`. It uses `public/editions/`. The former `public/landing/` sequences are retained for reference and are no longer requested.
- **Product banner** (`src/features/banner/`, shown at `/#/banner` for embedding): one flacon that turns into four perfumes. 144 rendered frames in `public/banner/`, played by a timer or dragged by hand. Videos and stills for sharing are in `assets/banners/sillage-turn/`. To change the perfumes, edit `STOPS` in the component and the shapes and labels in `scripts/bottles/morph.py` and `labels.mjs`, then render again, encode with `banner-frames.mjs` and record with `record-banner.mjs`. When embedding `/#/banner`, give it at least 600px of height.
- **Tokens** (`src/styles/tokens.css`) come in three layers: raw values, what they are for, and per component. Components never read the first layer.

## Getting started

```bash
npm ci
npm run dev          # http://localhost:5173
npm run lint
npm test
npm run build        # type-check + production build
node scripts/validate-catalog.mjs   # validate catalog integrity
```

## GitHub Pages

Pushes to `main` build and deploy with GitHub Actions on `ubuntu-latest`. If a runner pool is unavailable, choose **Deploy to GitHub Pages** under Actions and run the workflow on `main` with another standard hosted runner. The same catalog checks, tests, type check and subpath build run on each platform. A new run supersedes an older pending deployment.

## Rebuilding the four studio bottles

The finished WebP files and nozzle coordinates are included in the project. The app runs without Blender. To regenerate the stills, angle sheets, atomizer parts and light plate, use Blender 5 with Cycles, FFmpeg, cwebp and Playwright Chromium on your path.

```bash
workdir="$(mktemp -d)"
node scripts/bottles/editions.mjs "$workdir"
blender -b --python-exit-code 1 -P scripts/bottles/tide.py -- "$workdir/tide.png" 2560 92
cwebp -quiet -m 6 -q 91 "$workdir/tide.png" -o public/editions/tide.webp
cwebp -quiet -m 6 -q 70 -resize 232 0 "$workdir/tide.png" -o src/features/home/tide-preview.webp
```

Keep `src/features/home/angles.json` and its `angles-touch.json` subset aligned with the six-column turn sheets. To rebuild just the touch sheets from existing renders, run `node scripts/bottles/editions.mjs "$workdir" --touch`. The Blender script records nozzle locations and stroke vectors in camera coordinates. The build script collects these in `src/features/home/nozzles.json` for the plume and shader.

## Browser checks

After installing the Playwright browsers with `npx playwright install chromium webkit`, run the following commands from the project root.

```bash
npm run test:ui
SILLAGE_BROWSER=webkit npm run test:ui
```

The script starts a local Vite server and saves all four Home scenes, the Home gallery, Discover, Library, Journal, Scent profile and Grid screenshots under `.playwright-mcp/sillage/` at 320, 375, 414, 768, 1024, 1280, 1440 and 1920 pixels. It checks the bottle position during and after a gesture, touch feedback requests, horizontal wheel gestures, controls, spray, overflow, keyboard, search and motion preferences. Review the images for spacing and legibility.

Set `SILLAGE_WIDTHS=320,1280` to check a subset, `SILLAGE_SCREENSHOTS` to change the output folder, or `SILLAGE_PREVIEW_URL` to test an already running build including its base path and trailing slash.

## Credits & licensing

- **Product images** include 338 unmodified files from Max Skobeev’s [doevent/perfume](https://huggingface.co/datasets/doevent/perfume/tree/9d2db452d8f0d649c4bfb0189a2fcc5282028a3c) collection. The dataset carries an MIT label and supplies no individual photographer credits or separate photo rights. See the [notice](public/bottles/catalog/NOTICE.txt) and [source records](public/bottles/catalog/sources.csv). Packaging may differ by vintage or size.
- **Individual photographs** include 32 images from Wikimedia Commons and Flickr placed on the site's backdrop. Their credits and source links are in `src/data/photoCredits.ts` and on the Credits page. Share-alike pictures stay under their original licence.
- **Interface components:** GlareHover, RubberSegment, DepthCarousel and AccordionGallery are adapted from [React Bits](https://reactbits.dev) by David Haz, MIT + Commons Clause (`src/shared/reactbits/LICENSE.md`).
- **Catalog data:** curated hand-authored core, expanded with a normalized import from the [Parfumo Perfume Database 59k](https://www.kaggle.com/datasets/ibrahimqasimi/parfumo-perfume-database-59k-fragrances) (Kaggle, CC0) — reputable houses only, full pyramids, strong community engagement. Popularity shortlist originally informed by the [Kaggle "Perfume Dataset"](https://www.kaggle.com/datasets/ayushghawana/perfume-dataset) (CC BY 4.0).
- Fragrance names and brands are referenced for editorial/educational purposes; trademarks belong to their respective owners.

🤖 Built with [Claude Code](https://claude.com/claude-code).
