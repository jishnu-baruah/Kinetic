-- Drop the table if it exists (to start fresh)
DROP TABLE IF EXISTS purchases;

-- Create the most basic purchases table
CREATE TABLE purchases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id UUID NOT NULL,
    token_id TEXT NOT NULL,
    buyer_wallet TEXT NOT NULL,
    tx_hash TEXT NOT NULL,
    amount INTEGER DEFAULT 1,
    price_wei TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);