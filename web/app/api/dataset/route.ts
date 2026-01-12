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

// Quality thresholds based on requirements
const QUALITY_THRESHOLDS = {
    MIN_DURATION_SEC: 2.0,
    MAX_PACKET_LOSS_PERCENT: 3.0,
    MIN_SAMPLING_RATE_HZ: 50,
    MIN_QUALITY_SCORE: 0.7
};

interface QualityMetrics {
    duration_sec: number;
    packet_loss_percent: number;
    actual_sampling_rate: number;
    signal_quality_score: number;
    overall_quality_score: number;
}

interface SessionRecord {
    session_id: string;
    wallet: string;
    hand: string;
    finger: string;
    duration_sec: number;
    sampling_hz: number;
    hash: string;
    uri: string;
    created_at: string;
}

// Calculate quality metrics for a session
async function calculateQualityMetrics(sessionData: string, expectedSamplingRate: number, duration: number): Promise<QualityMetrics> {
    const lines = sessionData.trim().split('\n');
    const dataLines = lines.slice(1).filter(line => line.trim()); // Skip header and empty lines

    // Calculate packet loss
    const expectedFrames = Math.floor(duration * expectedSamplingRate);
    const actualFrames = dataLines.length;
    const packet_loss_percent = expectedFrames > 0 ?
        Math.max(0, (expectedFrames - actualFrames) / expectedFrames * 100) : 0;

    // Calculate actual sampling rate
    let actual_sampling_rate = expectedSamplingRate;
    if (dataLines.length > 1) {
        const firstTimestamp = parseFloat(dataLines[0].split(',')[0]);
        const lastTimestamp = parseFloat(dataLines[dataLines.length - 1].split(',')[0]);
        const timeDiff = (lastTimestamp - firstTimestamp) / 1000; // Convert to seconds
        if (timeDiff > 0) {
            actual_sampling_rate = (dataLines.length - 1) / timeDiff;
        }
    }

    // Calculate signal quality score (simplified)
    let signal_quality_score = 1.0;

    // Check for data validity and range
    let validFrames = 0;
    for (const line of dataLines) {
        const values = line.split(',').map(v => parseFloat(v.trim()));
        if (values.length === 7 && values.every(v => !isNaN(v))) {
            const [timestamp, ax, ay, az, gx, gy, gz] = values;

            // Check accelerometer range (±20g reasonable limit)
            if (Math.abs(ax) <= 20 && Math.abs(ay) <= 20 && Math.abs(az) <= 20 &&
                Math.abs(gx) <= 35 && Math.abs(gy) <= 35 && Math.abs(gz) <= 35) { // ±2000°/s ≈ 35 rad/s
                validFrames++;
            }
        }
    }

    signal_quality_score = dataLines.length > 0 ? validFrames / dataLines.length : 0;

    // Calculate overall quality score
    const duration_score = Math.min(1.0, duration / 10.0); // Normalize to 10 seconds
    const packet_loss_score = Math.max(0, 1.0 - packet_loss_percent / 10.0); // Normalize to 10%
    const sampling_rate_score = Math.min(1.0, actual_sampling_rate / 100.0); // Normalize to 100Hz

    const overall_quality_score = (
        0.2 * duration_score +
        0.3 * packet_loss_score +
        0.2 * sampling_rate_score +
        0.3 * signal_quality_score
    );

    return {
        duration_sec: duration,
        packet_loss_percent,
        actual_sampling_rate,
        signal_quality_score,
        overall_quality_score
    };
}

// Check if session meets quality standards
function meetsQualityStandards(metrics: QualityMetrics): { passes: boolean; reasons: string[] } {
    const reasons: string[] = [];

    if (metrics.duration_sec < QUALITY_THRESHOLDS.MIN_DURATION_SEC) {
        reasons.push(`Duration too short: ${metrics.duration_sec}s < ${QUALITY_THRESHOLDS.MIN_DURATION_SEC}s`);
    }

    if (metrics.packet_loss_percent > QUALITY_THRESHOLDS.MAX_PACKET_LOSS_PERCENT) {
        reasons.push(`Packet loss too high: ${metrics.packet_loss_percent}% > ${QUALITY_THRESHOLDS.MAX_PACKET_LOSS_PERCENT}%`);
    }

    if (metrics.actual_sampling_rate < QUALITY_THRESHOLDS.MIN_SAMPLING_RATE_HZ) {
        reasons.push(`Sampling rate too low: ${metrics.actual_sampling_rate}Hz < ${QUALITY_THRESHOLDS.MIN_SAMPLING_RATE_HZ}Hz`);
    }

    if (metrics.overall_quality_score < QUALITY_THRESHOLDS.MIN_QUALITY_SCORE) {
        reasons.push(`Quality score too low: ${metrics.overall_quality_score} < ${QUALITY_THRESHOLDS.MIN_QUALITY_SCORE}`);
    }

    return { passes: reasons.length === 0, reasons };
}

