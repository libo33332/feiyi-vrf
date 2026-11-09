// 首页默认的中间区域：和 AI 对话找方案。首屏是轮换标题 + 发光输入框（波浪背景），进入对话后用 React Bits Pro 的 AI Chat 5（AiChat5.jsx）。
// 每次用户说完，把整段对话交给 AI（server/parse.mjs）：AI 回一句话、判断阶段（闲聊 / 追问 / 可以给方案），并累计出标准格式；
// 够了就锁定，在本地方案库里匹配（match.js），回一张最合适的方案卡片（再附几个备选），点卡片进 3D 和配置清单。
// 回复由 AI 自己写（打招呼、闲聊、追问、推荐都能接）；AI 接口不通时退回本地：本地规则理解 + 本地对话（localTurn）。
import { useEffect, useRef, useState } from "react";
import { match, parseTalk, chatAI, localTurn, EXAMPLES } from "./match.js";
import { NODE } from "./model.js";
import GradientWaves from "./GradientWaves.jsx";
import { useDark } from "./ui.jsx";
import BorderGlow from "./BorderGlow.jsx";
import SplitText from "./SplitText.jsx";
import AiChat5 from "./AiChat5.jsx";

// 首屏标题轮换：不同问法，逐字动画（SplitText）切换
const TITLES = ["想解决什么问题？", "对预算有没有要求？", "是水机还是氟机？", "想省电，还是想管得更省心？", "现在用的是什么空调系统？", "有没有想先试点的楼层或机房？"];
function RotatingTitle() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % TITLES.length), 4200);
    return () => clearInterval(t);
  }, []);
  return <SplitText key={i} tag="h1" text={TITLES[i]} trigger="load" effect="rise" delay={45} duration={0.9} className="mb-7 block w-full text-center text-[40px] font-semibold text-zinc-900" />;
}


const userLines = (msgs) => msgs.filter((m) => m.role === "user").map((m) => m.text);
const userText = (msgs) => userLines(msgs).join("，");


export default function Finder({ onSelect, query, setQuery }) {
  // 对话：{ role: "user" | "assistant", text, options?, result? }；query 是第一句话（记在网址 ?q= 里）
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const dark = useDark();

  const send = async (t) => {
    t = t.trim();
    if (!t || busy) return;
    const next = [...msgs, { role: "user", text: t }];
    setMsgs(next), setText(""), setBusy(true);
    if (!msgs.length) setQuery(t);
    const asked = next.slice(-5).filter((m) => m.role === "assistant" && m.stage === "ask").length; // 最近追问了几次
    const hadResult = msgs.some((m) => m.result);
    const said = userText(next);
    const ai = await chatAI(next.map((m) => ({ role: m.role, text: m.text + (m.result ? `（已给出方案：${m.result.map((r) => NODE[r.l].t).join("、")}）` : "") })));
    const std = ai || parseTalk(userLines(next));
    const turn = ai || localTurn(std, t, asked, hadResult, parseTalk(userLines(msgs)));
    let reply;
    if (turn.stage !== "done") reply = { role: "assistant", stage: turn.stage, text: turn.reply || "能再说具体点吗？", options: turn.options, std, byAI: !!ai };
    else {
      const res = match(std, said);
      reply = res.list.length
        ? { role: "assistant", stage: "done", text: turn.reply || (hadResult ? "按新的条件，换成这个更合适：" : "按你说的，最合适的是这个方案："), result: res.list.slice(0, 4), std, byAI: !!ai }
        : { role: "assistant", stage: "chat", text: "方案库里没找到对得上的，换个说法试试，或者在左边目录里找。" };
    }
    setMsgs([...next, reply]), setBusy(false);
  };
  // 从网址 ?q= 进来：把那句话当第一句发出去
  useEffect(() => {
    if (query && !msgs.length) send(query);
  }, []);
  const reset = () => (setMsgs([]), setText(""), setQuery(""), box.current?.focus());

  // 输入框：外面套 React Bits 的 BorderGlow，鼠标靠近边缘时沿边发蓝光
  const input = (
    <BorderGlow backgroundColor={dark ? "#18181b" : "#ffffff"} borderRadius={28} glowRadius={36} glowColor="220 100 70" glowIntensity={1} edgeSensitivity={25} coneSpread={25} colors={["#1f65ff", "#60a5fa", "#93c5fd"]} fillOpacity={0.35}>
    <div className="p-4">
      <textarea
        ref={box}
        rows={msgs.length ? 1 : 3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), send(text))}
        placeholder={msgs.length ? "继续补充，或回答上面的问题" : "说说你的项目和想解决的问题，例如：机房水冷机组预算少，先做点节能"}
        className="block w-full resize-none bg-transparent px-2 text-base leading-relaxed text-zinc-800 outline-none placeholder:text-zinc-400"
      />
      <div className="mt-2 flex items-center justify-end gap-2">
        {msgs.length > 0 && (
          <button type="button" onClick={reset} className="cursor-pointer rounded-full px-3 py-1 text-[13px] text-zinc-500 hover:bg-zinc-100">新对话</button>
        )}
        <button type="button" aria-label="发送" disabled={!text.trim() || busy} onClick={() => send(text)} className="grid size-10 cursor-pointer place-items-center rounded-full bg-zinc-900 text-white hover:bg-black disabled:cursor-default disabled:bg-zinc-300">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
        </button>
      </div>
    </div>
    </BorderGlow>
  );

  // 背景：蓝色波浪（只在首屏用，进入对话后换成素净底色），铺满整块、不挡点击
  const waves = (
    <GradientWaves
      className="pointer-events-none !absolute inset-0"
      // 深色下用亮一点的蓝（浪尖不用白，免得发白）
      horizonColor={dark ? "#1e3a8a" : "#1f65ff"}
      waveColor={dark ? "#2f6bff" : "#93c5fd"}
      crestColor={dark ? "#7aa2ff" : "#ffffff"}
      brightness={dark ? 1 : 1}
      grain={dark ? 0.1 : 0.2}
      speed={0.15} // 背景波浪放慢
      amplitude={2.5}
      relief={1}
      lightAngle={120}
      opacity={dark ? 0.85 : 0.75}
      mouseInteraction
      swellOnClick
      lightMode={!dark}
    />
  );

  // 还没开始：居中的问题 + 输入框 + 示例
  if (!msgs.length)
    return (
      <div className="relative flex min-h-0 flex-1 flex-col items-center overflow-auto bg-white px-6">
        {waves}
        {/* 问题、输入框、示例整组上下居中 */}
        <div className="relative my-auto w-full max-w-[760px] py-10">
          <RotatingTitle />
          {input}
          {/* 示例只留两行，多的藏掉 */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {EXAMPLES.slice(0, 6).map((t) => (
              <button key={t} type="button" onClick={() => send(t)} className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] text-zinc-600 hover:border-brand/40 hover:text-brand">
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    );

  // 对话中：React Bits Pro 的 AI Chat 5（素净底色，不要波浪）
  return <AiChat5 msgs={msgs} busy={busy} onSend={send} onReset={reset} onOpen={onSelect} />;
}
