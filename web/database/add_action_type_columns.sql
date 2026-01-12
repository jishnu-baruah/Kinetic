-- Add Action Type Support to Sessions Table
-- This migration adds columns to support action type tracking for motion datasets

-- Add action type columns to sessions table
ALTER TABLE sessions 
ADD COLUMN IF NOT EXISTS action_type_id VARCHAR(50),
ADD COLUMN IF NOT EXISTS action_type_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS action_type_description TEXT,
ADD COLUMN IF NOT EXISTS action_type_category VARCHAR(20) CHECK (action_type_category IN ('common', 'custom', 'legacy')),
ADD COLUMN IF NOT EXISTS custom_action_description TEXT;

-- Add comments for documentation
COMMENT ON COLUMN sessions.action_type_id IS 'Unique identifier for the action type (e.g., tap, swipe, pinch, etc.)';
COMMENT ON COLUMN sessions.action_type_name IS 'Display name for the action type';
COMMENT ON COLUMN sessions.action_type_description IS 'Description of the action type';
COMMENT ON COLUMN sessions.action_type_category IS 'Category of action: common (predefined), custom (user-defined), or legacy (no action type)';
COMMENT ON COLUMN sessions.custom_action_description IS 'Custom description when action_type_category is custom';

-- Create index for better query performance on action type filtering
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_id ON sessions(action_type_id);
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_category ON sessions(action_type_category);

-- Create a function to validate action type data
CREATE OR REPLACE FUNCTION validate_action_type_data()
RETURNS TRIGGER AS $$
BEGIN
    -- If action_type_category is 'custom', custom_action_description must be provided
    IF NEW.action_type_category = 'custom' AND (NEW.custom_action_description IS NULL OR trim(NEW.custom_action_description) = '') THEN
        RAISE EXCEPTION 'custom_action_description is required when action_type_category is custom';
    END IF;
    
    -- If action_type_category is 'common', action_type_id and action_type_name must be provided
    IF NEW.action_type_category = 'common' AND (NEW.action_type_id IS NULL OR NEW.action_type_name IS NULL) THEN
        RAISE EXCEPTION 'action_type_id and action_type_name are required when action_type_category is common';
    END IF;
    
    -- Validate custom_action_description length
    IF NEW.custom_action_description IS NOT NULL AND length(trim(NEW.custom_action_description)) > 200 THEN
        RAISE EXCEPTION 'custom_action_description must be 200 characters or less';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to validate action type data on insert/update
DROP TRIGGER IF EXISTS trigger_validate_action_type ON sessions;
CREATE TRIGGER trigger_validate_action_type
    BEFORE INSERT OR UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION validate_action_type_data();

-- Insert common action types as reference data (optional - for documentation)
-- Note: These are not stored in the sessions table but can be used by the application
-- The actual action type data will be stored per session

-- Create a view for marketplace queries that includes computed action type information
CREATE OR REPLACE VIEW marketplace_sessions AS
SELECT 
    s.*,
    CASE 
        WHEN s.action_type_id IS NULL THEN 'legacy'
        ELSE s.action_type_id
    END as computed_action_type_id,
    CASE 
        WHEN s.action_type_name IS NULL THEN 'Random Test Movement'
        ELSE s.action_type_name
    END as computed_action_type_name,
    CASE 
        WHEN s.action_type_description IS NULL THEN 'Legacy dataset from before action type tracking was implemented'
        WHEN s.action_type_category = 'custom' AND s.custom_action_description IS NOT NULL THEN s.custom_action_description
        ELSE s.action_type_description
    END as computed_action_description,
    CASE 
        WHEN s.action_type_category IS NULL THEN 'legacy'
        ELSE s.action_type_category
    END as computed_action_category,
    CASE 
        WHEN s.action_type_id IS NULL THEN true
        ELSE false
    END as is_legacy_dataset
FROM sessions s
WHERE s.token_id IS NOT NULL 
  AND s.price_wei IS NOT NULL;

-- Add RLS (Row Level Security) policies if needed
-- Note: Adjust these based on your existing RLS setup

-- Grant necessary permissions
-- GRANT SELECT ON marketplace_sessions TO authenticated;
-- GRANT SELECT ON marketplace_sessions TO anon;

-- Create indexes on the new columns for better performance
CREATE INDEX IF NOT EXISTS idx_sessions_action_type_name ON sessions(action_type_name);
CREATE INDEX IF NOT EXISTS idx_sessions_is_legacy ON sessions((action_type_id IS NULL));

-- Add a computed column for easier legacy detection (PostgreSQL 12+)
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS is_legacy BOOLEAN GENERATED ALWAYS AS (action_type_id IS NULL) STORED;
-- CREATE INDEX IF NOT EXISTS idx_sessions_is_legacy_computed ON sessions(is_legacy);

COMMENT ON VIEW marketplace_sessions IS 'View for marketplace queries with computed action type fields for legacy compatibility';