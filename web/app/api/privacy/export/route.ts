import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// GET /api/privacy/export - Export user data for GDPR compliance
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const wallet = searchParams.get('wallet');

        if (!wallet) {
            return NextResponse.json(
                { error: 'Wallet address is required' },
                { status: 400 }
            );
        }

        // Validate wallet address format
        if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
            return NextResponse.json(
                { error: 'Invalid wallet address format' },
                { status: 400 }
            );
        }

        if (!supabase) {
            return NextResponse.json(
                { error: 'Database not configured' },
                { status: 500 }
            );
        }

        // Fetch user's sessions
        const { data: sessions, error: sessionsError } = await supabase
            .from('sessions')
            .select('*')
            .eq('wallet', wallet)
            .order('created_at', { ascending: false });

        if (sessionsError) {
            console.error('Error fetching sessions:', sessionsError);
            return NextResponse.json(
                { error: 'Failed to fetch session data' },
                { status: 500 }
            );
        }

        // Fetch user's purchases
        const { data: purchases, error: purchasesError } = await supabase
            .from('purchases')
            .select('*')
            .eq('buyer_wallet', wallet)
            .order('created_at', { ascending: false });

        if (purchasesError) {
            console.error('Error fetching purchases:', purchasesError);
            return NextResponse.json(
                { error: 'Failed to fetch purchase data' },
                { status: 500 }
            );
        }

        // Prepare export data
        const exportData = {
            exportInfo: {
                wallet: wallet,
                exportDate: new Date().toISOString(),
                exportVersion: '1.0',
                dataController: 'Kinetic Motion Data Platform',
                contactEmail: 'privacy@kinetic.app',
            },
            gdprRights: {
                description: 'Your rights under GDPR',
                rights: [
                    'Right to access your personal data',
                    'Right to rectify inaccurate data',
                    'Right to erase your data',
                    'Right to restrict processing',
                    'Right to data portability',
                    'Right to object to processing',
                ],
                exerciseRights: 'Contact privacy@kinetic.app to exercise your rights',
            },
            dataSummary: {
                totalSessions: sessions?.length || 0,
                totalPurchases: purchases?.length || 0,
                oldestSession: sessions && sessions.length > 0
                    ? sessions[sessions.length - 1].created_at
                    : null,
                newestSession: sessions && sessions.length > 0
                    ? sessions[0].created_at
                    : null,
            },
            sessions: sessions?.map(session => ({
                session_id: session.session_id,
                hand: session.hand,
                finger: session.finger,
                duration_sec: session.duration_sec,
                sampling_hz: session.sampling_hz,
                created_at: session.created_at,
                hash: session.hash,
                // Note: We don't include the actual CSV data in the export for privacy
                // Users can download individual sessions through the marketplace
                dataNote: 'Motion data files can be downloaded separately through the marketplace'
            })) || [],
            purchases: purchases?.map(purchase => ({
                id: purchase.id,
                token_id: purchase.token_id,
                amount: purchase.amount,
                price_wei: purchase.price_wei,
                created_at: purchase.created_at,
                tx_hash: purchase.tx_hash,
            })) || [],
            privacyPolicy: {
                dataRetention: 'Data is retained until you request deletion',
                dataSharing: 'Data is only shared with explicit consent for research purposes',
                dataProcessing: 'Data is processed for service provision and AI research (with consent)',
                legalBasis: 'Consent for data processing and legitimate interest for service provision',
                thirdParties: 'No data is shared with third parties without explicit consent',
            },
            technicalInfo: {
                dataFormat: 'Motion data is stored as CSV files with IMU sensor readings',
                dataEncryption: 'Data is encrypted in transit and at rest',
                dataLocation: 'Data is stored in secure cloud infrastructure',
                backups: 'Data is backed up for disaster recovery purposes',
            },
        };

        // Set headers for file download
        const filename = `kinetic-data-export-${wallet.slice(0, 8)}-${new Date().toISOString().split('T')[0]}.json`;

        return new NextResponse(JSON.stringify(exportData, null, 2), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="${filename}"`,
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });

    } catch (error) {
        console.error('Export error:', error);
        return NextResponse.json(
            { error: 'Internal server error during data export' },
            { status: 500 }
        );
    }
}