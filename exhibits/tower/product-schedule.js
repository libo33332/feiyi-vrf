const products = [
  ["FQ24", "电机控制器", "塔柜核心", "风机启停、变频器接入、本地/远程切换、运行及故障反馈。数量按电机回路、端子和点表选型。"],
  ["FQ31", "万能通讯模块", "塔柜核心", "按协议点表接入变频器、仪表和采集模块；模拟量传感器需匹配转换模块。"],
  ["FQ32", "通讯模块", "柜内扩展", "现有柜内展示件；需要 Wi-Fi / BACnet 等接口时选配，不必与 FQ31 全部重复配置。"],
  ["FQ22 / FQ23", "IO 管理单元", "柜内扩展", "现有柜内展示件；按液位、水流、阀位、运行/故障点数配置，不默认两个型号都必需。"],
  ["FQ11 × 1", "大型边缘终端", "柜内已配置", "柜内已加入模型与接线，存储并执行本地需求汇总、变频与联锁策略；云端同步为模拟，断网仍保留本地逻辑。"],
  ["W01G", "水机控制器", "联动扩展", "主机通信、状态采集及允许范围内的温度设定；具体机组通信适配需确认。"],
  ["F18G × 4", "风盘温控器", "楼层已配置", "每层两间房、每间一台。当前按楼层汇总两房需求，楼层温控器可操作并联动两台风盘、支管水阀及泵塔。外壳沿用仓库模型。"],
  ["E90A + 配套电流采集", "用电计量", "计量建议", "E90A 只采电压，必须配匹配电流采集/电表，才能计量主机、泵、塔分项电量。"]
];

export function installProductSchedule(exhibit) {
  const researchUrl = new URL("./research.html", import.meta.url).href;
  const details = document.createElement("details");
  details.className = "tower-products";
  details.innerHTML = `<summary>本场景飞奕设备清单</summary><p>核心型号依据仓库冷却塔方案矩阵；柜内扩展和全系统联动按点表深化。</p>${products.map(([id, name, scope, role]) => `<article><div><strong>${id}</strong><span>${scope}</span></div><b>${name}</b><p>${role}</p></article>`).join("")}<article><strong>第三方配套</strong><p>通用插座供电室内传感器 4 只（型号后续替换）、室外温湿度计、进/出塔温度探头、液位开关、水流开关、变频器、电动阀及执行器、空气开关、24V 电源、电表、端子和继电器。</p><p>建议补充：冷冻水流量/热量计、供回水温度、末端压差、风机电流/振动、水质电导率。数量和量程按现场确认。</p></article><p class="tower-source-links"><a href="./research.html" target="_blank" rel="noopener">查看控制依据、案例和选型边界 ↗</a></p>`;
  details.querySelector("a").href = researchUrl;
  document.querySelector("[data-panel]").append(details);
  const dispatch = document.createElement("label");
  dispatch.className = "review-field";
  dispatch.innerHTML = `水路投运策略<select aria-label="水路投运策略"><option value="parallel">多塔通水 · 风机调节</option><option value="staged">台数投切 · 延时后动作</option></select><small>主情景使用多塔变频；台数投切作为扩展，需厂家确认布水流量。</small>`;
  dispatch.querySelector("select").addEventListener("change", event => {
    document.dispatchEvent(new Event("inspect-cabinet"));
    exhibit.state.dispatch = event.target.value;
  });
  document.querySelector(".presentation-detail-content").prepend(dispatch);
  exhibit.onFrame((delta, result, state) => {
    dispatch.querySelector("select").value = state.dispatch;
  });
}
