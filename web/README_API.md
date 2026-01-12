# Finger Motion DePIN Backend API

This document describes the backend API infrastructure for the Finger Motion DePIN MVP.

## Overview

The backend API is built using Next.js 13+ App Router with API routes and Supabase for database and storage. It provides endpoints for session upload, dataset management, and marketplace functionality.

## Architecture

- **Framework**: Next.js 13+ with App Router
- **Database**: Supabase PostgreSQL
- **Storage**: Supabase Storage (for CSV files)
- **Authentication**: Wallet-based authentication via Privy (frontend)
- **Validation**: JSON Schema validation and CSV format validation

## API Endpoints

### 1. Session Upload
- **Endpoint**: `POST /api/sessions`
- **Purpose**: Upload new motion data sessions
- **Requirements**: 3.1, 3.2, 3.3, 3.4, 3.5

**Request Format:**
```
Content-Type: multipart/form-data
- file: CSV file with IMU data
- metadata: JSON string with session metadata
```

**CSV Format:**
```csv
timestamp_ms,ax,ay,az,gx,gy,gz
1234567890,1.23,-0.45,9.81,0.12,-0.34,0.56
...
```

**Metadata JSON:**
```json
{
  "user_wallet": "0x1234...abcd",
  "device_id": "esp32_001",
  "app_version": "1.0.0",
  "start_time": "2024-01-01T10:00:00Z",
  "end_time": "2024-01-01T10:00:05Z",
  "sampling_rate_hz": 100,
  "hand": "right",
  "finger": "index",
  "mount_position": "middle",
  "activity_type": "gesture",
  "user_consented": true
}
```

**Response:**
```json
{
  "session_id": "uuid-here",
  "hash": "sha256-hash-here",
  "tokenId": "12345",
  "message": "Session uploaded successfully"
}
```

### 2. Dataset Index
- **Endpoint**: `GET /api/sessions`
- **Purpose**: Get public dataset index with pagination
- **Requirements**: 6.2, 6.5

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50)

**Response:**
```json
{
  "sessions": [
    {
      "session_id": "uuid",
      "wallet": "0x...",
      "hand": "right",
      "finger": "index",
      "duration_sec": 5.2,
      "sampling_hz": 100,
      "hash": "sha256...",
      "created_at": "2024-01-01T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

### 3. Marketplace Listings
- **Endpoint**: `GET /api/marketplace`
- **Purpose**: Get marketplace dataset listings with filters

**Query Parameters:**
- `page`, `limit`: Pagination
- `hand`: Filter by hand (left/right)
- `finger`: Filter by finger
- `minDuration`: Minimum duration in seconds
- `maxPrice`: Maximum price in wei

**Response:**
```json
{
  "listings": [
    {
      "session_id": "uuid",
      "wallet": "0x...",
      "hand": "right",
      "finger": "index",
      "duration_sec": 5.2,
      "price_wei": "1000000000000000000",
      "price_eth": "1.0",
      "description": "right index finger motion data (5.2s, 100Hz)"
    }
  ],
  "pagination": {...},
  "filters": {...}
}
```

### 4. Access Verification
- **Endpoint**: `GET /api/access/[session_id]?wallet=0x...`
- **Purpose**: Verify token ownership for download access

**Response (Authorized):**
```json
{
  "authorized": true,
  "downloadUrl": "https://signed-url-here",
  "session": {
    "session_id": "uuid",
    "hand": "right",
    "finger": "index",
    "duration_sec": 5.2,
    "hash": "sha256..."
  },
  "access_type": "contributor"
}
```

## Database Schema

### Sessions Table
```sql
CREATE TABLE sessions (
  session_id TEXT PRIMARY KEY,
  wallet TEXT NOT NULL,
  hand TEXT NOT NULL CHECK (hand IN ('left', 'right')),
  finger TEXT NOT NULL CHECK (finger IN ('thumb', 'index', 'middle', 'ring', 'pinky')),
  duration_sec FLOAT NOT NULL CHECK (duration_sec > 0),
  sampling_hz INTEGER NOT NULL CHECK (sampling_hz > 0),
  hash TEXT UNIQUE NOT NULL,
  uri TEXT NOT NULL,
  token_id TEXT,
  price_wei TEXT,
  max_supply INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Purchases Table
```sql
CREATE TABLE purchases (
  id SERIAL PRIMARY KEY,
  buyer_wallet TEXT NOT NULL,
  token_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  price_wei TEXT NOT NULL,
  tx_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Data Validation

### Session Metadata Validation
- Required fields: user_wallet, device_id, app_version, start_time, end_time, sampling_rate_hz, hand, finger, activity_type, user_consented
- Wallet format: Valid Ethereum address (0x + 40 hex chars)
- Hand: 'left' or 'right'
- Finger: 'thumb', 'index', 'middle', 'ring', 'pinky'
- Activity type: 'gesture', 'exercise', 'free-motion', 'other'
- Consent: Must be true

### CSV Data Validation
- Header: `timestamp_ms,ax,ay,az,gx,gy,gz`
- All values must be numeric
- Timestamp must be non-negative
- Accelerometer range: ±200 m/s² (safety check)
- Gyroscope range: ±40 rad/s (safety check)

### Quality Validation
- Minimum duration: 2 seconds (Requirement 7.1)
- Maximum packet loss: 3% (Requirement 1.5, 7.2)
- Minimum sampling rate: 50Hz (Requirement 7.3)
- Signal quality check for noise detection (Requirement 7.4)

## Environment Variables

Create a `.env.local` file:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

## Setup Instructions

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Set up Supabase**
   - Create a new Supabase project
   - Run the migration: `frontend/supabase/migrations/001_initial_schema.sql`
   - Create a storage bucket named 'sessions'
   - Configure environment variables

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Test API Endpoints**
   ```bash
   # Test session upload
   curl -X POST http://localhost:3000/api/sessions \
     -F "file=@test_session.csv" \
     -F "metadata={\"user_wallet\":\"0x1234567890123456789012345678901234567890\",\"device_id\":\"test\",\"app_version\":\"1.0.0\",\"start_time\":\"2024-01-01T10:00:00Z\",\"end_time\":\"2024-01-01T10:00:05Z\",\"sampling_rate_hz\":100,\"hand\":\"right\",\"finger\":\"index\",\"activity_type\":\"gesture\",\"user_consented\":true}"

   # Test dataset index
   curl http://localhost:3000/api/sessions

   # Test marketplace
   curl http://localhost:3000/api/marketplace
   ```

## Security Considerations

- Row Level Security (RLS) enabled on all tables
- Service role key used only in API routes (server-side)
- Signed URLs for secure file downloads
- Input validation and sanitization
- Rate limiting (can be added with middleware)

## Error Handling

All endpoints return consistent error responses:
```json
{
  "error": "Error message",
  "details": ["Detailed error 1", "Detailed error 2"]
}
```

HTTP status codes:
- 200: Success
- 400: Bad Request (validation errors)
- 404: Not Found
- 500: Internal Server Error

## Next Steps

1. Deploy to production (Vercel recommended for Next.js)
2. Set up monitoring and logging
3. Add rate limiting middleware
4. Implement caching for frequently accessed data
5. Add API documentation with OpenAPI/Swagger