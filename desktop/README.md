# 一颗小冻 · Tauri 桌面版

把 [k84t5rfb6r-ux/hzmdong](https://github.com/k84t5rfb6r-ux/hzmdong)（v2.12.8）的单文件网页游戏整理成多文件结构，并用 Tauri 2 打包为桌面应用。

## 目录结构

- `web/` — 整理后的游戏前端（纯静态，也可以直接用浏览器或任意静态服务器打开）
  - `index.html` — 页面骨架、CSP、按顺序加载的脚本清单
  - `styles.css` — 原 `<style>` 块拆出
  - `assets/music.mp3` — 原 `index.html` 第 2087 行内嵌 base64 的背景音乐（769 KB）
  - `assets/icon-512.png`、`assets/apple-touch-icon.png` — 原 data URI 图标
  - `js/*.js` 与 `js/mods/*.js` — 原 `<script>` 按功能段拆成的按序加载普通脚本（共享同一个全局作用域，无打包器、无 import/export）；`module-host.js`/`npc-ctx.js`/`npc-kernel.js` 为模块宿主 / ctx / 行为内核，`js/mods/` 是按模块清单注册的模块；其余 `js/*.js`（`pixel-surface.js` 至 `study-gestures-mini.js` 及 `main.js`）归 `legacy-world` 模块
- `src-tauri/` — Tauri 2 外壳
  - `tauri.conf.json` — 窗口 1024×768（最小 480×360）、`frontendDist = ../web`、CSP 由页面 meta 提供
  - `Cargo.toml`、`src/lib.rs`、`src/main.rs` — 最小 Rust 入口，不使用任何 Tauri IPC
  - `icons/` — 由 `cargo tauri icon web/assets/icon-512.png` 生成

### 脚本分工（加载顺序即依赖顺序）

| 文件 | 内容 |
| --- | --- |
| `pixel-surface.js` | 像素画布与绘图原语（像素缓冲、点/线/多边形/椭圆等） |
| `life-model.js` | 小冻生命周期、存档、食谱与小屋状态模型 |
| `pet-food-art.js` | 小冻、食物、模具、杯子的像素美术 |
| `room-furniture-art.js` | 房间壳体与家具美术（地板/墙/窗/厨房/冰箱/书桌/小窝/浴缸/烤箱） |
| `props-balcony-art.js` | 细节道具与阳台美术（盘子/橱柜/浴室隔断/画本/阳台/花园/整屋合成） |
| `light-fridge-paper.js` | 昼夜光照、时间滑杆、冰箱内部、信纸与物品绘制 |
| `audio.js` | 背景音乐与音效 |
| `runtime.js` | 运行时状态、世界几何/摆放/装饰算法、渲染与日常行为辅助（小冻动作实现已迁入模块） |
| `view-nametag.js` | 镜头/缩放、天空背景、名牌与宠物显示 |
| `layout-render.js` | 物品摆放几何、图层绘制与整帧重绘 |
| `actions.js` | 世界/几何查询（`hit`/`carryPoint`/碗盘命中）与**输入解码**：`press`/`putDown`/表单/性别按钮只把输入翻译成 `Npc.stimulus`，末尾附旧全局动作名的薄转发 |
| `study-gestures-mini.js` | 指针手势解码（缩放/拖拽/调光/画线/拒绝触碰 → 刺激）、桌面小窗、`check()`/`takeOutside`/`backHome` |
| `module-host.js` | 模块宿主：清单 / 依赖排序 / 生命周期 / 事件总线 / 存档切片 `g.mods` |
| `npc-ctx.js` | NPC 上下文 `ctx`：每拍只读快照 + 惰性感知 |
| `npc-kernel.js` | NPC 行为内核：规则表（system + behavior 按 order 排序）、反射层（reflex + stimulus）、`Npc.tick()`、生成器协程执行器 |
| `mods/legacy-world.js` | 模块 `legacy-world`：`pixel-surface.js`–`study-gestures-mini.js` 与 `main.js` 的世界/渲染/输入/生活模型本体（原样包裹） |
| `mods/nav.js` | 模块 `nav`：房间寻路（等距平面网格 + A* + 视线拉直）；默认关闭，`Npc.act('navSetEnabled', true)` 后 `settle()` 的跨区移动改走 A* 路点，否则沿用旧版手工门洞路点 |
| `mods/npc-core.js` | 模块 `npc-core`：小冻身体动词实现与通用原语（`settle`/`hopTo`/`updateMotion`/`wake`/`enter`/`moveHome`/`stopActivity`/`goTo`/`save`/`sound`/`flarePet`） |
| `mods/pet-affect.js` | 模块 `pet-affect`：情绪与说话（`talk`/`say`/`happy`/`sulk`/`emote`/`runOff`/`bothered`/`celebratePeace`/`noticeMeal`） |
| `mods/pet-core.js` | 模块 `pet-core`：结构性守则与每帧系统（awake/drag/ill/fridge-hidden/walk/busy 守卫、`motion`） |
| `mods/kitchen.js` | 模块 `kitchen`：取食材/烹饪/灶台烤箱/蛋托与食物落点（反射 `tap-stove`/`tap-oven`/`pan-off`/`pickup-food`/`drop-food`） |
| `mods/pet-meal.js` | 模块 `pet-meal`：上菜 `serve`、吃盘 `eatFromDish`（反射 `drag-food`）与 `meal-stale`/`meal-on-plate` 行为（旧 `approachPlate`） |
| `mods/pet-ball.js` | 模块 `pet-ball`：球的飞行/落地/拖拽（`ball-landing` 系统 + `throw-ball`/`recall-tap`/`drag-ball`/`drop-ball` 反射） |
| `mods/pet-activity.js` | 模块 `pet-activity`：进行中活动启动 `activity` 与结算 `activity-progress`（旧 `activityFrame`） |
| `mods/pet-sleep.js` | 模块 `pet-sleep`：小睡/睡觉/到点起（`snuggle`/`wakeOnTime` + `nap-tucked`/`sleep-nest`/`bedtime`） |
| `mods/pet-listen.js` | 模块 `pet-listen`：椅子"听课"（`seated`/`finishListen` + `listen`） |
| `mods/pet-idle.js` | 模块 `pet-idle`：眨眼/说话计时系统 + `idle-gate`/`idle-pick` 空闲调度 |
| `mods/pet-eat.js` | 模块 `pet-eat`：喂食 `feed` 与吃东西反应 `eat-reaction`（监听 `pet:ate`，旧 `mouth`） |
| `mods/pet-bath.js` | 模块 `pet-bath`：洗澡/擦干（`wash`/`bathed` + `tap-bath`/`tap-soap`/`cloth-on`/`duck-on` 反射） |
| `mods/pet-hurt.js` | 模块 `pet-hurt`：刀戳与重物砸落、`endLife`（`knife-on`/`pet-crush` 反射） |
| `mods/dishes.js` | 模块 `dishes`：碗盘/杯子/水龙头/水池（`faucet`/`flush`/`checkWaterTarget`/`glassDrop` + 8 条拾取/放置/拖拽反射） |
| `mods/pet-touch.js` | 模块 `pet-touch`：轻拍/放下/拒绝触碰/拖动起步（`tap-pet`/`drop-pet`/`refuse-touch`/`drag-pet-start`） |
| `mods/ui-panels.js` | 模块 `ui-panels`：冰箱/信纸/封蜡/回信/命名表单/Esc/画线（`tapFridge`/`pour`/`hatch`/`openPaper` 等 + 17 条反射） |
| `mods/room-fixtures.js` | 模块 `room-fixtures`：房间物件点击（`room-tap` 开关灯/窗/画/收音机/椅/床/书架/画板/风铃/花/盆栽…）与调光旋钮 `dial` |
| `mods/room-items.js` | 模块 `room-items`：拿起/放回/`player-drop` 总入口（枕头、对调、装饰、柜袋、切菜、兜底摆放，向各领域转发嵌套刺激） |
| `mods/study.js` | 模块 `study`：番茄钟（`scheduleBell`/`toggleStudy`/`studyTick` + `toggle-study` 反射） |
| `main.js` | 主循环、恢复、多标签同步与启动（初始化前调用 `Modules.boot()`） |

## 相对上游 `index.html` 的改动（仅此几项）

1. `<style>` → `styles.css`；两个图标 data URI 与内嵌 MP3 → `assets/` 独立文件，音乐改为 `new Audio('assets/music.mp3')`
2. 脚本按功能段拆成多个文件；去掉原脚本中间两处不生效的 `'use strict';`（不在指令序言位置，原本就是空语句）和作者分段用的 `;` 行
3. CSP 调整为：`script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:`
4. **行为与交互全面解耦**：原 `runtime.js` 的 `routine()` 全部分支迁为内核规则（`routine()` 只剩 `Npc.tick()`）；原 `actions.js` 的 `press()`/`putDown()`/`glassDrop()`/`dishDrop()`/`wash()`/`bathed()`/`cook()`/`bake()`/`tapFridge()`/`openPaper()`/`endLife()`/`feed()`/`eatPlate()` 等全部交互与动作实现迁入 `mods/` 模块（反射脚本 + 动作原语），`study-gestures-mini.js` 的番茄钟与手势副作用也改为刺激（`ui:paper-ink`、`room:dial`、`pet:refuse-touch`、`player:drag-*`、`dishes:drag-*` 等）。`press`/`putDown` 只剩“命中判断 → 发出哪个刺激”的解码；`actions.js` 末尾保留一组旧全局函数名的薄转发（`Npc.act`），供外部脚本/控制台沿用旧名字。仍留在 `legacy-world` 的是：世界状态与生活模型（`life-model.js`）、渲染/美术/音频、DOM 面板与 `show()`、世界几何与摆放算法（`hit`/`place`/`moveSpot`/`findDecor`…）、`check()`/`loop()`/`resume()`/`syncHouse()` 等世界时钟与存档同步，以及纯视图层手势（相机缩放/平移、名牌长按与跟随、悬停光标、小窗/PiP 的 `takeOutside`/`backHome`）

其余代码逐行保留（拆分时已用脚本比对 5125 行完全一致，并在 Chromium 中对比了首屏渲染与"开冰箱→放模具→倒液体→放回→关门→冷冻完成→取名"流程的状态快照，结果一致）。

## 行为内核与模块

- **模块宿主 `Modules`**：`defineModule({ id, version, requires, setup(api) })`，按 `requires` 拓扑排序后依次 `setup`（`Modules.boot()` 在 `main.js` 初始化前调用）；`api` 提供 `events`（on/once/off/emit）、`save.slice(ns, { version, defaults, migrate })`（读写 `g.mods[ns]`，独立版本迁移）、`npc`（内核）。`Modules.current()` 在某个模块 `setup` 期间返回该模块 id（其余时间为 `null`），内核据此把动作/感知/规则/反射的注册归属记到具体模块（`Npc.inspect().owners`）；`requires` 只约束 **setup 顺序**（注册期的感知/依赖），运行期的跨模块动作调用走 `Npc.act(name, ...args)` 动作注册表按名查找，不受 `requires` 限制。
- **上下文 `ctx`**（`NpcCtx.build()`）：内核每条规则判定的当下构建的冻结只读快照——`time(wall/frame)`、`world`（盘碗/舞台/生病/过热/昼夜/番茄钟/`favorites`…）、`self`（位置/姿态/是否移动/`since`）、`npc`（`mealMove`/`mealAt`/`running`/`volley`/`refusing` 与 `nextAct`/`nextTalk`/`nextBlink`/`listenUntil`/`untilWake`/`napUntil`/`restedUntil` 计时器）、`player`（`panel`/`dragging`/`dragKind`/`dragMoved`/`carry`/`away`/`zoom`）、`p`（`perceptProvider` 注册的惰性感知，每个 ctx 只算一次）、`rng`、`emit`、`stimulus(type, data)`（脚本内发嵌套刺激）、`act`（动作原语）。行为脚本只读 ctx，改状态只能走 `ctx.act.*` / `ctx.emit` / `ctx.stimulus`。
- **内核 `Npc` 的规则表**：`behavior({ id, order, when, guard?, run, concurrent?, resumable? })` 与 `system({ id, order, when?, run(ctx) })` 统一按 `order` 升序排序，`Npc.tick()` 每帧按序执行：
  - `system`：每拍条件成立就执行，**不接管**本拍，继续后续规则（对应旧 routine 里 `return` 之前的步骤，如 `updateMotion()`、眨眼、talk 计时）
  - `behavior`：轮到自己时，若自己是挂起中的活动行为则先查 `guard`（失败即取消）；否则 `when(ctx)` 成立就启动，**接管本拍**（等价旧 routine 的 `return`），后续规则本拍不再执行
  - 生成器脚本：普通函数调用即时生效；`yield ctx.act.waitUntil(pred)` / `yield ctx.act.wait(ms)` 挂起，`pred` 每拍拿到**当场重建的新 ctx**，成立时把真值交回脚本；同步 `return false` 表示只观察不接管本拍。模块也可以用 `Npc.action('name', ...)` 自定义等待动作——只要返回 `{ wait(ctx) }`（返回假值表示继续等，真值交回脚本）
  - **主行为槽**同一时刻至多挂起一个行为；**并行行为** `concurrent: true`：拥有自己的挂起槽（可多个同时挂起），每拍轮到自己的 order 槽时推进一步，但**永不接管本拍**、也不受主行为槽取消/挂起影响（只由自己的 `guard` 决定去留）；与 `resumable` 互斥
  - **可恢复行为** `resumable: true`：主行为槽里的它被更小 order 的行为抢占时，不 `gen.return()` 取消，而是保存生成器与当前等待（`inspect().suspended`）；之后轮到自己 order 槽且 `guard` 仍成立时从原处恢复（`inspect().suspended` 清空、行为回到 `active`），`guard` 已不成立则按取消处理。未声明 `resumable` 的行为保持旧语义：被抢占即取消
- **观测**：`Npc.inspect()` 返回 `{ active, running, suspended, behaviors, systems, reflexes, percepts, actions, stats, unhandledStimuli, owners }`（`running` 为并行行为槽中挂起的 id，`suspended` 为被抢占挂起的主行为 id，`owners` 给出每个注册项所属模块，`unhandledStimuli` 统计没有任何反射实际执行的刺激类型）；`Npc.trace(n)` 返回最近 n 条执行时间线（刺激派发 `{ kind:'stimulus', type, handled }` 与行为生命周期 `{ kind:'behavior', id, event: 'start'|'done'|'cancel'|'suspend'|'resume' }`，环形缓冲 300 条）。`stats.unhandled` 累计未处理刺激次数——刺激类型拼错或缺少接收方时会在这里暴露（不抛错，保持旧接口）
- **规则顺序（= 旧 `routine()` 逐行顺序）**：`10 ball-landing(sys) → 20 awake-guard → 30 drag-guard → 40 listen → 50 ambient-blink(sys) → 60 nap-tucked → 70 ill-guard → 80 fridge-hidden-guard → 90 motion(sys) → 95 activity-progress(sys) → 100 sleep-nest → 110 meal-stale → 111 meal-on-plate → 115 walk-guard → 120 busy-guard → 130 bedtime → 140 ambient-talk(sys) → 150 idle-gate → 160 idle-pick`
- **反射层（对刺激的同步反应）**：`Npc.reflex({ id, on, order?, when?, run(ctx, data) })` 注册反射，`on` 为一个或多个刺激类型；`Npc.stimulus(type, data)` 在事件发生的当下**同步**按 `order` 依次执行匹配的反射（`when(ctx, data)` 可选），每条反射拿到当场新建的 ctx，返回触发的反射数。反射脚本可为普通函数或生成器脚本，但**不得 yield 等待**（跨帧反应请写成 behavior，用 `yield ctx.act.waitForStimulus(type)` 在脚本里等刺激，恢复值是 `{ seq, type, data }`；刺激日志保留最近 200 条）。反射脚本里可用 `ctx.stimulus(...)` 发嵌套刺激做领域转发（如 `player:drop` → `kitchen:drop-food` / `dishes:drop-dish` / `player:drop-pet` …）。`Npc.act(name, ...args)` 供 tick 之外调用已注册动作（legacy 适配层与模块间调用）。
- **刺激清单（按领域，共 40+ 种）**：`player:tap-pet`、`player:drop-pet`、`player:drop {k,x,y,fly,gesture}`、`player:throw-ball`、`player:drag-ball`、`player:drag-pet-start`、`player:drag-food`；`pet:ate {food,served}`、`pet:tap-bath`、`pet:tap-soap`、`pet:cloth-on`、`pet:duck-on`、`pet:knife-on`、`pet:crush`、`pet:refuse-touch`、`pet-ball:recall-tap`；`kitchen:tap-stove`、`kitchen:tap-oven`、`kitchen:pan-off`、`kitchen:pickup-food`、`kitchen:drop-food`；`dishes:tap-sink`、`dishes:tap-cab`、`dishes:pickup-plate`、`dishes:pickup-glass`、`dishes:pickup-puddle`、`dishes:drop-glass`、`dishes:drop-dish`、`dishes:drop-puddle`、`dishes:drag-glass`、`dishes:drag-dish`；`items:pickup {k,kind}`、`items:return-tap`；`room:tap {k,x,y}`、`room:dial {phase,x,y,gesture}`；`ui:tap-fridge`、`ui:fridge-tap`、`ui:paper-tap`、`ui:seal-tap`、`ui:reply-tap`、`ui:panel-close`、`ui:open-paper`、`ui:open-seal`、`ui:letter-drop`、`ui:paper-ink`、`ui:fridge-panel-drop`、`ui:fridge-drag-take`、`ui:submit-name`、`ui:pick-gender`、`ui:escape`；`study:toggle-study`
- **动作原语（75 个，`ctx.act.*` / `Npc.act`）**：内核 `waitUntil` / `wait` / `waitForStimulus`；`npc-core` `stopActivity`/`wake`/`settle`/`goTo`/`updateMotion`/`enter`/`moveHome`/`save`/`sound`/`flarePet`；`pet-affect` `talk`/`say`/`happy`/`sulk`/`emote`/`runOff`/`bothered`/`celebratePeace`/`noticeMeal`；`pet-core` `haltMotion`；`kitchen` `hot`/`panOff`/`onPan`/`takeFood`；`pet-meal` `serve`/`pauseServing`/`eatFromDish`/`markMealMove`/`clearMealMove`/`mealCooldown`；`pet-ball` `restBall`/`launchBall`/`dropBall`/`playBall`/`cancelBallPlay`；`pet-activity` `activity`；`pet-sleep` `wakeOnTime`/`snuggle`；`pet-listen` `seated`/`finishListen`；`pet-idle` `blink`/`nextActIn`/`studySit`；`pet-eat` `feed`/`eat`/`notice`/`care`/`isIll`/`isListening`/`fallStill`/`restAt`/`reconcile`；`pet-bath` `wash`/`bathed`；`dishes` `faucet`/`checkWaterTarget`/`flush`/`glassDrop`；`pet-hurt` `endLife`；`pet-touch` `blinkFor`/`fluff`/`haltWalk`/`leaveListen`；`ui-panels` `tapFridge`/`pour`/`hatch`/`openPaper`/`leaveLetter`/`fileLetter`；`study` `scheduleBell`/`toggleStudy`/`studyTick`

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

约束：脚本只读 `ctx` 快照，改状态只能通过 `ctx.act.*` / `ctx.emit`；`ctx.p.*` 是模块用 `perceptProvider` 注册的惰性感知；主行为槽同一时刻只保留一个挂起脚本（并行行为见下）；反射必须是同步的。写完后用 `tests/equivalence.test.js` 里同样的方式（同一场景分别跑 baseline 与 web，逐帧比较快照）确认与旧版行为一致。

更丰富的行为写法（可选模式，互不影响旧规则）：

```js
// 并行行为：自己的挂起槽，逐拍推进但不接管本拍（适合常驻小动作，例如走路时自顾自哼歌）
api.npc.behavior({
  id: 'hum-while-walk', order: 117, concurrent: true,
  when: c => c.self.moving && !c.self.hidden,
  run: function* (c) {
    for (;;) {
      yield c.act.waitUntil(x => x.self.moving);   // 等（并保持）在走路
      c.act.blink();
      yield c.act.wait(900);
    }
  },
});

// 可恢复行为：被更高优先级行为抢占时保存现场，轮到自己时从断点继续
api.npc.behavior({
  id: 'long-task', order: 112, resumable: true,
  when: c => c.self.at === 'study' && c.world.study,
  run: function* (c) {
    c.act.say();
    const rec = yield c.act.waitForStimulus('player:tap-pet');   // 等玩家轻拍
    c.act.emote('happy');
  },
});
```

### 寻路（nav 模块，A*，默认关闭）

`web/js/mods/nav.js` 给房间加了一层网格寻路，替代 `settle()` 里跨区时的硬编码门洞路点（`zone()` + `right`/`left` 三个 waypoint）：

- **网格**：房间用等距平面坐标 (u,v) ∈ [0,304]²（屏幕逻辑坐标 `P(u,v,0) = [232+v-u, 157+(u+v)/2]`），4 单位一格共 76×76 格；格子中心用 `walkable(x,y)` 判定——后墙一排（台面/冰箱）、浴室隔墙与栏杆、阳台栏杆（两扇门留净宽）、短隔断墙、书桌/椅子/床头柜（平面矩形）、小窝/浴缸（屏幕椭圆）、画板/花瓶脚点，再加现成的 `hiddenFloor` 与 `balconyClear`；移动家具（床/浴缸/画板/花瓶/椅子）位置变化时网格缓存自动重建
- **A***：8 邻域（直走 1、斜走 √2，禁止斜穿墙角），八方向距离启发；起点/终点若在障碍上（床上、浴缸里、椅子上）先取最近可走格；网格路径再按「视线可达」拉直（`clearLine` 2px 采样），输出 `hopTo` 用的屏幕路点（不含起点、终点在最后）
- **开关与动作**：默认关闭（不改旧行为，等价性测试照旧）。控制台/测试里 `Npc.act('navSetEnabled', true)` 开启后，`settle()` 调 `Npc.act('navRoute', x0, y0, x1, y1)` 取路线（返回 `null` 时回退旧路点）；调试可用 `Npc.act('navWalkable', x, y)` 与 `Npc.act('navClearLine', ax, ay, bx, by)`
- 测试见 `tests/nav.test.js`：可走判定、门洞路线、家具落点吸附、`settle()` 开关行为

## 测试（行为等价性 + 内核单测）

```bash
node --test        # 或 npm test；78 项，约 18 秒
```

- `tests/harness/` — Node vm 沙箱（假 DOM / 可拨动双时钟 / 种子化 `Math.random` / 假计时器），无浏览器即可驱动真实 `loop()`、派发指针点击与拖拽
- `tests/harness/fixtures/baseline-2.12.8.js` — 冻结的上游 v2.12.8 原始脚本（唯一改动：内嵌 base64 音乐换成 `assets/music.mp3` 路径），作为「最初版本」基线
- `tests/equivalence.test.js` — 同一场景在 baseline 与当前 `web/` 上逐帧/每 0.5s 比较完整快照（`g` 存档、`pet`、`room`、`panel`、`carry`、`drag`）：启动状态、模块与规则表、10 分钟空闲 ×3 种子、上菜吃饭（地板 ×5 种台面、冰箱藏身）、5 种打断、6 分钟事件模糊测试 ×4 种子；自主行为专项（球接/漏、画画 7400ms、玩球 750ms、听课、藏冰箱到点出门、番茄钟 study、到点睡觉→小睡→醒来回信）；交互专项——喂食 5 种路径、轻拍小冻 8 种状态、放下小冻 12 种目的地、点球 3 分支、闹别扭吃盘饭和解、房间物件点击 30+ 次、洗澡/肥皂/布与鸭子、碗柜/水槽/接水/冲洗/玻璃杯与盘子、烤箱/平底锅/蛋托/上菜/烹饪/冰箱、枕头/对调/柜袋/切菜/散落物、刀戳 5 次致死与重物砸落、冰箱货架点击与拖出、信纸画线与撤销、封蜡/回信、Esc、取名表单、拒绝触碰、拖醒/拖热锅/拖杯/拖球/拖盘心菜/拖盘沿/调光旋钮、蛋阶段托盘与杯子拖拽
- `tests/kernel.test.js` — 模块宿主（依赖/循环/事件/存档切片）、ctx（冻结/惰性感知/emit）、内核（behavior 顺序与接管、system 不接管与 when、活动行为在自身 order 槽推进、wait/waitUntil、guard 取消与重启、注册校验、错误）、反射（stimulus 顺序/新 ctx/同步限制/注册校验/嵌套刺激）、`Npc.act` 与 `waitForStimulus` 单测

### 端到端 UI 自动化（真实 Chromium 输入）

```bash
npm run test:e2e                      # 无头运行；可用 -- --out DIR 指定截图目录、-- --headed 显示窗口
```

`tests/e2e/browser-e2e.mjs` 不依赖 npm 包，直接用 Chrome DevTools Protocol 驱动本机 Chrome/Chromium（可用 `CHROME=/path/to/chrome` 指定）：启动内置静态服务器 → 用 `Input.dispatchMouseEvent`/`Input.dispatchKeyEvent`/`Input.insertText` 派发**受信任的真实鼠标/键盘输入**，走完 开冰箱 → 点托盘孵化 → 真 DOM 表单取名（输入/选性别/确认）→ 点小冻 → 开冰箱把食材拖到小冻身上喂食 → 把小冻拖进浴缸并点浴缸洗澡 → 拖调光旋钮 → 点日历并用 Esc 关闭 全流程，逐步断言游戏状态与刺激计数、收集控制台错误，并用 `Page.captureScreenshot` 存下各步截图（默认在临时目录，运行结束会打印路径）。

### CI（GitHub Actions）

仓库根目录的 `.github/workflows/ci.yml`（fork 的 `main` 分支）在 push / PR（`desktop/**` 或工作流变更）及手动触发时运行两个作业：

- `node-tests`：Node 22 上跑 `node --test`（78 项）与 `tests/e2e/browser-e2e.mjs`（用 ubuntu-latest 预装的 Chrome 走 CDP 真实输入；`CI=true` 时自动附加 `--no-sandbox --disable-dev-shm-usage`），并把各步截图作为构建产物上传
- `tauri-build`：安装 Tauri 2 的 Linux 依赖后跑 `cargo build --locked`，验证桌面壳可编译（仅编译，不打包）

上游根目录的 `index.html`、`docs/` 等保持不变。

### Release（GitHub Actions，构建安装包）

仓库根目录的 `.github/workflows/release.yml`（fork 的 `main` 分支）负责构建各平台 Tauri 安装包并自动发布 GitHub Release：

- 触发：
  - 推送 `v*` 或 `desktop-v*` tag（例如 `git tag desktop-v2.12.8 && git push fork desktop-v2.12.8`）：自动构建并直接发布为最新 Release
  - 或在 Actions 页手动运行 `Release` 工作流，填写 `tag`（默认 `desktop-v2.12.8`）；默认直接发布，设 `draft=true` 则只创建草稿
- 构建矩阵（`tauri build --bundles ...`）：
  - `macos-arm64`（`aarch64-apple-darwin`，dmg）、`macos-x64`（`x86_64-apple-darwin`，dmg）：两者都在 `macos-15-intel` runner 上构建（arm64 为交叉编译，避开 GitHub arm64 runner 容量排队）
  - `linux-x64`（ubuntu-22.04，deb + AppImage）
  - `windows-x64`（msi + NSIS `-setup.exe`）
- `release` 作业下载全部产物，上传前把文件名中的「一颗小冻」替换为 `hzmdong`（GitHub 资源名只允许 ASCII）；Release 不存在时 `gh release create --latest` 创建，已存在时幂等更新：删除多余旧资源、`gh release upload --clobber` 覆盖同名资源、同步说明并确保为已发布且 latest
- 发布草稿时创建的 tag 也会触发一次同名 tag 构建，表现为资源被覆盖重建一次，属正常现象
- 未签名：macOS 产物仅 ad-hoc 签名、未公证，首次打开需右键 → 打开或 `xattr -cr "/Applications/一颗小冻.app"`；如需正式签名/公证，需另行配置 Apple 证书等 secrets
- 许可：上游无 LICENSE，安装包仅供个人自用；对外分发前需取得原作者许可

手动触发示例：

```bash
gh workflow run release.yml -R HarriusQin/hzmdong -f tag=desktop-v2.12.8              # 构建并发布
gh workflow run release.yml -R HarriusQin/hzmdong -f tag=desktop-v2.12.8 -f draft=true  # 仅草稿
```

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
