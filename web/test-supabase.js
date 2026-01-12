#!/usr/bin/env node

// Simple Supabase connection test
// Run with: node test-supabase.js

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

async function testSupabase() {
    console.log('🧪 Testing Supabase Connection...\n');

    // Check environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    console.log('Environment Variables:');
    console.log('- SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
    console.log('- SUPABASE_KEY:', supabaseKey ? '✅ Set' : '❌ Missing');
    console.log();

    if (!supabaseUrl || !supabaseKey) {
        console.log('❌ Missing required environment variables');
        console.log('Please create frontend/.env.local with:');
        console.log('NEXT_PUBLIC_SUPABASE_URL=https://bpoqzdlqtlakddwgolow.supabase.co');
        console.log('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_nvXDe0dJrI_l7InC7t0k2Q_LQHVrV13');
        return;
    }

    // Create Supabase client
    const supabase = createClient(supabaseUrl, supabaseKey);

    try {
        // Test 1: Basic connection
        console.log('🔗 Testing basic connection...');
        const { data, error } = await supabase.from('sessions').select('count', { count: 'exact', head: true });

        if (error) {
            console.log('❌ Connection failed:', error.message);
            return;
        }

        console.log('✅ Connection successful!');
        console.log(`📊 Sessions table exists with ${data || 0} records\n`);

        // Test 2: Check if tables exist
        console.log('🗄️  Testing database schema...');

        const { data: sessions, error: sessionsError } = await supabase
            .from('sessions')
            .select('*')
            .limit(1);

        const { data: purchases, error: purchasesError } = await supabase
            .from('purchases')
            .select('*')
            .limit(1);

        console.log('- sessions table:', sessionsError ? '❌ Error: ' + sessionsError.message : '✅ Accessible');
        console.log('- purchases table:', purchasesError ? '❌ Error: ' + purchasesError.message : '✅ Accessible');

        // Test 3: Check storage
        console.log('\n📁 Testing storage...');
        const { data: buckets, error: storageError } = await supabase.storage.listBuckets();

        if (storageError) {
            console.log('❌ Storage error:', storageError.message);
        } else {
            const sessionsBucket = buckets.find(b => b.name === 'sessions');
            console.log('- sessions bucket:', sessionsBucket ? '✅ Exists' : '❌ Missing');
        }

        console.log('\n🎉 Supabase test completed successfully!');

    } catch (error) {
        console.log('❌ Test failed:', error.message);
    }
}

testSupabase();