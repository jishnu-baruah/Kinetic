import { NextRequest, NextResponse } from 'next/server'

// Simple test endpoint to verify mobile connectivity
export async function GET(request: NextRequest) {
    return NextResponse.json({
        message: 'Server is reachable!',
        timestamp: new Date().toISOString(),
        ip: request.ip || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown'
    })
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        return NextResponse.json({
            message: 'POST request successful!',
            receivedData: body,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        return NextResponse.json({
            message: 'POST request received but failed to parse JSON',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
        })
    }
}