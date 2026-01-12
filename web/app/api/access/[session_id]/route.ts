import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// GET /api/access/[session_id] - Verify token ownership for download access
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ session_id: string }> }
) {
    try {
        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' },
                { status: 500 }
            );
        }

        const { searchParams } = new URL(request.url);
        const wallet = searchParams.get('wallet');
        const { session_id } = await params;

        if (!wallet) {
            return NextResponse.json(
                { error: 'Wallet address is required' },
                { status: 400 }
            );
        }

        if (!session_id) {
            return NextResponse.json(
                { error: 'Session ID is required' },
                { status: 400 }
            );
        }

        // Get session information
        const { data: session, error: sessionError } = await supabase
            .from('sessions')
            .select('*')
            .eq('session_id', session_id)
            .single();

        if (sessionError || !session) {
            return NextResponse.json(
                { error: 'Session not found' },
                { status: 404 }
            );
        }

        // Check if the wallet is the original contributor
        const isOriginalContributor = session.wallet.toLowerCase() === wallet.toLowerCase();

        // Check if the wallet has purchased access (if session is tokenized)
        let hasPurchasedAccess = false;
        if (session.token_id) {
            const { data: purchases, error: purchaseError } = await supabase
                .from('purchases')
                .select('*')
                .eq('token_id', session.token_id)
                .eq('buyer_wallet', wallet.toLowerCase());

            if (!purchaseError && purchases && purchases.length > 0) {
                hasPurchasedAccess = true;
            }
        }

        const authorized = isOriginalContributor || hasPurchasedAccess;

        if (!authorized) {
            return NextResponse.json({
                authorized: false,
                message: 'Access denied. You must be the original contributor or have purchased access to this dataset.'
            });
        }

        // Generate signed URL for file download
        const { data: signedUrlData, error: urlError } = await supabase.storage
            .from('sessions')
            .createSignedUrl(session.uri, 3600); // 1 hour expiry

        if (urlError || !signedUrlData) {
            console.error('Failed to generate signed URL:', urlError);
            return NextResponse.json(
                { error: 'Failed to generate download URL' },
                { status: 500 }
            );
        }

        // Check if client wants JSON response (for API usage) or direct download
        const format = searchParams.get('format');

        if (format === 'json') {
            // Return JSON response for API usage
            return NextResponse.json({
                authorized: true,
                downloadUrl: signedUrlData.signedUrl,
                session: {
                    session_id: session.session_id,
                    hand: session.hand,
                    finger: session.finger,
                    duration_sec: session.duration_sec,
                    sampling_hz: session.sampling_hz,
                    hash: session.hash,
                    created_at: session.created_at
                },
                access_type: isOriginalContributor ? 'contributor' : 'purchaser'
            });
        }

        // Default: Direct file download
        // Fetch the file from Supabase storage
        const fileResponse = await fetch(signedUrlData.signedUrl);

        if (!fileResponse.ok) {
            return NextResponse.json(
                { error: 'Failed to fetch file' },
                { status: 500 }
            );
        }

        const fileBuffer = await fileResponse.arrayBuffer();

        // Generate filename
        const filename = `kinetic_${session.hand}_${session.finger}_${session_id.slice(0, 8)}.csv`;

        // Return file with download headers
        return new NextResponse(fileBuffer, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="${filename}"`,
                'Content-Length': fileBuffer.byteLength.toString(),
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        });

    } catch (error) {
        console.error('Access verification error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}