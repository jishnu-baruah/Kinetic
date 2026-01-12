-- 2. Add constraints and indexes (run after table is created)

-- Add unique constraint on transaction hash
ALTER TABLE purchases ADD CONSTRAINT purchases_transaction_hash_unique UNIQUE (transaction_hash);

-- Add unique constraint to prevent duplicate purchases
ALTER TABLE purchases ADD CONSTRAINT purchases_unique_buyer_session UNIQUE (buyer_wallet, session_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_purchases_buyer_wallet ON purchases(buyer_wallet);
CREATE INDEX IF NOT EXISTS idx_purchases_session_id ON purchases(session_id);
CREATE INDEX IF NOT EXISTS idx_purchases_token_id ON purchases(token_id);
CREATE INDEX IF NOT EXISTS idx_purchases_transaction_hash ON purchases(transaction_hash);
CREATE INDEX IF NOT EXISTS idx_purchases_purchase_date ON purchases(purchase_date DESC);