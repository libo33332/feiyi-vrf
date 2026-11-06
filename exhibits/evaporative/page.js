export function installPage(){
  document.body.classList.add('engineering');
  const stage=document.querySelector('.stage');stage.id='stage';stage.setAttribute('aria-label','可旋转的多联机蒸发冷三维展示');
  document.querySelector('.fs-title').insertAdjacentHTML('beforeend','<p>多联机外机 · 湿帘预冷改造</p>');
  document.querySelector('.fs-tools').innerHTML='<button type="button" id="view-reset">回到默认视角</button>';
  const panel=document.querySelector('.fs-panel');panel.classList.add('glass-panel');panel.setAttribute('aria-label','蒸发冷联动控制');
  panel.innerHTML=`
    <div class="presentation-head"><span>新增 / 蒸发冷系统</span><strong>按需预冷，循环用水</strong></div>
    <label class="story-field" for="scenario">演示场景</label>
    <select id="scenario" aria-label="演示场景"><option value="hot">高温预冷 · 逐台联动</option><option value="humid">高湿待机 · 停止无效供水</option><option value="low-water">缺水保护 · 停泵关阀</option><option value="stop">停机排空 · 回收余水</option></select>
    <button class="main-action" type="button" id="replay">播放本段联动</button>
    <div class="story-feedback" aria-live="polite"><div class="panel-kicker"><i id="live-dot"></i><h2 id="status">湿帘预润湿</h2><span>模拟</span></div><p id="reason"></p></div>
    <div class="temperature-flow"><div><small>室外空气</small><strong id="ambient">38°</strong></div><span aria-label="空气穿过湿帘降温">→ 湿帘 →</span><div><small>机组进风</small><strong id="intake">38°</strong></div></div>
    <div class="units"><h3>外机与支路联动 <small>点击切换运行需求</small></h3><div id="unit-controls"></div></div>
    <div class="pump-readout"><span>升压泵 <b id="pump-hz">0 Hz</b></span><span>回水泵 <b id="return-hz">0 Hz</b></span><span>系统功率 <b id="power">0 kW</b></span></div>
    <div class="cabinet-access"><button type="button" data-view="cabinet">查看控制柜 · A02FG / FQ11</button></div>
    <div class="utility"><button type="button" id="compare" aria-pressed="false">查看改造前</button><button type="button" id="motion" aria-pressed="true">暂停动画</button></div>
    <details class="parameters"><summary>环境与本地控制</summary><div class="climate"><label>室外温度 <output id="temperature-value">38 ℃</output><input id="temperature" type="range" min="20" max="44" value="38" step="1" aria-label="室外温度"></label><label>相对湿度 <output id="humidity-value">38 %</output><input id="humidity" type="range" min="15" max="95" value="38" step="1" aria-label="相对湿度"></label></div><div class="utility"><button type="button" id="cloud" aria-pressed="true">云端在线</button><button type="button" id="reset">复位系统</button></div></details>
    <details><summary>安装改造步骤</summary><div class="process"><button type="button" data-step="0"><em>01</em><span>读取外机状态<small>网关接入，制冷运行才提出请求</small></span></button><button type="button" data-step="1"><em>02</em><span>外挂湿帘预冷<small>热空气穿过湿帘进入外机</small></span></button><button type="button" data-step="2"><em>03</em><span>循环水站接管<small>过滤、回收、液位和泵保护</small></span></button><button type="button" data-step="3"><em>04</em><span>查看安装分解<small>外挂支架 → 湿帘 → 集水槽</small></span></button></div></details>
    <details><summary>飞奕产品与传感器</summary><p><b>A02FG × 1</b>：外机通信网关，采集运行状态并接入平台。<br><b>FQ11 × 1</b>：本地湿帘、水泵及缺水保护逻辑。<br><b>FQ24 / FQ31 / FQ32</b>：控制与通信。<br><b>FQ22 / FQ23</b>：水泵、阀门和测点 I/O，按实际接口选配。</p><p>室外温湿度 × 1、湿帘后温度 × 3、供水压力 × 1、顶部压力表 × 3、水流证明 × 1、水箱液位 × 2。支路电动阀 × 3，补水及排空阀各 × 1；升压泵与回水泵各 × 1、变频器 × 2、电表 × 1。</p><small>A02FG 沿用实物参考外形。外机协议、产品选型和端子定义按正式资料确认。</small></details>
    <small class="disclaimer">温度、频率和功率为原理模拟；节能效果需现场测量。</small>`;
  document.body.insertAdjacentHTML('beforeend',`
    <div class="scene-note" id="scene-note">橙色热空气 → 青色预冷气流；蓝管供水，紫管回水。</div>
    <nav class="view-tools" aria-label="三维视角"><button type="button" data-view="overview" aria-pressed="true">整体系统</button><button type="button" data-view="curtain">湿帘与气流</button><button type="button" data-view="water">循环水站</button><button type="button" data-view="gauge">压力表接管</button><button type="button" data-view="cabinet">控制柜</button><button type="button" id="cutaway" aria-pressed="false">安装分解</button></nav>
    <div class="error-message" id="error-message" hidden role="alert"></div>`);
}
