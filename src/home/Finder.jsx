// 首页默认的中间区域：和 AI 对话找方案。
// 每次用户说完，把整段对话交给 AI（server/parse.mjs）：AI 回一句话、判断阶段（闲聊 / 追问 / 可以给方案），并累计出标准格式；
// 够了就锁定，在本地方案库里匹配（match.js），回一张最合适的方案卡片（再附几个备选），点卡片进 3D 和配置清单。
// 回复由 AI 自己写（打招呼、闲聊、追问、推荐都能接）；AI 接口不通时退回本地：本地规则理解 + 本地对话（localTurn）。
import { useEffect, useRef, useState } from "react";
import { match, parseTalk, chatAI, localTurn, EXAMPLES } from "./match.js";
import { NODE, rateOf } from "./model.js";
import GradientWaves from "./GradientWaves.jsx";
import { useDark } from "./ui.jsx";
import BorderGlow from "./BorderGlow.jsx";
import SplitText from "./SplitText.jsx";

// 首屏标题轮换：不同问法，逐字动画（SplitText）切换
const TITLES = ["想解决什么问题？", "对预算有没有要求？", "是水机还是氟机？", "想省电，还是想管得更省心？", "现在用的是什么空调系统？", "有没有想先试点的楼层或机房？"];
function RotatingTitle() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % TITLES.length), 4200);
    return () => clearInterval(t);
  }, []);
  return <SplitText key={i} tag="h1" text={TITLES[i]} trigger="load" effect="rise" delay={45} duration={0.9} className="mb-6 block w-full text-center text-[28px] font-semibold text-zinc-900" />;
}

// AI 的回复逐字打出来（流式效果）；打完才显示下面的快捷回答和方案卡片
function Stream({ text, live, onDone }) {
  const [n, setN] = useState(live ? 0 : text.length);
  useEffect(() => {
    if (!live) return;
    let k = 0;
    const t = setInterval(() => {
      k += 1 + (Math.random() < 0.3 ? 1 : 0);
      setN(Math.min(k, text.length));
      if (k >= text.length) clearInterval(t), onDone?.();
    }, 28);
    return () => clearInterval(t);
  }, [text, live]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] animate-pulse bg-zinc-400" />}
    </>
  );
}

const userLines = (msgs) => msgs.filter((m) => m.role === "user").map((m) => m.text);
const userText = (msgs) => userLines(msgs).join("，");

function SchemeCard({ r, onSelect, main }) {
  const rate = rateOf(r.l);
  return (
    <button type="button" data-ui="hit" onClick={() => onSelect(r.l)} className={"block w-full cursor-pointer rounded-2xl bg-white text-left shadow-sm ring-1 ring-zinc-200 transition-shadow hover:shadow-md hover:ring-brand/40 " + (main ? "p-4" : "px-4 py-3")}>
      <span className="block text-xs text-zinc-400">{r.crumbs.filter((c) => !/投资|非节能/.test(c)).join(" › ")}</span>
      <span className="mt-1 flex items-start gap-3">
        <b className={"flex-1 leading-snug text-zinc-900 " + (main ? "text-[17px]" : "text-[15px]")}>{NODE[r.l].t}</b>
        {rate && <span className="shrink-0 rounded bg-brand-soft px-2 text-[13px] font-semibold leading-6 text-brand">节能率 {rate}</span>}
      </span>
      {main && <span className="mt-2 block text-[13px] text-brand">查看 3D 方案和配置清单 →</span>}
    </button>
  );
}

export default function Finder({ onSelect, query, setQuery }) {
  // 对话：{ role: "user" | "assistant", text, options?, result? }；query 是第一句话（记在网址 ?q= 里）
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState(-1); // 最后一条 AI 回复打完了没（存它的序号）
  const box = useRef(null), end = useRef(null);
  const dark = useDark();
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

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
    if (turn.stage !== "done") reply = { role: "assistant", stage: turn.stage, text: turn.reply || "能再说具体点吗？", options: turn.options };
    else {
      const res = match(std, said);
      reply = res.list.length
        ? { role: "assistant", stage: "done", text: turn.reply || (hadResult ? "按新的条件，换成这个更合适：" : "按你说的，最合适的是这个方案："), result: res.list.slice(0, 4) }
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
      // 深色下压暗：浪身深蓝、浪尖不用白，整体亮度和不透明度都降，免得发白
      horizonColor={dark ? "#0a1633" : "#1f65ff"}
      waveColor={dark ? "#1e3a8a" : "#93c5fd"}
      crestColor={dark ? "#3b5bdb" : "#ffffff"}
      brightness={dark ? 0.7 : 1}
      grain={dark ? 0.1 : 0.2}
      speed={0.4}
      amplitude={2.5}
      relief={1}
      lightAngle={120}
      opacity={dark ? 0.6 : 0.75}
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
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {EXAMPLES.map((t) => (
              <button key={t} type="button" onClick={() => send(t)} className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] text-zinc-600 hover:border-brand/40 hover:text-brand">
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    );

  // 对话中：上面消息，下面贴底的输入框
  const last = msgs.length - 1;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-page">
      <div className="relative min-h-0 flex-1 overflow-auto px-6">
        <div className="mx-auto grid w-full max-w-[760px] gap-4 py-8">
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-zinc-900 px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.text}</div>
            ) : (
              <div key={i} className="grid max-w-[90%] gap-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">AI</span>
                  <p className="m-0 rounded-2xl rounded-tl-md bg-white px-4 py-2.5 text-[15px] leading-relaxed text-zinc-800 shadow-sm ring-1 ring-zinc-100">
                    <Stream text={m.text} live={i === last} onDone={() => setTyped(i)} />
                  </p>
                </div>
                {m.options?.length > 0 && i === last && typed === i && (
                  <div className="flex flex-wrap gap-2 pl-9.5">
                    {m.options.map((o) => (
                      <button key={o} type="button" onClick={() => send(o)} className="cursor-pointer rounded-full border border-brand/30 bg-white px-3 py-1 text-[13px] text-brand hover:bg-brand-soft">{o}</button>
                    ))}
                  </div>
                )}
                {m.result && (i !== last || typed === i) && (
                  <div className="grid gap-2 pl-9.5">
                    <SchemeCard r={m.result[0]} onSelect={onSelect} main />
                    {m.result.length > 1 && <span className="mt-1 text-xs text-zinc-400">其他相近的方案</span>}
                    {m.result.slice(1).map((r) => (
                      <SchemeCard key={r.l} r={r} onSelect={onSelect} />
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
          {busy && (
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-brand text-xs font-bold text-white">AI</span>
              <span className="rounded-2xl bg-white px-4 py-2.5 text-[15px] text-zinc-400 shadow-sm ring-1 ring-zinc-100">思考中…</span>
            </div>
          )}
          <div ref={end} />
        </div>
      </div>
      <div className="relative px-6 pb-5">
        <div className="mx-auto w-full max-w-[760px]">{input}</div>
      </div>
    </div>
  );
}
