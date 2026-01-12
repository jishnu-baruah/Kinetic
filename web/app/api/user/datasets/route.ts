import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ethers } from 'ethers';
import { MANTLE_SEPOLIA_CONFIG, CONTRACT_CONFIG } from '@/lib/blockchain-config';
import { DatasetListing, Dataset, ActionTypeUtils } from '@/types/dataset';

// Initialize Supabase client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Smart Contract ABI for license checking
const LICENSE_CONTRACT_ABI = [
    "function balanceOf(address account, uint256 id) external view returns (uint256)",
    "event LicensePurchased(uint256 indexed tokenId, address indexed buyer, uint256 amount, uint256 totalPrice)",
    "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)"
];

// GET /api/user/datasets - Get user's owned datasets (created + licensed)
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const userAddress = searchParams.get('address');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');

        if (!userAddress || !ethers.isAddress(userAddress)) {
            return NextResponse.json(
                { error: 'Valid user address is required' },
                { status: 400 }
            );
        }

        const offset = (page - 1) * limit;

        // 1. Get datasets created by the user
        const { data: createdDatasets, error: createdError } = await supabase
            .from('sessions')
            .select(`
                session_id,
                wallet,
                hand,
                finger,
                duration_sec,
                sampling_hz,
                hash,
                token_id,
                price_wei,
                max_supply,
                created_at,
                action_type_id,
                action_type_name,
                action_type_description,
                action_type_category,
                custom_action_description
            `)
            .eq('wallet', userAddress)
            .not('token_id', 'is', null)
            .order('created_at', { ascending: false });

        if (createdError) {
            console.error('Error fetching created datasets:', createdError);
            return NextResponse.json(
                { error: 'Failed to fetch created datasets' },
                { status: 500 }
            );
        }

        // 2. Get datasets with licenses purchased by the user
        const licensedDatasets: any[] = [];

        try {
            // Get all tokenized datasets to check license ownership
            const { data: allDatasets, error: allDatasetsError } = await supabase
                .from('sessions')
                .select(`
                    session_id,
                    wallet,
                    hand,
                    finger,
                    duration_sec,
                    sampling_hz,
                    hash,
                    token_id,
                    price_wei,
                    max_supply,
                    created_at,
                    action_type_id,
                    action_type_name,
                    action_type_description,
                    action_type_category,
                    custom_action_description
                `)
                .not('token_id', 'is', null)
                .neq('wallet', userAddress); // Exclude datasets created by user

            if (!allDatasetsError && allDatasets) {
                // Check blockchain for license ownership
                const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
                const contract = new ethers.Contract(CONTRACT_CONFIG.address, LICENSE_CONTRACT_ABI, provider);

                // Check licenses in batches to avoid rate limiting
                const batchSize = 10;
                for (let i = 0; i < allDatasets.length; i += batchSize) {
                    const batch = allDatasets.slice(i, i + batchSize);

                    const licenseChecks = await Promise.allSettled(
                        batch.map(async (dataset) => {
                            if (!dataset.token_id) return null;

                            try {
                                const balance = await contract.balanceOf(userAddress, dataset.token_id);
                                return balance > BigInt(0) ? dataset : null;
                            } catch (error) {
                                console.warn(`Failed to check license for token ${dataset.token_id}:`, error);
                                return null;
                            }
                        })
                    );

                    licenseChecks.forEach((result) => {
                        if (result.status === 'fulfilled' && result.value) {
                            licensedDatasets.push(result.value);
                        }
                    });
                }
            }
        } catch (error) {
            console.warn('Failed to check licensed datasets:', error);
            // Continue without licensed datasets if blockchain check fails
        }

        // 3. Combine and transform datasets
        const allUserDatasets = [
            ...createdDatasets.map(d => ({ ...d, ownership_type: 'created' })),
            ...licensedDatasets.map(d => ({ ...d, ownership_type: 'licensed' }))
        ];

        // Remove duplicates (in case user created and also bought license)
        const uniqueDatasets = allUserDatasets.filter((dataset, index, self) =>
            index === self.findIndex(d => d.session_id === dataset.session_id)
        );

        // Sort by creation date (newest first)
        uniqueDatasets.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        // Apply pagination
        const paginatedDatasets = uniqueDatasets.slice(offset, offset + limit);

        // Transform data for web dashboard
        const transformedDatasets = paginatedDatasets.map((session: any) => {
            const listing: DatasetListing = {
                session_id: session.session_id,
                wallet: session.wallet,
                hand: session.hand,
                finger: session.finger,
                duration_sec: session.duration_sec,
                sampling_hz: session.sampling_hz,
                hash: session.hash,
                token_id: session.token_id,
                price_wei: session.price_wei,
                max_supply: session.max_supply,
                created_at: session.created_at,
                action_type_id: session.action_type_id,
                action_type_name: session.action_type_name,
                action_type_description: session.action_type_description,
                action_type_category: session.action_type_category,
                custom_action_description: session.custom_action_description,
            };

            const actionType = ActionTypeUtils.getActionTypeForDataset(listing);
            const isLegacy = ActionTypeUtils.isLegacyDataset(listing);

            const dataset: Dataset & { ownership_type: string } = {
                ...listing,
                action_type: actionType,
                action_description: ActionTypeUtils.getFullDescription(actionType, listing.custom_action_description || undefined),
                is_legacy: isLegacy,
                price_eth: session.price_wei ? (Number(session.price_wei) / Math.pow(10, 18)).toString() : '0',
                description: `${actionType.name} - ${session.hand} ${session.finger} finger motion data (${session.duration_sec.toFixed(1)}s, ${session.sampling_hz}Hz)`,
                ownership_type: session.ownership_type
            };

            return dataset;
        });

        return NextResponse.json({
            datasets: transformedDatasets,
            pagination: {
                page,
                limit,
                total: uniqueDatasets.length,
                totalPages: Math.ceil(uniqueDatasets.length / limit)
            },
            summary: {
                total: uniqueDatasets.length,
                created: createdDatasets.length,
                licensed: licensedDatasets.length
            }
        });

    } catch (error) {
        console.error('User datasets fetch error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}