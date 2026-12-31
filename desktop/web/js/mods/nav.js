// 模块：nav — 房间寻路（等距平面网格 + A* + 视线拉直）。
// 默认关闭：Npc.act('navSetEnabled', true) 开启后 settle() 的跨区移动走本模块算出的路点；
// 关闭或算不出路线时回退旧版手工门洞路点（与上游逐帧等价不受影响）。
//
// 坐标与网格：房间用等距平面坐标 (u,v) ∈ [0,304]²（屏幕逻辑坐标 P(u,v,0) = [232+v-u, 157+(u+v)/2]）。
// 网格 4 平面单位一格（76×76），格子中心采样 walkable(u,v)。障碍按房间美术几何写死：
//   地板边界、厨房台面+冰箱、浴室隔墙与栏杆、阳台栏杆（留两扇门）、短隔断墙、
//   书桌/椅子/床头柜（平面矩形）、小窝（床）/浴缸（屏幕椭圆）、画板/花瓶（脚点方块）、
//   右墙夹缝 hiddenFloor、阳台栏杆间距与前沿 balconyClear。
// 寻路：A*（8 邻域、禁止斜穿墙角）→ 起点/终点若在障碍上（床上/浴缸里/椅子上）取最近可走格 →
//   路径按视线可达拉直 → 去掉起点、以屏幕路点数组返回（终点在最后）。
Modules.defineModule({
  id: 'nav',
  version: '0.1.0',
  requires: ['legacy-world'],
  setup(api) {
    const CELL = 4, SPAN = 304, SIZE = Math.ceil(SPAN / CELL);   // 76×76 格
    const DIAG = Math.SQRT2;

    let enabled = false;          // 开关：默认关闭，开启后才接管 settle() 的跨区路点
    let grid = null, gridKey = ''; // 可走网格缓存（移动家具位置变化时重建）

    // ---- 几何判定 -------------------------------------------------------------
    // 轴对齐线段（含半宽 h）命中：u∈[min-h,max+h] 且 v∈[min-h,max+h]
    function nearSeg(u, v, u1, v1, u2, v2, h) {
      return u >= Math.min(u1, u2) - h && u <= Math.max(u1, u2) + h
        && v >= Math.min(v1, v2) - h && v <= Math.max(v1, v2) + h;
    }

    // 平面坐标 (u,v) 是否可通行（房间结构 + 固定家具）
    function walkableUV(u, v) {
      if (u < 8 || v < 8 || u > 296 || v > 296) return false;        // 地板边界（后墙 u=0/v=0 与切面前缘）
      if (u <= 146 && v <= 49) return false;                          // 厨房台面（沿 v=0 后墙）
      if (u >= 140 && u <= 195 && v <= 58) return false;              // 冰箱
      if (nearSeg(u, v, 196, 0, 196, 52, 4)) return false;            // 浴室隔墙（入口在 v≈56..108）
      if (nearSeg(u, v, 198, 111, 198, 145, 3)) return false;         // 浴室回栏 bathReturn
      if (nearSeg(u, v, 198, 145, 216, 145, 3)) return false;         // 浴室前栏左段
      if (nearSeg(u, v, 270, 145, 302, 145, 3)) return false;         // 浴室前栏右段（216..270 是入口）
      if (nearSeg(u, v, 157, 161, 175, 161, 3)) return false;         // 阳台后栏：v=161 左段
      if (nearSeg(u, v, 157, 161, 157, 179, 3)) return false;         // 阳台后栏：u=157 上段
      if (nearSeg(u, v, 157, 237, 157, 302, 3)) return false;         // 阳台后栏：u=157 下段（179..237 是门）
      if (nearSeg(u, v, 245, 161, 302, 161, 3)) return false;         // 阳台后栏：v=161 右段（175..245 是门）
      if (nearSeg(u, v, 157, 302, 302, 302, 3)) return false;         // 阳台前栏 v=302
      if (nearSeg(u, v, 302, 161, 302, 302, 3)) return false;         // 阳台前栏 u=302
      // 阳台两扇门再收 2 单位净宽（与 balconyClear 的 m=13 同向），避免可走格正好压在门框边界上
      if (Math.abs(u - 157) < 16 && v > 150 && v < 300 && (v < 196 || v > 220)) return false;
      if (Math.abs(v - 161) < 16 && u > 143 && u < 296 && (u < 192 || u > 228)) return false;
      if (nearSeg(u, v, 0, 114, 68, 114, 4)) return false;            // 短隔断墙 divider
      if (u <= 50 && v >= 113 && v <= 217) return false;              // 书桌（平面矩形）
      if (u >= 51 && u <= 84 && v >= 158 && v <= 191) return false;   // 椅子（含扶手）
      if (u <= 37 && v >= 210 && v <= 241) return false;              // 床头柜
      return true;
    }

    // 屏幕逻辑坐标 (x,y) 是否可通行：平面判定 + 家具椭圆/脚点 + 现成的墙体与阳台检查
    function walkable(x, y) {
      const u = y - 157 - (x - 232) / 2;
      const v = y - 157 + (x - 232) / 2;
      if (!walkableUV(u, v)) return false;
      if (hiddenFloor(x, y, 19)) return false;                        // 右墙夹缝（床后一带）
      if (!balconyClear('pet', x, y, 19)) return false;               // 阳台栏杆/立柱/前沿（含两扇门的净宽）
      const [bx, by] = loc('bed');
      if (((x - bx) / 58) ** 2 + ((y - by) / 46) ** 2 < 1) return false;   // 小窝（床）
      const [tx, ty] = loc('tub');
      if (((x - tx) / 56) ** 2 + ((y - ty) / 40) ** 2 < 1) return false;   // 浴缸
      const [sx, sy] = loc('sketch');
      if (Math.abs(x - sx) < 20 && Math.abs(y - sy) < 14) return false;    // 画板
      const [fx, fy] = loc('flowers');
      if (Math.abs(x - fx) < 15 && Math.abs(y - fy) < 9) return false;     // 花瓶
      return true;
    }

    // 网格构建（移动家具会改变 loc/place，所以用位置串做缓存键）
    function gridKeyNow() {
      return JSON.stringify([loc('bed'), loc('tub'), loc('sketch'), loc('flowers'), place('chair')]);
    }
    function buildGrid() {
      grid = new Uint8Array(SIZE * SIZE);
      for (let j = 0; j < SIZE; j++) {
        for (let i = 0; i < SIZE; i++) {
          const u = (i + 0.5) * CELL, v = (j + 0.5) * CELL;
          const x = 232 + v - u, y = 157 + (u + v) / 2;
          grid[j * SIZE + i] = walkable(x, y) ? 1 : 0;
        }
      }
      gridKey = gridKeyNow();
    }
    function ensureGrid() {
      if (!grid || gridKey !== gridKeyNow()) buildGrid();
      return grid;
    }

    // 屏幕坐标 ↔ 平面坐标
    const toUV = (x, y) => [y - 157 - (x - 232) / 2, y - 157 + (x - 232) / 2];
    const toXY = (u, v) => [Math.round(232 + v - u), Math.round(157 + (u + v) / 2)];
    const cellIndex = (u, v) => {
      const i = Math.min(SIZE - 1, Math.max(0, Math.floor(u / CELL)));
      const j = Math.min(SIZE - 1, Math.max(0, Math.floor(v / CELL)));
      return j * SIZE + i;
    };
    const cellXY = idx => {
      const i = idx % SIZE, j = (idx - i) / SIZE;
      return toXY((i + 0.5) * CELL, (j + 0.5) * CELL);
    };

    // 离 (u,v) 最近的可走格（按环向外扩，最多 16 格）；找不到返回 -1
    function nearestFree(u, v) {
      const g = ensureGrid();
      const ci = Math.min(SIZE - 1, Math.max(0, Math.floor(u / CELL)));
      const cj = Math.min(SIZE - 1, Math.max(0, Math.floor(v / CELL)));
      if (g[cj * SIZE + ci]) return cj * SIZE + ci;
      for (let r = 1; r <= 16; r++) {
        let best = -1, bestD = Infinity;
        for (let dj = -r; dj <= r; dj++) {
          for (let di = -r; di <= r; di++) {
            if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
            const i = ci + di, j = cj + dj;
            if (i < 0 || j < 0 || i >= SIZE || j >= SIZE) continue;
            if (!g[j * SIZE + i]) continue;
            const d = di * di + dj * dj;
            if (d < bestD) { bestD = d; best = j * SIZE + i; }
          }
        }
        if (best >= 0) return best;
      }
      return -1;
    }

    // A*：8 邻域（直走 1、斜走 √2，禁止斜穿墙角），八方向距离启发；返回格子序列（含首尾）或 null
    function astar(start, goal) {
      const g = ensureGrid();
      const n = SIZE * SIZE;
      const score = new Float32Array(n).fill(Infinity);
      const came = new Int32Array(n).fill(-1);
      const closed = new Uint8Array(n);
      const gi = goal % SIZE, gj = (goal - gi) / SIZE;
      const h = idx => {
        const i = idx % SIZE, j = (idx - i) / SIZE;
        const dx = Math.abs(i - gi), dy = Math.abs(j - gj);
        return (dx + dy) + (DIAG - 2) * Math.min(dx, dy);
      };
      // 二叉小根堆（按 f 值）
      const heapF = [], heapI = [];
      const push = (f, idx) => {
        let k = heapF.length;
        heapF.push(f); heapI.push(idx);
        while (k > 0) {
          const p = (k - 1) >> 1;
          if (heapF[p] <= heapF[k]) break;
          [heapF[p], heapF[k]] = [heapF[k], heapF[p]];
          [heapI[p], heapI[k]] = [heapI[k], heapI[p]];
          k = p;
        }
      };
      const pop = () => {
        const top = heapI[0];
        const lf = heapF.pop(), li = heapI.pop();
        if (heapF.length) {
          heapF[0] = lf; heapI[0] = li;
          let k = 0;
          for (;;) {
            const l = k * 2 + 1, r = l + 1;
            let m = k;
            if (l < heapF.length && heapF[l] < heapF[m]) m = l;
            if (r < heapF.length && heapF[r] < heapF[m]) m = r;
            if (m === k) break;
            [heapF[m], heapF[k]] = [heapF[k], heapF[m]];
            [heapI[m], heapI[k]] = [heapI[k], heapI[m]];
            k = m;
          }
        }
        return top;
      };
      score[start] = 0;
      push(h(start), start);
      while (heapF.length) {
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if (cur === goal) break;
        const ci = cur % SIZE, cj = (cur - ci) / SIZE;
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            if (!di && !dj) continue;
            const ni = ci + di, nj = cj + dj;
            if (ni < 0 || nj < 0 || ni >= SIZE || nj >= SIZE) continue;
            const nk = nj * SIZE + ni;
            if (!g[nk] || closed[nk]) continue;
            if (di && dj && (!g[cj * SIZE + ni] || !g[nj * SIZE + ci])) continue;   // 不斜穿墙角
            const nd = score[cur] + (di && dj ? DIAG : 1);
            if (nd < score[nk]) {
              score[nk] = nd;
              came[nk] = cur;
              push(nd + h(nk), nk);
            }
          }
        }
      }
      if (goal !== start && came[goal] < 0) return null;
      const path = [];
      for (let k = goal; k >= 0; k = came[k]) {
        path.push(k);
        if (k === start) break;
      }
      return path.reverse();
    }

    // 线段 a→b 是否全程可走（按 2px 步长采样 walkable），供路径拉直使用
    function clearLine(ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        if (!walkable(ax + dx * t, ay + dy * t)) return false;
      }
      return true;
    }

    // 视线拉直：从每个点尽量跳过中间格点直达最远的可见点
    function smooth(pts) {
      if (pts.length <= 2) return pts.slice();
      const out = [pts[0]];
      let i = 0;
      while (i < pts.length - 1) {
        let j = pts.length - 1;
        while (j > i + 1 && !clearLine(pts[i][0], pts[i][1], pts[j][0], pts[j][1])) j--;
        out.push(pts[j]);
        i = j;
      }
      return out;
    }

    // 路线：屏幕坐标 (x0,y0)→(x1,y1)，返回屏幕路点数组（去掉起点、终点在最后）；找不到返回 null
    function route(x0, y0, x1, y1) {
      if (Math.hypot(x1 - x0, y1 - y0) < 2) return null;
      ensureGrid();
      const [u0, v0] = toUV(x0, y0), [u1, v1] = toUV(x1, y1);
      const s = nearestFree(u0, v0), t = nearestFree(u1, v1);
      if (s < 0 || t < 0) return null;
      const cells = astar(s, t);
      if (!cells) return null;
      const start = [Math.round(x0), Math.round(y0)];
      const goal = [Math.round(x1), Math.round(y1)];
      const startFree = walkable(x0, y0), goalFree = walkable(x1, y1);
      // 起点→[起点/终点]：起点自由则从真实位置直接拉直；终点自由则把真实终点并进点列一起拉直。
      let poly = [start, ...cells.map(cellXY)];
      if (goalFree) poly.push(goal);
      let pts = smooth(poly);
      if (!goalFree) pts.push(goal);          // 终点在床/浴缸/椅子上：最后一步直接跳上去
      pts = pts.slice(1);                     // hopTo 从当前位置起步，去掉起点
      // 去掉重复点（相邻 <1px）
      const out = [];
      for (const p of pts) {
        const q = out[out.length - 1];
        if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= 1) out.push(p);
      }
      return out.length ? out : null;
    }

    // ---- 对外动作（原语） ------------------------------------------------------
    api.npc.action('navSetEnabled', on => { enabled = !!on; return enabled; });
    api.npc.action('navEnabled', () => enabled);
    // settle() 调用：未开启返回 null（走旧路点）；开启时返回路点数组或 null（寻路失败也回退旧路点）
    api.npc.action('navRoute', (x0, y0, x1, y1) => (enabled ? route(x0, y0, x1, y1) : null));
    // 调试/测试用：单点可走判定与线段可走判定
    api.npc.action('navWalkable', (x, y) => walkable(x, y));
    api.npc.action('navClearLine', (ax, ay, bx, by) => clearLine(ax, ay, bx, by));
  },
});
