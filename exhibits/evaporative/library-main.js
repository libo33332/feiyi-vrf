import { mountRetrofitLibrary } from './library-runtime.js';
import { EVAPORATIVE_PLANS } from './library-plans.js';
import { buildEvaporativeLibrary } from './library-model.js';

mountRetrofitLibrary({
  title: '蒸发冷系统 · 方案库',
  plans: EVAPORATIVE_PLANS,
  build: buildEvaporativeLibrary,
}).catch(error => {
  const veil = document.querySelector('.lib-veil');
  if (veil) {
    veil.setAttribute('role', 'alert');
    veil.textContent = `场景加载失败：${error.message}。请刷新重试。`;
  }
  console.error(error);
});
