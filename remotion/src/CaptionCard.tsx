import { AbsoluteFill } from "remotion";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/SpaceMono";
import { BRAND } from "./brand";

const { fontFamily: jakarta } = loadJakarta();
const { fontFamily: mono } = loadMono();

// Account identity shown in the card header, styled like an IG post header
// (avatar + account name + tagline). Hardcoded on purpose: this repo is
// single-brand (see CLAUDE.md), and the header is brand chrome, not content.
const ACCOUNT_NAME = "pustaka.sukses";
const ACCOUNT_TAGLINE = "Pustaka Sukses | Karyawan AI";

// Inline SVG feTurbulence noise instead of the ffmpeg-baked PNG frames the
// reel pipeline uses (see auto-generate/GrainOverlay.tsx) -- same "not flat
// stock footage" texture without an asset-generation step, since this
// pipeline has no build/render prep stage before Remotion runs.
const NOISE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"
)}`;

// SVG recreation of the @pustaka.sukses profile picture (teal circle, cream
// robot head, amber eyes/antenna, star badge) -- drawn inline so the avatar
// is resolution-independent and the repo needs no image asset for it. If the
// real profile picture changes, redraw here.
const Avatar: React.FC<{ size: string }> = ({ size }) => (
  <svg viewBox="0 0 100 100" style={{ width: size, height: size, flexShrink: 0 }}>
    <circle cx="50" cy="50" r="50" fill={BRAND.colors.tealDeep} />
    <circle cx="50" cy="50" r="43" fill="none" stroke={BRAND.colors.amber} strokeWidth="1.6" opacity="0.75" />
    <line x1="50" y1="19" x2="50" y2="27" stroke={BRAND.colors.cream} strokeWidth="2.5" />
    <circle cx="50" cy="16" r="4" fill={BRAND.colors.amber} />
    <rect x="27" y="27" width="46" height="31" rx="10" fill={BRAND.colors.cream} />
    <circle cx="40" cy="41" r="4.6" fill={BRAND.colors.amber} />
    <circle cx="60" cy="41" r="4.6" fill={BRAND.colors.amber} />
    <path d="M43 49 Q50 55 57 49" stroke={BRAND.colors.teal} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <rect x="33" y="61" width="34" height="28" rx="9" fill={BRAND.colors.teal} />
    <circle cx="50" cy="74" r="7.5" fill={BRAND.colors.cream} />
    <path d="M50 68.5 L51.8 72.2 L55.5 74 L51.8 75.8 L50 79.5 L48.2 75.8 L44.5 74 L48.2 72.2 Z" fill={BRAND.colors.amber} />
  </svg>
);

// ==word== markers render as an amber highlight block (ink text) -- same
// author-facing convention as the reel pipeline's kinetic captions, applied
// statically here. Markers are content emphasis, so they live in the script
// JSON, not in the component.
const renderMarkup = (text: string) => {
  return text.split(/(==[^=]+==)/g).map((part, i) =>
    part.startsWith("==") && part.endsWith("==") ? (
      <span
        key={i}
        style={{
          backgroundColor: BRAND.colors.amber,
          color: BRAND.colors.ink,
          borderRadius: 8,
          padding: "0% 1.2%",
          boxDecorationBreak: "clone",
          WebkitBoxDecorationBreak: "clone",
        }}
      >
        {part.slice(2, -2)}
      </span>
    ) : (
      part
    )
  );
};

export type ChartRow = { label: string; low: number; high: number };
export type ChartData = {
  // Values are in ribu rupiah (75 = Rp75rb); max sets the bar scale.
  unit?: string;
  max: number;
  rows: ChartRow[];
  note?: string;
};

const RangeChart: React.FC<{ chart: ChartData }> = ({ chart }) => (
  <div style={{ marginTop: "6%" }}>
    {chart.rows.map((row, i) => {
      const left = (row.low / chart.max) * 100;
      const width = ((row.high - row.low) / chart.max) * 100;
      return (
        <div key={i} style={{ marginBottom: i === chart.rows.length - 1 ? 0 : "5.5%" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: "2.2%",
            }}
          >
            <span style={{ fontFamily: mono, fontSize: "2vw", letterSpacing: 0.5, color: "rgba(22,32,28,0.72)" }}>
              {row.label}
            </span>
            <span style={{ fontFamily: jakarta, fontWeight: 800, fontSize: "2.5vw", color: BRAND.colors.teal }}>
              Rp{row.low}–{row.high}rb
            </span>
          </div>
          <div
            style={{
              position: "relative",
              height: "1.6vw",
              borderRadius: 999,
              backgroundColor: "rgba(22,32,28,0.08)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: `${left}%`,
                width: `${width}%`,
                top: 0,
                bottom: 0,
                borderRadius: 999,
                background: `linear-gradient(90deg, ${BRAND.colors.teal}, ${BRAND.colors.tealDeep})`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: `calc(${left + width}% - 0.8vw)`,
                top: "50%",
                transform: "translateY(-50%)",
                width: "1.6vw",
                height: "1.6vw",
                borderRadius: "50%",
                backgroundColor: BRAND.colors.amber,
              }}
            />
          </div>
        </div>
      );
    })}
    {chart.note ? (
      <div
        style={{
          marginTop: "6%",
          fontFamily: mono,
          fontSize: "1.8vw",
          lineHeight: 1.5,
          color: "rgba(22,32,28,0.55)",
        }}
      >
        {chart.note}
      </div>
    ) : null}
  </div>
);

export type CaptionCardProps = {
  // The background layer (Img or a looping OffthreadVideo) -- CaptionCard
  // owns everything on top of it (vignette, grain, card, counter) so
  // Slide.tsx/VideoSlide.tsx only differ in what fills this slot.
  background: React.ReactNode;
  // With `title`, `text` renders as smaller body copy under it; without,
  // `text` itself is the big headline. Both accept ==highlight== markers.
  title: string | null;
  text: string;
  badge: string | null;
  chart: ChartData | null;
  // Small nudge line at the card's bottom-right, e.g. "Geser →" on the hook.
  hint: string | null;
  slideNumber: number;
  slideTotal: number;
};

export const CaptionCard: React.FC<CaptionCardProps> = ({
  background,
  title,
  text,
  badge,
  chart,
  hint,
  slideNumber,
  slideTotal,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.colors.tealDeep }}>
      {background}

      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 45%, rgba(22,32,28,0) 55%, rgba(22,32,28,0.5) 100%)",
        }}
      />
      <AbsoluteFill style={{ backgroundImage: `url("${NOISE_SVG}")`, opacity: 0.05, mixBlendMode: "overlay" }} />

      {/* Solid card, not text-on-photo -- legible regardless of what the
          background photo/video looks like, and doubles as the "box text"
          look from the reference post. Sits in the top third so it's never
          near the bottom edge IG's own pagination-dot overlay can cover. */}
      <div
        style={{
          position: "absolute",
          left: "6%",
          right: "6%",
          top: "6%",
          backgroundColor: BRAND.colors.cream,
          borderRadius: 30,
          padding: "5.5% 6.5% 6.5%",
          boxShadow: "0 24px 48px rgba(10, 20, 16, 0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "3.5%", marginBottom: "5.5%" }}>
          <Avatar size="8.5vw" />
          <div>
            <div style={{ fontFamily: jakarta, fontWeight: 800, fontSize: "2.9vw", color: BRAND.colors.ink }}>
              {ACCOUNT_NAME}
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: "1.9vw",
                letterSpacing: 0.5,
                color: BRAND.colors.teal,
                marginTop: "1.5%",
              }}
            >
              {ACCOUNT_TAGLINE}
            </div>
          </div>
        </div>

        {badge ? (
          <div
            style={{
              display: "inline-block",
              fontFamily: mono,
              fontSize: "1.9vw",
              letterSpacing: 1,
              color: BRAND.colors.ink,
              backgroundColor: BRAND.colors.amber,
              padding: "1.4% 3%",
              borderRadius: 6,
              textTransform: "uppercase",
              marginBottom: "4.5%",
            }}
          >
            {badge}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: jakarta,
            fontWeight: 800,
            fontSize: title ? "4.9vw" : "5.2vw",
            lineHeight: 1.25,
            color: BRAND.colors.ink,
          }}
        >
          {renderMarkup(title ?? text)}
        </div>

        {title ? (
          <div
            style={{
              marginTop: "4%",
              fontFamily: jakarta,
              fontWeight: 600,
              fontSize: "3.2vw",
              lineHeight: 1.5,
              color: "rgba(22,32,28,0.82)",
            }}
          >
            {renderMarkup(text)}
          </div>
        ) : null}

        {chart ? <RangeChart chart={chart} /> : null}

        {hint ? (
          <div
            style={{
              marginTop: "5%",
              textAlign: "right",
              fontFamily: mono,
              fontSize: "2.1vw",
              letterSpacing: 1,
              color: BRAND.colors.amber,
            }}
          >
            {hint}
          </div>
        ) : null}
      </div>

      <div
        style={{
          position: "absolute",
          right: "6%",
          bottom: "6%",
          fontFamily: mono,
          fontSize: "2vw",
          color: BRAND.colors.ink,
          backgroundColor: BRAND.colors.cream,
          padding: "1.6% 3.4%",
          borderRadius: 999,
          boxShadow: "0 8px 20px rgba(10, 20, 16, 0.3)",
        }}
      >
        {slideNumber}/{slideTotal}
      </div>
    </AbsoluteFill>
  );
};
