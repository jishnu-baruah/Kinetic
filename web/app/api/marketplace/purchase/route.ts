import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

interface PurchaseRequest {
    sessionId: string;
    tokenId: string;
    transactionHash: string;
    walletAddress: string;
    amount: number;
    priceWei: string;
}

interface PurchaseResponse {
    success: boolean;
    purchaseId?: string;
    message: string;
    error?: string;
}

// POST /api/marketplace/purchase - Record a user's purchase transaction
export async function POST(request: NextRequest): Promise<NextResponse<PurchaseResponse>> {
    try {
        console.log('📥 Received purchase request');

        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.',
                    message: 'Server configuration error'
                },
                { status: 500 }
            );
        }

        const body: PurchaseRequest = await request.json();
        const { sessionId, tokenId, transactionHash, walletAddress, amount, priceWei } = body;

        // Validate required fields
        if (!sessionId || !tokenId || !transactionHash || !walletAddress) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Missing required fields: sessionId, tokenId, transactionHash, walletAddress',
                    message: 'Invalid request data'
                },
                { status: 400 }
            );
        }

        console.log('🔍 Processing purchase:', {
            sessionId,
            tokenId,
            transactionHash,
            walletAddress,
            amount: amount || 1,
            priceWei
        });

        // Verify the session exists and has the correct token ID
        const { data: session, error: sessionError } = await supabase
            .from('sessions')
            .select('session_id, token_id, price_wei, wallet')
            .eq('session_id', sessionId)
            .single();

        if (sessionError || !session) {
            console.error('❌ Session not found:', sessionError);
            return NextResponse.json(
                {
                    success: false,
                    error: 'Session not found',
                    message: 'The requested dataset does not exist'
                },
                { status: 404 }
            );
        }

        // If token_id is null, this session hasn't been tokenized yet
        if (!session.token_id) {
            console.error('❌ Session not tokenized:', sessionId);
            return NextResponse.json(
                {
                    success: false,
                    error: 'Dataset not available',
                    message: 'This dataset has not been tokenized yet and is not available for purchase'
                },
                { status: 400 }
            );
        }

        // Verify token ID matches (if provided)
        if (tokenId && session.token_id !== tokenId) {
            console.error('❌ Token ID mismatch:', { expected: session.token_id, received: tokenId });
            return NextResponse.json(
                {
                    success: false,
                    error: 'Token ID mismatch',
                    message: 'Dataset token ID does not match'
                },
                { status: 400 }
            );
        }

        // Check if user is trying to buy their own dataset
        if (session.wallet?.toLowerCase() === walletAddress.toLowerCase()) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Cannot purchase own dataset',
                    message: 'You cannot purchase your own dataset'
                },
                { status: 400 }
            );
        }

        // Check if user already owns this dataset
        const { data: existingPurchase, error: purchaseCheckError } = await supabase
            .from('purchases')
            .select('id')
            .eq('session_id', sessionId)
            .eq('buyer_wallet', walletAddress)
            .single();

        if (purchaseCheckError && purchaseCheckError.code !== 'PGRST116') { // PGRST116 = no rows found
            console.error('❌ Error checking existing purchase:', purchaseCheckError);
            return NextResponse.json(
                {
                    success: false,
                    error: 'Database error',
                    message: 'Failed to check purchase history'
                },
                { status: 500 }
            );
        }

        if (existingPurchase) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Already purchased',
                    message: 'You already own this dataset'
                },
                { status: 400 }
            );
        }

        // Record the purchase in the database
        const purchaseRecord = {
            session_id: sessionId,
            token_id: tokenId,
            buyer_wallet: walletAddress,
            tx_hash: transactionHash,
            amount: amount || 1,
            price_wei: priceWei || session.price_wei
        };

        const { data: purchaseData, error: purchaseError } = await supabase
            .from('purchases')
            .insert(purchaseRecord)
            .select()
            .single();

        if (purchaseError) {
            console.error('❌ Failed to record purchase:', purchaseError);
            return NextResponse.json(
                {
                    success: false,
                    error: 'Failed to record purchase',
                    message: 'Database error occurred'
                },
                { status: 500 }
            );
        }

        console.log('✅ Purchase recorded successfully:', purchaseData.id);

        return NextResponse.json({
            success: true,
            purchaseId: purchaseData.id,
            message: 'Purchase recorded successfully'
        });

    } catch (error) {
        console.error('❌ Purchase endpoint error:', error);
        return NextResponse.json(
            {
                success: false,
                error: 'Internal server error',
                message: 'An unexpected error occurred'
            },
            { status: 500 }
        );
    }
}

// GET /api/marketplace/purchase - Get user's purchase history
export async function GET(request: NextRequest) {
    try {
        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured' },
                { status: 500 }
            );
        }

        const { searchParams } = new URL(request.url);
        const walletAddress = searchParams.get('wallet');

        if (!walletAddress) {
            return NextResponse.json(
                { error: 'Wallet address is required' },
                { status: 400 }
            );
        }

        // Get user's purchase history (simplified - without session join for now)
        const { data: purchases, error } = await supabase
            .from('purchases')
            .select('*')
            .eq('buyer_wallet', walletAddress)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('❌ Failed to fetch purchases:', error);
            return NextResponse.json(
                { error: 'Failed to fetch purchase history' },
                { status: 500 }
            );
        }

        // Get session details separately for each purchase
        const purchasesWithSessions = [];
        for (const purchase of purchases || []) {
            const { data: session } = await supabase
                .from('sessions')
                .select('hand, finger, duration_sec, sampling_hz, hash')
                .eq('session_id', purchase.session_id)
                .single();

            purchasesWithSessions.push({
                ...purchase,
                sessions: session
            });
        }

        return NextResponse.json({
            purchases: purchasesWithSessions
        });

    } catch (error) {
        console.error('❌ Purchase history error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}