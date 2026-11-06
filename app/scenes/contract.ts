// 场景接口：外壳（React）和三维场景之间只通过这几个方法打交道。
// 界面（方案按钮、产品卡片、滑块、读数、图例）归 React 的公共组件管；楼、设备、管线、动画归场景自己。
// 迁移一个旧场景 = 把它改成导出一个 NativeScene，在 registry.ts 登记。

export interface SceneInput {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  value: number; // 初始值
}
export interface SceneReading {
  key: string;
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
}
export interface SceneMountOptions {
  mode: number; // 当前方案（从 1 开始）
  inputs: Record<string, number>;
  onReadings: (readings: SceneReading[]) => void; // 场景把算出来的读数交给界面显示
}
export interface SceneApi {
  setMode(mode: number): void;
  setInputs(values: Record<string, number>): void;
  focus(productId: string): void; // 镜头飞到这个产品
  setLabels(on: boolean): void;
  resetView(): void;
  dispose(): void; // 离开页面时调用，释放三维资源
}
export interface NativeScene {
  inputs: SceneInput[];
  legend: [string, string][]; // [名称, 颜色]
  mount(host: HTMLElement, options: SceneMountOptions): SceneApi;
}
