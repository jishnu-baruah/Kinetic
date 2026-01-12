import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// GET /api/marketplace/categories - Get available action type categories and counts
export async function GET(request: NextRequest) {
    try {
        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' },
                { status: 500 }
            );
        }

        // Get action type statistics
        const { data: stats, error: statsError } = await supabase
            .rpc('get_action_type_stats');

        if (statsError) {
            console.error('Action type stats error:', statsError);
            return NextResponse.json(
                { error: 'Failed to fetch action type statistics' },
                { status: 500 }
            );
        }

        // Get distinct action types and categories from sessions
        const { data: actionTypes, error: actionTypesError } = await supabase
            .from('sessions')
            .select(`
                action_type_id,
                action_type_name,
                action_type_description,
                action_type_category,
                custom_action_description
            `)
            .not('token_id', 'is', null) // Only include tokenized sessions
            .not('price_wei', 'is', null); // Only include sessions with price set

        if (actionTypesError) {
            console.error('Action types query error:', actionTypesError);
            return NextResponse.json(
                { error: 'Failed to fetch action types' },
                { status: 500 }
            );
        }

        // Process action types to create categories
        const categories = new Map<string, { name: string; count: number; actions: string[] }>();
        const actionTypeMap = new Map<string, number>();

        // Initialize legacy category
        categories.set('legacy', {
            name: 'Legacy Data',
            count: 0,
            actions: ['Random Test Movement']
        });

        // Process each session
        (actionTypes || []).forEach((session: any) => {
            if (!session.action_type_id) {
                // Legacy dataset
                const legacyCategory = categories.get('legacy')!;
                legacyCategory.count++;
            } else {
                const category = session.action_type_category || 'unknown';
                const actionName = session.action_type_name || 'Unknown Action';

                // Update category
                if (!categories.has(category)) {
                    categories.set(category, {
                        name: category === 'common' ? 'Common Actions' :
                            category === 'custom' ? 'Custom Actions' :
                                'Other Actions',
                        count: 0,
                        actions: []
                    });
                }

                const categoryData = categories.get(category)!;
                categoryData.count++;

                // Add action to category if not already present
                if (!categoryData.actions.includes(actionName)) {
                    categoryData.actions.push(actionName);
                }

                // Count individual action types
                actionTypeMap.set(actionName, (actionTypeMap.get(actionName) || 0) + 1);
            }
        });

        // Convert to response format
        const categoriesArray = Array.from(categories.entries()).map(([key, value]) => ({
            id: key,
            name: value.name,
            count: value.count,
            actions: value.actions.sort()
        }));

        const actionTypesArray = Array.from(actionTypeMap.entries()).map(([name, count]) => ({
            name,
            count
        })).sort((a, b) => b.count - a.count);

        return NextResponse.json({
            categories: categoriesArray,
            actionTypes: actionTypesArray,
            statistics: stats?.[0] || {
                total_with_action_types: 0,
                total_legacy: 0,
                action_type_distribution: {},
                category_distribution: {}
            }
        });

    } catch (error) {
        console.error('Categories fetch error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}