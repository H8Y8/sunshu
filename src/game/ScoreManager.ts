import { FlashSystem } from './FlashSystem';

export interface GameStats {
    survivalTimeMs: number;
    totalFlashCount: number;
    precisionFlashCount: number;
    effectiveFlashCount: number;
    finalScore: number;
}

export class ScoreManager {
    private startTime: number = 0;
    private survivalTimeMs: number = 0;
    private isRunning: boolean = false;

    public start() {
        this.startTime = Date.now();
        this.isRunning = true;
    }

    public stop() {
        if (this.isRunning) {
            this.survivalTimeMs = Date.now() - this.startTime;
            this.isRunning = false;
        }
    }

    public getSurvivalTimeMs(): number {
        if (this.isRunning) {
            return Date.now() - this.startTime;
        }
        return this.survivalTimeMs;
    }

    public getSurvivalTimeSeconds(): number {
        return this.getSurvivalTimeMs() / 1000;
    }

    public getDisplayTime(): string {
        const seconds = this.getSurvivalTimeSeconds();
        return seconds.toFixed(1);
    }

    public calculateFinalScore(flashSystem: FlashSystem): GameStats {
        const survivalTimeMs = this.getSurvivalTimeMs();
        const survivalTimeSec = survivalTimeMs / 1000;

        const totalFlashCount = flashSystem.totalFlashCount;
        const precisionFlashCount = flashSystem.precisionFlashCount;
        const effectiveFlashCount = flashSystem.effectiveFlashCount;

        // 計算 Flash 精準係數
        const precisionRatio = precisionFlashCount / Math.max(totalFlashCount, 1);
        const effectiveRatio = effectiveFlashCount / Math.max(totalFlashCount, 1);

        // 綜合係數（1.0 ~ 2.0）
        const flashMultiplier = 1.0 +
            (precisionRatio * 0.5) +  // 殘影窗口貢獻
            (effectiveRatio * 0.5);   // 有效 Flash 貢獻

        // 最終分數
        const finalScore = Math.round(survivalTimeSec * flashMultiplier * 10);

        return {
            survivalTimeMs,
            totalFlashCount,
            precisionFlashCount,
            effectiveFlashCount,
            finalScore,
        };
    }

    public reset() {
        this.startTime = 0;
        this.survivalTimeMs = 0;
        this.isRunning = false;
    }
}
