import { mountRetrofitLibrary } from './library-runtime.js';
import { TERMINAL_PLANS } from './library-plans.js';
import { buildTerminalLibrary } from './library-model.js';

mountRetrofitLibrary({
  title: '末端控制 · 方案库',
  plans: TERMINAL_PLANS,
  build: buildTerminalLibrary,
}).catch(error => {
  console.error('末端方案库加载失败', error);
  const veil = document.querySelector('.lib-veil');
  if (veil) veil.textContent = '方案加载失败，请刷新后重试。';
});
