import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { loadScriptToFile } from "./loadScript.js";
import { startStaticServer } from "./staticServer.js";

function parseArgs(argv) {
  const args = { fps: 30, ratio: "4:5" };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--slug") args.slug = argv[++i];
    else if (a === "--fps") args.fps = Number(argv[++i]);
    else if (a === "--ratio") args.ratio = argv[++i];
    else positional.push(a);
  }
  args.input = positional[0];
  return args;
}

// IG feed carousel ratios. 4:5 (1080x1350) is the default -- most screen
// real estate in-feed. Single ratio per run, unlike the reel pipeline's
// 9:16+4:5 pair, since a carousel post only ships one aspect.
const RATIO_DIMENSIONS = {
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
};

function run(cmd, cmdArgs, label) {
  console.log(`\n> ${label}`);
  const res = spawnSync(cmd, cmdArgs, { stdio: "inherit" });
  if (res.status !== 0) {
    throw new Error(`${label} gagal (exit ${res.status})`);
  }
}

// spawnSync blocks the event loop -- fine before the static server starts,
// but the render steps run concurrently with our in-process HTTP server
// (see staticServer.js) and need spawn/async so it can keep answering
// asset requests while `npx remotion` runs.
function runAsync(cmd, cmdArgs, label) {
  console.log(`\n> ${label}`);
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, cmdArgs, { stdio: "inherit" });
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`${label} gagal (exit ${code})`));
      else resolvePromise();
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input) {
    console.error("Pakai: node pipeline/generate.js <script.json> [--slug xxx] [--ratio 4:5|1:1|9:16]");
    process.exit(1);
  }
  const dims = RATIO_DIMENSIONS[args.ratio];
  if (!dims) throw new Error(`Ratio tidak dikenal: ${args.ratio} (pakai 4:5, 1:1, atau 9:16)`);

  const { slug, caption } = loadScriptToFile(args.input, args.slug);
  console.log(`Script dimuat -> slug "${slug}"`);

  run("node", ["pipeline/fetchAssets.js", slug], "Ambil asset (Pexels)");
  run(
    "node",
    [
      "pipeline/buildTimeline.js",
      slug,
      "--fps", String(args.fps),
      "--width", String(dims.width),
      "--height", String(dims.height),
    ],
    "Bangun timeline"
  );

  mkdirSync(resolve("output"), { recursive: true });
  const renderPath = resolve("remotion/public/timelines", `${slug}.render.json`);
  const timeline = JSON.parse(readFileSync(renderPath, "utf8"));
  const outPaths = [];

  const { server, baseUrl } = await startStaticServer(resolve("remotion/public"));
  try {
    for (const slide of timeline.slides) {
      const n = slide.index + 1;
      if (!slide.asset) {
        console.warn(`slide ${n}: tidak ada asset, dilewati -- isi manual di script lalu jalankan ulang.`);
        continue;
      }
      const assetUrl = `${baseUrl}/${slide.asset}`;

      if (slide.type === "video") {
        const propsPath = resolve("remotion/public/timelines", `${slug}-slide-${n}.videoslide.json`);
        writeFileSync(
          propsPath,
          JSON.stringify(
            {
              title: slide.title,
              text: slide.text,
              badge: slide.badge,
              hint: slide.hint,
              videoSrc: assetUrl,
              width: timeline.width,
              height: timeline.height,
              fps: timeline.fps,
              durationInFrames: slide.durationInFrames,
              loopDurationInFrames: slide.loopDurationInFrames,
              slideNumber: n,
              slideTotal: timeline.slides.length,
            },
            null,
            2
          )
        );
        const outPath = resolve("output", `${slug}-slide-${n}.mp4`);
        await runAsync(
          "npx",
          ["remotion", "render", "remotion/src/index.ts", "VideoSlide", outPath, `--props=${propsPath}`],
          `Render slide ${n} (video)`
        );
        outPaths.push(outPath);
      } else {
        const propsPath = resolve("remotion/public/timelines", `${slug}-slide-${n}.slide.json`);
        writeFileSync(
          propsPath,
          JSON.stringify(
            {
              title: slide.title,
              text: slide.text,
              badge: slide.badge,
              chart: slide.chart,
              hint: slide.hint,
              imageSrc: assetUrl,
              width: timeline.width,
              height: timeline.height,
              slideNumber: n,
              slideTotal: timeline.slides.length,
            },
            null,
            2
          )
        );
        const outPath = resolve("output", `${slug}-slide-${n}.jpg`);
        await runAsync(
          "npx",
          ["remotion", "still", "remotion/src/index.ts", "Slide", outPath, `--props=${propsPath}`],
          `Render slide ${n} (image)`
        );
        outPaths.push(outPath);
      }
    }
  } finally {
    server.close();
  }

  const captionPath = resolve("output", `${slug}-caption.txt`);
  writeFileSync(captionPath, caption || "");
  outPaths.push(captionPath);

  console.log(`\nSelesai -> ${outPaths.join(", ")}`);
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});
