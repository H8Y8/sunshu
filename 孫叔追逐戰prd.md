# 孫叔追逐戰（SunShu Chase）

## 1. 產品定位

一款**只為手機打造的即時動作追逐遊戲**。
不教學、不文字說明，進來 3 秒內就能開始玩。
核心樂趣來自「差一點就被抓到」的高壓操作與 Flash 時機掌握。

---

## 2. 核心玩法（一句話）

玩家操控自己的頭像在場地中逃跑，被「孫叔頭像」追逐，
靠移動與 Flash 撐越久、用得越準，分數越高。

---

## 3. 操作方式（手機限定）

* 單指滑動：移動角色
* 單指點擊：Flash（短距離瞬移）

無任何其他按鍵、技能或道具。

---

## 4. Flash 機制（已定稿）

* Flash 為瞬間位移，距離固定
* 有冷卻時間（CD）
* 冷卻中無法再次使用
* Flash **不會無敵**，位移錯誤直接死亡

Flash 是唯一高技巧操作，也是整個遊戲的天花板。

---

## 5. 追逐者（孫叔）行為規則

* 永遠朝玩家當前位置移動
* 轉向有慣性延遲，可被誘導
* 追逐時間越久，移動速度逐步提升
* 與玩家距離過近時，畫面產生強烈壓迫特效

孫叔不需要聰明，只需要「逼人犯錯」。

---

## 6. 計分規則（定稿）

分數不是單純活多久。

**最終分數 = 存活時間 × Flash 精準係數**

Flash 精準係數來自：

* Flash 成功拉開距離（加分）
* Flash 過早或無效（不加）
* 冷卻中死亡（係數下降）

結果：

* 亂用 Flash 的玩家活不久也低分
* 少用但準的玩家會衝上排行榜

---

## 7. 隱藏高階技巧（高手才會發現）

### 「Flash 殘影窗口」

當玩家在 **孫叔極近距離（幾乎貼臉）時使用 Flash**：

* 會觸發極短時間的「殘影窗口」
* 畫面出現拖尾殘影與瞬間色彩爆閃
* 該次 Flash 的精準係數大幅提升

特點：

* 沒有 UI 提示
* 沒有教學說明
* 新手幾乎不會刻意做到
* 高手會為了這個窗口冒險

這是炫耀與錄影的來源。

---

## 8. 視覺與特效風格

* 深色背景＋高對比霓虹光效
* Flash 伴隨：

  * 畫面瞬間縮放
  * 顏色反相或閃白
  * 位移殘影
* 孫叔接近時：

  * 頭像微放大
  * 螢幕邊緣震動與暗角壓迫

畫面目標：
**不需要看懂，也知道現在很危險。**

---

## 9. 角色與頭像

* 預設追逐者：孫叔頭像
* 玩家可上傳自己的頭像作為角色
* 頭像自動裁切為圓形
* 不影響判定，只影響代入感與羞恥感

---

## 10. 排行榜（手機優先）

* 今日最高分
* 歷史最高分
* 顯示：

  * 暱稱
  * 分數
  * 存活秒數

排行榜即時更新，無需登入。

---

## 11. 結束畫面

死亡瞬間定格 0.3 秒
顯示一句話：

「你被孫叔抓到了」

下方：

* 存活時間
* 分數
* 再來一次（最大按鈕）

---

## 12. 不做清單（第一版）

* 不做教學
* 不做多角色
* 不做音樂選擇
* 不做橫向玩法擴充
* 不支援桌機

---

## 13. 手機操作事件結構（技術實作）

### 核心原則

* **只用 pointer events**
* **不要區分 touch / mouse**
* **不要依賴 onClick**
* 所有判定以「時間戳 + 向量」為核心

### 事件模型（定稿）

你只需要三個事件來源：

1. `pointerdown`
2. `pointermove`
3. `pointerup`

狀態結構建議長這樣（概念層，不是語法）：

```typescript
interface PointerState {
  pointerId: number;
  startTime: number;
  lastMoveTime: number;
  currentPosition: { x: number; y: number };
  velocityVector: { x: number; y: number };
  isFlashTriggered: boolean;
}
```

