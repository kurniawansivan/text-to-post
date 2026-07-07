import { Img } from "remotion";
import { CaptionCard, ChartData } from "./CaptionCard";
import { resolveSrc } from "./resolveSrc";

export type SlideProps = {
  title: string | null;
  text: string;
  badge: string | null;
  chart: ChartData | null;
  hint: string | null;
  imageSrc: string;
  width: number;
  height: number;
  slideNumber: number;
  slideTotal: number;
};

export const Slide: React.FC<SlideProps> = ({
  title,
  text,
  badge,
  chart,
  hint,
  imageSrc,
  slideNumber,
  slideTotal,
}) => {
  return (
    <CaptionCard
      background={<Img src={resolveSrc(imageSrc)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      title={title}
      text={text}
      badge={badge}
      chart={chart}
      hint={hint}
      slideNumber={slideNumber}
      slideTotal={slideTotal}
    />
  );
};
