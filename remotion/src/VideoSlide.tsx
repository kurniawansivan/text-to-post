import { Loop, OffthreadVideo } from "remotion";
import { CaptionCard } from "./CaptionCard";
import { resolveSrc } from "./resolveSrc";

export type VideoSlideProps = {
  title: string | null;
  text: string;
  badge: string | null;
  hint: string | null;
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
  title,
  text,
  badge,
  hint,
  videoSrc,
  durationInFrames,
  loopDurationInFrames,
  slideNumber,
  slideTotal,
}) => {
  return (
    <CaptionCard
      background={
        <Loop durationInFrames={loopDurationInFrames || durationInFrames}>
          <OffthreadVideo src={resolveSrc(videoSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </Loop>
      }
      title={title}
      text={text}
      badge={badge}
      chart={null}
      hint={hint}
      slideNumber={slideNumber}
      slideTotal={slideTotal}
    />
  );
};
