import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_KEY || 'placeholder-key';

// Client-side Supabase client (for browser and mobile usage)
export const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabasePublishableKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;

// Server-side Supabase client (for API routes)
export const createServerClient = () => {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

    if (supabaseUrl === 'https://placeholder.supabase.co' || serviceRoleKey === 'placeholder-key') {
        return null;
    }

    return createClient(supabaseUrl, serviceRoleKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
};

// Database types (based on our schema)
export interface Session {
    session_id: string;
    wallet: string;
    hand: 'left' | 'right';
    finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
    duration_sec: number;
    sampling_hz: number;
    hash: string;
    uri: string;
    token_id: string | null;
    price_wei: string | null;
    max_supply: number | null;
    created_at: string;
}

export interface Purchase {
    id: number;
    buyer_wallet: string;
    token_id: string;
    amount: number;
    price_wei: string;
    tx_hash: string;
    created_at: string;
}

export interface IMUFrame {
    timestamp_ms: number;
    ax: number;
    ay: number;
    az: number;
    gx: number;
    gy: number;
    gz: number;
}

export interface SessionMetadata {
    user_wallet: string;
    device_id: string;
    app_version: string;
    start_time: string;
    end_time: string;
    sampling_rate_hz: number;
    hand: 'left' | 'right';
    finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
    mount_position?: 'proximal' | 'middle' | 'distal';
    activity_type: 'gesture' | 'exercise' | 'free-motion' | 'other';
    user_consented: boolean;
}