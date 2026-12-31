# 一颗小冻 · Tauri 桌面版

把 [k84t5rfb6r-ux/hzmdong](https://github.com/k84t5rfb6r-ux/hzmdong)（v2.12.8）的单文件网页游戏整理成多文件结构，并用 Tauri 2 打包为桌面应用。

## 目录结构

- `web/` — 整理后的游戏前端（纯静态，也可以直接用浏览器或任意静态服务器打开）
  - `index.html` — 页面骨架、CSP、按顺序加载的脚本清单
  - `styles.css` — 原 `<style>` 块拆出
  - `assets/music.mp3` — 原 `index.html` 第 2087 行内嵌 base64 的背景音乐（769 KB）
  - `assets/icon-512.png`、`assets/apple-touch-icon.png` — 原 data URI 图标
  - `js/01`–`js/13` — 原 `<script>` 按功能段拆成的 13 个按序加载的普通脚本（共享同一个全局作用域，无打包器、无 import/export）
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
| `13-main.js` | 主循环、恢复、多标签同步与启动 |

## 相对上游 `index.html` 的改动（仅此几项）

1. `<style>` → `styles.css`；两个图标 data URI 与内嵌 MP3 → `assets/` 独立文件，音乐改为 `new Audio('assets/music.mp3')`
2. 脚本按上表拆成 13 个文件；去掉原脚本中间两处不生效的 `'use strict';`（不在指令序言位置，原本就是空语句）和作者分段用的 `;` 行
3. CSP 调整为：`script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:`

其余代码逐行保留（拆分时已用脚本比对 5125 行完全一致，并在 Chromium 中对比了首屏渲染与"开冰箱→放模具→倒液体→放回→关门→冷冻完成→取名"流程的状态快照，结果一致）。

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