// GET /api/dataset - Get public dataset information
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const action = searchParams.get('action') || 'sessions';

        switch (action) {
            case 'sessions':
                return await getDatasetSessions(request);
            case 'metadata':
                return await getDatasetMetadata();
            case 'quality':
                return await getQualityReport();
            case 'contributors':
                return await getContributors();
            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
        }
    } catch (error) {
        console.error('Dataset API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

async function getDatasetSessions(request: NextRequest) {
    if (!supabase) {
        return NextResponse.json(
            { error: 'Supabase not configured' },
            { status: 500 }
        );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const hand = searchParams.get('hand');
    const finger = searchParams.get('finger');
    const minDuration = searchParams.get('min_duration');
    const minQuality = searchParams.get('min_quality');

    const offset = (page - 1) * limit;

    // Build query for high-quality sessions only
    let query = supabase
        .from('sessions')
        .select('*', { count: 'exact' })
        .gte('duration_sec', QUALITY_THRESHOLDS.MIN_DURATION_SEC)
        .order('created_at', { ascending: false });

    // Apply filters
    if (hand && ['left', 'right'].includes(hand)) {
        query = query.eq('hand', hand);
    }

    if (finger && ['thumb', 'index', 'middle', 'ring', 'pinky'].includes(finger)) {
        query = query.eq('finger', finger);
    }

    if (minDuration) {
        const minDur = parseFloat(minDuration);
        if (!isNaN(minDur) && minDur > 0) {
            query = query.gte('duration_sec', minDur);
        }
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: sessions, error, count } = await query;

    if (error) {
        console.error('Dataset query error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch dataset sessions' },
            { status: 500 }
        );
    }

    return NextResponse.json({
        sessions: sessions || [],
        pagination: {
            page,
            limit,
            total: count || 0,
            totalPages: Math.ceil((count || 0) / limit)
        },
        filters: {
            hand,
            finger,
            minDuration,
            minQuality
        }
    });
}

async function getDatasetMetadata() {
    try {
        const metadataPath = path.join(process.cwd(), 'dataset', 'metadata', 'sessions.json');
        const metadataContent = await fs.readFile(metadataPath, 'utf-8');
        return NextResponse.json(JSON.parse(metadataContent));
    } catch (error) {
        console.error('Error reading metadata:', error);
        return NextResponse.json(
            { error: 'Failed to read dataset metadata' },
            { status: 500 }
        );
    }
}

async function getQualityReport() {
    try {
        const reportPath = path.join(process.cwd(), 'dataset', 'metadata', 'quality_report.json');
        const reportContent = await fs.readFile(reportPath, 'utf-8');
        return NextResponse.json(JSON.parse(reportContent));
    } catch (error) {
        console.error('Error reading quality report:', error);
        return NextResponse.json(
            { error: 'Failed to read quality report' },
            { status: 500 }
        );
    }
}

async function getContributors() {
    try {
        const contributorsPath = path.join(process.cwd(), 'dataset', 'metadata', 'contributors.json');
        const contributorsContent = await fs.readFile(contributorsPath, 'utf-8');
        return NextResponse.json(JSON.parse(contributorsContent));
    } catch (error) {
        console.error('Error reading contributors:', error);
        return NextResponse.json(
            { error: 'Failed to read contributors data' },
            { status: 500 }
        );
    }
}

// POST /api/dataset - Trigger curation process
export async function POST(request: NextRequest) {
    try {
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured' },
                { status: 500 }
            );
        }

        const { action } = await request.json();

        if (action === 'curate') {
            return await runCurationPipeline();
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

    } catch (error) {
        console.error('Dataset curation error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

async function runCurationPipeline() {
    if (!supabase) {
        throw new Error('Supabase not configured');
    }

    // Get all sessions that haven't been processed for curation
    const { data: sessions, error } = await supabase
        .from('sessions')
        .select('*')
        .order('created_at', { ascending: true });

    if (error) {
        throw error;
    }

    const results = {
        processed: 0,
        accepted: 0,
        rejected: 0,
        errors: [] as string[]
    };

    for (const session of sessions || []) {
        try {
            // Download session data from storage
            const { data: fileData, error: downloadError } = await supabase.storage
                .from('sessions')
                .download(session.uri);

            if (downloadError) {
                results.errors.push(`Failed to download ${session.session_id}: ${downloadError.message}`);
                continue;
            }

            const csvData = await fileData.text();

            // Calculate quality metrics
            const metrics = await calculateQualityMetrics(
                csvData,
                session.sampling_hz,
                session.duration_sec
            );

            // Check quality standards
            const qualityCheck = meetsQualityStandards(metrics);

            results.processed++;

            if (qualityCheck.passes) {
                results.accepted++;
                // Session meets standards - could be added to public dataset
                console.log(`Session ${session.session_id} accepted for dataset`);
            } else {
                results.rejected++;
                console.log(`Session ${session.session_id} rejected:`, qualityCheck.reasons);
            }

        } catch (error) {
            results.errors.push(`Error processing ${session.session_id}: ${error}`);
        }
    }

    return NextResponse.json({
        message: 'Curation pipeline completed',
        results
    });
}