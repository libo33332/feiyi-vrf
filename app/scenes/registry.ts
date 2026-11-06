// 哪些场景已经迁到新写法。没登记的场景，外壳用嵌入的方式打开旧页面（exhibits/<文件夹>/），功能不变。
import type { NativeScene } from "./contract";

export const nativeScenes: Partial<Record<string, () => Promise<{ default: NativeScene }>>> = {
  // 样板：02 高效机房（简化版，演示新写法怎么接外壳和公共组件）
  "efficiency-room": () => import("./efficiency-room/scene"),
};
