import "dotenv/config";
import { readFileSync, writeFileSync, mkdirSync, existsSync, createWriteStream } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { parseMedia } from "@remotion/media-parser";

const PEXELS_API_KEY = process.env.PEXELS_API_KEY;

function pickPhotoFile(photo) {
  return photo.src.large2x || photo.src.large || photo.src.original;
}

function pickVideoFile(video) {
  // Portrait, HD not 4K -- keeps cached files small, matches carousel aspect.
  const portrait = video.video_files.filter((f) => f.height > f.width);
  const candidates = portrait.length ? portrait : video.video_files;
  const hd = candidates.filter((f) => f.width >= 720 && f.width <= 1080);
  const pool = hd.length ? hd : candidates;
  return pool.sort((a, b) => b.width - a.width)[0];
}

async function searchPhotos(query, perPage = 5) {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=${perPage}`;
  const res = await fetch(url, { headers: { Authorization: PEXELS_API_KEY } });
  if (!res.ok) {
    throw new Error(`Pexels photo search gagal (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function searchVideos(query, perPage = 5) {
  const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=${perPage}`;
  const res = await fetch(url, { headers: { Authorization: PEXELS_API_KEY } });
  if (!res.ok) {
    throw new Error(`Pexels video search gagal (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function downloadTo(url, destPath) {
  const res = await fetch(url);
  if (!res.ok || !res.body) {
    throw new Error(`Download gagal (${res.status}): ${url}`);
  }
  await pipeline(Readable.fromWeb(res.body), createWriteStream(destPath));
}

async function probeDuration(filePath) {
  try {
    const { durationInSeconds } = await parseMedia({ src: filePath, fields: { durationInSeconds: true } });
    return durationInSeconds;
  } catch (err) {
    console.warn(`  gagal probe durasi video (${err.message}) -- loop dilewati buat slide ini`);
    return null;
  }
}

async function main() {
  const [, , slugArg] = process.argv;
  if (!slugArg) {
    console.error("Pakai: node pipeline/fetchAssets.js <slug>");
    process.exit(1);
  }
  if (!PEXELS_API_KEY) {
    console.error("PEXELS_API_KEY kosong. Isi dulu di .env (lihat .env.example).");
    process.exit(1);
  }

  const slidesPath = resolve("remotion/public/timelines", `${slugArg}.slides.json`);
  const slidesFile = JSON.parse(readFileSync(slidesPath, "utf8"));
  const { slug, slides } = slidesFile;

  const relCacheDir = `asset-cache/${slug}`;
  const cacheDir = resolve("remotion/public", relCacheDir);
  mkdirSync(cacheDir, { recursive: true });

  for (const slide of slides) {
    const query = slide.query;
    const hash = createHash("sha1").update(query).digest("hex").slice(0, 10);
    const isVideo = slide.type === "video";
    const fileName = `slide-${slide.index}-${hash}.${isVideo ? "mp4" : "jpg"}`;
    const destPath = resolve(cacheDir, fileName);
    const relAsset = `${relCacheDir}/${fileName}`;

    if (existsSync(destPath)) {
      console.log(`slide ${slide.index}: cache hit -> ${relAsset}`);
      slide.asset = relAsset;
      if (isVideo) slide.sourceDurationSeconds = await probeDuration(destPath);
      continue;
    }

    console.log(`slide ${slide.index} (${slide.type}): cari "${query}"`);

    if (isVideo) {
      const results = await searchVideos(query);
      const file = results.videos?.length ? pickVideoFile(results.videos[0]) : null;
      if (!file) {
        console.warn(`  tidak ada hasil video buat "${query}" -- isi manual atau ganti visualQuery`);
        slide.asset = null;
        continue;
      }
      await downloadTo(file.link, destPath);
      console.log(`  -> ${relAsset} (${file.width}x${file.height})`);

      // Pexels clips rarely match our requested slide duration exactly --
      // probing the real length lets VideoSlide.tsx loop it seamlessly with
      // Remotion's <Loop> instead of freezing on the last frame if it's
      // shorter than the slide's duration.
      slide.sourceDurationSeconds = await probeDuration(destPath);
    } else {
      const results = await searchPhotos(query);
      if (!results.photos?.length) {
        console.warn(`  tidak ada hasil foto buat "${query}" -- isi manual atau ganti visualQuery`);
        slide.asset = null;
        continue;
      }
      await downloadTo(pickPhotoFile(results.photos[0]), destPath);
      console.log(`  -> ${relAsset}`);
    }

    slide.asset = relAsset;
  }

  writeFileSync(slidesPath, JSON.stringify({ ...slidesFile, slug, slides }, null, 2));
  console.log("Selesai. Slide tanpa asset perlu diisi manual sebelum render.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
