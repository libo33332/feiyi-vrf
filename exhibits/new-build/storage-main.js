import { mountRetrofitLibrary } from './library-runtime.js';
import { STORAGE_PLANS } from './storage-plans.js';
import { buildStorageModel } from './storage-model.js';

mountRetrofitLibrary({ title: '冰 / 水蓄冷系统', plans: STORAGE_PLANS, build: buildStorageModel, initialSeq: 12 }).catch(error => {
  const veil = document.querySelector('.lib-veil');
  if (veil) {
    veil.setAttribute('role', 'alert');
    veil.textContent = `场景加载失败：${error.message}。请刷新重试。`;
  }
  console.error(error);
});
