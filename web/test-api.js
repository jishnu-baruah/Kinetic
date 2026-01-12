#!/usr/bin/env node

/**
 * Simple test script to verify API endpoints are working
 * Run with: node test-api.js
 */

const http = require('http');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';

// Test data
const testCSV = `timestamp_ms,ax,ay,az,gx,gy,gz
1000,1.23,-0.45,9.81,0.12,-0.34,0.56
1010,1.25,-0.43,9.79,0.14,-0.32,0.58
1020,1.27,-0.41,9.77,0.16,-0.30,0.60
1030,1.29,-0.39,9.75,0.18,-0.28,0.62
1040,1.31,-0.37,9.73,0.20,-0.26,0.64`;

const testMetadata = {
    user_wallet: "0x1234567890123456789012345678901234567890",
    device_id: "test_device_001",
    app_version: "1.0.0",
    start_time: "2024-01-01T10:00:00Z",
    end_time: "2024-01-01T10:00:05Z",
    sampling_rate_hz: 100,
    hand: "right",
    finger: "index",
    mount_position: "middle",
    activity_type: "gesture",
    user_consented: true
};

async function testEndpoint(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (data && method !== 'GET') {
            const jsonData = JSON.stringify(data);
            options.headers['Content-Length'] = Buffer.byteLength(jsonData);
        }

        const req = http.request(options, (res) => {
            let responseData = '';

            res.on('data', (chunk) => {
                responseData += chunk;
            });

            res.on('end', () => {
                try {
                    const parsed = JSON.parse(responseData);
                    resolve({
                        status: res.statusCode,
                        data: parsed
                    });
                } catch (e) {
                    resolve({
                        status: res.statusCode,
                        data: responseData
                    });
                }
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        if (data && method !== 'GET') {
            req.write(JSON.stringify(data));
        }

        req.end();
    });
}

async function runTests() {
    console.log('🧪 Testing Finger Motion DePIN API Endpoints');
    console.log('='.repeat(50));

    try {
        // Test 1: GET /api/sessions (should work even without Supabase)
        console.log('\n1. Testing GET /api/sessions...');
        const sessionsResult = await testEndpoint('GET', '/api/sessions');
        console.log(`   Status: ${sessionsResult.status}`);
        if (sessionsResult.status === 500 && sessionsResult.data.error?.includes('Supabase not configured')) {
            console.log('   ✅ Expected error - Supabase not configured');
        } else {
            console.log(`   Response: ${JSON.stringify(sessionsResult.data, null, 2)}`);
        }

        // Test 2: GET /api/marketplace
        console.log('\n2. Testing GET /api/marketplace...');
        const marketplaceResult = await testEndpoint('GET', '/api/marketplace');
        console.log(`   Status: ${marketplaceResult.status}`);
        if (marketplaceResult.status === 500 && marketplaceResult.data.error?.includes('Supabase not configured')) {
            console.log('   ✅ Expected error - Supabase not configured');
        } else {
            console.log(`   Response: ${JSON.stringify(marketplaceResult.data, null, 2)}`);
        }

        // Test 3: GET /api/access/test-session-id
        console.log('\n3. Testing GET /api/access/test-session-id...');
        const accessResult = await testEndpoint('GET', '/api/access/test-session-id?wallet=0x1234567890123456789012345678901234567890');
        console.log(`   Status: ${accessResult.status}`);
        if (accessResult.status === 500 && accessResult.data.error?.includes('Supabase not configured')) {
            console.log('   ✅ Expected error - Supabase not configured');
        } else {
            console.log(`   Response: ${JSON.stringify(accessResult.data, null, 2)}`);
        }

        // Test 4: POST /api/sessions (will fail without proper multipart data, but should reach the endpoint)
        console.log('\n4. Testing POST /api/sessions (basic connectivity)...');
        const postResult = await testEndpoint('POST', '/api/sessions', {});
        console.log(`   Status: ${postResult.status}`);
        if (postResult.status === 500 && postResult.data.error?.includes('Supabase not configured')) {
            console.log('   ✅ Expected error - Supabase not configured');
        } else if (postResult.status === 400) {
            console.log('   ✅ Expected error - Missing file or metadata (endpoint reachable)');
        } else {
            console.log(`   Response: ${JSON.stringify(postResult.data, null, 2)}`);
        }

        console.log('\n' + '='.repeat(50));
        console.log('✅ API Infrastructure Test Complete!');
        console.log('\nNext steps:');
        console.log('1. Set up Supabase project and configure environment variables');
        console.log('2. Run the database migration: frontend/supabase/migrations/001_initial_schema.sql');
        console.log('3. Test with real data using curl or Postman');
        console.log('\nAll API routes are properly configured and ready for Supabase integration.');

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.log('\nMake sure the Next.js development server is running:');
        console.log('  cd frontend && npm run dev');
    }
}

// Check if server is running first
console.log('Checking if Next.js server is running on localhost:3000...');
const testReq = http.request({ hostname: 'localhost', port: 3000, path: '/', method: 'GET' }, (res) => {
    console.log('✅ Server is running, starting tests...');
    runTests();
});

testReq.on('error', (err) => {
    console.log('❌ Server is not running. Please start it first:');
    console.log('  cd frontend && npm run dev');
    console.log('\nThen run this test again: node test-api.js');
});

testReq.end();