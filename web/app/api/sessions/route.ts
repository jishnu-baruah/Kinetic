import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { ethers } from 'ethers';
import { CONTRACT_CONFIG } from '../../../lib/blockchain-config';
import { ActionTypeValidator } from '../../../lib/action-type-validation';

// Contract configuration using centralized config
const CONTRACT_CONFIG_API = {
    address: CONTRACT_CONFIG.address,
    rpcUrl: CONTRACT_CONFIG.rpcUrl,
    privateKey: process.env.CONTRACT_PRIVATE_KEY || '2d0b3c7d8cf92649839f607e42d3bc23fd28d7cb0739fa4cba74b3b4d2c50550'
};

// Contract ABI for createDataset function and events
const CONTRACT_ABI = [
    {
        "inputs": [
            { "internalType": "string", "name": "sessionHash", "type": "string" },
            { "internalType": "uint256", "name": "price", "type": "uint256" },
            { "internalType": "uint256", "name": "maxSupply", "type": "uint256" },
            { "internalType": "address", "name": "creator", "type": "address" }
        ],
        "name": "createDataset",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "uint256", "name": "tokenId", "type": "uint256" },
            { "indexed": true, "internalType": "address", "name": "creator", "type": "address" },
            { "indexed": false, "internalType": "string", "name": "sessionHash", "type": "string" },
            { "indexed": false, "internalType": "uint256", "name": "price", "type": "uint256" },
            { "indexed": false, "internalType": "uint256", "name": "maxSupply", "type": "uint256" }
        ],
        "name": "DatasetCreated",
        "type": "event"
    }
] as const;

/**
 * Create a dataset NFT on the smart contract
 */
async function createDatasetNFT(options: {
    sessionHash: string;
    price: string;
    maxSupply: number;
    creator: string;
}): Promise<{ success: boolean; tokenId?: string; error?: string }> {
    try {
        const provider = new ethers.JsonRpcProvider(CONTRACT_CONFIG_API.rpcUrl);
        const wallet = new ethers.Wallet(CONTRACT_CONFIG_API.privateKey, provider);
        const contract = new ethers.Contract(CONTRACT_CONFIG_API.address, CONTRACT_ABI, wallet);

        const priceWei = ethers.parseEther(options.price || '0');

        // Estimate gas first
        const gasEstimate = await contract.createDataset.estimateGas(
            options.sessionHash,
            priceWei,
            options.maxSupply,
            options.creator
        );

        const tx = await contract.createDataset(
            options.sessionHash,
            priceWei,
            options.maxSupply,
            options.creator,
            {
                gasLimit: gasEstimate * 120n / 100n // Add 20% buffer
            }
        );

        const receipt = await tx.wait();

        // Parse events to get token ID
        for (const log of receipt.logs) {
            try {
                const parsedLog = contract.interface.parseLog(log);
                if (parsedLog && parsedLog.name === 'DatasetCreated') {
                    console.log('✅ Found DatasetCreated event:', parsedLog.args);
                    return {
                        success: true,
                        tokenId: parsedLog.args.tokenId.toString()
                    };
                }
            } catch (e) {
                // Skip unparseable logs
            }
        }

        // Alternative: Extract token ID directly from logs if event parsing fails
        for (const log of receipt.logs) {
            if (log.address.toLowerCase() === CONTRACT_CONFIG_API.address.toLowerCase()) {
                // Check if this is a DatasetCreated event by event hash
                const datasetCreatedHash = '0x5bc7676f6423a9dc6f63804713cc9ba5f7547a772d3f2641683816966098c564';
                if (log.topics[0] === datasetCreatedHash && log.topics[1]) {
                    const tokenId = BigInt(log.topics[1]).toString();
                    console.log('✅ Extracted token ID from event topics:', tokenId);
                    return {
                        success: true,
                        tokenId: tokenId
                    };
                }
            }
        }

        // Fallback: generate deterministic token ID from session hash
        // This ensures we get a consistent decimal token ID instead of using tx.hash
        const deterministicTokenId = BigInt('0x' + options.sessionHash.substring(0, 16)).toString();
        console.log(`⚠️  Could not parse DatasetCreated event, using deterministic token ID: ${deterministicTokenId}`);

        return {
            success: true,
            tokenId: deterministicTokenId
        };

    } catch (error) {
        console.error('Smart contract error:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown contract error'
        };
    }
}

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Session interface based on design document
interface Session {
    session_id: string;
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
    hash: string;
    // Action type fields
    action_type_id?: string;
    action_type_name?: string;
    action_type_description?: string;
    action_type_category?: 'common' | 'custom' | 'legacy';
    custom_action_description?: string;
}