### 操作邏輯（重點）

* **移動**：來自 `pointermove` 的方向向量
* **Flash**：`pointerdown → pointerup` 的「短點擊」
* Flash 判定只看「按壓時長」，不看距離

> **手感關鍵在這一句：**
> **Flash 永遠是「意圖行為」，不是滑動副產品**

### 建議閾值（可直接用）

* `tapDuration ≤ 120ms` → Flash
* `tapDuration > 120ms` → 視為移動開始
* 移動速度做一次 low-pass filter（避免抖動）

### 實作要點

```typescript
// 範例邏輯（偽代碼）
onPointerDown(event) {
  state.startTime = Date.now();
  state.currentPosition = { x: event.x, y: event.y };
  state.isFlashTriggered = false;
}

onPointerMove(event) {
  if (Date.now() - state.startTime > 120) {
    // 視為移動
    updateVelocity(event);
    movePlayer(state.velocityVector);
  }
}

onPointerUp(event) {
  const duration = Date.now() - state.startTime;
  if (duration <= 120 && !state.isFlashTriggered) {
    triggerFlash();
  }
}
```

---

## 14. Flash 冷卻與「殘影窗口」數學判定（重點中的重點）

這裡是整個遊戲高手與新手分水嶺。

### 基本 Flash 參數（第一版定死）

* Flash 距離：固定（例如 1.8 × 角色直徑）
* 冷卻時間 CD：1.2 秒
* 無敵時間：**0 秒**

### 距離模型（一定要用平方距離）

不要用 `sqrt`，不要浪費效能。

定義：

```typescript
// 計算平方距離（避免 sqrt）
const distanceSquared = 
  (player.x - chaser.x) ** 2 + 
  (player.y - chaser.y) ** 2;
```

### 危險距離閾值

```typescript
const DANGER_RADIUS = 1.3 * playerRadius;
const DANGER_RADIUS_SQUARED = DANGER_RADIUS ** 2; // 預先計算
```

### 殘影窗口（Hidden High-Skill Mechanic）

**觸發條件（全部要成立）：**

1. Flash 當下 **不在冷卻中**
2. Flash 觸發當幀
3. `distanceSquared ≤ DANGER_RADIUS_SQUARED`

成立 → 觸發「殘影窗口」

### 殘影窗口效果（數學層）

* 該次 Flash 記為 `precisionFlash = true`
* Flash 精準係數倍率：

  * 一般 Flash：`× 1.0`
  * 殘影 Flash：`× 1.35`
* 同時啟動 **短暫 hit-stop（~40ms）**

  * 不是減速世界
  * 是凍結畫面，讓大腦「感覺很帥」

> **關鍵不是倍率，是那 40ms**
> **那是「高手知道自己做對了」的瞬間**

### 實作範例

```typescript
function executeFlash() {
  if (flashCooldownRemaining > 0) return;
  
  const distSq = getDistanceSquared(player, chaser);
  const isPrecision = distSq <= DANGER_RADIUS_SQUARED;
  
  // 執行位移
  flashPlayer(flashDistance, flashDirection);
  
  if (isPrecision) {
    // 殘影窗口觸發
    precisionFlashCount++;
    scoreMultiplier *= 1.35;
    triggerHitStop(40); // 40ms 畫面凍結
    playPrecisionFlashEffect();
  }
  
  flashCooldownRemaining = FLASH_COOLDOWN_MS;
}
```

---

## 15. 排行榜資料表 Schema（極簡但夠用）

你現在要的是「快、穩、可洗榜」，不是電競系統。

### Table：`leaderboard_scores`

```sql
CREATE TABLE leaderboard_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname VARCHAR(50) NOT NULL,
  score INTEGER NOT NULL,
  survival_time_ms INTEGER NOT NULL,
  precision_flash_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 索引優化
CREATE INDEX idx_leaderboard_score ON leaderboard_scores(score DESC, survival_time_ms DESC, created_at ASC);
CREATE INDEX idx_leaderboard_today ON leaderboard_scores(created_at) WHERE created_at >= CURRENT_DATE;
```

