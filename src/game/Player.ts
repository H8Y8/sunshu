import * as Phaser from 'phaser';
import { GAME_CONSTANTS } from './config';

interface Vector2 {
    x: number;
    y: number;
}

interface PointerState {
    isDown: boolean;
    currentPosition: Vector2;
}

export class Player {
    public x: number;
    public y: number;
    public radius: number;
    public sprite: Phaser.GameObjects.Container;

    private scene: Phaser.Scene;
    private speed: number;
    private velocityX: number = 0;
    private velocityY: number = 0;
    private pointerState: PointerState;
    private lowPassFactor: number = 0.5;
    private avatarImage: Phaser.GameObjects.Image | null = null;
    private fallbackCircle: Phaser.GameObjects.Arc | null = null;
    private maskGraphics: Phaser.GameObjects.Graphics | null = null;

    public onFlashRequest: (() => void) | null = null;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.radius = GAME_CONSTANTS.PLAYER_RADIUS;
        this.speed = GAME_CONSTANTS.PLAYER_SPEED;

        // 創建容器
        this.sprite = scene.add.container(x, y);

        // 外圈光暈
        const glow = scene.add.circle(0, 0, this.radius + 5, GAME_CONSTANTS.PLAYER_COLOR, 0.3);
        this.sprite.add(glow);

        // 嘗試載入玩家頭像
        this.loadPlayerAvatar();

        // 初始化指針狀態
        this.pointerState = {
            isDown: false,
            currentPosition: { x: 0, y: 0 },
        };

        // 設置指針事件
        this.setupInputEvents();
    }

    private loadPlayerAvatar() {
        // 從 sessionStorage 獲取頭像
        if (typeof window !== 'undefined') {
            const avatarData = sessionStorage.getItem('playerAvatarData') || sessionStorage.getItem('playerAvatar');

            if (avatarData) {
                // 動態載入頭像紋理
                const textureKey = 'player-avatar-' + Date.now();

                // 創建 Image 來載入 base64
                const img = new Image();
                img.onload = () => {
                    // 將圖片添加為紋理
                    this.scene.textures.addImage(textureKey, img);

                    // 創建遮罩（不顯示在畫面上）
                    this.maskGraphics = this.scene.add.graphics();
                    this.maskGraphics.setVisible(false);
                    this.maskGraphics.fillStyle(0xffffff);
                    this.maskGraphics.fillCircle(0, 0, this.radius);

                    // 創建頭像 sprite
                    this.avatarImage = this.scene.add.image(0, 0, textureKey);
                    const scale = (this.radius * 2) / Math.min(this.avatarImage.width, this.avatarImage.height);
                    this.avatarImage.setScale(scale);

                    // 應用圓形遮罩
                    const mask = this.maskGraphics.createGeometryMask();
                    this.avatarImage.setMask(mask);

                    this.sprite.add(this.avatarImage);

                    // 隱藏備用圓圈
                    if (this.fallbackCircle) {
                        this.fallbackCircle.setVisible(false);
                    }

                    // 添加邊框
                    const border = this.scene.add.circle(0, 0, this.radius, 0x000000, 0);
                    border.setStrokeStyle(3, 0x00d4ff, 1);
                    this.sprite.add(border);
                };
                img.src = avatarData;
            }
        }

        // 備用：藍色圓形（頭像載入前或失敗時顯示）
        this.fallbackCircle = this.scene.add.circle(0, 0, this.radius, GAME_CONSTANTS.PLAYER_COLOR);
        this.fallbackCircle.setStrokeStyle(3, 0xffffff, 0.8);
        this.sprite.add(this.fallbackCircle);
    }

    private setupInputEvents() {
        this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            this.pointerState.isDown = true;
            this.pointerState.currentPosition = { x: pointer.x, y: pointer.y };
        });

        this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
            if (this.pointerState.isDown) {
                this.pointerState.currentPosition = { x: pointer.x, y: pointer.y };
            }
        });

        this.scene.input.on('pointerup', () => {
            this.pointerState.isDown = false;
            this.velocityX = 0;
            this.velocityY = 0;
        });
    }

    public update(delta: number) {
        // 按住時向指針位置移動
        if (this.pointerState.isDown) {
            const dx = this.pointerState.currentPosition.x - this.x;
            const dy = this.pointerState.currentPosition.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 10) {
                const targetVx = (dx / dist) * this.speed;
                const targetVy = (dy / dist) * this.speed;

                this.velocityX += (targetVx - this.velocityX) * this.lowPassFactor;
                this.velocityY += (targetVy - this.velocityY) * this.lowPassFactor;

                this.x += this.velocityX * (delta / 1000);
                this.y += this.velocityY * (delta / 1000);
            }
        } else {
            this.velocityX *= 0.85;
            this.velocityY *= 0.85;

            if (Math.abs(this.velocityX) > 0.1 || Math.abs(this.velocityY) > 0.1) {
                this.x += this.velocityX * (delta / 1000);
                this.y += this.velocityY * (delta / 1000);
            }
        }

        // 同步精靈位置
        this.sprite.setPosition(this.x, this.y);

        // 同步遮罩位置
        if (this.maskGraphics) {
            this.maskGraphics.setPosition(this.x, this.y);
        }
    }

    public constrainToField(maxX: number, maxY: number, minX: number = 0, minY: number = 0) {
        this.x = Phaser.Math.Clamp(this.x, minX + this.radius, maxX - this.radius);
        this.y = Phaser.Math.Clamp(this.y, minY + this.radius, maxY - this.radius);
        this.sprite.setPosition(this.x, this.y);

        if (this.maskGraphics) {
            this.maskGraphics.setPosition(this.x, this.y);
        }
    }

    public flashTo(targetX: number, targetY: number) {
        this.x = targetX;
        this.y = targetY;
        this.sprite.setPosition(this.x, this.y);

        if (this.maskGraphics) {
            this.maskGraphics.setPosition(this.x, this.y);
        }
    }

    public getMoveDirection(): Vector2 {
        const len = Math.sqrt(this.velocityX * this.velocityX + this.velocityY * this.velocityY);
        if (len > 0.1) {
            return { x: this.velocityX / len, y: this.velocityY / len };
        }
        return { x: 1, y: 0 };
    }

    public updateFlashButtonCooldown(progress: number) {
        // 不再需要
    }

    public addSpeedBoost(amount: number) {
        this.speed += amount;

        const scene = this.scene as Phaser.Scene;
        scene.tweens.add({
            targets: this.sprite,
            scaleX: 1.3,
            scaleY: 1.3,
            duration: 100,
            yoyo: true,
            ease: 'Cubic.easeOut',
        });
    }

    public getSpeed(): number {
        return this.speed;
    }

    public destroy() {
        if (this.maskGraphics) {
            this.maskGraphics.destroy();
        }
        this.sprite.destroy();
    }
}
