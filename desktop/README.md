# 一颗小冻 · Tauri 桌面版

把 [k84t5rfb6r-ux/hzmdong](https://github.com/k84t5rfb6r-ux/hzmdong)（v2.12.8）的单文件网页游戏整理成多文件结构，并用 Tauri 2 打包为桌面应用。

## 目录结构

- `web/` — 整理后的游戏前端（纯静态，也可以直接用浏览器或任意静态服务器打开）
  - `index.html` — 页面骨架、CSP、按顺序加载的脚本清单
  - `styles.css` — 原 `<style>` 块拆出
  - `assets/music.mp3` — 原 `index.html` 第 2087 行内嵌 base64 的背景音乐（769 KB）
  - `assets/icon-512.png`、`assets/apple-touch-icon.png` — 原 data URI 图标
  - `js/01`–`js/17` — 原 `<script>` 按功能段拆成的按序加载普通脚本（共享同一个全局作用域，无打包器、无 import/export）；13–17 为后加的模块宿主 / ctx / 行为内核 / 模块装配 / 主循环
- `src-tauri/` — Tauri 2 外壳
  - `tauri.conf.json` — 窗口 1024×768（最小 480×360）、`frontendDist = ../web`、CSP 由页面 meta 提供
  - `Cargo.toml`、`src/lib.rs`、`src/main.rs` — 最小 Rust 入口，不使用任何 Tauri IPC
  - `icons/` — 由 `cargo tauri icon web/assets/icon-512.png` 生成

### 脚本分工（加载顺序即依赖顺序）

| 文件 | 内容 |
| --- | --- |
| `01-pixel-surface.js` | 像素画布与绘图原语（像素缓冲、点/线/多边形/椭圆等） |
| `02-life-model.js` | 小冻生命周期、存档、食谱与小屋状态模型 |
| `03-pet-food-art.js` | 小冻、食物、模具、杯子的像素美术 |
| `04-room-furniture-art.js` | 房间壳体与家具美术（地板/墙/窗/厨房/冰箱/书桌/小窝/浴缸/烤箱） |
| `05-props-balcony-art.js` | 细节道具与阳台美术（盘子/橱柜/浴室隔断/画本/阳台/花园/整屋合成） |
| `06-light-fridge-paper.js` | 昼夜光照、时间滑杆、冰箱内部、信纸与物品绘制 |
| `07-audio.js` | 背景音乐与音效 |
| `08-runtime.js` | 运行时状态、小冻动作与日常行为 |
| `09-view-nametag.js` | 镜头/缩放、天空背景、名牌与宠物显示 |
| `10-layout-render.js` | 物品摆放几何、图层绘制与整帧重绘 |
| `11-actions.js` | 面板显示、命中检测、喂食/清洗/烹饪/拖放/信件/按压交互 |
| `12-study-gestures-mini.js` | 番茄钟、指针手势、桌面小窗与定时检查 |
| `13-module-host.js` | 模块宿主：清单 / 依赖排序 / 生命周期 / 事件总线 / 存档切片 `g.mods` |
| `14-npc-ctx.js` | NPC 上下文 `ctx`：每拍只读快照 + 惰性感知 |
| `15-npc-kernel.js` | NPC 行为内核：感知/行为/动作注册表、仲裁、生成器协程执行器 |
| `16-modules.js` | 模块装配：`legacy-world` / `npc-core` / `pet-meal` 并 `Modules.boot()` |
| `17-main.js` | 主循环、恢复、多标签同步与启动（原 `13-main.js`，内容未变） |

## 相对上游 `index.html` 的改动（仅此几项）

1. `<style>` → `styles.css`；两个图标 data URI 与内嵌 MP3 → `assets/` 独立文件，音乐改为 `new Audio('assets/music.mp3')`
2. 脚本按功能段拆成多个文件；去掉原脚本中间两处不生效的 `'use strict';`（不在指令序言位置，原本就是空语句）和作者分段用的 `;` 行
3. CSP 调整为：`script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:`
4. **行为解耦第一步**：原 `08-runtime.js` 的 `approachPlate()` 移出，改为 `pet-meal` 模块里的生成器行为 `meal-on-plate`（加清理分支 `meal-stale`）；`routine()` 里那一行调用点改为 `Npc.preempt()` 内核接管点。其余旧逻辑（`routine/enter/…`）暂时仍由 `legacy-world` 模块原样承载

其余代码逐行保留（拆分时已用脚本比对 5125 行完全一致，并在 Chromium 中对比了首屏渲染与"开冰箱→放模具→倒液体→放回→关门→冷冻完成→取名"流程的状态快照，结果一致）。

## 行为内核与模块（行为解耦第一步）

- **模块宿主 `Modules`**：`defineModule({ id, version, requires, setup(api) })`，按 `requires` 拓扑排序后依次 `setup`；`api` 提供 `events`（on/once/off/emit）、`save.slice(ns, { version, defaults, migrate })`（读写 `g.mods[ns]`，独立版本迁移）、`npc`（内核）。
- **上下文 `ctx`**（`NpcCtx.build()`）：内核每拍构建的冻结只读快照——`time(wall/frame)`、`world`（盘碗/舞台/生病/过热/昼夜/番茄钟…）、`self`（位置/姿态/是否移动）、`npc`（`mealMove`/`mealAt`/当前行为…）、`player`（`panel`/拖拽/`carry`/`away`）、`p`（`perceptProvider` 注册的惰性感知，每个 ctx 只算一次）、`rng`、`emit`、`act`（动作原语）。行为脚本只读 ctx，改状态只能走 `ctx.act.*` / `ctx.emit`。
- **内核 `Npc`**：`perceptProvider(name, fn)`、`behavior({ id, order, when, guard?, run: function* })`、`action(name, fn)`。`Npc.preempt()` 在旧 `routine()` 的接管点被每拍调用：有活动行为时先查 `guard`（失败即取消并落回旧逻辑），否则按 `order` 启动第一个 `when(ctx)` 为真的行为，返回 `true` 表示本拍已被接管。
- **生成器行为**：普通函数调用即时生效；`yield ctx.act.waitUntil(pred)` / `yield ctx.act.wait(ms)` 挂起，`pred` 每拍拿到**当场重建的新 ctx**，成立时把真值交回脚本；同步 `return false` 表示只观察不接管本拍。
- **现有模块**：`legacy-world`（01–12 与 17-main 的旧代码原样包裹）、`npc-core`（注册 `stopActivity`/`wake`/`settle` 动作原语）、`pet-meal`（`mealGuards`/`servedPlateKeys` 感知，`meal-stale`/`meal-on-plate` 行为）。

## 测试（行为等价性 + 内核单测）

```bash
node --test        # 或 npm test；35 项，约 6 秒
```

- `tests/harness/` — Node vm 沙箱（假 DOM / 可拨动双时钟 / 种子化 `Math.random` / 假计时器），无浏览器即可驱动真实 `loop()`、派发指针点击与拖拽
- `tests/harness/fixtures/baseline-2.12.8.js` — 冻结的上游 v2.12.8 原始脚本（唯一改动：内嵌 base64 音乐换成 `assets/music.mp3` 路径），作为「最初版本」基线
- `tests/equivalence.test.js` — 同一场景在 baseline 与当前 `web/` 上逐帧/每 0.5s 比较完整快照（`g` 存档、`pet`、`room`、`panel`、`drag`）：启动状态、10 分钟空闲 ×3 种子、上菜吃饭（地板 ×5 种台面、冰箱藏身）、5 种打断（端走盘子 / 开冰箱面板 / 生病痊愈 / 拖走小冻 / 换更早的盘子）、6 分钟事件模糊测试 ×4 种子
- `tests/kernel.test.js` — 模块宿主（依赖/循环/事件/存档切片）、ctx（冻结/惰性感知/emit）、内核（顺序/仲裁/wait/取消/错误）单测

## 运行与构建

环境：Node 不需要；需要 Rust 与 `cargo-tauri`（本次使用 cargo-tauri 2.11.4；`Cargo.toml` 写 tauri 2.11.3，由 Cargo 按 semver 解析为 2.13.1）。

```bash
cargo tauri dev          # 开发运行
cargo tauri build        # 构建发布包，产物在 src-tauri/target/release/bundle/
```

## 说明与限制

- 存档沿用网页版的 `localStorage`，已实测写入并跨重启保留：macOS 上位于 `~/Library/WebKit/com.hzmdong.desktop/WebsiteData/.../LocalStorage/localstorage.sqlite3`，键为 `dew.play.room`（按 bundle id `com.hzmdong.desktop` 隔离，与浏览器里的存档不互通）。
- 「弹出小窗 / 画中画小窗」依赖 `documentPictureInPicture` / `window.open`，macOS 的 WKWebView 不支持，会自动退化为页内小窗（原版在 Safari 下同样如此）。
- 上游仓库没有 LICENSE，本目录仅适合个人自用；对外分发代码或成品前需先取得原作者许可。