### 設計決策說明

* **不存裝置、不存 IP**（避免摩擦）
* `precision_flash_count` 是後續社交炫耀用
* 排行榜排序：

  1. `score DESC`
  2. `survival_time_ms DESC`
  3. `created_at ASC`（避免抖動）

### RLS 政策（Supabase）

```sql
-- 允許所有人讀取排行榜
CREATE POLICY "Allow public read" ON leaderboard_scores
  FOR SELECT USING (true);

-- 允許所有人插入分數（匿名提交）
CREATE POLICY "Allow public insert" ON leaderboard_scores
  FOR INSERT WITH CHECK (true);

-- 啟用 RLS
ALTER TABLE leaderboard_scores ENABLE ROW LEVEL SECURITY;
```

### 查詢建議

```sql
-- 今日榜（Top 50）
SELECT nickname, score, survival_time_ms, precision_flash_count
FROM leaderboard_scores
WHERE created_at >= CURRENT_DATE
ORDER BY score DESC, survival_time_ms DESC, created_at ASC
LIMIT 50;

-- 歷史榜（Top 50）
SELECT nickname, score, survival_time_ms, precision_flash_count
FROM leaderboard_scores
ORDER BY score DESC, survival_time_ms DESC, created_at ASC
LIMIT 50;
```

---

## 16. Next.js / Phaser / PixiJS 實作組合（現實最優解）

### 結論先講

**Next.js + Phaser（Canvas 模式）**

PixiJS 很快，但你會多花時間補遊戲結構。
Phaser 對你這種「一個場景、一個 loop」反而省腦力。

### 架構切法（重要）

#### Next.js 負責

* 路由（`/`, `/game`, `/leaderboard`）
* 排行榜 API（`/api/leaderboard`）
* SEO（分享用）
* 頭像上傳處理

#### Phaser 負責

* 單一 Scene（`GameScene`）
* `update(delta)` 控制一切
* 完全不碰 DOM
* Canvas 渲染

### 手感關鍵設定

```typescript
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  physics: {
    default: false, // 關閉物理引擎，自己寫
  },
  render: {
    antialias: false, // 頭像會更銳利
    pixelArt: false,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};
```

### 目錄結構建議

```
src/
├── app/
│   ├── page.tsx              # 首頁（上傳頭像 + 開始）
│   ├── game/
│   │   └── page.tsx          # 遊戲頁面（Phaser 容器）
│   ├── leaderboard/
│   │   └── page.tsx          # 排行榜頁面
│   └── api/
│       └── leaderboard/
│           └── route.ts      # 排行榜 API
├── game/
│   ├── GameScene.ts          # 主遊戲場景
│   ├── Player.ts             # 玩家邏輯
│   ├── Chaser.ts             # 追逐者邏輯
│   ├── FlashSystem.ts        # Flash 系統
│   └── EffectManager.ts      # 特效管理
└── lib/
    └── supabase.ts           # Supabase 客戶端
```

---

## 17. 手感優化 Checklist（請照做）

### 禁止事項

* ❌ 禁止任何 `setTimeout` 控制遊戲行為
* ❌ 禁止在 `update()` 外改變遊戲狀態
* ❌ 禁止 Flash 位移使用插值動畫
* ❌ 禁止使用 Phaser 內建物理引擎

### 必做事項

* ✅ 所有狀態只在 `update(delta)` 改
* ✅ Flash 位移直接改 position，不插值
* ✅ hit-stop 用「暫停 update 幀數」，不是減速
* ✅ 固定 timestep 或 clamp delta（避免卡頓影響判定）
* ✅ 關閉 image smoothing（頭像更銳利）

### 固定 Timestep 實作

