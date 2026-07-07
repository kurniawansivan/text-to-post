# Pustaka Sukses — Text to Post

Tool otomasi buat rakit **carousel/slider post** Instagram (@pustaka.sukses) dari script JSON: beberapa slide gambar + 1 slide video, tiap slide ada text caption di atasnya, bercerita lewat urutan slide (hook → isi → CTA). Render lokal (Remotion), asset background dari Pexels (gratis), **satu command** buat seluruh flow.

Beda sama [`auto-generate`](../auto-generate) (reel 9:16 dengan voiceover + kinetic caption per-kata): project ini outputnya carousel post statis (JPG per slide + 1 MP4 pendek tanpa suara), jadi gak butuh voiceover, whisper alignment, atau Karya mascot. Lebih ringan.

## Prasyarat

- Node.js, ffmpeg (dipakai Remotion buat render video slide)
- `PEXELS_API_KEY` — daftar gratis di [pexels.com/api](https://www.pexels.com/api/), isi ke `.env` (copy dari `.env.example`). Ini satu-satunya API key yang dibutuhkan, semuanya gratis.

```
cp .env.example .env
# isi PEXELS_API_KEY=xxxxx di .env
npm install
```

## Struktur folder

```
pipeline/
  script.example.json       contoh format script JSON (slide per slide)
  generate.js                *** satu command orchestrator, jalanin ini ***
  loadScript.js               load script JSON -> slides
  fetchAssets.js                cari & download background Pexels per slide (foto utk image, video utk video)
  buildTimeline.js               gabung slides + dimensi ratio -> render.json
  staticServer.js                 static server lokal buat serve asset ke render
remotion/
  src/                       komposisi (Slide.tsx = still, VideoSlide.tsx = video, Root.tsx)
  public/
    timelines/               *.slides.json & *.render.json (di-generate tiap run, gitignored)
    asset-cache/<slug>/      hasil download Pexels per post (gitignored)
output/                      hasil render final (.jpg, .mp4, caption.txt, gitignored)
```

## Cara pakai — satu command

**1. Tulis script sebagai JSON** (lihat [pipeline/script.example.json](pipeline/script.example.json)):

```json
{
  "slug": "post1",
  "caption": "Komen aja dulu ya 😄\n\n#karyawanai #skillai",
  "slides": [
    {
      "title": "Hook dengan ==highlight== amber.",
      "text": "Body copy pendukung di bawah judul.",
      "hint": "Geser →",
      "visualQuery": "person looking at phone smiling"
    },
    { "type": "video", "text": "Slide video, bikin penasaran.", "duration": 6 },
    {
      "title": "Slide data/tabel",
      "text": "Pengantar singkat:",
      "chart": {
        "max": 300,
        "rows": [{ "label": "LAYANAN A", "low": 75, "high": 150 }],
        "note": "Patokan umum, bukan janji penghasilan."
      }
    },
    { "text": "Follow buat lanjutannya." }
  ]
}
```

Field level-script:
- `slug` (wajib) — dipakai buat nama file cache & output.
- `caption` (opsional) — teks caption post IG (ditulis ke `output/<slug>-caption.txt`, tinggal copy-paste pas upload).

Field per slide:
- `text` (wajib) — teks di dalam card. Tanpa `title`, ini jadi headline besar; dengan `title`, ini jadi body copy di bawahnya.
- `title` (opsional) — headline besar di card, `text` turun jadi body copy. Dua-duanya support marker `==kata==` → blok highlight amber.
- `type` (opsional) — `"image"` (default) atau `"video"`. Biasanya 1 slide video per post (sesuai konsep di brief: beberapa gambar + 1 video).
- `visualQuery` (opsional) — query pencarian background Pexels manual (Inggris lebih akurat). Kosongkan buat auto-translate dari `text` (ID→EN, terbatas, cek hasilnya, timpa manual kalau meleset).
- `chart` (opsional, slide image aja) — `{ max, rows: [{ label, low, high }], note? }`, angka dalam ribu rupiah. Render jadi range-bar chart di dalam card (mis. tabel harga). Framing angka wajib "patokan umum/mulai dari" (taruh di `note`), bukan klaim penghasilan.
- `hint` (opsional) — teks kecil amber kanan-bawah card, mis. `"Geser →"` di slide hook.
- `badge` (opsional, jarang dipakai) — label kecil di dalam card, di atas teks utama, mis. `"FAKTA"`. Default-nya dikosongin — header akun di card udah cukup buat identitas, tag per-slide kayak "PAKET 1"/"CTA" biasanya cuma bikin ramai tanpa nambah informasi.
- `duration` (opsional, cuma buat `type: "video"`) — detik durasi slide video, default 6. Clip Pexels yang durasinya lebih pendek di-loop otomatis (durasi asli di-probe lewat `@remotion/media-parser`, dipakai Remotion `<Loop>`).

Jumlah slide bebas, tinggal nambah/kurangin elemen array.

**2. Jalankan satu command:**
```
node pipeline/generate.js path/ke/script.json
```
Ini otomatis: load script → fetch background (Pexels foto/video per slide) → build timeline → render tiap slide image jadi JPG, slide video jadi MP4 pendek (silent loop, tanpa VO) → `output/<slug>-slide-1.jpg`, `-slide-2.mp4`, dst, plus `output/<slug>-caption.txt`.

Opsi lain: `--slug nama` (override slug dari JSON), `--fps` (default 30), `--ratio 4:5|1:1|9:16` (default `4:5`, ukuran standar carousel feed IG).

**3. Preview interaktif (opsional)** — `npm run studio` buka Remotion Studio, cek tiap slide manual sebelum render final (props kosong duluan, pakai `--props` di UI Remotion buat load salah satu file `remotion/public/timelines/<slug>-slide-N.slide.json` hasil generate).

## Kenapa ada static server

Sama kayak di `auto-generate`: `remotion render`/`still` bawaan copy folder `public/` ke temp dir tiap render, dan asset pertama yang diminta konsisten 404 karena diminta sebelum copy kelar. `generate.js` jalanin static server sendiri (`pipeline/staticServer.js`) dan render ambil asset dari situ. Render manual langsung pakai `npx remotion render`/`still` (bukan lewat `generate.js`) bisa nemuin bug ini lagi.

## Kenapa gak ada voiceover/whisper

Carousel post gak butuh audio narasi tersinkron — slide video-nya silent loop, caption-nya statis (bukan kinetic per-kata). Itu sebabnya pipeline ini gak punya `align.py`/faster-whisper kayak `auto-generate`: lebih simpel, gak butuh Python venv sama sekali.

## Desain slide

Tiap slide: foto/video background full-bleed, lalu **card putih (cream) melayang** di sepertiga atas frame — bukan teks langsung di atas foto. Isi card, dari atas:
- **Header ala post IG** — avatar robot @pustaka.sukses (digambar inline SVG, niru foto profil asli — gak butuh file gambar) + nama akun + tagline "Pustaka Sukses | Karyawan AI". Sengaja tanpa centang verified palsu.
- **Headline + body** (`title` + `text`) dengan highlight amber `==kata==`.
- **Chart range-bar** opsional buat slide data/tabel harga.
- **Hint** opsional ("Geser →") kanan-bawah card.

Kenapa card, bukan text-on-photo:
- **Selalu kebaca** — kontras teks gak lagi tergantung terang/gelapnya foto Pexels yang kepilih.
- **Aman dari overlay IG** — card di sepertiga atas, jauh dari tepi bawah yang sering ketutup dot-indicator IG pas dibuka full-screen/lightbox.
- Ditambah vignette halus + film-grain (inline SVG, gak butuh generate PNG kayak `auto-generate`) biar gak flat, dan counter chip `N/total` pojok kanan bawah (chip solid, bukan teks tipis, tetap kebaca di background apapun).

Semua chrome ini ada di satu tempat: `remotion/src/CaptionCard.tsx`, dipakai bareng oleh `Slide.tsx` (image) dan `VideoSlide.tsx` (video) — biar konsisten, gak perlu ubah dua file kalau mau ubah tampilan.

## Brand

Reuse warna & font dari `auto-generate` (`remotion/src/brand.ts`): Teal `#0E6E5B`, Teal Deep `#0A4A3E`, Amber `#D79A2B`, Cream `#FBF8F1`, Ink `#16201C`. Plus Jakarta Sans (headline), Space Mono (kicker/badge/counter).

## Aturan brand (wajib diikuti tiap generate)

- Tidak ada bukti/testimoni palsu, tidak ada klaim instan/tanpa usaha.
- Kalau ngasih angka harga/rate: framing-nya "umumnya"/"mulai dari" (panduan pasar umum), bukan klaim penghasilan pribadi/testimoni — dan jangan dikosongin jadi placeholder, isi angka yang masuk akal.
- CTA satu aksi per post, bukan dua.
- Teks layar dirender Remotion (presisi), bukan AI image gen.
