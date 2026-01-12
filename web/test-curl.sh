#!/bin/bash

# Test script for Finger Motion DePIN API using curl
# Make sure the Next.js server is running: npm run dev

BASE_URL="http://localhost:3000"

echo "🧪 Testing Finger Motion DePIN API with curl"
echo "=============================================="

# Test 1: GET /api/sessions
echo -e "\n1. Testing GET /api/sessions..."
curl -s -w "\nStatus: %{http_code}\n" "$BASE_URL/api/sessions" | head -20

# Test 2: GET /api/marketplace
echo -e "\n2. Testing GET /api/marketplace..."
curl -s -w "\nStatus: %{http_code}\n" "$BASE_URL/api/marketplace" | head -20

# Test 3: GET /api/access/test-session
echo -e "\n3. Testing GET /api/access/test-session..."
curl -s -w "\nStatus: %{http_code}\n" "$BASE_URL/api/access/test-session?wallet=0x1234567890123456789012345678901234567890" | head -20

# Test 4: POST /api/sessions with sample data
echo -e "\n4. Testing POST /api/sessions with sample data..."

# Create metadata JSON
METADATA='{
  "user_wallet": "0x1234567890123456789012345678901234567890",
  "device_id": "test_device_001",
  "app_version": "1.0.0",
  "start_time": "2024-01-01T10:00:00Z",
  "end_time": "2024-01-01T10:00:05Z",
  "sampling_rate_hz": 100,
  "hand": "right",
  "finger": "index",
  "mount_position": "middle",
  "activity_type": "gesture",
  "user_consented": true
}'

# Test with sample CSV file
if [ -f "sample_session.csv" ]; then
    curl -s -w "\nStatus: %{http_code}\n" \
        -X POST \
        -F "file=@sample_session.csv" \
        -F "metadata=$METADATA" \
        "$BASE_URL/api/sessions" | head -20
else
    echo "sample_session.csv not found. Creating temporary CSV..."
    
    # Create temporary CSV
    cat > temp_session.csv << EOF
timestamp_ms,ax,ay,az,gx,gy,gz
1000,1.23,-0.45,9.81,0.12,-0.34,0.56
1010,1.25,-0.43,9.79,0.14,-0.32,0.58
1020,1.27,-0.41,9.77,0.16,-0.30,0.60
2000,1.29,-0.39,9.75,0.18,-0.28,0.62
2010,1.31,-0.37,9.73,0.20,-0.26,0.64
EOF
    
    curl -s -w "\nStatus: %{http_code}\n" \
        -X POST \
        -F "file=@temp_session.csv" \
        -F "metadata=$METADATA" \
        "$BASE_URL/api/sessions" | head -20
    
    rm temp_session.csv
fi

echo -e "\n=============================================="
echo "✅ API Infrastructure Test Complete!"
echo ""
echo "Expected results:"
echo "- All endpoints should return 500 with 'Supabase not configured' error"
echo "- This confirms the API routes are working and ready for Supabase integration"
echo ""
echo "Next steps:"
echo "1. Set up Supabase project"
echo "2. Configure environment variables in .env.local"
echo "3. Run database migration"
echo "4. Test again with real Supabase connection"