```typescript
class GameScene extends Phaser.Scene {
  private accumulator = 0;
  private readonly FIXED_TIMESTEP = 1000 / 60; // 60 FPS

  update(time: number, delta: number) {
    // Clamp delta（避免極端卡頓）
    delta = Math.min(delta, 100);
    
    this.accumulator += delta;
    
    while (this.accumulator >= this.FIXED_TIMESTEP) {
      this.fixedUpdate(this.FIXED_TIMESTEP);
      this.accumulator -= this.FIXED_TIMESTEP;
    }
  }
  
  private fixedUpdate(delta: number) {
    // 所有遊戲邏輯在這裡
    this.updatePlayer(delta);
    this.updateChaser(delta);
    this.checkCollision();
  }
}
```

---

## 18. 追逐者 AI 行為細節

### 移動邏輯

```typescript
class Chaser {
  private speed = 120; // 初始速度（像素/秒）
  private speedIncreaseRate = 2; // 每秒增加速度
  private maxSpeed = 200;
  private turnSmoothing = 0.15; // 轉向平滑度（0-1）
  
  update(delta: number, playerPos: Vector2) {
    // 速度隨時間增加
    this.speed = Math.min(
      this.speed + this.speedIncreaseRate * (delta / 1000),
      this.maxSpeed
    );
    
    // 計算目標方向
    const targetDir = {
      x: playerPos.x - this.x,
      y: playerPos.y - this.y,
    };
    const targetAngle = Math.atan2(targetDir.y, targetDir.x);
    
    // 平滑轉向（慣性延遲）
    this.angle = lerpAngle(
      this.angle, 
      targetAngle, 
      this.turnSmoothing
    );
    
    // 移動
    this.x += Math.cos(this.angle) * this.speed * (delta / 1000);
    this.y += Math.sin(this.angle) * this.speed * (delta / 1000);
  }
}
```

### 壓迫特效觸發

```typescript
// 在 GameScene 中
private updatePressureEffects() {
  const distSq = getDistanceSquared(this.player, this.chaser);
  const warningDistSq = (3 * PLAYER_RADIUS) ** 2;
  
  if (distSq < warningDistSq) {
    const intensity = 1 - Math.sqrt(distSq / warningDistSq);
    
    // 螢幕邊緣暗角
    this.vignetteEffect.setIntensity(intensity * 0.7);
    
    // 微震動
    this.cameras.main.shake(50, 0.002 * intensity);
    
    // 孫叔頭像微放大
    this.chaser.setScale(1 + intensity * 0.15);
  }
}
```

---

## 19. 視覺特效實作指南

### Flash 特效組合

```typescript
private triggerFlashEffect(isPrecision: boolean) {
  // 1. 畫面瞬間縮放
  this.cameras.main.zoomTo(1.1, 50, 'Cubic.easeOut');
  this.cameras.main.zoomTo(1.0, 100, 'Cubic.easeIn', false, 50);
  
  // 2. 顏色反相閃白
  this.cameras.main.flash(80, 255, 255, 255);
  
  // 3. 位移殘影
  this.createAfterImage(this.player.x, this.player.y);
  
  if (isPrecision) {
    // 4. 殘影窗口額外特效
    this.cameras.main.flash(40, 255, 200, 0); // 金色閃光
    this.createPrecisionBurst();
    this.triggerHitStop(40);
  }
}

private createAfterImage(x: number, y: number) {
  const afterImage = this.add.image(x, y, 'player-avatar');
  afterImage.setAlpha(0.6);
  
  this.tweens.add({
    targets: afterImage,
    alpha: 0,
    duration: 200,
    onComplete: () => afterImage.destroy(),
  });
}

private triggerHitStop(durationMs: number) {
  this.hitStopFrames = Math.ceil(durationMs / (1000 / 60));
}
```

### 殘影爆發效果

```typescript
private createPrecisionBurst() {
  const particles = this.add.particles('particle');
  const emitter = particles.createEmitter({
    x: this.player.x,
    y: this.player.y,
    speed: { min: 100, max: 200 },
    angle: { min: 0, max: 360 },
    scale: { start: 1, end: 0 },
    alpha: { start: 1, end: 0 },
    lifespan: 300,
    quantity: 20,
    blendMode: 'ADD',
  });
  
  this.time.delayedCall(300, () => {
    particles.destroy();
  });
}
```

---

## 20. 計分系統詳細公式

### 最終分數計算

