-- Create sessions table
CREATE TABLE sessions (
  session_id TEXT PRIMARY KEY,
  wallet TEXT NOT NULL,
  hand TEXT NOT NULL CHECK (hand IN ('left', 'right')),
  finger TEXT NOT NULL CHECK (finger IN ('thumb', 'index', 'middle', 'ring', 'pinky')),
  duration_sec FLOAT NOT NULL CHECK (duration_sec > 0),
  sampling_hz INTEGER NOT NULL CHECK (sampling_hz > 0),
  hash TEXT UNIQUE NOT NULL,
  uri TEXT NOT NULL,
  token_id TEXT,
  price_wei TEXT,
  max_supply INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create purchases table
CREATE TABLE purchases (
  id SERIAL PRIMARY KEY,
  buyer_wallet TEXT NOT NULL,
  token_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  price_wei TEXT NOT NULL,
  tx_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_sessions_wallet ON sessions(wallet);
CREATE INDEX idx_sessions_hash ON sessions(hash);
CREATE INDEX idx_sessions_token_id ON sessions(token_id);
CREATE INDEX idx_sessions_created_at ON sessions(created_at);
CREATE INDEX idx_sessions_hand_finger ON sessions(hand, finger);

CREATE INDEX idx_purchases_buyer_wallet ON purchases(buyer_wallet);
CREATE INDEX idx_purchases_token_id ON purchases(token_id);
CREATE INDEX idx_purchases_tx_hash ON purchases(tx_hash);

-- Enable Row Level Security (RLS)
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Create policies for sessions table
-- Allow public read access to sessions (for dataset browsing)
CREATE POLICY "Public read access for sessions" ON sessions
  FOR SELECT USING (true);

-- Allow authenticated users to insert their own sessions
CREATE POLICY "Users can insert their own sessions" ON sessions
  FOR INSERT WITH CHECK (auth.jwt() ->> 'wallet' = wallet);

-- Allow users to update their own sessions (for tokenization)
CREATE POLICY "Users can update their own sessions" ON sessions
  FOR UPDATE USING (auth.jwt() ->> 'wallet' = wallet);

-- Create policies for purchases table
-- Allow public read access to purchases (for verification)
CREATE POLICY "Public read access for purchases" ON purchases
  FOR SELECT USING (true);

-- Allow authenticated users to insert purchases
CREATE POLICY "Authenticated users can insert purchases" ON purchases
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create storage bucket for session files
INSERT INTO storage.buckets (id, name, public) VALUES ('sessions', 'sessions', false);

-- Create storage policy for sessions bucket
CREATE POLICY "Authenticated users can upload session files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'sessions' AND auth.role() = 'authenticated');

CREATE POLICY "Public read access for session files" ON storage.objects
  FOR SELECT USING (bucket_id = 'sessions');

-- Create function to validate session metadata
CREATE OR REPLACE FUNCTION validate_session_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Validate hand
  IF NEW.hand NOT IN ('left', 'right') THEN
    RAISE EXCEPTION 'Invalid hand value. Must be left or right.';
  END IF;
  
  -- Validate finger
  IF NEW.finger NOT IN ('thumb', 'index', 'middle', 'ring', 'pinky') THEN
    RAISE EXCEPTION 'Invalid finger value. Must be thumb, index, middle, ring, or pinky.';
  END IF;
  
  -- Validate duration
  IF NEW.duration_sec <= 0 THEN
    RAISE EXCEPTION 'Duration must be positive.';
  END IF;
  
  -- Validate sampling rate
  IF NEW.sampling_hz <= 0 THEN
    RAISE EXCEPTION 'Sampling rate must be positive.';
  END IF;
  
  -- Validate wallet format (basic check for Ethereum address)
  IF NEW.wallet !~ '^0x[a-fA-F0-9]{40}$' THEN
    RAISE EXCEPTION 'Invalid wallet address format.';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for session validation
CREATE TRIGGER validate_session_trigger
  BEFORE INSERT OR UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION validate_session_metadata();

-- Create function to generate session statistics
CREATE OR REPLACE FUNCTION get_session_stats()
RETURNS TABLE (
  total_sessions BIGINT,
  total_contributors BIGINT,
  avg_duration_sec FLOAT,
  total_duration_hours FLOAT,
  hand_distribution JSONB,
  finger_distribution JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_sessions,
    COUNT(DISTINCT wallet) as total_contributors,
    AVG(duration_sec) as avg_duration_sec,
    SUM(duration_sec) / 3600.0 as total_duration_hours,
    jsonb_object_agg(hand, hand_count) as hand_distribution,
    jsonb_object_agg(finger, finger_count) as finger_distribution
  FROM (
    SELECT 
      hand,
      finger,
      COUNT(*) OVER (PARTITION BY hand) as hand_count,
      COUNT(*) OVER (PARTITION BY finger) as finger_count
    FROM sessions
  ) stats;
END;
$$ LANGUAGE plpgsql;

-- Create view for public dataset information
CREATE VIEW public_dataset_info AS
SELECT 
  session_id,
  hand,
  finger,
  duration_sec,
  sampling_hz,
  hash,
  created_at,
  CASE 
    WHEN token_id IS NOT NULL THEN 'tokenized'
    ELSE 'public'
  END as availability_status
FROM sessions
ORDER BY created_at DESC;