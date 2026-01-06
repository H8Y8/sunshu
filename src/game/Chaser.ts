import * as Phaser from 'phaser';
import { GAME_CONSTANTS } from './config';

type ChaserBehavior = 'chase' | 'predict' | 'intercept';

export class Chaser {
    public x: number;
    public y: number;
    public radius: number;
    public sprite: Phaser.GameObjects.Container;
    public id: number;

    private scene: Phaser.Scene;
    private speed: number;
    private angle: number = 0;
    private chaserImage: Phaser.GameObjects.Image | null = null;
    private maskGraphics: Phaser.GameObjects.Graphics | null = null;

    // 個別化參數
    private turnSmoothing: number;
    private offsetAngle: number;
    private behavior: ChaserBehavior;

    // 預測相關
    private lastPlayerX: number = 0;
    private lastPlayerY: number = 0;
    private playerVelX: number = 0;
    private playerVelY: number = 0;

    private static instanceCount: number = 0;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.radius = GAME_CONSTANTS.CHASER_RADIUS;
        this.speed = GAME_CONSTANTS.CHASER_INITIAL_SPEED;

        this.id = Chaser.instanceCount++;

        // 根據 ID 分配行為模式
        // 第 0 個：直接追
        // 第 1 個：預測攔截
        // 第 2+ 個：側翼包抄
        const behaviors: ChaserBehavior[] = ['chase', 'predict', 'intercept', 'predict', 'intercept'];
        this.behavior = behaviors[this.id % behaviors.length];

        this.turnSmoothing = GAME_CONSTANTS.CHASER_TURN_SMOOTHING + (Math.random() * 0.05 - 0.025);

        // 預測型追逐者轉向更快
        if (this.behavior === 'predict') {
            this.turnSmoothing = 0.2;
        }

        const flanking = [0, 0, Math.PI / 3, -Math.PI / 3, Math.PI / 2];
        this.offsetAngle = flanking[this.id % flanking.length];

        // 創建視覺
        this.sprite = scene.add.container(x, y);

        const glowCircle = scene.add.circle(0, 0, this.radius + 8, 0xff2d95, 0.3);
        this.sprite.add(glowCircle);

        if (scene.textures.exists('sunshu')) {
            this.maskGraphics = scene.add.graphics();
            this.maskGraphics.setVisible(false);
            this.maskGraphics.fillStyle(0xffffff);
            this.maskGraphics.fillCircle(0, 0, this.radius);

            this.chaserImage = scene.add.image(0, 0, 'sunshu');
            const scale = (this.radius * 2) / Math.min(this.chaserImage.width, this.chaserImage.height);
            this.chaserImage.setScale(scale);

            const mask = this.maskGraphics.createGeometryMask();
            this.chaserImage.setMask(mask);

            this.sprite.add(this.chaserImage);
        } else {
            const fallbackCircle = scene.add.circle(0, 0, this.radius, 0xff2d95);
            fallbackCircle.setStrokeStyle(3, 0xffffff, 0.8);
            this.sprite.add(fallbackCircle);
        }

        const border = scene.add.circle(0, 0, this.radius, 0x000000, 0);
        border.setStrokeStyle(3, 0xff2d95, 1);
        this.sprite.add(border);

        // 預測型加標記（黃色邊框）
        if (this.behavior === 'predict') {
            const marker = scene.add.circle(0, 0, this.radius + 3, 0xffc800, 0);
            marker.setStrokeStyle(2, 0xffc800, 0.8);
            this.sprite.add(marker);
        }
    }

    public update(
        delta: number,
        playerX: number,
        playerY: number,
        gameTimeSeconds: number,
        otherChasers?: Chaser[]
    ) {
        // 速度隨時間增加
        this.speed = Math.min(
            GAME_CONSTANTS.CHASER_INITIAL_SPEED +
            GAME_CONSTANTS.CHASER_SPEED_INCREASE_RATE * gameTimeSeconds,
            GAME_CONSTANTS.CHASER_MAX_SPEED
        );

        // 計算玩家速度向量（用於預測）
        this.playerVelX = (playerX - this.lastPlayerX) / (delta / 1000);
        this.playerVelY = (playerY - this.lastPlayerY) / (delta / 1000);
        this.lastPlayerX = playerX;
        this.lastPlayerY = playerY;

        // 根據行為模式計算目標位置
        let targetX = playerX;
        let targetY = playerY;

        if (this.behavior === 'predict') {
            // 預測玩家位置（提前 0.5 秒）
            const predictTime = 0.5;
            targetX = playerX + this.playerVelX * predictTime;
            targetY = playerY + this.playerVelY * predictTime;
        } else if (this.behavior === 'intercept') {
            // 攔截型：預測玩家圓形路徑的對角線位置
            const predictTime = 0.3;
            targetX = playerX + this.playerVelX * predictTime;
            targetY = playerY + this.playerVelY * predictTime;
        }

        // 計算目標角度
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distToTarget = Math.sqrt(dx * dx + dy * dy);

        let targetAngle = Math.atan2(dy, dx);

        // 側翼包抄偏移
        if (this.behavior !== 'predict' && distToTarget > 100) {
            targetAngle += this.offsetAngle;
        }

        // 分離力
        if (otherChasers && otherChasers.length > 1) {
            let separationX = 0;
            let separationY = 0;

            for (const other of otherChasers) {
                if (other.id === this.id) continue;

                const sdx = this.x - other.x;
                const sdy = this.y - other.y;
                const sDist = Math.sqrt(sdx * sdx + sdy * sdy);

                if (sDist < 70 && sDist > 0) {
                    const force = (70 - sDist) / 70;
                    separationX += (sdx / sDist) * force;
                    separationY += (sdy / sDist) * force;
                }
            }

            if (separationX !== 0 || separationY !== 0) {
                const sepAngle = Math.atan2(separationY, separationX);
                targetAngle = this.lerpAngle(targetAngle, sepAngle, 0.25);
            }
        }

        // 平滑轉向
        this.angle = this.lerpAngle(this.angle, targetAngle, this.turnSmoothing);

        // 移動
        this.x += Math.cos(this.angle) * this.speed * (delta / 1000);
        this.y += Math.sin(this.angle) * this.speed * (delta / 1000);

        this.sprite.setPosition(this.x, this.y);

        if (this.maskGraphics) {
            this.maskGraphics.setPosition(this.x, this.y);
        }
    }

    private lerpAngle(from: number, to: number, t: number): number {
        let diff = to - from;

        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        return from + diff * t;
    }

    public constrainToField(maxX: number, maxY: number, minX: number = 0, minY: number = 0) {
        this.x = Phaser.Math.Clamp(this.x, minX + this.radius, maxX - this.radius);
        this.y = Phaser.Math.Clamp(this.y, minY + this.radius, maxY - this.radius);
        this.sprite.setPosition(this.x, this.y);

        if (this.maskGraphics) {
            this.maskGraphics.setPosition(this.x, this.y);
        }
    }

    public setScale(scale: number) {
        this.sprite.setScale(scale);
    }

    public destroy() {
        if (this.maskGraphics) {
            this.maskGraphics.destroy();
        }
        this.sprite.destroy();
    }

    public static resetInstanceCount() {
        Chaser.instanceCount = 0;
    }
}
