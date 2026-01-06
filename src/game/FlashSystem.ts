import { GAME_CONSTANTS } from './config';

interface Vector2 {
    x: number;
    y: number;
}

export interface FlashResult {
    executed: boolean;
    isPrecision: boolean;
    newPosition: Vector2;
}

export class FlashSystem {
    private cooldownRemaining: number = 0;
    private playerRadius: number;

    // Stats
    public totalFlashCount: number = 0;
    public precisionFlashCount: number = 0;
    public effectiveFlashCount: number = 0;

    private lastDistanceBeforeFlash: number = 0;

    constructor() {
        this.playerRadius = GAME_CONSTANTS.PLAYER_RADIUS;
    }

    public update(delta: number) {
        if (this.cooldownRemaining > 0) {
            this.cooldownRemaining -= delta;
            if (this.cooldownRemaining < 0) {
                this.cooldownRemaining = 0;
            }
        }
    }

    public canFlash(): boolean {
        return this.cooldownRemaining <= 0;
    }

    public getCooldownProgress(): number {
        // 0 = ready, 1 = just used
        return this.cooldownRemaining / GAME_CONSTANTS.FLASH_COOLDOWN_MS;
    }

    public getCooldownRemaining(): number {
        return this.cooldownRemaining;
    }

    public executeFlash(
        playerX: number,
        playerY: number,
        chaserX: number,
        chaserY: number,
        direction: Vector2,
        fieldWidth: number,
        fieldHeight: number
    ): FlashResult {
        if (!this.canFlash()) {
            return { executed: false, isPrecision: false, newPosition: { x: playerX, y: playerY } };
        }

        // 計算平方距離
        const distSq = this.getDistanceSquared(playerX, playerY, chaserX, chaserY);
        const dangerRadius = GAME_CONSTANTS.DANGER_RADIUS_MULTIPLIER * this.playerRadius;
        const dangerRadiusSq = dangerRadius * dangerRadius;

        // 判定是否殘影窗口
        const isPrecision = distSq <= dangerRadiusSq;

        // 記錄 Flash 前距離
        this.lastDistanceBeforeFlash = Math.sqrt(distSq);

        // 計算 Flash 距離
        const flashDistance = GAME_CONSTANTS.FLASH_DISTANCE_MULTIPLIER * (this.playerRadius * 2);

        // 計算新位置
        let newX = playerX + direction.x * flashDistance;
        let newY = playerY + direction.y * flashDistance;

        // 限制在場地內
        newX = Math.max(this.playerRadius, Math.min(fieldWidth - this.playerRadius, newX));
        newY = Math.max(this.playerRadius, Math.min(fieldHeight - this.playerRadius, newY));

        // 更新統計
        this.totalFlashCount++;
        if (isPrecision) {
            this.precisionFlashCount++;
        }

        // 開始冷卻
        this.cooldownRemaining = GAME_CONSTANTS.FLASH_COOLDOWN_MS;

        return {
            executed: true,
            isPrecision,
            newPosition: { x: newX, y: newY },
        };
    }

    public checkFlashEffectiveness(
        playerX: number,
        playerY: number,
        chaserX: number,
        chaserY: number
    ): boolean {
        if (this.lastDistanceBeforeFlash === 0) return false;

        const currentDist = Math.sqrt(
            this.getDistanceSquared(playerX, playerY, chaserX, chaserY)
        );

        // 判定是否有效拉開距離
        if (currentDist > this.lastDistanceBeforeFlash * GAME_CONSTANTS.EFFECTIVE_FLASH_DISTANCE_RATIO) {
            this.effectiveFlashCount++;
            this.lastDistanceBeforeFlash = 0;
            return true;
        }

        this.lastDistanceBeforeFlash = 0;
        return false;
    }

    private getDistanceSquared(x1: number, y1: number, x2: number, y2: number): number {
        const dx = x1 - x2;
        const dy = y1 - y2;
        return dx * dx + dy * dy;
    }

    public reset() {
        this.cooldownRemaining = 0;
        this.totalFlashCount = 0;
        this.precisionFlashCount = 0;
        this.effectiveFlashCount = 0;
        this.lastDistanceBeforeFlash = 0;
    }
}
