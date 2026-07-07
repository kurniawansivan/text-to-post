# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Automation tool for @pustaka.sukses. Turns a slide-by-slide JSON script into a finished Instagram carousel post: several image slides + one silent looping video slide, each with a rendered text caption baked in, plus a `caption.txt` for the post's own caption/hashtags. Background art for every slide comes from Pexels (free stock photos/videos) — no AI image generation, no voiceover, no whisper alignment. Rendering is local (Remotion), one command for the whole flow.

Sibling project [`../auto-generate`](../auto-generate) does the heavier reel pipeline (voiceover, whisper word-alignment, kinetic captions, Karya mascot). This repo is deliberately the lightweight counterpart for static/silent carousel posts — don't backport reel complexity here unless the brief actually changes to need synced narration.

## Commands

```
cp .env.example .env        # then fill PEXELS_API_KEY=xxxxx (free signup at pexels.com/api)
npm install
```

Full pipeline (the only command normally needed):
```
node pipeline/generate.js path/to/script.json
```
Does: load script → fetch background per slide (Pexels photo for `type: "image"`, Pexels video for `type: "video"`) → build timeline → render each image slide as a JPG still and the video slide as a short silent MP4 → `output/<slug>-slide-N.jpg`/`.mp4` + `output/<slug>-caption.txt`.

Flags: `--slug name` (override slug from JSON), `--fps` (default 30), `--ratio 4:5|1:1|9:16` (default `4:5`, standard IG feed carousel size — one ratio per run, not both like the reel pipeline).

```
npm run studio     # Remotion Studio, preview Slide/VideoSlide compositions manually
```

Individual pipeline steps also have npm scripts (`fetch-assets`, `build-timeline`) but normally only `node pipeline/generate.js` is run directly.

There is no lint/test suite in this repo.

## Architecture

### Pipeline stages (`pipeline/`, run in this order by `generate.js`)

1. **`loadScript.js`** — reads the input script JSON (`{ slug, caption, slides: [...] }`), auto-derives a Pexels search query per slide from Indonesian `text` via `extractKeywords`/`toVisualQuery` (`stopwords.id.js`/`visualTerms.id-en.js`, copied verbatim from `auto-generate` — same ID→EN concept map) when `visualQuery` isn't given, writes `remotion/public/timelines/<slug>.slides.json`.
2. **`fetchAssets.js`** — for each slide, downloads a background asset from Pexels: `/v1/search` (photos) for `type: "image"` slides, `/videos/search` for `type: "video"` slides. Caches to `remotion/public/asset-cache/<slug>/`, mutates the slides file in place with an `asset` relative path (same pattern as `fetchBroll.js` in the reel pipeline). For video slides, also probes the downloaded clip's real length via `@remotion/media-parser`'s `parseMedia` (`sourceDurationSeconds`) — Pexels clips are rarely exactly as long as the slide's requested `duration`.
3. **`buildTimeline.js`** — merges slides + chosen ratio's width/height into `<slug>.render.json`, the per-run render manifest. Only `type: "video"` slides get a `durationInFrames` (from `slide.duration` seconds × fps, default 6s) and a `loopDurationInFrames` (the probed source length in frames, capped to `durationInFrames`) — stills don't need either.
4. **`generate.js`** (orchestrator) — starts a local static server (`staticServer.js`) over `remotion/public`, points each slide's asset at that server, writes one Remotion props JSON per slide (`<slug>-slide-N.slide.json` or `.videoslide.json`), then shells out to `npx remotion still`/`render` per slide. Writes `caption` verbatim to `output/<slug>-caption.txt` at the end.

**Why the static server exists**: same race condition documented in `auto-generate` — `remotion render`/`still`'s own public-dir copy 404s on whichever asset is requested first in a run. `generate.js` runs its own static server and points asset URLs at it instead of relying on Remotion's copy mechanism. Rendering manually via `npx remotion still/render` directly (bypassing `generate.js`) can reintroduce this bug.

### Remotion compositions (`remotion/src/`)

- `CaptionCard.tsx` — shared chrome used by both `Slide.tsx` and `VideoSlide.tsx`: takes a `background` node (whatever fills the frame) plus `title`/`text`/`badge`/`chart`/`hint`/`slideNumber`/`slideTotal`, and renders the corner vignette, a subtle inline-SVG film-grain overlay (feTurbulence, no baked PNG frames needed unlike the reel pipeline's `GrainOverlay.tsx`), the floating cream caption card (solid background, not text-on-photo — legible regardless of what's behind it, and the "box text" look from the reference posts), and the `N/total` counter pill. Card sits in the top third specifically so it's never near the bottom edge, which IG's own pagination-dot overlay can cover in the expanded/lightbox view. Inside the card: an IG-post-style header (SVG-drawn @pustaka.sukses robot avatar + account name + tagline, hardcoded as brand chrome — redraw the `Avatar` component if the real profile picture changes), optional `title` headline with `text` as body copy under it (or `text` alone as the headline), `==word==` amber-highlight markers in either, an optional `chart` (horizontal range bars, values in ribu rupiah, for price-table/data slides), and an optional `hint` nudge line ("Geser →"). No fake verified-checkmark in the header — deliberate, don't add one.
- `Slide.tsx` (`Still`) — background `Img` (Pexels photo, `object-fit: cover`) passed into `CaptionCard`.
- `VideoSlide.tsx` (`Composition`) — background is `OffthreadVideo` wrapped in Remotion's `<Loop durationInFrames={loopDurationInFrames}>` (loops the real clip length so it doesn't freeze on the last frame if shorter than the slide's duration), passed into the same `CaptionCard`. `OffthreadVideo` never plays an audio track (frame-extraction only) — that alone is what keeps the slide silent, no mute prop or trick needed.
- `brand.ts` — copied verbatim from `auto-generate/remotion/src/brand.ts` (same pustaka.sukses palette: Teal `#0E6E5B`, Teal Deep `#0A4A3E`, Amber `#D79A2B`, Cream `#FBF8F1`, Ink `#16201C`). Keep in sync manually if the brand palette changes in either repo.
- `resolveSrc.ts` — resolves asset paths (local public-dir vs. static-server URL), identical to the reel pipeline's version.

All render props are driven by the JSON files `generate.js` writes into `remotion/public/timelines/` — the React components are pure renderers, not where slide/query logic lives.

`badge` is optional and rarely needed — a small amber pill inside the card, above the main text. Default to omitting it; the account header already carries the brand identity, and per-slide tags like "PAKET 1"/"CTA" read as clutter rather than information.

When a post's core deliverable is numbers (price table, comparison, benchmark), put them in one `chart` slide rather than spreading one number per text slide — that's the save-able slide. Chart numbers must be market-guidance framing ("patokan umum", "mulai dari"), never personal-income claims; put that framing in `chart.note`.

## Brand rules (apply to every generated script/post)

- No fake proof — no fake screenshots, income numbers, or testimonials.
- No instant-money / no-effort claims.
- Single CTA per post — never two competing calls to action.
- On-screen text is always rendered by Remotion (`Slide`/`VideoSlide`), never by AI image gen.

## Reference example

[pipeline/script.example.json](pipeline/script.example.json) is the format reference for a new script — 5 slides (hook → video slide → content → proof → CTA) plus a post `caption` with hashtags.
