import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DatasetListing, Dataset, ActionTypeUtils } from '@/types/dataset';
import { ActionTypeValidator } from '@/lib/action-type-validation';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// GET /api/marketplace - Get marketplace listings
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
        const limit = parseInt(searchParams.get('limit') || '20');
        const hand = searchParams.get('hand');
        const finger = searchParams.get('finger');
        const minDuration = searchParams.get('minDuration');
        const maxPrice = searchParams.get('maxPrice');
        const actionType = searchParams.get('actionType');
        const actionCategory = searchParams.get('actionCategory');
        const excludeLegacy = searchParams.get('excludeLegacy') === 'true';
        const search = searchParams.get('search');

        // Validate query parameters
        const queryValidation = ActionTypeValidator.validateQueryParameters({
            actionType: actionType || undefined,
            actionCategory: actionCategory || undefined,
            excludeLegacy
        });

        if (!queryValidation.isValid) {
            return NextResponse.json(
                { error: 'Invalid query parameters', details: queryValidation.errors },
                { status: 400 }
            );
        }

        const offset = (page - 1) * limit;

        // Build query with filters - include action type fields
        let query = supabase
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
            `, { count: 'exact' })
            .not('token_id', 'is', null) // Only include tokenized sessions
            .not('price_wei', 'is', null) // Only include sessions with price set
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

        if (maxPrice) {
            const maxPriceWei = maxPrice;
            query = query.lte('price_wei', maxPriceWei);
        }

        // Filter by action type - now that columns exist, use proper filtering
        if (actionType && actionType !== 'all') {
            if (actionType === 'legacy') {
                // Filter for legacy datasets (no action type data)
                query = query.is('action_type_id', null);
            } else if (actionType === 'custom') {
                // Filter for custom action types
                query = query.eq('action_type_category', 'custom');
            } else {
                // Filter by specific action type name (for common actions)
                query = query.eq('action_type_name', actionType);
            }
        }

        // Filter by action type category
        if (actionCategory && actionCategory !== 'all') {
            if (actionCategory === 'legacy') {
                query = query.is('action_type_id', null);
            } else {
                query = query.eq('action_type_category', actionCategory);
            }
        }

        // Exclude legacy datasets if requested
        if (excludeLegacy) {
            query = query.not('action_type_id', 'is', null);
        }

        // Apply pagination
        query = query.range(offset, offset + limit - 1);

        const { data: listings, error, count } = await query;

        if (error) {
            console.error('Marketplace query error:', error);
            return NextResponse.json(
                { error: 'Failed to fetch marketplace listings' },
                { status: 500 }
            );
        }

        // Transform data for marketplace display - handle both legacy and new data
        const marketplaceListings = (listings || []).map((session: any) => {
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
                // Action type fields from database
                action_type_id: session.action_type_id,
                action_type_name: session.action_type_name,
                action_type_description: session.action_type_description,
                action_type_category: session.action_type_category,
                custom_action_description: session.custom_action_description,
            };

            // Get action type for this dataset - handle legacy datasets
            const actionType = ActionTypeUtils.getActionTypeForDataset(listing);
            const isLegacy = ActionTypeUtils.isLegacyDataset(listing);

            // Create enhanced dataset object
            const dataset: Dataset = {
                ...listing,
                action_type: actionType,
                action_description: ActionTypeUtils.getFullDescription(actionType, listing.custom_action_description || undefined),
                is_legacy: isLegacy,
                price_eth: session.price_wei ? (Number(session.price_wei) / Math.pow(10, 18)).toString() : '0',
                description: `${actionType.name} - ${session.hand} ${session.finger} finger motion data (${session.duration_sec.toFixed(1)}s, ${session.sampling_hz}Hz)`
            };

            return dataset;
        });

        // Apply client-side search filter if provided
        let filteredListings = marketplaceListings;
        if (search && search.trim()) {
            const searchLower = search.toLowerCase().trim();
            filteredListings = marketplaceListings.filter((dataset: Dataset) => {
                return (
                    dataset.action_type?.name.toLowerCase().includes(searchLower) ||
                    dataset.action_description.toLowerCase().includes(searchLower) ||
                    dataset.hand.toLowerCase().includes(searchLower) ||
                    dataset.finger.toLowerCase().includes(searchLower) ||
                    dataset.description.toLowerCase().includes(searchLower) ||
                    'random test movement'.includes(searchLower) ||
                    'legacy'.includes(searchLower)
                );
            });
        }

        return NextResponse.json({
            listings: filteredListings,
            assets: filteredListings, // Add this for backward compatibility
            pagination: {
                page,
                limit,
                total: count || filteredListings.length,
                totalPages: Math.ceil((count || filteredListings.length) / limit)
            },
            totalCount: count || filteredListings.length,
            hasNextPage: page < Math.ceil((count || filteredListings.length) / limit),
            filters: {
                hand,
                finger,
                minDuration,
                maxPrice,
                actionType,
                actionCategory,
                excludeLegacy,
                search
            }
        });

    } catch (error) {
        console.error('Marketplace fetch error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}