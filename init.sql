-- Initial database setup for ElectroPlan
-- This file is automatically executed when PostgreSQL container starts

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- The actual schema will be created by Drizzle migrations
-- This file ensures the database is ready for the application

-- Set timezone
SET timezone = 'UTC';

-- Create basic indexes for performance
-- (These will be created by Drizzle, but listed here for reference)

-- Log the initialization
INSERT INTO pg_stat_statements_info (dealloc) VALUES (0) ON CONFLICT DO NOTHING;

-- Optional: Create additional database users
-- CREATE USER app_user WITH ENCRYPTED PASSWORD 'secure_password';
-- GRANT CONNECT ON DATABASE electricpro TO app_user;
-- GRANT USAGE ON SCHEMA public TO app_user;

COMMENT ON DATABASE electricpro IS 'ElectroPlan - Professional Electrical Project Management';