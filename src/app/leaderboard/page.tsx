'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface LeaderboardEntry {
    id: string;
    rank: number;
    score: number;
    survival_time_ms: number;
    created_at: string;
    avatar_url: string | null;
}

export default function LeaderboardPage() {
    const [scores, setScores] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'today' | 'all'>('today');
    const router = useRouter();

    useEffect(() => {
        fetchScores();
    }, [activeTab]);

    const fetchScores = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`/api/leaderboard?type=${activeTab}`);
            const result = await response.json();
            setScores(result.data || []);
        } catch (error) {
            console.error('Failed to fetch scores:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getRankStyle = (rank: number) => {
        switch (rank) {
            case 1:
                return 'bg-yellow-500/20 border-yellow-500';
            case 2:
                return 'bg-gray-400/20 border-gray-400';
            case 3:
                return 'bg-orange-600/20 border-orange-600';
            default:
                return 'bg-dark-700 border-dark-600';
        }
    };

    const getRankEmoji = (rank: number) => {
        switch (rank) {
            case 1:
                return '🥇';
            case 2:
                return '🥈';
            case 3:
                return '🥉';
            default:
                return `#${rank}`;
        }
    };

    return (
        <main className="min-h-screen flex flex-col bg-dark-900">
            {/* 背景 */}
            <div className="absolute inset-0 bg-grid opacity-20" />

            {/* 標題 */}
            <header className="relative z-10 p-4 text-center">
                <h1 className="text-2xl font-bold text-neon-pink">排行榜</h1>
            </header>

            {/* Tab 切換 */}
            <div className="relative z-10 flex gap-2 px-4 mb-4">
                <button
                    onClick={() => setActiveTab('today')}
                    className={`flex-1 py-2 rounded-lg font-bold transition-colors ${activeTab === 'today'
                        ? 'bg-neon-pink text-white'
                        : 'bg-dark-700 text-gray-400'
                        }`}
                >
                    今日
                </button>
                <button
                    onClick={() => setActiveTab('all')}
                    className={`flex-1 py-2 rounded-lg font-bold transition-colors ${activeTab === 'all'
                        ? 'bg-neon-pink text-white'
                        : 'bg-dark-700 text-gray-400'
                        }`}
                >
                    歷史
                </button>
            </div>

            {/* 排行榜列表 */}
            <div className="relative z-10 flex-1 px-4 pb-24 overflow-y-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="w-8 h-8 border-2 border-neon-pink border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : scores.length === 0 ? (
                    <div className="text-center text-gray-500 mt-10">
                        <p>暫無數據</p>
                        <p className="text-sm mt-2">成為第一個上榜的人！</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {scores.map((entry) => (
                            <div
                                key={entry.id}
                                className={`flex items-center gap-3 p-3 rounded-xl border ${getRankStyle(entry.rank)}`}
                            >
                                {/* 排名 */}
                                <div className="w-10 text-center font-bold text-lg">
                                    {getRankEmoji(entry.rank)}
                                </div>

                                {/* 頭像 */}
                                <div className="relative w-12 h-12 rounded-full overflow-hidden bg-dark-600 flex-shrink-0">
                                    {entry.avatar_url ? (
                                        <img
                                            src={entry.avatar_url}
                                            alt="頭像"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-gray-500 text-xl">
                                            👤
                                        </div>
                                    )}
                                </div>

                                {/* 分數和時間 */}
                                <div className="flex-1">
                                    <div className="font-bold text-white text-lg">
                                        {entry.score} 分
                                    </div>
                                    <div className="text-gray-400 text-sm">
                                        存活 {(entry.survival_time_ms / 1000).toFixed(1)} 秒
                                    </div>
                                </div>

                                {/* 日期 */}
                                <div className="text-gray-500 text-xs">
                                    {new Date(entry.created_at).toLocaleDateString('zh-TW', {
                                        month: 'short',
                                        day: 'numeric',
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 底部按鈕 */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-dark-900/90 backdrop-blur-sm z-20">
                <button
                    onClick={() => router.push('/')}
                    className="w-full py-3 rounded-xl font-bold btn-neon"
                >
                    再玩一次
                </button>
            </div>
        </main>
    );
}
