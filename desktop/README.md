# 一颗小冻 · Tauri 桌面版

把 [k84t5rfb6r-ux/hzmdong](https://github.com/k84t5rfb6r-ux/hzmdong)（v2.12.8）的单文件网页游戏整理成多文件结构，并用 Tauri 2 打包为桌面应用。

## 目录结构

- `web/` — 整理后的游戏前端（纯静态，也可以直接用浏览器或任意静态服务器打开）
  - `index.html` — 页面骨架、CSP、按顺序加载的脚本清单
  - `styles.css` — 原 `<style>` 块拆出
  - `assets/music.mp3` — 原 `index.html` 第 2087 行内嵌 base64 的背景音乐（769 KB）
  - `assets/icon-512.png`、`assets/apple-touch-icon.png` — 原 data URI 图标
  - `js/01`–`js/17` 与 `js/mods/*.js` — 原 `<script>` 按功能段拆成的按序加载普通脚本（共享同一个全局作用域，无打包器、无 import/export）；13–15 为模块宿主 / ctx / 行为内核，`js/mods/` 是按模块清单注册的模块（01–12 与 17-main 归 `legacy-world`），16 号已拆为 mods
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
| `15-npc-kernel.js` | NPC 行为内核：规则表（system + behavior 按 order 排序）、反射层（reflex + stimulus）、`Npc.tick()`、生成器协程执行器 |
| `mods/legacy-world.js` | 模块 `legacy-world`：01–12 与 17-main 的全局世界/渲染/输入/旧大脑本体（原样包裹） |
| `mods/npc-core.js` | 模块 `npc-core`：基础动作原语（`stopActivity`/`wake`/`settle`/`activity`）与通用动词（`goTo`/`moveHome`/`emote`/`say`/`save`/`sound`/`flarePet`） |
| `mods/pet-core.js` | 模块 `pet-core`：结构性守则与每帧系统（awake/drag/ill/fridge-hidden/walk/busy 守卫、`motion`） |
| `mods/pet-ball.js` | 模块 `pet-ball`：球落地结算 `ball-landing`（旧 `playBall()`）+ 点球反射 `throw-ball`（旧 `press('ball')`） |
| `mods/pet-activity.js` | 模块 `pet-activity`：进行中活动结算 `activity-progress`（旧 `activityFrame()`） |
| `mods/pet-meal.js` | 模块 `pet-meal`：上菜吃饭 `meal-stale`/`meal-on-plate`（旧 `approachPlate()`） |
| `mods/pet-sleep.js` | 模块 `pet-sleep`：小睡/睡觉/到点起 `nap-tucked`/`sleep-nest`/`bedtime` |
| `mods/pet-listen.js` | 模块 `pet-listen`：椅子"听课" `listen` |
| `mods/pet-idle.js` | 模块 `pet-idle`：眨眼/说话计时系统 + `idle-gate`/`idle-pick` 空闲调度 |
| `mods/pet-eat.js` | 模块 `pet-eat`：吃东西反应 `eat-reaction`（旧 `mouth()`，监听 `pet:ate` 刺激） |
| `mods/pet-touch.js` | 模块 `pet-touch`：触摸小冻 `tap-pet`（旧 `press('pet')`）与放下小冻 `drop-pet`（旧 `putDown('pet')`） |
| `17-main.js` | 主循环、恢复、多标签同步与启动（原 `13-main.js`；初始化前调用 `Modules.boot()`） |

## 相对上游 `index.html` 的改动（仅此几项）

1. `<style>` → `styles.css`；两个图标 data URI 与内嵌 MP3 → `assets/` 独立文件，音乐改为 `new Audio('assets/music.mp3')`
2. 脚本按功能段拆成多个文件；去掉原脚本中间两处不生效的 `'use strict';`（不在指令序言位置，原本就是空语句）和作者分段用的 `;` 行
3. CSP 调整为：`script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:`
4. **行为解耦**：原 `08-runtime.js` 的 `routine()` 全部分支已迁出为内核规则（见下节）；`routine()` 本体只剩一行 `Npc.tick()`。原 `approachPlate()` 由 `pet-meal` 模块的生成器行为 `meal-on-plate` 替代；原 `mouth()` 由 `pet-eat` 的反射脚本 `eat-reaction` 替代，`feed()`/`eatPlate()`/`glassDrop()` 改为发出 `pet:ate` 刺激；`press()` 的 `'pet'`/`'ball'` 分支与 `putDown()` 的 `'pet'` 分支改为发出 `player:tap-pet`/`player:throw-ball`/`player:drop-pet` 刺激，分别由 `pet-touch`、`pet-ball` 的反射脚本承接。`enter()` 与其余交互（`wash`/`bathed`/`poke`/`bothered` 等）本阶段仍留在 `legacy-world`

其余代码逐行保留（拆分时已用脚本比对 5125 行完全一致，并在 Chromium 中对比了首屏渲染与"开冰箱→放模具→倒液体→放回→关门→冷冻完成→取名"流程的状态快照，结果一致）。

## 行为内核与模块

- **模块宿主 `Modules`**：`defineModule({ id, version, requires, setup(api) })`，按 `requires` 拓扑排序后依次 `setup`（`Modules.boot()` 在 `17-main.js` 初始化前调用）；`api` 提供 `events`（on/once/off/emit）、`save.slice(ns, { version, defaults, migrate })`（读写 `g.mods[ns]`，独立版本迁移）、`npc`（内核）。
- **上下文 `ctx`**（`NpcCtx.build()`）：内核每条规则判定的当下构建的冻结只读快照——`time(wall/frame)`、`world`（盘碗/舞台/生病/过热/昼夜/番茄钟/`favorites`…）、`self`（位置/姿态/是否移动/`since`）、`npc`（`mealMove`/`mealAt`/`running`/`volley`/`refusing` 与 `nextAct`/`nextTalk`/`nextBlink`/`listenUntil`/`untilWake`/`napUntil`/`restedUntil` 计时器）、`player`（`panel`/`dragging`/`dragKind`/`dragMoved`/`carry`/`away`/`zoom`）、`p`（`perceptProvider` 注册的惰性感知，每个 ctx 只算一次）、`rng`、`emit`、`act`（动作原语）。行为脚本只读 ctx，改状态只能走 `ctx.act.*` / `ctx.emit`。
- **内核 `Npc` 的规则表**：`behavior({ id, order, when, guard?, run })` 与 `system({ id, order, when?, run(ctx) })` 统一按 `order` 升序排序，`Npc.tick()` 每帧按序执行：
  - `system`：每拍条件成立就执行，**不接管**本拍，继续后续规则（对应旧 routine 里 `return` 之前的步骤，如 `updateMotion()`、眨眼、talk 计时）
  - `behavior`：轮到自己时，若自己是挂起中的活动行为则先查 `guard`（失败即取消）；否则 `when(ctx)` 成立就启动，**接管本拍**（等价旧 routine 的 `return`），后续规则本拍不再执行
  - 生成器脚本：普通函数调用即时生效；`yield ctx.act.waitUntil(pred)` / `yield ctx.act.wait(ms)` 挂起，`pred` 每拍拿到**当场重建的新 ctx**，成立时把真值交回脚本；同步 `return false` 表示只观察不接管本拍。同一时刻只保留一个挂起中的行为
- **规则顺序（= 旧 `routine()` 逐行顺序）**：`10 ball-landing(sys) → 20 awake-guard → 30 drag-guard → 40 listen → 50 ambient-blink(sys) → 60 nap-tucked → 70 ill-guard → 80 fridge-hidden-guard → 90 motion(sys) → 95 activity-progress(sys) → 100 sleep-nest → 110 meal-stale → 111 meal-on-plate → 115 walk-guard → 120 busy-guard → 130 bedtime → 140 ambient-talk(sys) → 150 idle-gate → 160 idle-pick`
- **反射层（对刺激的同步反应）**：`Npc.reflex({ id, on, order?, when?, run(ctx, data) })` 注册反射，`on` 为一个或多个刺激类型；`Npc.stimulus(type, data)` 在事件发生的当下**同步**按 `order` 依次执行匹配的反射（`when(ctx, data)` 可选），每条反射拿到当场新建的 ctx，返回触发的反射数。反射脚本可为普通函数或生成器脚本，但**不得 yield 等待**（跨帧反应请写成 behavior，用 `yield ctx.act.waitForStimulus(type)` 在脚本里等刺激，恢复值是 `{ seq, type, data }`；刺激日志保留最近 200 条）。当前刺激：`pet:ate {food, served}`（喂到嘴边/喝到水/吃到盘里的饭）、`player:tap-pet`、`player:drop-pet {x, y, over, target}`、`player:throw-ball`
- **常用动作原语/动词**（`ctx.act.*`）：内核 `waitUntil(pred)` / `wait(ms)` / `waitForStimulus(matcher)`；`npc-core` `settle(k, immediate?, pt?)`、`goTo`（`settle` 别名）、`activity(k, auto?, immediate?)`、`stopActivity()`、`wake()`、`moveHome(k, x, y)`、`emote('happy'|'sulk')`、`say()`、`sound(id)`、`save()`、`flarePet(dy, kind, n)`；各模块另带本领域动词（`blink`/`talk`/`nextActIn`/`studySit`、`finishListen`、`wakeOnTime`/`snuggle`、`eatFromDish`/`mealMove`、`recallBall`/`throwBallToPet`/`rollBall`、`panOff`/`washOff`/`runOff`/`bothered`…）

### 写一个行为/反射脚本

在 `web/js/mods/` 新建文件并在 `index.html` 中按依赖顺序引入即可，无需改动内核（参考 `pet-eat.js`、`pet-touch.js`）：

```js
Modules.defineModule({
  id: 'my-mod', version: '0.1.0', requires: ['npc-core', 'pet-idle'],   // requires 保证依赖模块先 setup（这里用到 pet-idle 的 nextActIn）
  setup(api) {
    // 本模块自己的动词
    api.npc.action('hopTwice', () => { pet.jump = t + 810; });

    // 行为：每帧轮到自己时判断 whether；生成器脚本可 yield 等待（挂在同一 order 槽推进）
    api.npc.behavior({
      id: 'greet', order: 145,                          // 排在 idle-gate/idle-pick(150/160) 之前才有机会接管
      when: c => c.self.at === 'rug' && c.time.frame > c.npc.nextAct,
      guard: c => c.self.at === 'rug',                 // 挂起期间用它判断是否继续（缺省 = when）
      run: function* (c) {
        c.act.say();
        c.act.nextActIn(8000);
        const rec = yield c.act.waitForStimulus('player:tap-pet');   // 挂起，等玩家轻拍；恢复值 { seq, type, data }
        c.act.emote('happy');
      },
    });

    // 反射：对刺激即时反应（同步，不可 wait）
    api.npc.reflex({
      id: 'eat-bonus', on: 'pet:ate', order: 20,
      when: (c, d) => d && d.served,
      run: function* (c, d) { c.act.emote('happy'); },
    });
  },
});
```

约束：脚本只读 `ctx` 快照，改状态只能通过 `ctx.act.*` / `ctx.emit`；`ctx.p.*` 是模块用 `perceptProvider` 注册的惰性感知；行为同一时刻只保留一个挂起脚本；反射必须是同步的。写完后用 `tests/equivalence.test.js` 里同样的方式（同一场景分别跑 baseline 与 web，逐帧比较快照）确认与旧版行为一致。

## 测试（行为等价性 + 内核单测）

```bash
node --test        # 或 npm test；54 项，约 12 秒
```

- `tests/harness/` — Node vm 沙箱（假 DOM / 可拨动双时钟 / 种子化 `Math.random` / 假计时器），无浏览器即可驱动真实 `loop()`、派发指针点击与拖拽
- `tests/harness/fixtures/baseline-2.12.8.js` — 冻结的上游 v2.12.8 原始脚本（唯一改动：内嵌 base64 音乐换成 `assets/music.mp3` 路径），作为「最初版本」基线
- `tests/equivalence.test.js` — 同一场景在 baseline 与当前 `web/` 上逐帧/每 0.5s 比较完整快照（`g` 存档、`pet`、`room`、`panel`、`drag`）：启动状态、模块与规则表、10 分钟空闲 ×3 种子、上菜吃饭（地板 ×5 种台面、冰箱藏身）、5 种打断、6 分钟事件模糊测试 ×4 种子，每条迁出分支的专项场景（球接/漏、画画 7400ms、玩球 750ms、听课、藏冰箱到点出门、番茄钟 study、到点睡觉→小睡→醒来回信），以及迁移为刺激/反射的交互场景（喂食：手喂/饮品/杯喂水/听书时喂/生蛋生病；轻拍小冻 8 种状态；把小冻放到各处：垫子/椅子/浴缸/床/画板/冰箱/盘边/书桌盘/炉灶/窝后缝隙/闹别扭/生病；点球抛/收/滚；闹别扭的小冻吃下盘里的饭和解）
- `tests/kernel.test.js` — 模块宿主（依赖/循环/事件/存档切片）、ctx（冻结/惰性感知/emit）、内核（behavior 顺序与接管、system 不接管与 when、活动行为在自身 order 槽推进、wait/waitUntil、guard 取消与重启、注册校验、错误）、反射（stimulus 顺序/新 ctx/同步限制/注册校验）与 `waitForStimulus` 单测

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
