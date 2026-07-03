import { AbsoluteFill, Loop, OffthreadVideo } from "remotion";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/SpaceMono";
import { BRAND } from "./brand";
import { resolveSrc } from "./resolveSrc";

const { fontFamily: jakarta } = loadJakarta();
const { fontFamily: mono } = loadMono();

export type VideoSlideProps = {
  text: string;
  badge: string | null;
  videoSrc: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  // Real probed length (in frames) of the downloaded clip -- used to loop
  // it seamlessly via <Loop> when it's shorter than durationInFrames.
  // Falls back to durationInFrames (no visible repeat) when probing failed.
  loopDurationInFrames: number;
  slideNumber: number;
  slideTotal: number;
};

// OffthreadVideo never plays an audio track (frame extraction only) --
// that's what keeps this slide silent without needing a mute prop/hack.
export const VideoSlide: React.FC<VideoSlideProps> = ({
  text,
  badge,
  videoSrc,
  durationInFrames,
  loopDurationInFrames,
  slideNumber,
  slideTotal,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.colors.tealDeep }}>
      <Loop durationInFrames={loopDurationInFrames || durationInFrames}>
        <OffthreadVideo src={resolveSrc(videoSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </Loop>
      <AbsoluteFill
        style={{
          background: `linear-gradient(to top, ${BRAND.colors.ink} 0%, rgba(22,32,28,0.55) 32%, rgba(22,32,28,0) 60%)`,
        }}
      />
      {badge ? (
        <div
          style={{
            position: "absolute",
            top: "5%",
            left: "6%",
            fontFamily: mono,
            fontSize: "2.6vw",
            letterSpacing: 2,
            color: BRAND.colors.ink,
            backgroundColor: BRAND.colors.amber,
            padding: "1.6% 3.2%",
            borderRadius: 6,
            textTransform: "uppercase",
          }}
        >
          {badge}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: "7%",
          right: "7%",
          bottom: "8%",
          fontFamily: jakarta,
          fontWeight: 800,
          fontSize: "6.4vw",
          lineHeight: 1.2,
          color: BRAND.colors.cream,
          textShadow: `0 3px 0 ${BRAND.colors.ink}`,
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          right: "6%",
          bottom: "3%",
          fontFamily: mono,
          fontSize: "2.2vw",
          color: BRAND.colors.cream,
          opacity: 0.85,
        }}
      >
        {slideNumber}/{slideTotal}
      </div>
    </AbsoluteFill>
  );
};
