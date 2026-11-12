# React Bits 组件（原样拷入）

来源：React Bits（https://reactbits.dev ，仓库 DavidHDev/react-bits），TypeScript + CSS 版本，2026-11-06 从官方注册表 `https://reactbits.dev/r/<组件名>-TS-CSS.json` 取下。

- 许可：MIT + Commons Clause。可以免费用在自己的产品里、可以改；不能把这些组件本身拿去卖。
- **这里的文件尽量不改**，要调整外观、行为，就在 `app/ui/` 外面包一层（例如 `app/ui/Card.tsx` 包 `SpotlightCard`），这样以后升级组件时直接覆盖就行。
- 新增组件：照上面的地址取 `<组件名>-TS-CSS.json`，把 `files` 里的文件放进 `app/ui/reactbits/<组件名>/`，`dependencies` 里的依赖用固定版本装上，再在这里登记。

| 组件 | 用在哪 | 依赖 |
| --- | --- | --- |
| PillNav | 顶部导航（产品 / 场景） | 无 |
| SpotlightCard | 产品卡片、场景卡片、面板 | 无 |
| BlurText | 暂未使用（11-06 用户不要标题虚化入场，组件先留着） | motion |
| CountUp | 数据看板读数滚动 | motion |
| AnimatedContent | 卡片列表入场 | gsap |
| ElasticSlider | 场景里的调节滑块 | @hugeicons/react、@hugeicons/core-free-icons |
| TiltedCard | 场景列表的缩略图（鼠标跟随倾斜、高光、浮起的编号） | 无 |
| GlideSelect | 首页后台的下拉选择（角色筛选、账号的角色、新建账号的角色；2026-11-12 取） | @hugeicons/react、@hugeicons/core-free-icons |
| SquishSwitch | 首页后台的开关（角色能不能看价 / 发分享链接、整站要不要登录；2026-11-12 取） | motion |

首页后台（`src/home/Admin.jsx`）还用首页自带的 RubberSegment（`src/home/RubberSegment.jsx`，JS 版，顶栏 tab 也是它）做分段切换。颜色、尺寸在 Admin.jsx 里包一层设，跟着深浅色走（`src/home/home.css` 的 `.bbx-glide` 几条），这里的文件没改。
