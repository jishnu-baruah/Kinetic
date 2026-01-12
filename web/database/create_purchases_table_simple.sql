-- Simple version: Create purchases table step by step
-- Run each section separately if needed

-- 1. Create the basic table structure
CREATE TABLE IF NOT EXISTS purchases (
    purchase_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    token_id TEXT NOT NULL,
    buyer_wallet TEXT NOT NULL,
    transaction_hash TEXT NOT NULL,
    amount INTEGER NOT NULL DEFAULT 1,
    price_wei TEXT NOT NULL,
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);