-- Simple Action Type Columns Migration
-- Add action type support to sessions table

-- Add the required columns
ALTER TABLE sessions 
ADD COLUMN action_type_id VARCHAR(50),
ADD COLUMN action_type_name VARCHAR(100),
ADD COLUMN action_type_description TEXT,
ADD COLUMN action_type_category VARCHAR(20),
ADD COLUMN custom_action_description TEXT;

-- Add basic indexes for performance
CREATE INDEX idx_sessions_action_type_id ON sessions(action_type_id);
CREATE INDEX idx_sessions_action_type_category ON sessions(action_type_category);