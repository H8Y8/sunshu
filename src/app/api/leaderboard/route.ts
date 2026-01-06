import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// GET - 獲取排行榜
export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'today';

    try {
        let query = supabase
            .from('leaderboard_scores')
            .select('id, score, survival_time_ms, created_at, avatar_url')
            .order('score', { ascending: false })
            .order('survival_time_ms', { ascending: false })
            .order('created_at', { ascending: true })
            .limit(50);

        if (type === 'today') {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            query = query.gte('created_at', today.toISOString());
        }

        const { data, error } = await query;

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // 添加排名
        const rankedData = data?.map((item, index) => ({
            ...item,
            rank: index + 1,
        }));

        return NextResponse.json({ data: rankedData });
    } catch (error) {
        return NextResponse.json(
            { error: 'Failed to fetch leaderboard' },
            { status: 500 }
        );
    }
}

// POST - 提交分數
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { score, survivalTimeMs, avatarUrl } = body;

        // 基本驗證
        if (typeof score !== 'number' || typeof survivalTimeMs !== 'number') {
            return NextResponse.json(
                { error: 'Invalid score data' },
                { status: 400 }
            );
        }

        // 分數範圍檢查
        if (score < 0 || score > 100000) {
            return NextResponse.json(
                { error: 'Score out of range' },
                { status: 400 }
            );
        }

        const { data, error } = await supabase
            .from('leaderboard_scores')
            .insert({
                nickname: null,
                score,
                survival_time_ms: survivalTimeMs,
                precision_flash_count: 0,
                avatar_url: avatarUrl || null,
            })
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // 計算排名
        const { count } = await supabase
            .from('leaderboard_scores')
            .select('*', { count: 'exact', head: true })
            .gt('score', score);

        return NextResponse.json({
            success: true,
            rank: (count || 0) + 1,
            data,
        });
    } catch (error) {
        return NextResponse.json(
            { error: 'Failed to submit score' },
            { status: 500 }
        );
    }
}
