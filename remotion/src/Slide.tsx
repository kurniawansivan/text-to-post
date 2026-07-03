import { Img } from "remotion";
import { CaptionCard } from "./CaptionCard";
import { resolveSrc } from "./resolveSrc";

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
    <CaptionCard
      background={<Img src={resolveSrc(imageSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      kicker="Pustaka Sukses · Karyawan AI"
      text={text}
      badge={badge}
      slideNumber={slideNumber}
      slideTotal={slideTotal}
    />
  );
};
