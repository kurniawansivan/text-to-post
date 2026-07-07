import { Composition, Still } from "remotion";
import { Slide, SlideProps } from "./Slide";
import { VideoSlide, VideoSlideProps } from "./VideoSlide";

const emptySlide: SlideProps = {
  title: null,
  text: "",
  badge: null,
  chart: null,
  hint: null,
  imageSrc: "",
  width: 1080,
  height: 1350,
  slideNumber: 1,
  slideTotal: 1,
};

const emptyVideoSlide: VideoSlideProps = {
  title: null,
  text: "",
  badge: null,
  hint: null,
  videoSrc: "",
  width: 1080,
  height: 1350,
  fps: 30,
  durationInFrames: 180,
  loopDurationInFrames: 180,
  slideNumber: 1,
  slideTotal: 1,
};

// Props are passed in wholesale via --props=<path-to-json> (Remotion's CLI
// accepts a JSON file path there, not just inline JSON) -- generate.js
// writes one props file per slide, no fs reads inside the bundle.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Still
        id="Slide"
        component={Slide}
        width={emptySlide.width}
        height={emptySlide.height}
        defaultProps={emptySlide}
        calculateMetadata={async ({ props }) => ({ width: props.width, height: props.height })}
      />
      <Composition
        id="VideoSlide"
        component={VideoSlide}
        durationInFrames={emptyVideoSlide.durationInFrames}
        fps={emptyVideoSlide.fps}
        width={emptyVideoSlide.width}
        height={emptyVideoSlide.height}
        defaultProps={emptyVideoSlide}
        calculateMetadata={async ({ props }) => ({
          durationInFrames: props.durationInFrames,
          fps: props.fps,
          width: props.width,
          height: props.height,
        })}
      />
    </>
  );
};
