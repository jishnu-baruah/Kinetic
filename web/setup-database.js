#!/usr/bin/env node

// Database setup script
// Run with: node setup-database.js

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

async function setupDatabase() {
    console.log('🚀 Setting up Supabase Database...\n');

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
        console.log('❌ Missing environment variables');
        return;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    try {
        // Read the migration file
        console.log('📖 Reading migration file...');
        const migrationSQL = fs.readFileSync('./supabase/migrations/001_initial_schema.sql', 'utf8');

        console.log('⚠️  Note: This script can only run basic queries with the publishable key.');
        console.log('⚠️  For full database setup, you need to:');
        console.log('   1. Go to your Supabase dashboard');
        console.log('   2. Navigate to SQL Editor');
        console.log('   3. Copy and paste the migration SQL');
        console.log('   4. Run the migration\n');

        console.log('📋 Migration SQL location: ./supabase/migrations/001_initial_schema.sql');
        console.log('🌐 Supabase Dashboard: https://supabase.com/dashboard/project/bpoqzdlqtlakddwgolow');

        // Test what we can do with publishable key
        console.log('\n🔍 Testing current permissions...');

        // Try to check if we can see any system tables
        const { data, error } = await supabase.rpc('version');
        if (error) {
            console.log('❌ Cannot execute functions:', error.message);
        } else {
            console.log('✅ Basic RPC calls work');
        }

    } catch (error) {
        console.log('❌ Setup failed:', error.message);
    }
}

setupDatabase();