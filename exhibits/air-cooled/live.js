const DATA = __DATA__;
const { P, FANS, VALVES, MODES, PIECES, PRODUCT_OF, DROP } = DATA;
const stage = document.querySelector(".ac-stage");
const svg = stage.querySelector("svg");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const blades = FANS.map((_, index) => svg.querySelector(`[data-blades="${index}"]`));
const pointers = VALVES.map((_, index) => svg.querySelector(`[data-pointer="${index}"]`));
const pieceItems = Object.fromEntries(PIECES.map((piece) => [piece, $$(`.it[data-piece="${piece}"]`, svg)]));
const screens = Object.fromEntries($$("[data-screen]", svg).map((el) => [el.dataset.screen, el]));
const leds = Object.fromEntries($$("[data-led]", svg).map((el) => [el.dataset.led, el]));

const state = { mode: 1, outdoor: 30, target: 30, rooms: [true, true, true] };
const install = Object.fromEntries(PIECES.map((piece) => [piece, { x: 0, v: 0 }]));
const fanAngle = FANS.map((_, index) => index * 0.7);
const fanSpeed = FANS.map(() => 0);
const valveOpen = VALVES.map(() => 1);
let touring = !still.matches;
let clock = 0;
let idleTimer = 0;
let frame = 0;
let last = 0;
let visible = false;

const productsOf = (mode) => new Set(MODES[mode - 1].products.map((name) => PRODUCT_OF[name]));

function bladePath(fan, angle) {
  let d = "";
  for (let index = 0; index < 3; index++) {
    const a = angle + (index * Math.PI * 2) / 3;
    const tip = [fan.c[0] + Math.cos(a) * fan.r, fan.c[1] + Math.sin(a) * fan.r];
    const root = [fan.c[0] + Math.cos(a) * 3.4, fan.c[1] + Math.sin(a) * 3.4];
    d += lineOnTop(root, tip, fan.z, P);
  }
  return d;
}

function pointerPath(valve, share) {
  const a = (1 - share) * (Math.PI / 2);
  return lineOnTop(valve.c, [valve.c[0] + Math.sin(a) * 3.8, valve.c[1] - Math.cos(a) * 3.8], valve.z + 0.05, P);
}

const fmt = (value, digits = 1) => value.toFixed(digits);
function render(result) {
  const { mode } = state;
  const base = MODEL.baseline(state);
  const save = base > 0 ? (1 - result.totalKw / base) * 100 : 0;
  const text = `室外 ${fmt(state.outdoor, 0)} ℃ · 出水 ${fmt(result.lwt)} ℃ · 主机 ${result.modules}/2 · 泵 ${result.hz ? fmt(result.hz, 0) + " Hz" : "停"} · ${fmt(result.totalKw)} kW`;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(Math.round(state.outdoor)));
  stage.setAttribute("aria-valuetext", text);

  const set = (el, value) => el && el.textContent !== value && (el.textContent = value);
  set(screens.w01, fmt(result.lwt));
  set(screens.vfd, result.hz ? fmt(result.hz) : "0.0");
  state.rooms.forEach((on, index) => set(screens[`room${index}`], on ? String(MODEL.ROOM_SET) : "OFF"));

  const stats = [
    ["出水 / 回水", `${fmt(result.lwt)} / ${result.flow ? fmt(result.rws) : "—"} ℃`],
    ["冷负荷", `${fmt(result.load, 0)} kW`],
    ["主机", `${result.modules} / 2 台 · COP ${fmt(result.cop, 2)}`],
    ["水泵", result.hz ? `${fmt(result.hz, 0)} Hz · ${fmt(result.flow)} L/s` : "停"],
    ["总电功率", `${fmt(result.totalKw)} kW`],
    ["比方案 01", mode === 1 ? "基准" : save >= 0.05 ? `省 ${fmt(save, 0)}%` : "持平"],
  ];
  const html = stats.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join("");
  const box = $("[data-stats]");
  if (box.innerHTML !== html) box.innerHTML = html;

  for (const [key, el] of Object.entries(leds)) {
    let on = false;
    if (key.startsWith("mod")) on = Number(key.slice(3)) < result.modules;
    else if (key === "pump") on = result.hz > 0;
    else if (key.startsWith("fcu")) on = state.rooms[Number(key.slice(3))] && result.pumpOn;
    else on = productsOf(mode).has(key);
    el.toggleAttribute("data-on", on);
  }
}

