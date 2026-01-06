import * as Phaser from 'phaser';
import { GAME_CONSTANTS } from './config';
import { Player } from './Player';
import { Chaser } from './Chaser';
import { EffectManager } from './EffectManager';
import { ScoreManager, GameStats } from './ScoreManager';

interface Milestone {
    time: number;
    triggered: boolean;
    label: string;
}

export class GameScene extends Phaser.Scene {
    private player!: Player;
    private chasers: Chaser[] = [];
    private effectManager!: EffectManager;
    private scoreManager!: ScoreManager;

    // Fixed timestep
    private accumulator: number = 0;

    // Game state
    private isGameOver: boolean = false;
    private isPaused: boolean = false;

    // HUD elements
    private timerText!: Phaser.GameObjects.Text;
    private speedText!: Phaser.GameObjects.Text;
    private milestoneText!: Phaser.GameObjects.Text;

    // Milestones
    private milestones: Milestone[] = [
        { time: 10, triggered: false, label: '10秒！速度 UP!' },
        { time: 30, triggered: false, label: '30秒！速度 UP!' },
        { time: 60, triggered: false, label: '60秒！速度 UP!' },
        { time: 90, triggered: false, label: '90秒！極限模式！' },
    ];

    // Chaser spawn
    private lastChaserSpawnTime: number = 0;
    private chaserSpawnInterval: number = 30;

    // 縮小場地
    private shrinkMargin: number = 0;
    private shrinkRate: number = 2; // 每秒縮小 2 像素
    private maxShrink: number = 150; // 最大縮小
    private dangerZoneGraphics!: Phaser.GameObjects.Graphics;

