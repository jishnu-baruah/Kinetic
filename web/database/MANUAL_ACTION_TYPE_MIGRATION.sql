-- =====================================================
-- MANUAL ACTION TYPE MIGRATION FOR SUPABASE
-- =====================================================
-- Run this SQL directly in your Supabase SQL Editor
-- Dashboard > SQL Editor > New Query > Paste and Run

-- Step 1: Add action type columns to sessions table
ALTER TABLE sessions 
ADD COLUMN IF NOT EXISTS action_type_id VARCHAR(50),
ADD COLUMN IF NOT EXISTS action_type_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS action_type_description TEXT,
ADD COLUMN IF NOT EXISTS action_type_category VARCHAR(20),
ADD COLUMN IF NOT EXISTS custom_action_description TEXT;

-- Step 2: Add performance indexes
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_id ON sessions(action_type_id);
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_category ON sessions(action_type_category);
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_name ON sessions(action_type_name);

-- Step 3: Add column comments for documentation
COMMENT ON COLUMN sessions.action_type_id IS 'Unique identifier for the action type (e.g., tap, swipe, pinch)';
COMMENT ON COLUMN sessions.action_type_name IS 'Display name for the action type';
COMMENT ON COLUMN sessions.action_type_description IS 'Description of the action type';
COMMENT ON COLUMN sessions.action_type_category IS 'Category: common, custom, or legacy';
COMMENT ON COLUMN sessions.custom_action_description IS 'Custom description for user-defined actions';

-- Step 4: Verify the migration worked
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'sessions' 
  AND column_name LIKE '%action%'
ORDER BY column_name;

-- Step 5: Check existing data (should show all NULL values for new columns)
SELECT 
    session_id,
    action_type_id,
    action_type_name,
    action_type_category,
    CASE 
        WHEN action_type_id IS NULL THEN 'LEGACY'
        ELSE 'HAS_ACTION_TYPE'
    END as status
FROM sessions 
LIMIT 5;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
-- After running this migration:
-- 1. All existing sessions will have NULL action type fields (legacy data)
-- 2. New sessions can have action type information populated
-- 3. The API will handle NULL values as legacy "Random Test Movement"
-- =====================================================