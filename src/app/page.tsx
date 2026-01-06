'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function HomePage() {
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    // 載入保存的頭像
    useEffect(() => {
        const savedAvatar = sessionStorage.getItem('playerAvatar');
        if (savedAvatar) {
            setAvatarPreview(savedAvatar);
        }
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // 檢查檔案類型
        if (!file.type.startsWith('image/')) {
            alert('請選擇圖片檔案');
            return;
        }

        // 壓縮圖片
        compressImage(file, 256, 0.8).then((compressedDataUrl) => {
            setAvatarPreview(compressedDataUrl);
            sessionStorage.setItem('playerAvatar', compressedDataUrl);
            sessionStorage.setItem('playerAvatarData', compressedDataUrl);
            sessionStorage.setItem('playerAvatarName', file.name.replace(/\.[^.]+$/, '.jpg'));
            sessionStorage.setItem('playerAvatarType', 'image/jpeg');
        });
    };

    // 壓縮圖片
    const compressImage = (file: File, maxSize: number, quality: number): Promise<string> => {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d')!;
            const img = document.createElement('img');

            img.onload = () => {
                // 計算縮放後的尺寸
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxSize) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    }
                } else {
                    if (height > maxSize) {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }

                // 設置 canvas 大小並繪製
                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);

                // 輸出為 JPEG
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(dataUrl);
            };

            // 讀取原始檔案
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(file);
        });
    };

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleStartGame = () => {
        if (!avatarPreview) {
            alert('請先上傳頭像！');
            return;
        }
        router.push('/game');
    };

    const handleViewLeaderboard = () => {
        router.push('/leaderboard');
    };

    return (
        <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-dark-900">
            {/* 背景網格 */}
            <div className="absolute inset-0 bg-grid opacity-20" />

            <div className="relative z-10 text-center max-w-md w-full">
                {/* 標題 */}
                <h1 className="text-4xl font-bold text-neon-pink mb-2 animate-glow">
                    孫叔追逐戰
                </h1>
                <p className="text-gray-400 mb-8">能逃多久？</p>

                {/* 孫叔圖片 */}
                <div className="relative w-32 h-32 mx-auto mb-8">
                    <Image
                        src="/images/sunshu.png"
                        alt="孫叔"
                        fill
                        priority
                        sizes="128px"
                        className="rounded-full object-cover border-4 border-neon-pink"
                    />
                </div>

                {/* 頭像上傳區 */}
                <div className="mb-8">
                    <p className="text-gray-400 text-sm mb-3">點擊上傳你的頭像</p>

                    <div
                        onClick={handleAvatarClick}
                        className="relative w-24 h-24 mx-auto rounded-full border-3 border-dashed border-neon-cyan cursor-pointer hover:border-neon-pink transition-colors overflow-hidden bg-dark-800"
                    >
                        {avatarPreview ? (
                            <img
                                src={avatarPreview}
                                alt="你的頭像"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <span className="text-4xl text-gray-500">+</span>
                            </div>
                        )}
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                    />

                    {avatarPreview && (
                        <p className="text-neon-green text-sm mt-2">✓ 頭像已準備</p>
                    )}
                </div>

                {/* 開始按鈕 */}
                <button
                    onClick={handleStartGame}
                    disabled={!avatarPreview}
                    className="w-full py-4 mb-4 rounded-xl font-bold text-lg btn-neon disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    開始逃跑！
                </button>

                {/* 排行榜按鈕 */}
                <button
                    onClick={handleViewLeaderboard}
                    className="w-full py-3 rounded-xl font-bold bg-dark-700 text-gray-300 hover:bg-dark-600 transition-colors"
                >
                    查看排行榜
                </button>

                {/* 操作說明 */}
                <div className="mt-8 text-left text-sm text-gray-500">
                    <p className="mb-1">📱 拖曳任意位置移動</p>
                    <p className="mb-1">⚡ 活得越久分數越高</p>
                    <p>👀 小心預測型孫叔（黃框）！</p>
                </div>
            </div>
        </main>
    );
}
