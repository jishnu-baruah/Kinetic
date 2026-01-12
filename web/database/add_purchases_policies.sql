-- 3. Add RLS policies (run after constraints)

-- Enable Row Level Security
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert purchases (for API endpoint)
CREATE POLICY "purchases_insert_policy" ON purchases
    FOR INSERT WITH CHECK (true);

-- Policy: Service role can do everything
CREATE POLICY "purchases_service_role_policy" ON purchases
    FOR ALL USING (
        current_setting('role') = 'service_role' OR
        current_user = 'service_role'
    );