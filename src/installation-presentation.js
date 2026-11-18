import './installation-presentation.css';

export const STAGE_NAMES = ['原本状态', '现场预设', '推荐产品', '施工演示', '节能收益', '配套数量'];
const NUMBERS = ['①', '②', '③', '④', '⑤'];
function flow(order, labels, next, prev, beforeInstallation, afterInstallation, grouped) {
  return { order, labels, numbers: NUMBERS, next, prev, beforeInstallation, afterInstallation, grouped,
    slotOf: stage => order.findIndex(stages => stages.includes(stage)) };
}
export const INSTALLATION_FLOW = flow(
  [[1], [2, 3, 6, 4], [5]], ['原本状态', '预设与安装', '节能收益'],
  { 1: 2, 2: 3, 3: 6 }, { 2: 1, 3: 2, 6: 3 }, 6, 5, true,
);
export const LEGACY_FLOW = flow(
  [[1], [3], [5], [2, 4], [6]], ['原本状态', '推荐产品', '节能效益', '预设与安装', '配套数量'],
  { 1: 3, 3: 5, 5: 2 }, { 3: 1, 5: 3, 2: 5 }, 2, 6, false,
);

export function installationNavigation(stage) {
  if (![2, 3, 6, 4].includes(stage)) return '';
  return `<nav class="lib-install-nav" aria-label="预设与安装">${[2, 3, 6, 4].map(id =>
    `<button type="button" data-lib-install-stage="${id}"${stage === id ? ' class="on" aria-current="step"' : ''}>${STAGE_NAMES[id - 1]}</button>`
  ).join('')}</nav>`;
}

export function installationProgress(stage, step, count) {
  const part = stage === 4 ? step + 4 : [2, 3, 6].indexOf(stage) + 1;
  return Math.round(part / (count + 3) * 100);
}
