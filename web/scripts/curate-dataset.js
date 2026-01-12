#!/usr/bin/env node

/**
 * Dataset Curation Script
 * 
 * This script processes sessions from the database, applies quality filtering,
 * and updates the public dataset repository structure.
 * 
 * Usage: node scripts/curate-dataset.js [--dry-run] [--force]
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

// Configuration
const DATASET_DIR = path.join(__dirname, '..', 'dataset');
const SESSIONS_DIR = path.join(DATASET_DIR, 'sessions');
const METADATA_DIR = path.join(DATASET_DIR, 'metadata');

// Quality thresholds
const QUALITY_THRESHOLDS = {
    MIN_DURATION_SEC: 2.0,
    MAX_PACKET_LOSS_PERCENT: 3.0,
    MIN_SAMPLING_RATE_HZ: 50,
    MIN_QUALITY_SCORE: 0.7
};

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const isForce = args.includes('--force');

console.log('🚀 Starting dataset curation process...');
if (isDryRun) console.log('📋 Running in dry-run mode (no files will be modified)');

async function main() {
    try {
        // Initialize Supabase client
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.');
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        // Fetch all sessions from database
        console.log('📥 Fetching sessions from database...');
        const { data: sessions, error } = await supabase
            .from('sessions')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) {
            throw new Error(`Failed to fetch sessions: ${error.message}`);
        }

        console.log(`📊 Found ${sessions.length} sessions to process`);

        // Process each session
        const results = {
            processed: 0,
            accepted: 0,
            rejected: 0,
            errors: [],
            acceptedSessions: [],
            rejectedSessions: []
        };

        for (const session of sessions) {
            try {
                console.log(`🔍 Processing session ${session.session_id}...`);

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
                const metrics = calculateQualityMetrics(csvData, session.sampling_hz, session.duration_sec);

                // Check quality standards
                const qualityCheck = meetsQualityStandards(metrics);

                results.processed++;

                if (qualityCheck.passes) {
                    results.accepted++;
                    results.acceptedSessions.push({
                        ...session,
                        quality_metrics: metrics
                    });
                    console.log(`✅ Session ${session.session_id} accepted (quality: ${metrics.overall_quality_score.toFixed(2)})`);
                } else {
                    results.rejected++;
                    results.rejectedSessions.push({
                        ...session,
                        quality_metrics: metrics,
                        rejection_reasons: qualityCheck.reasons
                    });
                    console.log(`❌ Session ${session.session_id} rejected: ${qualityCheck.reasons.join(', ')}`);
                }

            } catch (error) {
                results.errors.push(`Error processing ${session.session_id}: ${error.message}`);
                console.error(`💥 Error processing ${session.session_id}:`, error.message);
            }
        }

        // Update dataset files
        if (!isDryRun) {
            console.log('📝 Updating dataset files...');
            await updateDatasetFiles(results, supabase);
        }

        // Print summary
        console.log('\n📈 Curation Summary:');
        console.log(`   Processed: ${results.processed}`);
        console.log(`   Accepted:  ${results.accepted} (${(results.accepted / Math.max(1, results.processed) * 100).toFixed(1)}%)`);
        console.log(`   Rejected:  ${results.rejected} (${(results.rejected / Math.max(1, results.processed) * 100).toFixed(1)}%)`);
        console.log(`   Errors:    ${results.errors.length}`);

        if (results.errors.length > 0) {
            console.log('\n❌ Errors encountered:');
            results.errors.forEach(error => console.log(`   - ${error}`));
        }

        console.log('\n✨ Curation process completed!');

    } catch (error) {
        console.error('💥 Fatal error:', error.message);
        process.exit(1);
    }
}

function calculateQualityMetrics(csvData, expectedSamplingRate, duration) {
    const lines = csvData.trim().split('\n');
    const dataLines = lines.slice(1).filter(line => line.trim());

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
        const timeDiff = (lastTimestamp - firstTimestamp) / 1000;
        if (timeDiff > 0) {
            actual_sampling_rate = (dataLines.length - 1) / timeDiff;
        }
    }

    // Calculate signal quality score
    let validFrames = 0;
    for (const line of dataLines) {
        const values = line.split(',').map(v => parseFloat(v.trim()));
        if (values.length === 7 && values.every(v => !isNaN(v))) {
            const [timestamp, ax, ay, az, gx, gy, gz] = values;
            if (Math.abs(ax) <= 20 && Math.abs(ay) <= 20 && Math.abs(az) <= 20 &&
                Math.abs(gx) <= 35 && Math.abs(gy) <= 35 && Math.abs(gz) <= 35) {
                validFrames++;
            }
        }
    }

    const signal_quality_score = dataLines.length > 0 ? validFrames / dataLines.length : 0;

    // Calculate overall quality score
    const duration_score = Math.min(1.0, duration / 10.0);
    const packet_loss_score = Math.max(0, 1.0 - packet_loss_percent / 10.0);
    const sampling_rate_score = Math.min(1.0, actual_sampling_rate / 100.0);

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

function meetsQualityStandards(metrics) {
    const reasons = [];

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

async function updateDatasetFiles(results, supabase) {
    // Update sessions metadata
    const sessionsMetadata = {
        dataset_info: {
            name: "Kinetic Finger Motion Dataset",
            version: "1.0.0",
            created: new Date().toISOString(),
            last_updated: new Date().toISOString(),
            total_sessions: results.accepted,
            total_contributors: new Set(results.acceptedSessions.map(s => s.wallet)).size,
            total_duration_hours: results.acceptedSessions.reduce((sum, s) => sum + s.duration_sec, 0) / 3600,
            quality_threshold: QUALITY_THRESHOLDS.MIN_QUALITY_SCORE
        },
        sessions: results.acceptedSessions.map(session => ({
            session_id: session.session_id,
            wallet: session.wallet,
            hand: session.hand,
            finger: session.finger,
            duration_sec: session.duration_sec,
            sampling_hz: session.sampling_hz,
            hash: session.hash,
            created_at: session.created_at,
            quality_score: session.quality_metrics.overall_quality_score
        }))
    };

    await fs.writeFile(
        path.join(METADATA_DIR, 'sessions.json'),
        JSON.stringify(sessionsMetadata, null, 2)
    );

    // Update contributors metadata
    const contributorStats = {};
    results.acceptedSessions.forEach(session => {
        if (!contributorStats[session.wallet]) {
            contributorStats[session.wallet] = {
                wallet: session.wallet,
                contributions: 0,
                total_duration: 0,
                first_contribution: session.created_at,
                last_contribution: session.created_at
            };
        }

        const stats = contributorStats[session.wallet];
        stats.contributions++;
        stats.total_duration += session.duration_sec;

        if (new Date(session.created_at) < new Date(stats.first_contribution)) {
            stats.first_contribution = session.created_at;
        }
        if (new Date(session.created_at) > new Date(stats.last_contribution)) {
            stats.last_contribution = session.created_at;
        }
    });

    const contributors = Object.values(contributorStats);
    const topContributors = contributors
        .sort((a, b) => b.contributions - a.contributions)
        .slice(0, 10);

    const contributorsMetadata = {
        contributors,
        statistics: {
            total_contributors: contributors.length,
            total_contributions: results.accepted,
            top_contributors: topContributors
        }
    };

    await fs.writeFile(
        path.join(METADATA_DIR, 'contributors.json'),
        JSON.stringify(contributorsMetadata, null, 2)
    );

    // Update quality report
    const rejectionReasons = {};
    results.rejectedSessions.forEach(session => {
        session.rejection_reasons.forEach(reason => {
            const key = reason.split(':')[0];
            rejectionReasons[key] = (rejectionReasons[key] || 0) + 1;
        });
    });

    const qualityDistribution = {
        '0.0-0.2': 0,
        '0.2-0.4': 0,
        '0.4-0.6': 0,
        '0.6-0.8': 0,
        '0.8-1.0': 0
    };

    [...results.acceptedSessions, ...results.rejectedSessions].forEach(session => {
        const score = session.quality_metrics.overall_quality_score;
        if (score < 0.2) qualityDistribution['0.0-0.2']++;
        else if (score < 0.4) qualityDistribution['0.2-0.4']++;
        else if (score < 0.6) qualityDistribution['0.4-0.6']++;
        else if (score < 0.8) qualityDistribution['0.6-0.8']++;
        else qualityDistribution['0.8-1.0']++;
    });

    const qualityReport = {
        report_generated: new Date().toISOString(),
        quality_metrics: {
            total_sessions_processed: results.processed,
            sessions_accepted: results.accepted,
            sessions_rejected: results.rejected,
            acceptance_rate: results.processed > 0 ? results.accepted / results.processed : 0,
            average_quality_score: results.processed > 0
                ? [...results.acceptedSessions, ...results.rejectedSessions]
                    .reduce((sum, s) => sum + s.quality_metrics.overall_quality_score, 0) / results.processed
                : 0,
            average_duration_sec: results.accepted > 0
                ? results.acceptedSessions.reduce((sum, s) => sum + s.duration_sec, 0) / results.accepted
                : 0,
            average_sampling_rate: results.accepted > 0
                ? results.acceptedSessions.reduce((sum, s) => sum + s.sampling_hz, 0) / results.accepted
                : 0,
            average_packet_loss: results.accepted > 0
                ? results.acceptedSessions.reduce((sum, s) => sum + s.quality_metrics.packet_loss_percent, 0) / results.accepted
                : 0
        },
        rejection_reasons: rejectionReasons,
        quality_distribution: qualityDistribution
    };

    await fs.writeFile(
        path.join(METADATA_DIR, 'quality_report.json'),
        JSON.stringify(qualityReport, null, 2)
    );

    console.log('✅ Dataset files updated successfully');
}

// Run the script
if (require.main === module) {
    main().catch(error => {
        console.error('💥 Script failed:', error);
        process.exit(1);
    });
}