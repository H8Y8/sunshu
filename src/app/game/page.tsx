'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { GameStats } from '@/game/ScoreManager';

export default function GamePage() {
    const gameContainerRef = useRef<HTMLDivElement>(null);
    const gameInstanceRef = useRef<Phaser.Game | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [gameOver, setGameOver] = useState(false);
    const [stats, setStats] = useState<GameStats | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    // 處理遊戲結束
    const handleGameOver = useCallback((gameStats: GameStats) => {
        setStats(gameStats);
        setGameOver(true);
    }, []);

    // 自動提交分數
    useEffect(() => {
        if (!gameOver || !stats || isSubmitting) return;

        const submitScore = async () => {
            setIsSubmitting(true);

            try {
                // 獲取頭像數據
                const avatarData = sessionStorage.getItem('playerAvatarData');
                const avatarName = sessionStorage.getItem('playerAvatarName') || 'avatar.png';
                const avatarType = sessionStorage.getItem('playerAvatarType') || 'image/png';

                let avatarUrl = null;

                // 上傳頭像到 Supabase Storage
                if (avatarData) {
                    // 將 base64 轉換為 Blob
                    const base64Response = await fetch(avatarData);
                    const blob = await base64Response.blob();

                    // 創建唯一檔名
                    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${avatarName.split('.').pop()}`;

                    // 上傳到 Supabase
                    const { createClient } = await import('@/lib/supabase');
                    const supabase = createClient();

                    const { data: uploadData, error: uploadError } = await supabase.storage
                        .from('avatars')
                        .upload(fileName, blob, {
                            contentType: avatarType,
                            upsert: false,
                        });

                    if (uploadError) {
                        console.error('Avatar upload error:', uploadError);
                    } else {
                        // 獲取公開 URL
                        const { data: { publicUrl } } = supabase.storage
                            .from('avatars')
                            .getPublicUrl(fileName);
                        avatarUrl = publicUrl;
                    }
                }

                // 提交分數
                const response = await fetch('/api/leaderboard', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        score: stats.finalScore,
                        survivalTimeMs: stats.survivalTimeMs,
                        precisionFlashCount: 0,
                        avatarUrl,
                    }),
                });

                if (response.ok) {
                    // 直接跳轉到排行榜
                    router.push('/leaderboard');
                } else {
                    console.error('Score submit failed');
                    router.push('/leaderboard');
                }
            } catch (error) {
                console.error('Submit error:', error);
                router.push('/leaderboard');
            }
        };

        submitScore();
    }, [gameOver, stats, isSubmitting, router]);

    // 初始化遊戲
    useEffect(() => {
        // 檢查是否有頭像
        const avatarData = sessionStorage.getItem('playerAvatarData') || sessionStorage.getItem('playerAvatar');
        if (!avatarData) {
            router.push('/');
            return;
        }

        // 動態載入 Phaser
        const initGame = async () => {
            const Phaser = (await import('phaser')).default;
            const { getGameConfig } = await import('@/game/config');
            const { GameScene } = await import('@/game/GameScene');

            if (!gameContainerRef.current || gameInstanceRef.current) return;

            const config = getGameConfig('game-container');
            config.scene = [GameScene];

            const game = new Phaser.Game(config);
            gameInstanceRef.current = game;

            // 等待場景載入完成
            game.events.once('ready', () => {
                const scene = game.scene.getScene('GameScene') as InstanceType<typeof GameScene>;
                if (scene) {
                    scene.onGameOver = handleGameOver;
                }
                setIsLoading(false);
            });
        };

        initGame();

        // 清理
        return () => {
            if (gameInstanceRef.current) {
                gameInstanceRef.current.destroy(true);
                gameInstanceRef.current = null;
            }
        };
    }, [handleGameOver, router]);

    return (
        <main className="relative w-screen h-screen overflow-hidden bg-dark-900">
            {/* 遊戲容器 */}
            <div id="game-container" ref={gameContainerRef} className="w-full h-full" />

            {/* 載入中 */}
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-dark-900 z-50">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-neon-pink border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-gray-400">載入中...</p>
                    </div>
                </div>
            )}

            {/* 遊戲結束 - 自動提交中 */}
            {gameOver && stats && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50 p-6">
                    <div className="w-full max-w-sm bg-dark-800 rounded-2xl p-6 border border-neon-pink/30 text-center">
                        <h2 className="text-2xl font-bold text-neon-pink mb-4">
                            你被孫叔抓到了
                        </h2>

                        <p className="text-5xl font-bold text-white mb-2">
                            {stats.finalScore}
                        </p>
                        <p className="text-gray-400 text-sm mb-2">分數</p>

                        <p className="text-gray-400 mb-6">
                            存活 {(stats.survivalTimeMs / 1000).toFixed(1)} 秒
                        </p>

                        <div className="flex items-center justify-center gap-2 text-neon-cyan">
                            <div className="w-5 h-5 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
                            <span>上傳中...</span>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
