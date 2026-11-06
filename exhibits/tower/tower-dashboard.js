import { towerAppearance } from "./control-actions.mjs";

const fanIcon = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="3" fill="currentColor"/><g fill="currentColor"><path d="M20 17C9 9 16 3 23 5C28 7 26 13 23 18Z"/><path d="M23 21C35 16 37 26 32 31C27 35 23 28 21 24Z"/><path d="M17 22C17 35 7 32 6 25C5 19 12 19 17 19Z"/></g></svg>';

export function installTowerDashboard(exhibit, cabinet) {
  const dashboard = document.createElement("section");
  dashboard.className = "tower-dashboard";
  dashboard.setAttribute("aria-label", "三台冷却塔实时状态");
  dashboard.innerHTML = `<div class="dashboard-caption"><span>塔群实时状态</span><small>功率 / 能效 · 仿真</small></div>${[0, 1, 2].map(index => `<button type="button" class="tower-metric" data-metric="${index}" aria-label="查看 CT-0${index + 1}"><span class="frequency-ring"><span class="fan-symbol">${fanIcon}</span></span><span class="tower-metric-title"><strong>CT-0${index + 1}</strong><span data-tower-status></span></span><span class="frequency-value"><b data-frequency>0.0</b><small>Hz</small></span><span class="power-value"><span>ϟ <b data-power>0.00</b></span><small>输入 kW</small></span><span class="efficiency-value"><span>↗ <b data-efficiency>—</b></span><small>排热 / 风机电</small></span><span class="tower-power-track"><i></i></span></button>`).join("")}<div class="state-key"><span class="low">● 低速</span><span class="normal">● 变频</span><span class="high">● 高负荷</span><span class="idle">Ⅱ 待机</span></div>`;
  document.querySelector(".story-field").after(dashboard);
  const edge = document.createElement("div");
  edge.className = "edge-link-strip";
  edge.innerHTML = `<span><i></i> FQ11 · 本地逻辑运行</span><button type="button" aria-label="切换云平台模拟连接">☁ 云端模拟</button>`;
  dashboard.after(edge);
  const weather=document.createElement("div");
  weather.className="weather-feedback";
  edge.after(weather);
  edge.querySelector("button").addEventListener("click", () => {
    document.dispatchEvent(new Event("inspect-cabinet"));
    exhibit.state.cloudOnline = !exhibit.state.cloudOnline;
  });
  dashboard.addEventListener("click", event => {
    const button = event.target.closest("[data-metric]");
    if (!button) return;
    document.dispatchEvent(new Event("inspect-cabinet"));
    const horizontal = [-3.6, -1, 1.6][Number(button.dataset.metric)];
    exhibit.setSection(Infinity);
    exhibit.setView([horizontal + 3.1, 16.9, 6.3], [horizontal, 12.75, -1.1]);
  });
  const access = document.createElement("div");
  access.className = "quick-cabinet-controls";
  access.innerHTML = `<button type="button" data-cabinet-front>柜门操作</button><button type="button" data-cabinet-inside>FQ11 / 变频器</button><button type="button" data-roof-view>塔群全景</button>`;
  document.querySelector(".story-transport").after(access);
  access.querySelector("[data-cabinet-front]").addEventListener("click", () => cabinet.showControls());
  access.querySelector("[data-cabinet-inside]").addEventListener("click", () => { document.dispatchEvent(new Event("inspect-cabinet")); exhibit.setSection(Infinity); cabinet.inspect(); });
  access.querySelector("[data-roof-view]").addEventListener("click", () => { document.dispatchEvent(new Event("inspect-cabinet")); exhibit.setLabelFilter(null); exhibit.setSection(Infinity); exhibit.setView([13, 21, 19], [-.8, 12.1, -.1]); });
  const notes = document.createElement("p");
  notes.className = "metric-definition";
  notes.textContent = "输入功率包含假设的电机与变频器损耗；能效为分配排热量 / 风机输入电功率，不是冷站 COP。5.5 kW 轴功率、90% 电机效率、97% 驱动效率、600 kW 设计冷量及主机 COP 4.8 均为演示假设。水流箭头表示方向与相对变化，不是实测流量。";
  document.querySelector(".presentation-detail-content").append(notes);
  const cards = [...dashboard.querySelectorAll("[data-metric]")];
  let elapsed = 0;
  const angles = [0, 0, 0];
  exhibit.onFrame((delta, result, state) => {
    weather.hidden=state.mode>2;
    if(!weather.hidden)weather.textContent=`回塔 ${result.tIn===null?"—":result.tIn.toFixed(1)} ℃ · 出塔 ${result.tOut===null?"—":result.tOut.toFixed(1)} ℃${state.mode===2?` · 预报湿球 ${result.forecastWet.toFixed(1)} ℃`:" · 湿球 "+result.wet.toFixed(1)+" ℃"}`;
    cards.forEach((card, index) => {
      angles[index] = (angles[index] + delta * result.speeds[index] * 270) % 360;
      card.style.setProperty("--fan-angle", `${angles[index]}deg`);
    });
    elapsed += delta;
    if (delta > 0 && elapsed < .1) return;
    elapsed = 0;
    cards.forEach((card, index) => {
      const appearance = towerAppearance(result, index);
      card.style.setProperty("--tower-color", appearance.color);
      card.style.setProperty("--frequency-fill", `${result.speeds[index] * 100}%`);
      card.querySelector("[data-tower-status]").textContent = `${appearance.icon} ${appearance.status}`;
      card.querySelector("[data-frequency]").textContent = (result.speeds[index] * 50).toFixed(1);
      card.querySelector("[data-power]").textContent = result.fanInputKw[index].toFixed(2);
      card.querySelector("[data-efficiency]").textContent = result.towerEfficiency[index]?.toFixed(1) ?? "—";
      card.querySelector(".tower-power-track i").style.width = `${Math.min(100, result.fanInputKw[index] / 6.33 * 100)}%`;
    });
    const cloud = edge.querySelector("button");
    cloud.textContent = state.cloudOnline ? "☁ 云端模拟" : "☁ 离线 · 逻辑保留";
    cloud.setAttribute("aria-pressed", String(state.cloudOnline));
    edge.dataset.online = String(state.cloudOnline);
  });
}
