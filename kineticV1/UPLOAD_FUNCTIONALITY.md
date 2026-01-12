# Session Upload Functionality

This document describes the new upload functionality added to the recording flow.

## Overview

The recording flow has been extended to include an optional upload step after session recording and saving. Users can now contribute their motion data to the DePIN (Decentralized Physical Infrastructure Network) dataset.

## New Components

### 1. CSV Export Utility (`utils/CSVExport.ts`)

Handles conversion of IMU data to CSV format compatible with the backend API:

- **exportIMUDataToCSV()**: Converts IMU data array to CSV string
- **validateCSVFormat()**: Validates CSV data format
- **calculateIMUStatistics()**: Calculates basic statistics for quality assessment

CSV Format:
```
timestamp_ms,ax,ay,az,gx,gy,gz
1000,1.000000,2.000000,3.000000,0.100000,0.200000,0.300000
1100,1.100000,2.100000,3.100000,0.110000,0.210000,0.310000
```

### 2. Session Upload Service (`services/SessionUploadService.ts`)

Manages the upload process to the backend API:

- **uploadSession()**: Main upload function with progress tracking
- **checkAPIHealth()**: Verifies backend availability
- **getUploadStats()**: Provides upload statistics

Features:
- Progress tracking with 5 stages (preparing, validating, uploading, processing, complete)
- Error handling with retry capability
- Timeout protection (30 seconds)
- Data validation before upload

### 3. Enhanced Recording Flow (`app/modals/recording-flow.tsx`)

Extended with new upload step:

- New `upload` step in the recording flow
- Upload option in success modal
- Progress visualization with stage indicators
- Error handling with retry/skip options
- Wallet address validation

## User Flow

1. **Record Session**: User records motion data as usual
2. **Save Session**: Session is saved locally with gamification updates
3. **Upload Option**: Success modal now includes "Upload to DePIN" button
4. **Wallet Check**: System verifies user has connected wallet
5. **Upload Process**: 
   - Data preparation and validation
   - CSV export and metadata creation
   - HTTP upload to backend API
   - Progress tracking and error handling
6. **Success/Retry**: User sees success message or can retry on failure

## API Integration

The upload integrates with the backend API at `/api/sessions`:

**Request Format:**
- Method: POST
- Content-Type: multipart/form-data
- Body: CSV file + JSON metadata

**Metadata Structure:**
```json
{
  "user_wallet": "0x...",
  "device_id": "session_id",
  "app_version": "1.0.0",
  "start_time": "2024-01-01T00:00:00.000Z",
  "end_time": "2024-01-01T00:01:00.000Z",
  "sampling_rate_hz": 100,
  "hand": "right",
  "finger": "index",
  "activity_type": "free-motion",
  "user_consented": true
}
```

**Response:**
```json
{
  "session_id": "uuid",
  "hash": "sha256_hash",
  "tokenId": "blockchain_token_id",
  "message": "Session uploaded successfully"
}
```

## Configuration

The upload service uses environment variables:

- `EXPO_PUBLIC_API_URL`: Backend API base URL (defaults to http://localhost:3000)

## Error Handling

The system handles various error scenarios:

1. **No Wallet**: Prompts user to connect wallet
2. **Network Issues**: Shows retry option with timeout handling
3. **Validation Errors**: Displays specific validation messages
4. **Server Errors**: Shows generic error with retry option

## Privacy & Consent

- Only uploads data after explicit user consent (clicking "Upload to DePIN")
- Uses wallet address for pseudonymous identification
- No biometric or personally identifiable information is included
- Users can skip upload and retain local-only storage

## Requirements Fulfilled

This implementation addresses the following requirements:

- **2.3**: Automatic metadata generation (session_id, timestamp, device_id)
- **2.4**: Session duration and sampling rate calculation
- **3.1**: JSON metadata format validation
- **3.2**: SHA-256 hash computation (handled by backend)
- **3.3**: Unique session_id assignment (handled by backend)

## Future Enhancements

Potential improvements for future versions:

1. Offline queue for failed uploads
2. Batch upload of multiple sessions
3. Upload progress persistence across app restarts
4. Smart contract integration for NFT minting
5. Data compression for large sessions