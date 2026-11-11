// 场景缩略图：React Bits 的 TiltedCard（鼠标跟随倾斜 + 高光），左上角编号、右下角一行小字。场景库卡片、方案库「对应 3D 场景」都用它，点了整页跳进场景。
// 缩略图是 assets/scenes/<文件夹>.png（场景页 ?thumb 截的，760×534）。
import TiltedCard from "../../app/ui/reactbits/TiltedCard/TiltedCard.tsx";

const PNG = import.meta.glob("../../assets/scenes/*.png", { eager: true, query: "?url", import: "default" });
const THUMB = Object.fromEntries(Object.entries(PNG).map(([p, url]) => [p.split("/").pop().replace(/\.png$/, ""), url]));
export const sceneThumb = (slug) => THUMB[slug] || "";

export default function ScenePic({ slug, no, name, href, note, caption = "进入 3D 场景 →", className = "" }) {
  const src = sceneThumb(slug);
  return (
    <TiltedCard
      className={"aspect-[760/534] w-full [--tc-shadow-color:rgba(24,24,27,.35)] [&_.tilted-card__front]:bg-[#f3f2ee] [&_.tilted-card__rim]:[--tc-rim-color:rgba(24,24,27,.06)] " + className}
      imageSrc={src}
      altText={`${name}缩略图`}
      captionText={caption}
      containerHeight="auto"
      imageWidth="100%"
      imageHeight="100%"
      radius={12}
      perspective={900}
      rotateAmplitude={9}
      scaleOnHover={1.035}
      smoothness={0.55}
      glare={0.35}
      shadow={0.3}
      parallax={0.6}
      overlayDepth={36}
      intro={false}
      gyroscope={false}
      flipOnClick={false}
      displayOverlayContent
      overlayContent={
        <>
          {no && <span className="absolute left-3 top-3 rounded-md bg-brand px-2 py-0.5 font-mono text-[13px] font-bold text-[#fff] shadow">{no}</span>}
          {note && <span className="absolute bottom-3 right-3 rounded-full bg-[#fff]/90 px-2 py-0.5 text-xs text-[#18181b]">{note}</span>}
        </>
      }
      onClick={() => (location.href = href)}
    >
      {!src && <span className="absolute inset-0 grid place-items-center text-sm tracking-widest text-zinc-400">缩略图待补</span>}
    </TiltedCard>
  );
}
