-- Create purchases table to track user license purchases
CREATE TABLE IF NOT EXISTS purchases (
    purchase_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL,
    token_id TEXT NOT NULL,
    buyer_wallet TEXT NOT NULL,
    transaction_hash TEXT NOT NULL UNIQUE,
    amount INTEGER NOT NULL DEFAULT 1,
    price_wei TEXT NOT NULL,
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_purchases_buyer_wallet ON purchases(buyer_wallet);
CREATE INDEX IF NOT EXISTS idx_purchases_session_id ON purchases(session_id);
CREATE INDEX IF NOT EXISTS idx_purchases_token_id ON purchases(token_id);
CREATE INDEX IF NOT EXISTS idx_purchases_transaction_hash ON purchases(transaction_hash);
CREATE INDEX IF NOT EXISTS idx_purchases_purchase_date ON purchases(purchase_date DESC);

-- Create a composite index for checking if user already owns a dataset
CREATE UNIQUE INDEX IF NOT EXISTS idx_purchases_unique_buyer_session 
ON purchases(buyer_wallet, session_id);

-- Add the foreign key constraint after the table is created
-- This is done separately to avoid issues with table creation
DO $$ 
BEGIN
    -- Check if the foreign key constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'purchases_session_id_fkey'
    ) THEN
        -- Add foreign key constraint
        ALTER TABLE purchases 
        ADD CONSTRAINT purchases_session_id_fkey 
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add RLS (Row Level Security) policies
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view own purchases" ON purchases;
DROP POLICY IF EXISTS "Anyone can insert purchases" ON purchases;
DROP POLICY IF EXISTS "Service role full access" ON purchases;

-- Policy: Users can view their own purchases
CREATE POLICY "Users can view own purchases" ON purchases
    FOR SELECT USING (buyer_wallet = current_setting('request.jwt.claims', true)::json->>'wallet');

-- Policy: Anyone can insert purchases (for API endpoint)
CREATE POLICY "Anyone can insert purchases" ON purchases
    FOR INSERT WITH CHECK (true);

-- Policy: Service role can do everything
CREATE POLICY "Service role full access" ON purchases
    FOR ALL USING (current_setting('role') = 'service_role');

-- Add comments for documentation
COMMENT ON TABLE purchases IS 'Records of user purchases of dataset licenses';
COMMENT ON COLUMN purchases.purchase_id IS 'Unique identifier for the purchase';
COMMENT ON COLUMN purchases.session_id IS 'Reference to the purchased dataset session';
COMMENT ON COLUMN purchases.token_id IS 'Token ID of the purchased NFT license';
COMMENT ON COLUMN purchases.buyer_wallet IS 'Wallet address of the buyer';
COMMENT ON COLUMN purchases.transaction_hash IS 'Blockchain transaction hash of the purchase';
COMMENT ON COLUMN purchases.amount IS 'Number of licenses purchased';
COMMENT ON COLUMN purchases.price_wei IS 'Price paid in wei';
COMMENT ON COLUMN purchases.purchase_date IS 'When the purchase was made';