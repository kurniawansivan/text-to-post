import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { extractKeywords } from "./stopwords.id.js";
import { toVisualQuery } from "./visualTerms.id-en.js";

function slidesFromScript(rawSlides) {
  return rawSlides.map((slide, index) => {
    if (!slide.text) throw new Error(`slides[${index}] butuh field "text"`);
    const type = slide.type === "video" ? "video" : "image";
    // ==word== highlight markers are display-only decoration (same convention
    // as the reel pipeline); strip before keyword extraction.
    const cleanText = slide.text.replace(/==/g, "");
    const keywords = extractKeywords(cleanText);
    return {
      index,
      type,
      // Optional headline; when present, `text` renders as smaller body copy
      // under it. Both support ==word== amber-highlight markers.
      title: slide.title || null,
      text: slide.text,
      // Manual override wins; otherwise auto-translate ID keywords -> EN query.
      query: slide.visualQuery || toVisualQuery(keywords),
      badge: slide.badge || null,
      // Optional range-bar chart rendered inside the card (image slides only):
      // { max, rows: [{ label, low, high }], note? } -- values in ribu rupiah.
      chart: slide.chart || null,
      // Optional nudge line bottom-right in the card, e.g. "Geser →".
      hint: slide.hint || null,
      // Only relevant for type "video" -- how many seconds of background clip
      // to render (silent loop, no VO/whisper needed for a carousel post).
      duration: type === "video" ? slide.duration || 6 : null,
    };
  });
}

// Reads a carousel script JSON: { slug, caption, slides: [...] }.
// Does not write anything to disk (see loadScriptToFile for that).
export function loadScript(inputPath, slugOverride) {
  const raw = readFileSync(resolve(inputPath), "utf8");
  const data = JSON.parse(raw);

  if (!data.slug && !slugOverride) {
    throw new Error('Script JSON butuh field "slug" (atau kasih slug lewat argumen --slug).');
  }
  if (!Array.isArray(data.slides) || data.slides.length === 0) {
    throw new Error('Script JSON butuh array "slides" dengan minimal 1 slide.');
  }

  return {
    slug: slugOverride || data.slug,
    slides: slidesFromScript(data.slides),
    // IG post caption (below the carousel) -- written verbatim to
    // output/<slug>-caption.txt at the end of the pipeline.
    caption: data.caption || "",
  };
}

export function loadScriptToFile(inputPath, slugOverride) {
  const { slug, slides, caption } = loadScript(inputPath, slugOverride);
  mkdirSync(resolve("remotion/public/timelines"), { recursive: true });
  const outPath = resolve("remotion/public/timelines", `${slug}.slides.json`);
  writeFileSync(outPath, JSON.stringify({ slug, slides, caption }, null, 2));
  return { slug, slides, caption, outPath };
}
