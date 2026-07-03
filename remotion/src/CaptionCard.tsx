import { AbsoluteFill } from "remotion";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/SpaceMono";
import { BRAND } from "./brand";

const { fontFamily: jakarta } = loadJakarta();
const { fontFamily: mono } = loadMono();

// Inline SVG feTurbulence noise instead of the ffmpeg-baked PNG frames the
// reel pipeline uses (see auto-generate/GrainOverlay.tsx) -- same "not flat
// stock footage" texture without an asset-generation step, since this
// pipeline has no build/render prep stage before Remotion runs.
const NOISE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"
)}`;

export type CaptionCardProps = {
  // The background layer (Img or a looping OffthreadVideo) -- CaptionCard
  // owns everything on top of it (vignette, grain, card, counter) so
  // Slide.tsx/VideoSlide.tsx only differ in what fills this slot.
  background: React.ReactNode;
  kicker: string;
  text: string;
  badge: string | null;
  slideNumber: number;
  slideTotal: number;
};

export const CaptionCard: React.FC<CaptionCardProps> = ({
  background,
  kicker,
  text,
  badge,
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
          left: "7%",
          right: "7%",
          top: "8%",
          backgroundColor: BRAND.colors.cream,
          borderRadius: 28,
          padding: "6% 7% 7%",
          boxShadow: "0 24px 48px rgba(10, 20, 16, 0.35)",
          borderLeft: `7px solid ${BRAND.colors.amber}`,
        }}
      >
        <div
          style={{
            fontFamily: mono,
            fontSize: "2.1vw",
            letterSpacing: 2,
            color: BRAND.colors.teal,
            textTransform: "uppercase",
            marginBottom: "5%",
          }}
        >
          {kicker}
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
              padding: "1.6% 3.2%",
              borderRadius: 6,
              textTransform: "uppercase",
              marginBottom: "5%",
            }}
          >
            {badge}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: jakarta,
            fontWeight: 800,
            fontSize: "5.6vw",
            lineHeight: 1.28,
            color: BRAND.colors.ink,
          }}
        >
          {text}
        </div>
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