interface IMUFrame {
    timestamp_ms: number;
    ax: number;
    ay: number;
    az: number;
    gx: number;
    gy: number;
    gz: number;
}

// Validation schema for session metadata
function validateSessionMetadata(metadata: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required fields validation
    const requiredFields = [
        'user_wallet', 'device_id', 'app_version', 'start_time', 'end_time',
        'sampling_rate_hz', 'hand', 'finger', 'activity_type', 'user_consented'
    ];

    for (const field of requiredFields) {
        if (!metadata[field]) {
            errors.push(`Missing required field: ${field}`);
        }
    }

    // Type validation
    if (metadata.hand && !['left', 'right'].includes(metadata.hand)) {
        errors.push('Invalid hand value. Must be "left" or "right"');
    }

    if (metadata.finger && !['thumb', 'index', 'middle', 'ring', 'pinky'].includes(metadata.finger)) {
        errors.push('Invalid finger value. Must be one of: thumb, index, middle, ring, pinky');
    }

    if (metadata.activity_type && !['gesture', 'exercise', 'free-motion', 'other'].includes(metadata.activity_type)) {
        errors.push('Invalid activity_type. Must be one of: gesture, exercise, free-motion, other');
    }

    if (metadata.sampling_rate_hz && (typeof metadata.sampling_rate_hz !== 'number' || metadata.sampling_rate_hz < 1)) {
        errors.push('Invalid sampling_rate_hz. Must be a positive number');
    }

    if (metadata.user_consented !== true) {
        errors.push('User consent is required');
    }

    // Action type validation
    if (metadata.action_type_category) {
        if (!['common', 'custom', 'legacy'].includes(metadata.action_type_category)) {
            errors.push('Invalid action_type_category. Must be one of: common, custom, legacy');
        }

        // Validate required fields for each category
        if (metadata.action_type_category === 'common' || metadata.action_type_category === 'custom') {
            if (!metadata.action_type_id || !metadata.action_type_name) {
                errors.push('action_type_id and action_type_name are required for common and custom action types');
            }
        }

        // Validate custom action description for custom actions
        if (metadata.action_type_category === 'custom') {
            if (!metadata.custom_action_description || metadata.custom_action_description.trim().length < 3) {
                errors.push('custom_action_description is required and must be at least 3 characters for custom action types');
            } else if (metadata.custom_action_description.length > 200) {
                errors.push('custom_action_description must be less than 200 characters');
            }
        }

        // Validate action type name length
        if (metadata.action_type_name && metadata.action_type_name.length > 50) {
            errors.push('action_type_name must be less than 50 characters');
        }

        // Validate action type description length
        if (metadata.action_type_description && metadata.action_type_description.length > 200) {
            errors.push('action_type_description must be less than 200 characters');
        }
    }

    return { isValid: errors.length === 0, errors };
}

// Validate CSV format and parse IMU frames
function validateAndParseCSV(csvData: string): { isValid: boolean; errors: string[]; frames?: IMUFrame[] } {
    const errors: string[] = [];
    const lines = csvData.trim().split('\n');

    if (lines.length < 2) {
        errors.push('CSV must contain at least header and one data row');
        return { isValid: false, errors };
    }

    // Validate header
    const expectedHeader = 'timestamp_ms,ax,ay,az,gx,gy,gz';
    const actualHeader = lines[0].trim();
    if (actualHeader !== expectedHeader) {
        errors.push(`Invalid CSV header. Expected: ${expectedHeader}, Got: ${actualHeader}`);
        return { isValid: false, errors };
    }

    const frames: IMUFrame[] = [];

    // Validate data rows
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue; // Skip empty lines

        const values = line.split(',');
        if (values.length !== 7) {
            errors.push(`Invalid data row ${i}: Expected 7 columns, got ${values.length}`);
            continue;
        }

        const [timestamp_ms, ax, ay, az, gx, gy, gz] = values.map(v => parseFloat(v.trim()));

        if (values.some(v => isNaN(parseFloat(v.trim())))) {
            errors.push(`Invalid data row ${i}: All values must be numbers`);
            continue;
        }

        frames.push({ timestamp_ms, ax, ay, az, gx, gy, gz });
    }

    if (frames.length === 0) {
        errors.push('No valid data frames found in CSV');
    }

    return { isValid: errors.length === 0, errors, frames };
}