function syncPanel() {
  const mode = MODES[state.mode - 1];
  $$(".ac-mode").forEach((button) => button.setAttribute("aria-selected", String(Number(button.dataset.mode) === state.mode)));
  $("[data-rule]").textContent = mode.rule;
  $("[data-kit]").innerHTML = mode.products.map((name) => `<span class="ac-chip">${name}</span>`).join("");
  state.rooms.forEach((on, index) => {
    $(`[data-room-state="${index}"]`).textContent = on ? "空调开" : "空调关";
    $(`[data-room="${index}"]`).setAttribute("aria-pressed", String(on));
  });
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) {
    clock += dt;
    state.target = 29 + 6 * Math.sin((clock / 18) * Math.PI * 2);
    const roomOn = Math.floor(clock / 7) % 3 !== 2;
    if (roomOn !== state.rooms[2]) (state.rooms[2] = roomOn), syncPanel();
    const mode = 1 + (Math.floor(clock / 12) % MODES.length);
    if (mode !== state.mode) (state.mode = mode), syncPanel();
  }
  state.outdoor = calm ? state.target : state.outdoor + (state.target - state.outdoor) * (1 - Math.exp(-dt / 0.5));
  const result = MODEL.solve(state);

  const wanted = productsOf(state.mode);
  let moving = false;
  for (const piece of PIECES) {
    const s = install[piece];
    const goal = wanted.has(piece) ? 1 : 0;
    if (calm) (s.x = goal), (s.v = 0);
    else for (let step = 0; step < 4; step++) (s.v += ((goal - s.x) * 120 - s.v * 16) * (dt / 4)), (s.x += s.v * (dt / 4));
    if (Math.abs(goal - s.x) < 0.002 && Math.abs(s.v) < 0.002) (s.x = goal), (s.v = 0);
    else moving = true;
    const lift = (1 - clamp(s.x, 0, 1.2)) * 34;
    const transform = `translate(${(DROP[0] * lift).toFixed(2)} ${(DROP[1] * lift).toFixed(2)})`;
    const opacity = clamp(s.x * 1.6 - 0.25, 0, 1).toFixed(3);
    for (const el of pieceItems[piece]) {
      el.setAttribute("transform", transform);
      el.style.opacity = opacity;
    }
  }

  FANS.forEach((fan, index) => {
    const goal = fan.module < result.modules ? 9 : 0;
    fanSpeed[index] = calm ? goal : fanSpeed[index] + (goal - fanSpeed[index]) * (1 - Math.exp(-dt / 1.2));
    if (!calm) fanAngle[index] += fanSpeed[index] * dt;
    if (fanSpeed[index] > 0.01 || !blades[index].getAttribute("d")) blades[index].setAttribute("d", bladePath(fan, fanAngle[index]));
  });
  VALVES.forEach((valve, index) => {
    const goal = result.valves[index] ? 1 : 0;
    valveOpen[index] = calm ? goal : valveOpen[index] + (goal - valveOpen[index]) * (1 - Math.exp(-dt / 0.8));
    pointers[index].setAttribute("d", pointerPath(valve, valveOpen[index]));
  });
  render(result);

  const spinning = fanSpeed.some((speed) => speed > 0.01);
  const busy = touring || moving || spinning || Math.abs(state.target - state.outdoor) > 0.01;
  frame = visible && busy ? requestAnimationFrame(tick) : 0;
}

const run = () => {
  if (!frame && visible) (last = 0), (frame = requestAnimationFrame(tick));
};
const hold = () => {
  touring = false;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    touring = !still.matches;
    run();
  }, 20000);
  run();
};

$$(".ac-mode").forEach((button) => button.addEventListener("click", () => {
  state.mode = Number(button.dataset.mode);
  syncPanel();
  hold();
}));
$$(".ac-room").forEach((button) => button.addEventListener("click", () => {
  const index = Number(button.dataset.room);
  state.rooms[index] = !state.rooms[index];
  syncPanel();
  hold();
}));
stage.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  const box = svg.getBoundingClientRect();
  const share = clamp(((event.clientX - box.left) / box.width - 0.1) / 0.8, 0, 1);
  state.target = 22 + share * 14;
  hold();
});
stage.addEventListener("keydown", (event) => {
  if (/^[1-5]$/.test(event.key)) {
    state.mode = Number(event.key);
    syncPanel();
  } else if (event.key === "ArrowRight" || event.key === "ArrowUp") state.target = clamp(Math.round(state.target) + 1, 22, 36);
  else if (event.key === "ArrowLeft" || event.key === "ArrowDown") state.target = clamp(Math.round(state.target) - 1, 22, 36);
  else return;
  event.preventDefault();
  hold();
});
new IntersectionObserver((entries) => {
  visible = entries[entries.length - 1].isIntersecting;
  if (visible) run();
}, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
syncPanel();
tick(performance.now());
