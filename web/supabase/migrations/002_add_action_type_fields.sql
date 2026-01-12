-- Add action type fields to sessions table
ALTER TABLE sessions ADD COLUMN action_type_id TEXT;
ALTER TABLE sessions ADD COLUMN action_type_name TEXT;
ALTER TABLE sessions ADD COLUMN action_type_description TEXT;
ALTER TABLE sessions ADD COLUMN action_type_category TEXT CHECK (action_type_category IN ('common', 'custom', 'legacy'));
ALTER TABLE sessions ADD COLUMN custom_action_description TEXT;

-- Create indexes for action type fields for efficient querying
CREATE INDEX idx_sessions_action_type_id ON sessions(action_type_id);
CREATE INDEX idx_sessions_action_type_name ON sessions(action_type_name);
CREATE INDEX idx_sessions_action_type_category ON sessions(action_type_category);

-- Update the validation function to include action type validation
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
  
  -- Validate action type category if provided
  IF NEW.action_type_category IS NOT NULL AND NEW.action_type_category NOT IN ('common', 'custom', 'legacy') THEN
    RAISE EXCEPTION 'Invalid action type category. Must be common, custom, or legacy.';
  END IF;
  
  -- Validate custom action description for custom actions
  IF NEW.action_type_category = 'custom' AND (NEW.custom_action_description IS NULL OR LENGTH(TRIM(NEW.custom_action_description)) < 3) THEN
    RAISE EXCEPTION 'Custom action description is required and must be at least 3 characters for custom action types.';
  END IF;
  
  -- Validate custom action description length
  IF NEW.custom_action_description IS NOT NULL AND LENGTH(NEW.custom_action_description) > 200 THEN
    RAISE EXCEPTION 'Custom action description must be less than 200 characters.';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update the public dataset view to include action type information
DROP VIEW IF EXISTS public_dataset_info;
CREATE VIEW public_dataset_info AS
SELECT 
  session_id,
  hand,
  finger,
  duration_sec,
  sampling_hz,
  hash,
  created_at,
  action_type_id,
  action_type_name,
  action_type_description,
  action_type_category,
  custom_action_description,
  CASE 
    WHEN token_id IS NOT NULL THEN 'tokenized'
    ELSE 'public'
  END as availability_status,
  CASE 
    WHEN action_type_id IS NULL THEN true
    ELSE false
  END as is_legacy
FROM sessions
ORDER BY created_at DESC;

-- Create function to get action type statistics
CREATE OR REPLACE FUNCTION get_action_type_stats()
RETURNS TABLE (
  total_with_action_types BIGINT,
  total_legacy BIGINT,
  action_type_distribution JSONB,
  category_distribution JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) FILTER (WHERE action_type_id IS NOT NULL) as total_with_action_types,
    COUNT(*) FILTER (WHERE action_type_id IS NULL) as total_legacy,
    jsonb_object_agg(
      COALESCE(action_type_name, 'Legacy'), 
      action_count
    ) as action_type_distribution,
    jsonb_object_agg(
      COALESCE(action_type_category, 'legacy'), 
      category_count
    ) as category_distribution
  FROM (
    SELECT 
      COALESCE(action_type_name, 'Random Test Movement') as action_type_name,
      COALESCE(action_type_category, 'legacy') as action_type_category,
      COUNT(*) OVER (PARTITION BY COALESCE(action_type_name, 'Random Test Movement')) as action_count,
      COUNT(*) OVER (PARTITION BY COALESCE(action_type_category, 'legacy')) as category_count
    FROM sessions
  ) stats;
END;
$$ LANGUAGE plpgsql;