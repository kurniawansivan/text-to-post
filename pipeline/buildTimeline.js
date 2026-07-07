import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

function parseArgs(argv) {
  const args = { fps: 30, width: 1080, height: 1350 };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--fps") args.fps = Number(argv[++i]);
    else if (a === "--width") args.width = Number(argv[++i]);
    else if (a === "--height") args.height = Number(argv[++i]);
    else positional.push(a);
  }
  args.slug = positional[0];
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.slug) {
    console.error("Pakai: node pipeline/buildTimeline.js <slug> [--fps 30] [--width 1080] [--height 1350]");
    process.exit(1);
  }

  const slidesPath = resolve("remotion/public/timelines", `${args.slug}.slides.json`);
  const { slug, slides, caption } = JSON.parse(readFileSync(slidesPath, "utf8"));

  const renderSlides = slides.map((slide) => {
    const durationInFrames = slide.type === "video" ? Math.round((slide.duration || 6) * args.fps) : null;
    // Source clip is almost never exactly `duration` seconds long -- loop it
    // in Remotion (<Loop> in VideoSlide.tsx) using its real probed length so
    // it doesn't freeze on the last frame if it's shorter than the slide.
    // Falls back to the slide's own duration (i.e. no visible loop) when the
    // probe failed or the clip is already long enough.
    const loopDurationInFrames =
      slide.type === "video" && slide.sourceDurationSeconds
        ? Math.min(durationInFrames, Math.round(slide.sourceDurationSeconds * args.fps))
        : durationInFrames;

    return {
      index: slide.index,
      type: slide.type,
      title: slide.title,
      text: slide.text,
      badge: slide.badge,
      chart: slide.chart,
      hint: slide.hint,
      asset: slide.asset,
      // Stills don't need a duration; video slides render for this many
      // frames (silent loop, no VO alignment -- see buildTimeline in the
      // reel pipeline this is modeled on for the version that needs audio
      // timing).
      durationInFrames,
      loopDurationInFrames,
    };
  });

  const renderPath = resolve("remotion/public/timelines", `${slug}.render.json`);
  writeFileSync(
    renderPath,
    JSON.stringify(
      { slug, caption, fps: args.fps, width: args.width, height: args.height, slides: renderSlides },
      null,
      2
    )
  );
  console.log(`Timeline ditulis -> ${renderPath}`);
}

main();