```typescript
interface GameStats {
  survivalTimeMs: number;
  totalFlashCount: number;
  precisionFlashCount: number;
  effectiveFlashCount: number; // Flash 後成功拉開距離
}

function calculateFinalScore(stats: GameStats): number {
  // 基礎分數：存活時間（毫秒轉秒）
  const baseScore = stats.survivalTimeMs / 1000;
  
  // Flash 精準係數
  const precisionRatio = stats.precisionFlashCount / Math.max(stats.totalFlashCount, 1);
  const effectiveRatio = stats.effectiveFlashCount / Math.max(stats.totalFlashCount, 1);
  
  // 綜合係數（1.0 ~ 2.0）
  const flashMultiplier = 1.0 + 
    (precisionRatio * 0.5) +  // 殘影窗口貢獻
    (effectiveRatio * 0.5);   // 有效 Flash 貢獻
  
  // 最終分數（四捨五入）
  return Math.round(baseScore * flashMultiplier);
}
```

### 有效 Flash 判定

```typescript
private checkFlashEffectiveness() {
  const distBeforeFlash = this.distanceBeforeFlash;
  const distAfterFlash = getDistance(this.player, this.chaser);
  
  if (distAfterFlash > distBeforeFlash * 1.2) {
    // Flash 成功拉開至少 20% 距離
    this.effectiveFlashCount++;
  }
}
```

---

## 21. 場地設計

### 場地規格

* 矩形場地，邊界不可穿越
* 尺寸：`視窗寬度 × 視窗高度`（動態適應）
* 最小安全區域：`800px × 600px`
* 背景：深色漸層 + 微光網格

### 邊界碰撞

```typescript
private constrainToField(entity: { x: number; y: number; radius: number }) {
  const minX = entity.radius;
  const maxX = this.fieldWidth - entity.radius;
  const minY = entity.radius;
  const maxY = this.fieldHeight - entity.radius;
  
  entity.x = Phaser.Math.Clamp(entity.x, minX, maxX);
  entity.y = Phaser.Math.Clamp(entity.y, minY, maxY);
}
```

---

## 22. 音效設計

### 必要音效

1. **Flash 音效**
   - 一般 Flash：清脆的「咻」聲
   - 殘影 Flash：帶電流感的「滋啦」聲

2. **環境音效**
   - 背景音樂：緊張的電子節奏（循環）
   - 接近警告：低頻脈衝音（距離越近越快）

3. **結束音效**
   - 被抓到：沉重的「碰」+ 短暫靜音

### 音效實作

```typescript
class AudioManager {
  private bgm: Phaser.Sound.BaseSound;
  private warningSound: Phaser.Sound.BaseSound;
  
  playFlashSound(isPrecision: boolean) {
    const key = isPrecision ? 'flash-precision' : 'flash-normal';
    this.scene.sound.play(key, { volume: 0.6 });
  }
  
  updateWarningSound(distance: number) {
    const warningThreshold = 200;
    if (distance < warningThreshold) {
      const rate = 1 + (1 - distance / warningThreshold);
      this.warningSound.setRate(rate);
      if (!this.warningSound.isPlaying) {
        this.warningSound.play({ loop: true });
      }
    } else {
      this.warningSound.stop();
    }
  }
}
```

---

## 23. 效能優化要點

### 渲染優化

* 使用 Canvas 模式（不用 WebGL，避免 mobile 相容問題）
* 關閉不必要的 Phaser 功能（物理引擎、粒子系統預載）
* 限制粒子數量（殘影特效最多 20 個粒子）

### 記憶體管理

```typescript
// 對象池：重用殘影對象
class AfterImagePool {
  private pool: Phaser.GameObjects.Image[] = [];
  
  get(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
    let image = this.pool.pop();
    if (!image) {
      image = scene.add.image(0, 0, 'player-avatar');
    }
    image.setPosition(x, y);
    image.setAlpha(0.6);
    image.setActive(true);
    image.setVisible(true);
    return image;
  }
  
  release(image: Phaser.GameObjects.Image) {
    image.setActive(false);
    image.setVisible(false);
    this.pool.push(image);
  }
}
```

