@echo off
REM Test script for Finger Motion DePIN API using curl on Windows
REM Make sure the Next.js server is running: npm run dev

set BASE_URL=http://localhost:3000

echo 🧪 Testing Finger Motion DePIN API with curl
echo ==============================================

REM Test 1: GET /api/sessions
echo.
echo 1. Testing GET /api/sessions...
curl -s -w "Status: %%{http_code}" "%BASE_URL%/api/sessions"

REM Test 2: GET /api/marketplace
echo.
echo.
echo 2. Testing GET /api/marketplace...
curl -s -w "Status: %%{http_code}" "%BASE_URL%/api/marketplace"

REM Test 3: GET /api/access/test-session
echo.
echo.
echo 3. Testing GET /api/access/test-session...
curl -s -w "Status: %%{http_code}" "%BASE_URL%/api/access/test-session?wallet=0x1234567890123456789012345678901234567890"

REM Test 4: POST /api/sessions with sample data
echo.
echo.
echo 4. Testing POST /api/sessions with sample data...

REM Create metadata JSON (Windows batch doesn't handle multiline JSON well, so using single line)
set METADATA={"user_wallet":"0x1234567890123456789012345678901234567890","device_id":"test_device_001","app_version":"1.0.0","start_time":"2024-01-01T10:00:00Z","end_time":"2024-01-01T10:00:05Z","sampling_rate_hz":100,"hand":"right","finger":"index","mount_position":"middle","activity_type":"gesture","user_consented":true}

REM Test with sample CSV file
if exist "sample_session.csv" (
    curl -s -w "Status: %%{http_code}" -X POST -F "file=@sample_session.csv" -F "metadata=%METADATA%" "%BASE_URL%/api/sessions"
) else (
    echo sample_session.csv not found. Please create it first or run the test from the frontend directory.
)

echo.
echo.
echo ==============================================
echo ✅ API Infrastructure Test Complete!
echo.
echo Expected results:
echo - All endpoints should return 500 with 'Supabase not configured' error
echo - This confirms the API routes are working and ready for Supabase integration
echo.
echo Next steps:
echo 1. Set up Supabase project
echo 2. Configure environment variables in .env.local
echo 3. Run database migration
echo 4. Test again with real Supabase connection

pause