    // Callbacks
    public onGameOver: ((stats: GameStats) => void) | null = null;

    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        this.load.image('sunshu', '/images/sunshu.png');
    }

    create() {
        const { width, height } = this.scale;

        // 創建背景網格
        this.createBackground();

        // 初始化系統
        this.effectManager = new EffectManager(this);
        this.scoreManager = new ScoreManager();

        // 創建玩家（畫面中央）
        this.player = new Player(this, width / 2, height / 2);

        // 創建第一個追逐者
        this.chasers = [];
        Chaser.resetInstanceCount();
        this.spawnChaser();

        // 創建 HUD
        this.createHUD();

        // 創建危險區域視覺
        this.dangerZoneGraphics = this.add.graphics();
        this.dangerZoneGraphics.setDepth(50);
        this.shrinkMargin = 0;

        // 重置里程碑
        this.milestones.forEach(m => m.triggered = false);
        this.lastChaserSpawnTime = 0;

        // 開始計時
        this.scoreManager.start();
        this.isGameOver = false;

        // 監聽視窗大小變化
        this.scale.on('resize', this.handleResize, this);
    }

    private spawnChaser() {
        const { width, height } = this.scale;

        // 在玩家對角位置生成新追逐者
        const spawnPositions = [
            { x: width * 0.15, y: height * 0.15 },
            { x: width * 0.85, y: height * 0.15 },
            { x: width * 0.15, y: height * 0.85 },
            { x: width * 0.85, y: height * 0.85 },
        ];

        const pos = spawnPositions[this.chasers.length % spawnPositions.length];
        const chaser = new Chaser(this, pos.x, pos.y);
        this.chasers.push(chaser);

        // 新追逐者生成特效
        if (this.chasers.length > 1) {
            this.cameras.main.flash(200, 255, 45, 149);
            this.showMilestoneText(`+1 孫叔！共 ${this.chasers.length} 個`);
        }
    }

    private createBackground() {
        const { width, height } = this.scale;
        const graphics = this.add.graphics();
        graphics.setDepth(-1);

        graphics.fillStyle(0x0a0a0f, 1);
        graphics.fillRect(0, 0, width, height);

        graphics.lineStyle(1, 0xff2d95, 0.05);
        const gridSize = 40;

        for (let x = 0; x < width; x += gridSize) {
            graphics.moveTo(x, 0);
            graphics.lineTo(x, height);
        }

        for (let y = 0; y < height; y += gridSize) {
            graphics.moveTo(0, y);
            graphics.lineTo(width, y);
        }

        graphics.strokePath();
    }

    private createHUD() {
        const { width } = this.scale;

        // 存活時間
        this.timerText = this.add.text(width / 2, 40, '0.0', {
            fontSize: '32px',
            fontFamily: 'monospace',
            color: '#ffffff',
        });
        this.timerText.setOrigin(0.5, 0.5);
        this.timerText.setDepth(100);

        // 速度倍率顯示
        this.speedText = this.add.text(width / 2, 75, '1.0x', {
            fontSize: '18px',
            fontFamily: 'monospace',
            color: '#ff2d95',
        });
        this.speedText.setOrigin(0.5, 0.5);
        this.speedText.setDepth(100);

        // 里程碑提示文字
        this.milestoneText = this.add.text(width / 2, 150, '', {
            fontSize: '28px',
            fontFamily: 'Arial Black',
            color: '#ffc800',
        });
        this.milestoneText.setOrigin(0.5, 0.5);
        this.milestoneText.setDepth(100);
        this.milestoneText.setAlpha(0);
    }

    private showMilestoneText(text: string) {
        this.milestoneText.setText(text);
        this.milestoneText.setAlpha(1);
        this.milestoneText.setScale(0.5);

        this.tweens.add({
            targets: this.milestoneText,
            scale: 1.2,
            duration: 200,
            ease: 'Back.easeOut',
            yoyo: true,
            onComplete: () => {
                this.tweens.add({
                    targets: this.milestoneText,
                    alpha: 0,
                    duration: 1000,
                    delay: 500,
                });
            }
        });
    }

    update(time: number, delta: number) {
        if (this.isGameOver || this.isPaused) return;

        if (this.effectManager.updateHitStop()) {
            return;
        }

        delta = Math.min(delta, 100);
        this.accumulator += delta;

        while (this.accumulator >= GAME_CONSTANTS.FIXED_TIMESTEP) {
            this.fixedUpdate(GAME_CONSTANTS.FIXED_TIMESTEP);
            this.accumulator -= GAME_CONSTANTS.FIXED_TIMESTEP;
        }

        this.updateHUD();
        this.checkMilestones();
        this.checkChaserSpawn();
    }

    private fixedUpdate(delta: number) {
        const { width, height } = this.scale;
        const gameTime = this.scoreManager.getSurvivalTimeSeconds();

        // 更新玩家
        this.player.update(delta);
        this.player.constrainToField(width, height);

        // 更新所有追逐者（傳入其他追逐者以實現分離行為）
        for (const chaser of this.chasers) {
            chaser.update(delta, this.player.x, this.player.y, gameTime, this.chasers);
            chaser.constrainToField(width, height);
        }

        // 更新壓迫特效（使用最近的追逐者）
        const nearestChaser = this.getNearestChaser();
        if (nearestChaser) {
            this.effectManager.updatePressureEffects(
                this.player.x,
                this.player.y,
                nearestChaser.x,
                nearestChaser.y,
                nearestChaser.sprite
            );
        }

        // 碰撞檢測
        this.checkCollision();
    }

    private drawDangerZone(width: number, height: number) {
        this.dangerZoneGraphics.clear();

        if (this.shrinkMargin <= 0) return;

        // 危險區域填充（紅色半透明）
        this.dangerZoneGraphics.fillStyle(0xff0000, 0.15);

        // 上
        this.dangerZoneGraphics.fillRect(0, 0, width, this.shrinkMargin);
        // 下
        this.dangerZoneGraphics.fillRect(0, height - this.shrinkMargin, width, this.shrinkMargin);
        // 左
        this.dangerZoneGraphics.fillRect(0, this.shrinkMargin, this.shrinkMargin, height - this.shrinkMargin * 2);
        // 右
        this.dangerZoneGraphics.fillRect(width - this.shrinkMargin, this.shrinkMargin, this.shrinkMargin, height - this.shrinkMargin * 2);

        // 安全區邊界線
        this.dangerZoneGraphics.lineStyle(3, 0xff0000, 0.8);
        this.dangerZoneGraphics.strokeRect(
            this.shrinkMargin,
            this.shrinkMargin,
            width - this.shrinkMargin * 2,
            height - this.shrinkMargin * 2
        );
    }

    private getNearestChaser(): Chaser | null {
        let nearest: Chaser | null = null;
        let minDistSq = Infinity;

        for (const chaser of this.chasers) {
            const dx = this.player.x - chaser.x;
            const dy = this.player.y - chaser.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDistSq) {
                minDistSq = distSq;
                nearest = chaser;
            }
        }

        return nearest;
    }

    private updateHUD() {
        this.timerText.setText(this.scoreManager.getDisplayTime());

        // 計算並顯示速度倍率
        const gameTime = this.scoreManager.getSurvivalTimeSeconds();
        const speedMultiplier = Math.min(
            1 + (GAME_CONSTANTS.CHASER_SPEED_INCREASE_RATE * gameTime) / GAME_CONSTANTS.CHASER_INITIAL_SPEED,
            GAME_CONSTANTS.CHASER_MAX_SPEED / GAME_CONSTANTS.CHASER_INITIAL_SPEED
        );
        this.speedText.setText(`${speedMultiplier.toFixed(1)}x`);

        // 根據倍率改變顏色
        if (speedMultiplier >= 1.8) {
            this.speedText.setColor('#ff0000');
        } else if (speedMultiplier >= 1.4) {
            this.speedText.setColor('#ffc800');
        } else {
            this.speedText.setColor('#ff2d95');
        }
    }

    private checkMilestones() {
        const gameTime = this.scoreManager.getSurvivalTimeSeconds();

        for (const milestone of this.milestones) {
            if (!milestone.triggered && gameTime >= milestone.time) {
                milestone.triggered = true;
                this.triggerMilestone(milestone);
            }
        }
    }

    private triggerMilestone(milestone: Milestone) {
        // 畫面閃光
        this.cameras.main.flash(300, 255, 200, 0);

        // 顯示里程碑文字
        this.showMilestoneText(milestone.label);

        // 玩家速度提升
        this.player.addSpeedBoost(30); // 每次里程碑 +30 速度

        // 震動
        this.cameras.main.shake(200, 0.01);
    }

    private checkChaserSpawn() {
        const gameTime = this.scoreManager.getSurvivalTimeSeconds();

        // 每 30 秒增加一個追逐者（最多 5 個）
        if (gameTime - this.lastChaserSpawnTime >= this.chaserSpawnInterval && this.chasers.length < 5) {
            this.lastChaserSpawnTime = gameTime;
            this.spawnChaser();
        }
    }

    private checkCollision() {
        for (const chaser of this.chasers) {
            const dx = this.player.x - chaser.x;
            const dy = this.player.y - chaser.y;
            const distSq = dx * dx + dy * dy;

            const collisionDist = this.player.radius + chaser.radius - 10;
            const collisionDistSq = collisionDist * collisionDist;

            if (distSq <= collisionDistSq) {
                this.triggerGameOver();
                return;
            }
        }
    }

    private triggerGameOver() {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.scoreManager.stop();

        this.effectManager.triggerDeathEffect(this.player.x, this.player.y);

        const survivalTimeMs = this.scoreManager.getSurvivalTimeMs();
        const stats: GameStats = {
            survivalTimeMs,
            totalFlashCount: 0,
            precisionFlashCount: 0,
            effectiveFlashCount: 0,
            finalScore: Math.round(survivalTimeMs / 100),
        };

        this.time.delayedCall(500, () => {
            if (this.onGameOver) {
                this.onGameOver(stats);
            }
        });
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        this.cameras.main.setSize(gameSize.width, gameSize.height);

        if (this.timerText) {
            this.timerText.setPosition(gameSize.width / 2, 40);
        }
        if (this.speedText) {
            this.speedText.setPosition(gameSize.width / 2, 75);
        }

        this.createBackground();
    }

    public cleanup() {
        this.player.destroy();
        for (const chaser of this.chasers) {
            chaser.destroy();
        }
        this.effectManager.destroy();
    }
}