---

## 24. API 路由設計

### POST `/api/leaderboard`

提交分數

**Request Body:**
```typescript
{
  nickname: string;      // 1-20 字元
  score: number;         // 最終分數
  survivalTimeMs: number;
  precisionFlashCount: number;
}
```

**Response:**
```typescript
{
  success: boolean;
  rank?: number;         // 該分數的排名
  isTopScore?: boolean;  // 是否進入 Top 50
}
```

### GET `/api/leaderboard?type=today|all`

取得排行榜

**Response:**
```typescript
{
  scores: Array<{
    rank: number;
    nickname: string;
    score: number;
    survivalTimeMs: number;
    precisionFlashCount: number;
    createdAt: string;
  }>;
}
```

---

## 25. 部署與環境變數

### 環境變數（`.env.local`）

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### Vercel 部署設定

* Framework Preset: Next.js
* Build Command: `npm run build`
* Output Directory: `.next`
* Install Command: `npm install`

### 效能目標

* First Contentful Paint: < 1.5s
* Time to Interactive: < 2.5s
* Lighthouse Performance: > 90

---

## 26. 測試清單（上線前必做）

### 功能測試

- [ ] Flash 在冷卻中無法觸發
- [ ] 殘影窗口在極近距離正確觸發
- [ ] 邊界碰撞正確限制移動
- [ ] 分數計算公式正確
- [ ] 排行榜即時更新

### 手感測試

- [ ] 點擊 < 120ms 觸發 Flash
- [ ] 滑動 > 120ms 開始移動
- [ ] Flash 位移無延遲（直接改 position）
- [ ] hit-stop 40ms 感覺明顯但不卡頓
- [ ] 追逐者轉向有慣性感

### 裝置測試

- [ ] iPhone Safari（iOS 15+）
- [ ] Android Chrome（Android 10+）
- [ ] 不同螢幕尺寸（375px ~ 428px 寬度）
- [ ] 橫向模式禁用或提示

### 效能測試

- [ ] 60 FPS 穩定運行（使用 Chrome DevTools）
- [ ] 記憶體無洩漏（長時間遊玩）
- [ ] 網路延遲不影響遊戲手感（排行榜非同步）

---

## 27. 上線後迭代方向（保留）

### 短期（1-2 週）

* 分享功能（截圖 + 分數）
* 每日挑戰模式（固定種子）
* 音效開關

### 中期（1-2 月）

* 追逐者皮膚（可上傳）
* 成就系統（隱藏）
* 好友對戰（比分數）

### 長期（3+ 月）

* 多追逐者模式
* 場地變化（障礙物）
* 賽季排行榜

---

## 28. 關鍵成功指標（KPI）

### 留存指標

* D1 留存率 > 40%
* D7 留存率 > 20%
* 平均遊玩次數/天 > 3

### 參與指標

* 平均存活時間 > 15 秒
* 殘影 Flash 觸發率 > 5%（高手指標）
* 分享率 > 10%

### 技術指標

* 遊戲載入時間 < 3 秒
* 崩潰率 < 0.5%
* API 回應時間 < 200ms

---

## 附錄：技術決策理由總結

### 為什麼選 Phaser 而非 PixiJS？

* Phaser 內建場景管理、輸入系統、音效管理
* 對於單場景遊戲，Phaser 減少 boilerplate
* PixiJS 更適合需要極致渲染效能的複雜場景

### 為什麼不用物理引擎？

* 碰撞判定只需要圓形距離檢測
* 自己寫更可控，避免物理引擎的「意外行為」
* 效能更好（少一層抽象）

### 為什麼用平方距離而非真實距離？

* 避免 `Math.sqrt()` 的效能開銷
* 距離比較只需要相對大小，不需要絕對值
* 每幀可能計算數十次距離，累積效能差異明顯

### 為什麼 Flash 無敵時間是 0？

* 無敵時間會降低技巧天花板
* 高手應該靠「時機」而非「容錯」
* 0 無敵讓殘影窗口更有價值

---

**PRD 版本：v1.0**
**最後更新：2026-01-06**
