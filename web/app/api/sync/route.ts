import { NextRequest, NextResponse } from 'next/server'
import { syncWithBlockchain } from '@/lib/blockchain-sync'

// POST /api/sync - Trigger manual blockchain sync
export async function POST(request: NextRequest) {
    try {
        console.log('🔄 Manual blockchain sync triggered via API')

        const result = await syncWithBlockchain()

        return NextResponse.json({
            success: result.success,
            message: result.message,
            synced: result.synced,
            errors: result.errors,
            timestamp: new Date().toISOString()
        })

    } catch (error) {
        console.error('❌ Sync API error:', error)

        return NextResponse.json(
            {
                success: false,
                message: error instanceof Error ? error.message : 'Sync failed',
                synced: 0,
                errors: [error instanceof Error ? error.message : 'Unknown error'],
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        )
    }
}

// GET /api/sync - Get sync status (placeholder for future implementation)
export async function GET(request: NextRequest) {
    return NextResponse.json({
        message: 'Sync status endpoint - not implemented yet',
        timestamp: new Date().toISOString()
    })
}