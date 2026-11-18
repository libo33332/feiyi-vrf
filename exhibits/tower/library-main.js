import { mountRetrofitLibrary } from './library-runtime.js';
import { buildTowerLibrary } from './library-model.js';
import { TOWER_PLANS } from './library-plans.js';

mountRetrofitLibrary({
  title: '冷却塔控制',
  plans: TOWER_PLANS,
  build: buildTowerLibrary,
}).catch(error => {
  const veil = document.querySelector('.lib-veil');
  if (veil) {
    veil.setAttribute('role', 'alert');
    veil.textContent = `场景加载失败：${error.message}。请刷新重试。`;
  }
  console.error(error);
});
