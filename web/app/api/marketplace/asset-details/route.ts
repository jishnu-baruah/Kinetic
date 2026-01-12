import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
    try {
        const { sessionId, tokenId } = await request.json()

        if (!sessionId) {
            return NextResponse.json(
                { error: 'Missing sessionId parameter' },
                { status: 400 }
            )
        }

        // Fetch session metadata
        let session = await supabase
            .from('sessions')
            .select('*')
            .eq('session_id', sessionId)
            .single()

        // If not found by session_id, try by token_id
        if (session.error && tokenId) {
            session = await supabase
                .from('sessions')
                .select('*')
                .eq('token_id', tokenId)
                .single()
        }

        if (session.error || !session.data) {
            return NextResponse.json(
                { error: 'Session not found' },
                { status: 404 }
            )
        }

        const sessionData = session.data

        // Fetch purchase activity for this token_id
        const activity: any[] = []

        // Add mint event (session creation)
        activity.push({
            type: 'mint',
            user: sessionData.wallet,
            date: sessionData.created_at,
            tx_hash: null
        })

        // Fetch purchase events if token_id exists
        if (sessionData.token_id) {
            const { data: purchases, error: purchasesError } = await supabase
                .from('purchases')
                .select('*')
                .eq('token_id', sessionData.token_id)
                .order('created_at', { ascending: false })
                .limit(10)

            if (!purchasesError && purchases && purchases.length > 0) {
                purchases.forEach(purchase => {
                    activity.push({
                        type: 'purchase',
                        user: purchase.buyer_wallet,
                        date: purchase.created_at,
                        tx_hash: purchase.tx_hash
                    })
                })
            }
        }

        // Sort activity by date (most recent first)
        activity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

        // Return metadata and activity
        return NextResponse.json({
            metadata: {
                hash: sessionData.hash,
                session_id: sessionData.session_id,
                token_id: sessionData.token_id,
                created_at: sessionData.created_at,
                wallet: sessionData.wallet,
                uri: sessionData.uri
            },
            activity: activity.slice(0, 10) // Return max 10 recent activities
        })

    } catch (error: any) {
        console.error('Failed to fetch asset details:', error)
        return NextResponse.json(
            { error: 'Failed to fetch asset details' },
            { status: 500 }
        )
    }
}
