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

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ sessionId: string }> }
) {
    try {
        const params = await context.params;
        const sessionId = params?.sessionId;
        const { searchParams } = new URL(request.url)
        const userAddress = searchParams.get('address')
        const timestamp = searchParams.get('timestamp')

        // Validate inputs
        if (!sessionId || !userAddress) {
            return NextResponse.json(
                { error: 'Missing sessionId or address parameter' },
                { status: 400 }
            )
        }

        if (!ethers.isAddress(userAddress)) {
            return NextResponse.json(
                { error: 'Invalid user address' },
                { status: 400 }
            )
        }

        // Check if timestamp is recent (within 1 hour)
        if (timestamp) {
            const requestTime = parseInt(timestamp)
            const now = Date.now()
            if (now - requestTime > 60 * 60 * 1000) {
                return NextResponse.json(
                    { error: 'Download link has expired' },
                    { status: 410 }
                )
            }
        }

        // Get dataset information from database - try by session_id first, then by token_id
        let session = await supabase
            .from('sessions')
            .select('*, wallet')
            .eq('session_id', sessionId)
            .single();

        // If not found by session_id, try by token_id
        if (session.error) {
            session = await supabase
                .from('sessions')
                .select('*, wallet')
                .eq('token_id', sessionId)
                .single();
        }

        if (session.error || !session.data) {
            return NextResponse.json(
                { error: 'Dataset not found' },
                { status: 404 }
            )
        }

        const sessionData = session.data;

        // Check if user is the creator (owner) of the dataset
        if (sessionData.wallet && sessionData.wallet.toLowerCase() === userAddress.toLowerCase()) {
            console.log('✅ User is the creator of this dataset, granting download access');
            // Skip blockchain license check for creators
        } else {
            // Verify license ownership on blockchain for non-creators
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl)
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, LICENSE_CONTRACT_ABI, provider)

            let hasLicense = false;
            try {
                if (sessionData.token_id) {
                    // Use token_id directly if available
                    const balance = await contract.balanceOf(userAddress, sessionData.token_id);
                    hasLicense = balance > BigInt(0);
                } else {
                    // Fallback: try to get token ID by session hash
                    const tokenId = await contract.getTokenIdByHash(sessionData.session_id);
                    const balance = await contract.balanceOf(userAddress, tokenId);
                    hasLicense = balance > BigInt(0);
                }
            } catch (error) {
                console.error('License check failed:', error);
                hasLicense = false;
            }

            if (!hasLicense) {
                return NextResponse.json(
                    { error: 'Access denied: You do not own a license for this dataset' },
                    { status: 403 }
                )
            }
        }

        // Generate CSV content from session data
        const csvContent = await generateCSVContent(sessionData)

        // Set headers for file download
        const headers = new Headers()
        headers.set('Content-Type', 'text/csv')
        headers.set('Content-Disposition', `attachment; filename="dataset_${sessionId}.csv"`)
        headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
        headers.set('Pragma', 'no-cache')
        headers.set('Expires', '0')

        return new NextResponse(csvContent, {
            status: 200,
            headers
        })

    } catch (error: any) {
        console.error('Dataset download failed:', error)
        return NextResponse.json(
            { error: 'Failed to download dataset' },
            { status: 500 }
        )
    }
}

async function generateCSVContent(session: any): Promise<string> {
    try {
        // Try to fetch the actual IMU data from storage bucket
        const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'sessions';

        // Extract file path from URI (remove bucket prefix if present)
        let filePath = session.uri;
        if (filePath.startsWith(`${bucketName}/`)) {
            filePath = filePath.substring(bucketName.length + 1);
        }

        console.log(`📥 Attempting to download file from bucket: ${bucketName}/${filePath}`);

        // Download the file from storage
        const { data: fileData, error: downloadError } = await supabase.storage
            .from(bucketName)
            .download(filePath);

        if (downloadError) {
            console.warn(`⚠️ Could not download file from storage: ${downloadError.message}`);
            throw downloadError;
        }

        if (fileData) {
            // Parse the file content (assuming it's JSON)
            const text = await fileData.text();

            try {
                const jsonData = JSON.parse(text);

                // Check if it has IMU data
                if (jsonData.frames && Array.isArray(jsonData.frames) && jsonData.frames.length > 0) {
                    // Generate CSV with IMU data
                    const headers = [
                        'timestamp_ms',
                        'session_id',
                        'accel_x',
                        'accel_y',
                        'accel_z',
                        'gyro_x',
                        'gyro_y',
                        'gyro_z',
                        'hand',
                        'finger'
                    ];

                    const rows = jsonData.frames.map((frame: any) => [
                        frame.timestamp_ms || frame.timestamp || 0,
                        session.session_id,
                        frame.ax || frame.accel_x || 0,
                        frame.ay || frame.accel_y || 0,
                        frame.az || frame.accel_z || 0,
                        frame.gx || frame.gyro_x || 0,
                        frame.gy || frame.gyro_y || 0,
                        frame.gz || frame.gyro_z || 0,
                        session.hand,
                        session.finger
                    ]);

                    const csvLines = [headers.join(','), ...rows.map(row => row.join(','))];
                    return csvLines.join('\n');
                }
            } catch (parseError) {
                console.warn('⚠️ Could not parse file as JSON, returning as-is');
                // If it's already CSV or other format, return as-is
                return text;
            }
        }

        // Fallback: return basic session metadata if no IMU data available
        console.log('ℹ️ No IMU data found, returning session metadata');
        const headers = ['session_id', 'hand', 'finger', 'sampling_hz', 'duration_sec', 'created_at', 'hash', 'token_id'];
        const row = [
            session.session_id,
            session.hand,
            session.finger,
            session.sampling_hz,
            session.duration_sec,
            new Date(session.created_at).toISOString(),
            session.hash,
            session.token_id || 'N/A'
        ];

        return [headers.join(','), row.join(',')].join('\n');

    } catch (error: any) {
        console.error('Failed to generate CSV content:', error);

        // Fallback: return basic session info
        const headers = ['session_id', 'hand', 'finger', 'sampling_hz', 'duration_sec', 'created_at', 'note'];
        const row = [
            session.session_id,
            session.hand,
            session.finger,
            session.sampling_hz,
            session.duration_sec,
            new Date(session.created_at).toISOString(),
            'Full IMU data not available - contact support'
        ];

        return [headers.join(','), row.join(',')].join('\n');
    }
}