// 首页默认的中间区域：和 AI 对话找方案。首屏是轮换标题 + 发光输入框（波浪背景），进入对话后用 React Bits Pro 的 AI Chat 5（AiChat5.jsx）。
// 每次用户说完，把整段对话交给 AI（server/parse.mjs）：AI 回一句话、判断阶段（闲聊 / 追问 / 可以给方案），并累计出标准格式；
// 够了就锁定，在本地方案库里匹配（match.js），回一张最合适的方案卡片（再附几个备选），点卡片进 3D 和配置清单。
// 理解和回复全部由 AI 做（打招呼、闲聊、追问、推荐都能接），不用本地关键词；AI 接口不通就回一句「没连上」，带「重试」按钮。
// 左边是对话记录（ChatHistory.jsx），每说完一轮存一次到本机浏览器，点记录能接着聊。
import { useEffect, useRef, useState } from "react";
import { match, chatAI, examplesAI } from "./match.js";
import { NODE } from "./model.js";
import GradientWaves from "./GradientWaves.jsx";
import { useDark } from "./ui.jsx";
import BorderGlow from "./BorderGlow.jsx";
import SplitText from "./SplitText.jsx";
import AiChat5, { markStreamed } from "./AiChat5.jsx";
import ChatHistory, { loadChats, saveChats, cleanMsgs } from "./ChatHistory.jsx";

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




// 每次切到「AI 找方案」都是新对话（之前的在左边对话记录里，点开能接着聊）。
// 别人发来的 ?q= 链接：打开页面时把那句话发一次，之后切走再切回来不再发
let linkUsed = false;

export default function Finder({ onSelect, query, setQuery, start, onStarted }) {
  // 对话：{ role: "user" | "assistant", text, options?, result? }；query 是这段对话的第一句话
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const dark = useDark();
  const [ideas, setIdeas] = useState(null); // 首屏快捷输入：AI 现想的，null 是还在想
  const [chats, setChats] = useState(loadChats);
  const [cid, setCid] = useState(null); // 当前这段对话在记录里的 id（高亮左边那一条），还没说话是 null
  const cidRef = useRef(null);

  // 每次回到首屏（刚打开、点新对话）都让 AI 换一批快捷输入
  useEffect(() => {
    if (msgs.length) return;
    let live = true;
    setIdeas(null);
    examplesAI().then((x) => live && setIdeas(x));
    return () => void (live = false);
  }, [msgs.length === 0]);

  // 每轮说完（AI 回完话）存一次：这段对话放到记录最上面。直接写本机存储，AI 回话时已经切走了也不丢
  const persist = (id, all) => {
    const list = [{ id, title: all.find((m) => m.role === "user")?.text.slice(0, 40) || "新对话", at: Date.now(), msgs: all }, ...loadChats().filter((c) => c.id !== id)];
    saveChats(list);
    setChats(list);
  };

  // base：在哪段对话后面接着说；重试时去掉上一轮的「没连上」再发
  const send = async (t, base = msgs) => {
    t = t.trim();
    if (!t || busy) return;
    const next = [...base.filter((m) => m.stage !== "error"), { role: "user", text: t }];
    setMsgs(next), setText(""), setBusy(true);
    if (!base.length) setQuery(t);
    const id = cidRef.current ?? (cidRef.current = Date.now());
    setCid(id);
    const hadResult = next.some((m) => m.result);
    const ai = await chatAI(next.filter((m) => m.role === "user" || m.text).map((m) => ({ role: m.role, text: m.text + (m.result ? `（已给出方案：${m.result.map((r) => NODE[r.l].t).join("、")}）` : "") })));
    let reply;
    if (!ai) reply = { role: "assistant", stage: "error", text: "AI 暂时没连上，这句话还没理解。点「重试」再发一次。", retry: t };
    else if (ai.stage !== "done") reply = { role: "assistant", stage: ai.stage, text: ai.reply || "能再说具体点吗？", options: ai.options, std: ai };
    else {
      const res = match(ai);
      reply = res.list.length
        ? { role: "assistant", stage: "done", text: ai.reply || (hadResult ? "按新的条件，换成这个更合适：" : "按你说的，最合适的是这个方案："), result: res.list.slice(0, 4), std: ai }
        : { role: "assistant", stage: "chat", text: "方案库里没找到对得上的，换个说法试试，或者在方案库里按分类找。", std: ai };
    }
    const all = [...next, reply];
    persist(id, all);
    if (cidRef.current === id) setMsgs(all); // 等 AI 时点了新对话 / 别的记录，就不把这条回复塞进当前页面
    setBusy(false);
  };
  // 重试：把「没连上」那一轮和它前面那句一起去掉，重新发那句
  const retry = (t) => send(t, msgs.slice(0, -2));
  // 从网址 ?q= 进来：把那句话当第一句发出去（只在打开页面时一次）
  useEffect(() => {
    if (start) send(start), onStarted(); // 方案库空结果页带过来的搜索词，只发这一次
    else if (query && !linkUsed) send(query);
    linkUsed = true;
  }, []);
  const reset = () => ((cidRef.current = null), setMsgs([]), setText(""), setQuery(""), setCid(null), box.current?.focus());
  const open = (c) => {
    if (busy || c.id === cid) return;
    cidRef.current = c.id;
    const old = cleanMsgs(c.msgs);
    markStreamed(old); // 打开旧对话：直接显示，不逐字打
    setMsgs(old), setCid(c.id), setText("");
    setQuery(c.msgs.find((m) => m.role === "user")?.text || "");
  };
  const remove = (id) => {
    setChats((list) => {
      const next = list.filter((c) => c.id !== id);
      saveChats(next);
      return next;
    });
    if (id === cidRef.current) reset();
  };
  const history = <ChatHistory chats={chats} current={cid} onOpen={open} onNew={reset} onRemove={remove} />;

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
      className="pointer-events-none !fixed inset-0"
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
      <div className="flex min-h-0 flex-1">
      {waves}
      {history}
      <div className="relative flex min-h-0 flex-1 flex-col items-center overflow-auto px-6">
        {/* 问题、输入框、示例整组上下居中 */}
        <div className="relative my-auto w-full max-w-[760px] py-10">
          <RotatingTitle />
          {input}
          {/* 快捷输入：AI 现想的 6 句；还在想时显示占位条，AI 不通就不显示 */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {ideas
              ? ideas.map((t) => (
                  <button key={t} type="button" onClick={() => send(t)} className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] text-zinc-600 hover:border-brand/40 hover:text-brand">
                    {t}
                  </button>
                ))
              : [180, 150, 200, 160, 190, 140].map((w, i) => <span key={i} style={{ width: w }} className="h-[26px] animate-pulse rounded-full bg-zinc-200/70" />)}
          </div>
        </div>
      </div>
      </div>
    );

  // 对话中：React Bits Pro 的 AI Chat 5（素净底色，不要波浪）
  return (
    <div className="flex min-h-0 flex-1">
      {history}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AiChat5 msgs={msgs} busy={busy} onSend={send} onRetry={retry} onReset={reset} onOpen={onSelect} />
      </div>
    </div>
  );
}
