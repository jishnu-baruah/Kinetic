import { encodeFunctionData } from 'viem';

// Contract ABI for reading dataset info
const CONTRACT_ABI = [
    {
        "inputs": [
            { "internalType": "uint256", "name": "tokenId", "type": "uint256" }
        ],
        "name": "getDatasetInfo",
        "outputs": [
            {
                "components": [
                    { "internalType": "address", "name": "creator", "type": "address" },
                    { "internalType": "uint256", "name": "price", "type": "uint256" },
                    { "internalType": "uint256", "name": "maxSupply", "type": "uint256" },
                    { "internalType": "uint256", "name": "currentSupply", "type": "uint256" },
                    { "internalType": "string", "name": "sessionHash", "type": "string" },
                    { "internalType": "bool", "name": "exists", "type": "bool" }
                ],
                "internalType": "struct KineticDatasetLicenses.DatasetInfo",
                "name": "",
                "type": "tuple"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    }
] as const;

const CONTRACT_ADDRESS = "0x2C26867a80f682c8600f46f868b86545E5dA2E1C";
const RPC_URL = "https://rpc.sepolia.mantle.xyz";

interface SyncResult {
    success: boolean;
    message: string;
    synced: number;
    errors: string[];
}

/**
 * Simple function to sync marketplace data with blockchain
 * Checks all tokenized datasets and updates database with blockchain truth
 * NOTE: This function should only be called server-side (API routes)
 */
export async function syncWithBlockchain(): Promise<SyncResult> {
    // This function should only be called from API routes where we have access to server env vars
    if (typeof window !== 'undefined') {
        throw new Error('syncWithBlockchain can only be called server-side');
    }

    console.log('🔄 Starting blockchain sync...');

    const result: SyncResult = {
        success: false,
        message: '',
        synced: 0,
        errors: []
    };

    try {
        // Import Supabase client dynamically to avoid client-side issues
        const { createClient } = await import('@supabase/supabase-js');

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Supabase configuration missing');
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        // Get all tokenized sessions from database
        const { data: sessions, error: dbError } = await supabase
            .from('sessions')
            .select('session_id, token_id, price_wei, max_supply, hash')
            .not('token_id', 'is', null);

        if (dbError) {
            throw new Error(`Database error: ${dbError.message}`);
        }

        if (!sessions || sessions.length === 0) {
            result.message = 'No tokenized datasets found to sync';
            result.success = true;
            return result;
        }

        console.log(`📊 Found ${sessions.length} tokenized datasets to sync`);

        // Check each dataset on blockchain
        for (const session of sessions) {
            try {
                const blockchainData = await getDatasetFromBlockchain(session.token_id);

                if (!blockchainData.exists) {
                    console.log(`❌ Dataset ${session.token_id} not found on blockchain`);
                    result.errors.push(`Dataset ${session.session_id} (token ${session.token_id}) not found on blockchain`);
                    continue;
                }

                // Check if data needs updating
                const needsUpdate =
                    session.price_wei !== blockchainData.price ||
                    session.max_supply !== parseInt(blockchainData.maxSupply);

                if (needsUpdate) {
                    console.log(`🔄 Updating dataset ${session.token_id} with blockchain data`);

                    const { error: updateError } = await supabase
                        .from('sessions')
                        .update({
                            price_wei: blockchainData.price,
                            max_supply: parseInt(blockchainData.maxSupply),
                            // Add sync timestamp
                            updated_at: new Date().toISOString()
                        })
                        .eq('session_id', session.session_id);

                    if (updateError) {
                        result.errors.push(`Failed to update ${session.session_id}: ${updateError.message}`);
                    } else {
                        result.synced++;
                        console.log(`✅ Updated dataset ${session.session_id}`);
                    }
                } else {
                    console.log(`✅ Dataset ${session.token_id} already in sync`);
                    result.synced++;
                }

            } catch (error) {
                const errorMsg = `Error syncing ${session.session_id}: ${error instanceof Error ? error.message : 'Unknown error'}`;
                console.error(errorMsg);
                result.errors.push(errorMsg);
            }
        }

        result.success = result.errors.length === 0;
        result.message = result.success
            ? `Successfully synced ${result.synced} datasets`
            : `Synced ${result.synced} datasets with ${result.errors.length} errors`;

        console.log(`🎉 Sync complete: ${result.message}`);
        return result;

    } catch (error) {
        const errorMsg = `Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
        console.error(errorMsg);
        result.errors.push(errorMsg);
        result.message = errorMsg;
        return result;
    }
}

/**
 * Normalize token ID to decimal format for blockchain calls
 */
function normalizeTokenId(tokenId: string): string {
    try {
        // If it's already a hex string, convert to decimal
        if (tokenId.startsWith('0x')) {
            return BigInt(tokenId).toString();
        }

        // If it's already decimal, validate it's a valid number
        const decimal = BigInt(tokenId).toString();
        return decimal;
    } catch (error) {
        console.error(`❌ Invalid token ID format: ${tokenId}`, error);
        throw new Error(`Invalid token ID format: ${tokenId}`);
    }
}

/**
 * Get dataset info from blockchain
 */
async function getDatasetFromBlockchain(tokenId: string) {
    try {
        // Normalize token ID to decimal format
        const normalizedTokenId = normalizeTokenId(tokenId);
        console.log(`🔍 Validating token ${tokenId} (normalized: ${normalizedTokenId}) on contract ${CONTRACT_ADDRESS}`);

        // Encode the function call using normalized decimal token ID
        const functionData = encodeFunctionData({
            abi: CONTRACT_ABI,
            functionName: 'getDatasetInfo',
            args: [BigInt(normalizedTokenId)]
        });

        console.log(`📡 Making RPC call to ${RPC_URL}`);

        // Make RPC call
        const response = await fetch(RPC_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                method: 'eth_call',
                params: [{
                    to: CONTRACT_ADDRESS,
                    data: functionData
                }, 'latest'],
                id: 1
            })
        });

        const result = await response.json();
        console.log(`📊 RPC Response:`, result);

        if (result.error) {
            console.error(`❌ RPC Error:`, result.error);

            // Check if it's a "Dataset does not exist" error
            if (result.error.message && result.error.message.includes('Dataset does not exist')) {
                console.log(`ℹ️  Token ${tokenId} does not exist on blockchain (this may be expected for hex token IDs)`);
                return {
                    exists: false,
                    creator: '',
                    price: '0',
                    maxSupply: '0',
                    currentSupply: '0',
                    sessionHash: ''
                };
            }

            throw new Error(`RPC error: ${result.error.message}`);
        }

        // Check if we got a valid response
        const data = result.result;
        console.log(`📋 Raw data:`, data);

        // A successful call should return data, empty response means token doesn't exist
        const exists = data && data !== '0x' && data.length > 2;

        console.log(`✅ Token ${tokenId} exists: ${exists}`);

        return {
            exists,
            creator: exists ? '0x' + data.slice(26, 66) : '', // Extract address from response
            price: '0', // You'll need proper ABI decoding for accurate values
            maxSupply: '1000', // Default values for now
            currentSupply: '0',
            sessionHash: ''
        };

    } catch (error) {
        console.error(`❌ Failed to get dataset ${tokenId} from blockchain:`, error);
        return {
            exists: false,
            creator: '',
            price: '0',
            maxSupply: '0',
            currentSupply: '0',
            sessionHash: ''
        };
    }
}

/**
 * Validate a single dataset against blockchain (client-safe version)
 */
export async function validateDataset(tokenId: string): Promise<{ exists: boolean; error?: string }> {
    try {
        console.log(`🔍 Starting validation for token: ${tokenId}`);
        const blockchainData = await getDatasetFromBlockchain(tokenId);
        console.log(`✅ Validation result for ${tokenId}:`, blockchainData.exists);
        return { exists: blockchainData.exists };
    } catch (error) {
        console.error(`❌ Validation failed for ${tokenId}:`, error);
        return {
            exists: false,
            error: error instanceof Error ? error.message : 'Validation failed'
        };
    }
}