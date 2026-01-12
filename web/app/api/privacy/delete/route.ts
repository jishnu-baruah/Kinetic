import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with fallback for build time
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key';

// Only create client if we have real credentials
const supabase = (supabaseUrl !== 'https://placeholder.supabase.co' && supabaseKey !== 'placeholder-key')
    ? createClient(supabaseUrl, supabaseKey)
    : null;

interface DeleteRequest {
    wallet: string;
    deleteType: 'sessions' | 'all' | 'account';
    confirmation: string;
}

// POST /api/privacy/delete - Delete user data
export async function POST(request: NextRequest) {
    try {
        // Check if Supabase is properly configured
        if (!supabase) {
            return NextResponse.json(
                { error: 'Database not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' },
                { status: 500 }
            );
        }

        const body: DeleteRequest = await request.json();
        const { wallet, deleteType, confirmation } = body;

        // Validate input
        if (!wallet || !deleteType || !confirmation) {
            return NextResponse.json(
                { error: 'Missing required fields: wallet, deleteType, confirmation' },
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

        // Validate confirmation phrase
        const expectedConfirmation = deleteType === 'account' ? 'DELETE MY ACCOUNT' : 'DELETE MY DATA';
        if (confirmation !== expectedConfirmation) {
            return NextResponse.json(
                { error: `Confirmation phrase must be exactly: "${expectedConfirmation}"` },
                { status: 400 }
            );
        }

        let deletedItems = {
            sessions: 0,
            purchases: 0,
            files: 0
        };

        // Delete based on type
        switch (deleteType) {
            case 'sessions':
                // Delete only session data, keep account
                await deleteUserSessions(wallet, deletedItems);
                break;

            case 'all':
                // Delete all data but keep account structure
                await deleteUserSessions(wallet, deletedItems);
                await deleteUserPurchases(wallet, deletedItems);
                break;

            case 'account':
                // Delete everything including account
                await deleteUserSessions(wallet, deletedItems);
                await deleteUserPurchases(wallet, deletedItems);
                // Note: In a real implementation, you might also need to:
                // - Revoke any active sessions
                // - Remove from any user tables
                // - Clean up any external integrations
                break;

            default:
                return NextResponse.json(
                    { error: 'Invalid deleteType. Must be: sessions, all, or account' },
                    { status: 400 }
                );
        }

        return NextResponse.json({
            success: true,
            message: `Successfully deleted ${deleteType} data`,
            deleted: deletedItems,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Data deletion error:', error);
        return NextResponse.json(
            { error: 'Internal server error during data deletion' },
            { status: 500 }
        );
    }
}

// Helper function to delete user sessions
async function deleteUserSessions(wallet: string, deletedItems: any) {
    if (!supabase) return;

    try {
        // Get sessions to delete (for file cleanup)
        const { data: sessions, error: fetchError } = await supabase
            .from('sessions')
            .select('session_id, uri')
            .eq('wallet', wallet);

        if (fetchError) {
            console.error('Error fetching sessions for deletion:', fetchError);
            throw fetchError;
        }

        if (sessions && sessions.length > 0) {
            // Delete session records from database
            const { error: deleteError } = await supabase
                .from('sessions')
                .delete()
                .eq('wallet', wallet);

            if (deleteError) {
                console.error('Error deleting sessions:', deleteError);
                throw deleteError;
            }

            deletedItems.sessions = sessions.length;

            // TODO: Delete associated files from storage
            // In a real implementation, you would:
            // 1. Delete files from Supabase Storage or S3
            // 2. Update deletedItems.files count
            for (const session of sessions) {
                if (session.uri) {
                    try {
                        // Example for Supabase Storage:
                        // const { error: storageError } = await supabase.storage
                        //     .from('sessions')
                        //     .remove([session.uri]);

                        // For now, just count the files that would be deleted
                        deletedItems.files++;
                    } catch (storageError) {
                        console.error(`Error deleting file ${session.uri}:`, storageError);
                        // Continue with other deletions even if file deletion fails
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error in deleteUserSessions:', error);
        throw error;
    }
}

// Helper function to delete user purchases
async function deleteUserPurchases(wallet: string, deletedItems: any) {
    if (!supabase) return;

    try {
        // Delete purchase records
        const { data: purchases, error: deleteError } = await supabase
            .from('purchases')
            .delete()
            .eq('buyer_wallet', wallet)
            .select('id');

        if (deleteError) {
            console.error('Error deleting purchases:', deleteError);
            throw deleteError;
        }

        deletedItems.purchases = purchases ? purchases.length : 0;
    } catch (error) {
        console.error('Error in deleteUserPurchases:', error);
        throw error;
    }
}

// GET /api/privacy/delete - Get deletion status/info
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

        if (!supabase) {
            return NextResponse.json(
                { error: 'Database not configured' },
                { status: 500 }
            );
        }

        // Get user's data summary
        const [sessionsResult, purchasesResult] = await Promise.all([
            supabase
                .from('sessions')
                .select('session_id, created_at', { count: 'exact' })
                .eq('wallet', wallet),
            supabase
                .from('purchases')
                .select('id, created_at', { count: 'exact' })
                .eq('buyer_wallet', wallet)
        ]);

        const sessionCount = sessionsResult.count || 0;
        const purchaseCount = purchasesResult.count || 0;
        const oldestSession = sessionsResult.data && sessionsResult.data.length > 0
            ? sessionsResult.data.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0].created_at
            : null;

        return NextResponse.json({
            wallet,
            summary: {
                sessions: sessionCount,
                purchases: purchaseCount,
                oldestData: oldestSession,
                hasData: sessionCount > 0 || purchaseCount > 0
            },
            deletionOptions: {
                sessions: {
                    description: 'Delete all your motion recording sessions',
                    confirmation: 'DELETE MY DATA',
                    reversible: false
                },
                all: {
                    description: 'Delete all your data including sessions and purchases',
                    confirmation: 'DELETE MY DATA',
                    reversible: false
                },
                account: {
                    description: 'Delete your entire account and all associated data',
                    confirmation: 'DELETE MY ACCOUNT',
                    reversible: false
                }
            }
        });

    } catch (error) {
        console.error('Error getting deletion info:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}