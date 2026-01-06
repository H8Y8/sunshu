import { createClient as supabaseCreateClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Browser client for client-side operations
export function createBrowserClient() {
    return supabaseCreateClient<Database>(supabaseUrl, supabaseAnonKey);
}

// Alias for backwards compatibility
export const createClient = createBrowserClient;

// Singleton instance for browser
let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseClient() {
    if (typeof window === 'undefined') {
        throw new Error('getSupabaseClient should only be called on the client side');
    }

    if (!browserClient) {
        browserClient = createBrowserClient();
    }

    return browserClient;
}
