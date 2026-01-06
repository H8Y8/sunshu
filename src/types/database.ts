export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            leaderboard_scores: {
                Row: {
                    id: string
                    nickname: string
                    score: number
                    survival_time_ms: number
                    precision_flash_count: number
                    created_at: string
                }
                Insert: {
                    id?: string
                    nickname: string
                    score: number
                    survival_time_ms: number
                    precision_flash_count?: number
                    created_at?: string
                }
                Update: {
                    id?: string
                    nickname?: string
                    score?: number
                    survival_time_ms?: number
                    precision_flash_count?: number
                    created_at?: string
                }
            }
        }
        Views: {}
        Functions: {}
        Enums: {}
    }
}

export type LeaderboardScore = Database['public']['Tables']['leaderboard_scores']['Row'];
export type LeaderboardScoreInsert = Database['public']['Tables']['leaderboard_scores']['Insert'];
