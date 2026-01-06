import * as Phaser from 'phaser';
import { GAME_CONSTANTS } from './config';

export class EffectManager {
    private scene: Phaser.Scene;
    private hitStopFrames: number = 0;
    private afterImages: Phaser.GameObjects.Arc[] = [];

    // Vignette effect
    private vignette: Phaser.GameObjects.Graphics | null = null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.createVignette();
    }

    private createVignette() {
        this.vignette = this.scene.add.graphics();
        this.vignette.setDepth(1000);
        this.updateVignette(0);
    }

    public updateVignette(intensity: number) {
        if (!this.vignette) return;

        const { width, height } = this.scene.scale;
        this.vignette.clear();

        if (intensity <= 0) return;

        // 創建徑向漸變暗角
        const radius = Math.max(width, height) * 0.8;
        const centerX = width / 2;
        const centerY = height / 2;

        // 使用多層矩形模擬暗角
        const steps = 10;
        for (let i = 0; i < steps; i++) {
            const alpha = (intensity * 0.5) * (i / steps);
            const padding = (1 - i / steps) * 100;

            this.vignette.fillStyle(0x000000, alpha);
            this.vignette.fillRect(-padding, -padding, width + padding * 2, height + padding * 2);
        }

        // 紅色邊緣（危險警告）
        const edgeAlpha = intensity * 0.3;
        this.vignette.lineStyle(20 * intensity, 0xff2d95, edgeAlpha);
        this.vignette.strokeRect(0, 0, width, height);
    }

    public isInHitStop(): boolean {
        return this.hitStopFrames > 0;
    }

    public updateHitStop(): boolean {
        if (this.hitStopFrames > 0) {
            this.hitStopFrames--;
            return true; // Still in hit stop
        }
        return false;
    }

    public triggerFlashEffect(x: number, y: number, isPrecision: boolean) {
        const camera = this.scene.cameras.main;

        // 1. 畫面瞬間縮放
        camera.zoomTo(1.08, 40);
        this.scene.time.delayedCall(40, () => {
            camera.zoomTo(1.0, 80);
        });

        // 2. 閃白
        if (isPrecision) {
            // 殘影窗口：金色閃光
            camera.flash(50, 255, 200, 0);
        } else {
            // 一般：白色閃光
            camera.flash(60, 255, 255, 255, false, undefined, 0.3);
        }

        // 3. 創建殘影
        this.createAfterImage(x, y);

        if (isPrecision) {
            // 4. 殘影窗口爆發效果
            this.createPrecisionBurst(x, y);

            // 5. Hit-stop
            this.triggerHitStop();
        }
    }

    private createAfterImage(x: number, y: number) {
        const afterImage = this.scene.add.circle(
            x, y,
            GAME_CONSTANTS.PLAYER_RADIUS,
            GAME_CONSTANTS.PLAYER_COLOR,
            0.6
        );

        this.afterImages.push(afterImage);

        this.scene.tweens.add({
            targets: afterImage,
            alpha: 0,
            scale: 1.3,
            duration: 200,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                afterImage.destroy();
                const index = this.afterImages.indexOf(afterImage);
                if (index > -1) {
                    this.afterImages.splice(index, 1);
                }
            },
        });
    }

    private createPrecisionBurst(x: number, y: number) {
        // 創建放射狀粒子
        const particleCount = 12;

        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const particle = this.scene.add.circle(x, y, 5, 0xffc800, 1);

            const distance = 80 + Math.random() * 40;
            const targetX = x + Math.cos(angle) * distance;
            const targetY = y + Math.sin(angle) * distance;

            this.scene.tweens.add({
                targets: particle,
                x: targetX,
                y: targetY,
                alpha: 0,
                scale: 0,
                duration: 250,
                ease: 'Cubic.easeOut',
                onComplete: () => particle.destroy(),
            });
        }

        // 中心爆發圓圈
        const ring = this.scene.add.circle(x, y, 10, 0xffc800, 0);
        ring.setStrokeStyle(4, 0xffc800, 1);

        this.scene.tweens.add({
            targets: ring,
            radius: 80,
            alpha: 0,
            duration: 200,
            ease: 'Cubic.easeOut',
            onUpdate: () => {
                ring.setStrokeStyle(4 * (1 - ring.alpha), 0xffc800, ring.alpha);
            },
            onComplete: () => ring.destroy(),
        });
    }

    private triggerHitStop() {
        const frames = Math.ceil(GAME_CONSTANTS.HIT_STOP_DURATION_MS / (1000 / 60));
        this.hitStopFrames = frames;
    }

    public triggerDeathEffect(x: number, y: number) {
        const camera = this.scene.cameras.main;

        // 強烈震動
        camera.shake(300, 0.02);

        // 紅色閃光
        camera.flash(200, 255, 0, 0);

        // 凍結效果
        this.hitStopFrames = 20;

        // 死亡爆發
        const deathRing = this.scene.add.circle(x, y, 10, 0xff0000, 0);
        deathRing.setStrokeStyle(6, 0xff0000, 1);

        this.scene.tweens.add({
            targets: deathRing,
            radius: 150,
            alpha: 0,
            duration: 400,
            ease: 'Cubic.easeOut',
            onComplete: () => deathRing.destroy(),
        });
    }

    public updatePressureEffects(
        playerX: number,
        playerY: number,
        chaserX: number,
        chaserY: number,
        chaserSprite: Phaser.GameObjects.Container
    ) {
        const dx = playerX - chaserX;
        const dy = playerY - chaserY;
        const distSq = dx * dx + dy * dy;

        const warningDist = GAME_CONSTANTS.WARNING_DISTANCE_MULTIPLIER * GAME_CONSTANTS.PLAYER_RADIUS;
        const warningDistSq = warningDist * warningDist;

        if (distSq < warningDistSq) {
            const intensity = 1 - Math.sqrt(distSq / warningDistSq);

            // 暗角效果
            this.updateVignette(intensity);

            // 微震動（只在很近時）
            if (intensity > 0.6) {
                this.scene.cameras.main.shake(16, 0.001 * intensity, false);
            }

            // 孫叔頭像微放大
            chaserSprite.setScale(1 + intensity * 0.15);
        } else {
            this.updateVignette(0);
            chaserSprite.setScale(1);
        }
    }

    public destroy() {
        this.afterImages.forEach(img => img.destroy());
        this.afterImages = [];
        if (this.vignette) {
            this.vignette.destroy();
        }
    }
}
