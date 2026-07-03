import { AbsoluteFill, Img } from "remotion";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/SpaceMono";
import { BRAND } from "./brand";
import { resolveSrc } from "./resolveSrc";

const { fontFamily: jakarta } = loadJakarta();
const { fontFamily: mono } = loadMono();

export type SlideProps = {
  text: string;
  badge: string | null;
  imageSrc: string;
  width: number;
  height: number;
  slideNumber: number;
  slideTotal: number;
};

export const Slide: React.FC<SlideProps> = ({ text, badge, imageSrc, slideNumber, slideTotal }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.colors.tealDeep }}>
      <Img src={resolveSrc(imageSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
