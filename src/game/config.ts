import * as Phaser from 'phaser';

// 最大寬度（手機寬度）
const MAX_GAME_WIDTH = 430;

export function getGameConfig(parent: string): Phaser.Types.Core.GameConfig {
    // 計算遊戲尺寸，限制寬度為手機寬度
    const screenWidth = Math.min(window.innerWidth, MAX_GAME_WIDTH);
    const screenHeight = window.innerHeight;

    return {
        type: Phaser.CANVAS,
        parent,
        width: screenWidth,
        height: screenHeight,
        backgroundColor: '#0a0a0f',
        physics: {
            default: 'arcade',
            arcade: {
                debug: false,
            },
        },
        render: {
            antialias: false,
            pixelArt: false,
            roundPixels: true,
        },
        scale: {
            mode: Phaser.Scale.NONE, // 不自動縮放，使用固定寬度
            autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
        },
        input: {
            activePointers: 3,
        },
        audio: {
            disableWebAudio: false,
        },
    };
}

// Game constants - all in one place for easy tuning
export const GAME_CONSTANTS = {
    // Player
    PLAYER_RADIUS: 30,
    PLAYER_SPEED: 320, // pixels per second
    PLAYER_COLOR: 0x00d4ff,

    // Chaser
    CHASER_RADIUS: 35,
    CHASER_INITIAL_SPEED: 100,
    CHASER_MAX_SPEED: 200,
    CHASER_SPEED_INCREASE_RATE: 3, // per second
    CHASER_TURN_SMOOTHING: 0.12, // 0-1, lower = more inertia

    // Flash
    FLASH_DISTANCE_MULTIPLIER: 1.8, // × player diameter
    FLASH_COOLDOWN_MS: 1200,
    FLASH_TAP_THRESHOLD_MS: 120, // tap duration to trigger flash

    // Precision Flash (Shadow Window)
    DANGER_RADIUS_MULTIPLIER: 1.3, // × player radius
    PRECISION_FLASH_MULTIPLIER: 1.35,
    HIT_STOP_DURATION_MS: 40,

    // Scoring
    EFFECTIVE_FLASH_DISTANCE_RATIO: 1.2, // must increase distance by 20%

    // Visual
    WARNING_DISTANCE_MULTIPLIER: 3, // × player radius for pressure effects

    // Fixed timestep
    FIXED_TIMESTEP: 1000 / 60, // 60 FPS
};
