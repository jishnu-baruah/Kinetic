import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// GET /api/dataset/stats - Get dataset statistics
export async function GET(request: NextRequest) {
    try {
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured' },
                { status: 500 }
            );
        }

        // Get basic statistics from database
        const { data: sessions, error: sessionsError } = await supabase
            .from('sessions')
            .select('wallet, duration_sec, sampling_hz, hand, finger, created_at');

        if (sessionsError) {
            console.error('Database query error:', sessionsError);
            return NextResponse.json(
                { error: 'Failed to fetch session statistics' },
                { status: 500 }
            );
        }

        // Calculate statistics
        const totalSessions = sessions?.length || 0;
        const uniqueContributors = new Set(sessions?.map(s => s.wallet) || []).size;
        const totalDuration = sessions?.reduce((sum, s) => sum + (s.duration_sec || 0), 0) || 0;
        const avgDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;
        const avgSamplingRate = totalSessions > 0
            ? sessions.reduce((sum, s) => sum + (s.sampling_hz || 0), 0) / totalSessions
            : 0;

        // Hand distribution
        const handDistribution = sessions?.reduce((acc, s) => {
            acc[s.hand] = (acc[s.hand] || 0) + 1;
            return acc;
        }, {} as Record<string, number>) || {};

        // Finger distribution
        const fingerDistribution = sessions?.reduce((acc, s) => {
            acc[s.finger] = (acc[s.finger] || 0) + 1;
            return acc;
        }, {} as Record<string, number>) || {};

        // Sessions over time (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentSessions = sessions?.filter(s =>
            new Date(s.created_at) >= thirtyDaysAgo
        ) || [];

        // Try to read quality report if it exists
        let qualityMetrics = null;
        try {
            const reportPath = path.join(process.cwd(), 'dataset', 'metadata', 'quality_report.json');
            const reportContent = await fs.readFile(reportPath, 'utf-8');
            const report = JSON.parse(reportContent);
            qualityMetrics = report.quality_metrics;
        } catch (error) {
            // Quality report doesn't exist yet, that's okay
        }

        const stats = {
            overview: {
                total_sessions: totalSessions,
                unique_contributors: uniqueContributors,
                total_duration_hours: totalDuration / 3600,
                average_duration_sec: avgDuration,
                average_sampling_rate_hz: avgSamplingRate
            },
            distributions: {
                hand: handDistribution,
                finger: fingerDistribution
            },
            recent_activity: {
                sessions_last_30_days: recentSessions.length,
                new_contributors_last_30_days: new Set(recentSessions.map(s => s.wallet)).size
            },
            quality_metrics: qualityMetrics,
            last_updated: new Date().toISOString()
        };

        return NextResponse.json(stats);

    } catch (error) {
        console.error('Dataset stats error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}