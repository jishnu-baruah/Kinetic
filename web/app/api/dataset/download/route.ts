import { NextRequest, NextResponse } from 'next/server'
import { ethers } from 'ethers'
import { createClient } from '@supabase/supabase-js'
import { MANTLE_SEPOLIA_CONFIG, CONTRACT_CONFIG } from '@/lib/blockchain-config'

// Initialize Supabase client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Smart Contract ABI for license checking
const LICENSE_CONTRACT_ABI = [
    "function balanceOf(address account, uint256 id) external view returns (uint256)",
    "function getTokenIdByHash(string memory sessionHash) external view returns (uint256)"
]

async function checkLicenseOwnership(userAddress: string, sessionIdOrTokenId: string): Promise<boolean> {
    try {
        // First, try to find session by session_id
        let session = await supabase
            .from('sessions')
            .select('token_id, session_id, wallet')
            .eq('session_id', sessionIdOrTokenId)
            .single();

        // If not found by session_id, try to find by token_id
        if (session.error) {
            session = await supabase
                .from('sessions')
                .select('token_id, session_id, wallet')
                .eq('token_id', sessionIdOrTokenId)
                .single();
        }

        if (session.error || !session.data) {
            console.error('Session not found:', sessionIdOrTokenId);
            return false;
        }

        const sessionData = session.data;

        // Check if user is the creator (owner) of the dataset
        if (sessionData.wallet && sessionData.wallet.toLowerCase() === userAddress.toLowerCase()) {
            console.log('✅ User is the creator of this dataset, granting access');
            return true;
        }

        // If not the creator, check license ownership on blockchain
        const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl)
        const contract = new ethers.Contract(CONTRACT_CONFIG.address, LICENSE_CONTRACT_ABI, provider)

        if (sessionData.token_id) {
            // Use token_id directly if available
            const balance = await contract.balanceOf(userAddress, sessionData.token_id);
            return balance > BigInt(0);
        } else {
            // Fallback: try to get token ID by session hash
            const tokenId = await contract.getTokenIdByHash(sessionData.session_id);
            const balance = await contract.balanceOf(userAddress, tokenId);
            return balance > BigInt(0);
        }
    } catch (error) {
        console.error('License check failed:', error);
        return false;
    }
}

export async function POST(request: NextRequest) {
    try {
        const { sessionId, userAddress } = await request.json()

        // Validate inputs
        if (!sessionId || !userAddress) {
            return NextResponse.json(
                { error: 'Missing sessionId or userAddress' },
                { status: 400 }
            )
        }

        if (!ethers.isAddress(userAddress)) {
            return NextResponse.json(
                { error: 'Invalid user address' },
                { status: 400 }
            )
        }

        // Check license ownership on blockchain
        const hasLicense = await checkLicenseOwnership(userAddress, sessionId)

        if (!hasLicense) {
            return NextResponse.json(
                { error: 'User does not own a license for this dataset' },
                { status: 403 }
            )
        }

        // Get the actual session_id for the download URL
        // First try to find by session_id, then by token_id
        let actualSessionId = sessionId;

        let session = await supabase
            .from('sessions')
            .select('session_id')
            .eq('session_id', sessionId)
            .single();

        // If not found by session_id, try to find by token_id and get the session_id
        if (session.error) {
            session = await supabase
                .from('sessions')
                .select('session_id')
                .eq('token_id', sessionId)
                .single();

            if (session.data) {
                actualSessionId = session.data.session_id;
            }
        }

        // Generate signed download URL (in production, this would be a signed S3 URL or similar)
        const downloadUrl = `/api/dataset/${actualSessionId}/download?address=${userAddress}&timestamp=${Date.now()}`

        return NextResponse.json({
            downloadUrl,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour
            sessionId: actualSessionId,
            userAddress
        })

    } catch (error: any) {
        console.error('Download URL generation failed:', error)
        return NextResponse.json(
            { error: 'Failed to generate download URL' },
            { status: 500 }
        )
    }
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')
    const userAddress = searchParams.get('address')

    if (!sessionId || !userAddress) {
        return NextResponse.json(
            { error: 'Missing sessionId or address parameter' },
            { status: 400 }
        )
    }

    try {
        // Check license ownership
        const hasLicense = await checkLicenseOwnership(userAddress, sessionId)

        if (!hasLicense) {
            return NextResponse.json(
                { error: 'Access denied: License required' },
                { status: 403 }
            )
        }

        // Return download information
        return NextResponse.json({
            message: 'Download access granted',
            sessionId,
            userAddress,
            downloadInstructions: 'Use the POST endpoint to get a signed download URL'
        })

    } catch (error: any) {
        console.error('License check failed:', error)
        return NextResponse.json(
            { error: 'Failed to verify license ownership' },
            { status: 500 }
        )
    }
}