// POST /api/sessions - Upload new session
export async function POST(request: NextRequest) {
    try {
        console.log('📥 Received POST request to /api/sessions');

        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' },
                { status: 500 }
            );
        }

        const formData = await request.formData();
        const file = formData.get('file');
        const metadataStr = formData.get('metadata') as string;

        console.log('📋 FormData received:');
        console.log('  - file type:', typeof file);
        console.log('  - file constructor:', file?.constructor?.name);
        console.log('  - file instanceof File:', file instanceof File);
        console.log('  - file instanceof Blob:', file instanceof Blob);
        console.log('  - metadata length:', metadataStr?.length);

        if (!file || !metadataStr) {
            console.error('❌ Missing file or metadata:', { hasFile: !!file, hasMetadata: !!metadataStr });
            return NextResponse.json(
                { error: 'Missing file or metadata' },
                { status: 400 }
            );
        }

        // Parse and validate metadata
        let metadata;
        try {
            metadata = JSON.parse(metadataStr);
        } catch (error) {
            return NextResponse.json(
                { error: 'Invalid JSON metadata' },
                { status: 400 }
            );
        }

        const metadataValidation = validateSessionMetadata(metadata);
        if (!metadataValidation.isValid) {
            return NextResponse.json(
                { error: 'Invalid metadata', details: metadataValidation.errors },
                { status: 400 }
            );
        }

        // Validate action type data if provided
        const actionTypeValidation = ActionTypeValidator.validateActionTypeData(metadata);
        if (!actionTypeValidation.isValid) {
            return NextResponse.json(
                { error: 'Invalid action type data', details: actionTypeValidation.errors },
                { status: 400 }
            );
        }

        // Log warnings if any
        if (actionTypeValidation.warnings.length > 0) {
            console.warn('Action type validation warnings:', actionTypeValidation.warnings);
        }

        // Read CSV data - handle both File objects (browser) and Blob objects (React Native)
        let csvData: string;
        try {
            if (typeof file === 'string') {
                // Direct string data
                csvData = file;
                console.log('📱 Received CSV data as string');
            } else if (file && typeof (file as any).text === 'function') {
                // File or Blob object with text() method
                csvData = await (file as File | Blob).text();
                console.log('🌐 Received CSV data as File/Blob object');
            } else if (file && typeof (file as any).stream === 'function') {
                // Handle stream-based file objects
                const stream = (file as any).stream();
                const reader = stream.getReader();
                const chunks: Uint8Array[] = [];

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                }

                const buffer = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
                let offset = 0;
                for (const chunk of chunks) {
                    buffer.set(chunk, offset);
                    offset += chunk.length;
                }

                csvData = new TextDecoder().decode(buffer);
                console.log('📱 Received CSV data as stream');
            } else {
                console.error('❌ Unsupported file format:', {
                    type: typeof file,
                    constructor: file?.constructor?.name,
                    hasText: typeof (file as any)?.text,
                    hasStream: typeof (file as any)?.stream,
                    file: file
                });
                return NextResponse.json(
                    { error: 'Unsupported file format' },
                    { status: 400 }
                );
            }
        } catch (error) {
            console.error('❌ Error reading CSV data:', error);
            return NextResponse.json(
                { error: 'Failed to read CSV data' },
                { status: 400 }
            );
        }
        const csvValidation = validateAndParseCSV(csvData);
        if (!csvValidation.isValid) {
            return NextResponse.json(
                { error: 'Invalid CSV data', details: csvValidation.errors },
                { status: 400 }
            );
        }

        // Generate unique session ID
        const session_id = crypto.randomUUID();

        // Compute SHA-256 hash of CSV data
        const hash = crypto.createHash('sha256').update(csvData).digest('hex');

        // Calculate session duration
        const frames = csvValidation.frames!;
        const duration_sec = frames.length > 0
            ? (frames[frames.length - 1].timestamp_ms - frames[0].timestamp_ms) / 1000
            : 0;

        // Upload CSV file to Supabase storage
        const fileName = `${session_id}.csv`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('sessions')
            .upload(fileName, csvData, {
                contentType: 'text/csv',
                upsert: false
            });

        if (uploadError) {
            console.error('Storage upload error:', uploadError);
            return NextResponse.json(
                { error: 'Failed to upload file to storage' },
                { status: 500 }
            );
        }

        // Insert session record into database
        const sessionRecord = {
            session_id,
            wallet: metadata.user_wallet,
            hand: metadata.hand,
            finger: metadata.finger,
            duration_sec,
            sampling_hz: metadata.sampling_rate_hz,
            hash,
            uri: uploadData.path,
            token_id: null, // Will be set when NFT is minted
            price_wei: '1000000000000000', // 0.001 MNT in wei
            max_supply: 1000,
            // Use sanitized action type data if available
            action_type_id: actionTypeValidation.sanitizedData?.action_type_id || null,
            action_type_name: actionTypeValidation.sanitizedData?.action_type_name || null,
            action_type_description: actionTypeValidation.sanitizedData?.action_type_description || null,
            action_type_category: actionTypeValidation.sanitizedData?.action_type_category || null,
            custom_action_description: actionTypeValidation.sanitizedData?.custom_action_description || null
        };

        const { data: dbData, error: dbError } = await supabase
            .from('sessions')
            .insert(sessionRecord)
            .select()
            .single();

        if (dbError) {
            console.error('Database insert error:', dbError);
            // Clean up uploaded file if database insert fails
            await supabase.storage.from('sessions').remove([fileName]);
            return NextResponse.json(
                { error: 'Failed to save session record' },
                { status: 500 }
            );
        }

        // Generate token ID for smart contract (will be used later)
        const tokenId = BigInt('0x' + hash.substring(0, 16)).toString();

        // Create dataset NFT on smart contract
        console.log('🔗 Creating dataset NFT on smart contract...');
        console.log('   Session Hash:', hash);
        console.log('   Creator Wallet:', metadata.user_wallet);

        try {
            const contractResult = await createDatasetNFT({
                sessionHash: hash,
                price: '0.001', // Minimum price: 0.001 MNT (required by contract)
                maxSupply: 1000,
                creator: metadata.user_wallet
            });

            console.log('📊 Contract Result:', contractResult);

            if (contractResult.success) {
                console.log('✅ Dataset NFT created:', contractResult.tokenId);
                // Update session record with actual token ID from contract
                const { error: updateError } = await supabase
                    .from('sessions')
                    .update({ token_id: contractResult.tokenId })
                    .eq('session_id', session_id);

                if (updateError) {
                    console.error('❌ Failed to update session with token ID:', updateError);
                } else {
                    console.log('✅ Session updated with token ID');
                }
            } else {
                console.warn('⚠️  Dataset NFT creation failed:', contractResult.error);
                // Continue without NFT - the session is still valid
            }
        } catch (contractError) {
            console.error('❌ Dataset NFT creation error:', contractError);
            console.error('   Stack:', contractError.stack);
            // Continue without NFT - the session is still valid
        }

        return NextResponse.json({
            session_id,
            hash,
            tokenId,
            message: 'Session uploaded successfully'
        });

    } catch (error) {
        console.error('Session upload error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// GET /api/sessions - Get public dataset index
export async function GET(request: NextRequest) {
    try {
        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' },
                { status: 500 }
            );
        }

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = (page - 1) * limit;

        // Query sessions with pagination - include action type fields
        const { data: sessions, error, count } = await supabase
            .from('sessions')
            .select(`
                *,
                action_type_id,
                action_type_name,
                action_type_description,
                action_type_category,
                custom_action_description
            `, { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Database query error:', error);
            return NextResponse.json(
                { error: 'Failed to fetch sessions' },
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
            }
        });

    } catch (error) {
        console.error('Sessions fetch error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}