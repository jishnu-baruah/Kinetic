# Kinetic Finger Motion Dataset Technical Specification

## Overview

This document defines the technical specifications for the Kinetic Finger Motion Dataset, including data formats, quality standards, and processing pipelines.

## Hardware Specifications

### Wearable Ring Device
- **Microcontroller**: ESP32-C3
- **IMU Sensor**: MPU6050
- **Communication**: BLE 5.0
- **Sampling Rate**: 100Hz target, 50Hz minimum
- **Data Resolution**: 16-bit ADC

### Sensor Specifications
- **Accelerometer Range**: ±2g, ±4g, ±8g, ±16g (configurable)
- **Gyroscope Range**: ±250°/s, ±500°/s, ±1000°/s, ±2000°/s (configurable)
- **Sensitivity**: 16384 LSB/g (accelerometer), 131 LSB/°/s (gyroscope)

## Data Format Specification

### CSV File Format

Each session is stored as a CSV file with the following structure:

```
Header: timestamp_ms,ax,ay,az,gx,gy,gz
Data:   1000,1.23,-0.45,9.81,0.12,-0.34,0.56
```

#### Field Definitions

| Field | Type | Unit | Description |
|-------|------|------|-------------|
| timestamp_ms | integer | milliseconds | Unix timestamp in milliseconds |
| ax | float | m/s² | Accelerometer X-axis |
| ay | float | m/s² | Accelerometer Y-axis |
| az | float | m/s² | Accelerometer Z-axis |
| gx | float | rad/s | Gyroscope X-axis |
| gy | float | rad/s | Gyroscope Y-axis |
| gz | float | rad/s | Gyroscope Z-axis |

### Metadata Schema

Session metadata follows this JSON schema:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": [
    "session_id", "user_wallet", "device_id", "app_version",
    "start_time", "end_time", "sampling_rate_hz", "hand", 
    "finger", "activity_type", "user_consented", "hash"
  ],
  "properties": {
    "session_id": {
      "type": "string",
      "format": "uuid"
    },
    "user_wallet": {
      "type": "string",
      "pattern": "^0x[a-fA-F0-9]{40}$"
    },
    "device_id": {
      "type": "string",
      "minLength": 1
    },
    "app_version": {
      "type": "string",
      "pattern": "^\\d+\\.\\d+\\.\\d+$"
    },
    "start_time": {
      "type": "string",
      "format": "date-time"
    },
    "end_time": {
      "type": "string",
      "format": "date-time"
    },
    "sampling_rate_hz": {
      "type": "integer",
      "minimum": 1,
      "maximum": 1000
    },
    "hand": {
      "type": "string",
      "enum": ["left", "right"]
    },
    "finger": {
      "type": "string",
      "enum": ["thumb", "index", "middle", "ring", "pinky"]
    },
    "mount_position": {
      "type": "string",
      "enum": ["proximal", "middle", "distal"]
    },
    "activity_type": {
      "type": "string",
      "enum": ["gesture", "exercise", "free-motion", "other"]
    },
    "user_consented": {
      "type": "boolean",
      "const": true
    },
    "hash": {
      "type": "string",
      "pattern": "^[a-f0-9]{64}$"
    },
    "duration_sec": {
      "type": "number",
      "minimum": 0
    },
    "quality_score": {
      "type": "number",
      "minimum": 0,
      "maximum": 1
    }
  }
}
```

## Quality Standards

### Inclusion Criteria

Sessions must meet all of the following criteria to be included in the public dataset:

1. **Duration**: Minimum 2.0 seconds
2. **Packet Loss**: Maximum 3% data loss
3. **Sampling Rate**: Minimum 50Hz actual sampling rate
4. **Data Integrity**: Valid CSV format with all required fields
5. **Consent**: Explicit user consent (user_consented = true)
6. **Signal Quality**: Pass noise and artifact detection

### Quality Metrics

#### Packet Loss Calculation
```
packet_loss_percent = (expected_frames - actual_frames) / expected_frames * 100
expected_frames = duration_sec * sampling_rate_hz
```

#### Sampling Rate Validation
```
actual_sampling_rate = (frame_count - 1) / (last_timestamp - first_timestamp) * 1000
```

#### Signal Quality Assessment
- **Accelerometer Range**: Values within ±20g (excluding brief spikes)
- **Gyroscope Range**: Values within ±2000°/s
- **Noise Level**: Standard deviation within expected ranges
- **Artifact Detection**: No sustained periods of identical values

### Quality Score Calculation

```
quality_score = (
  duration_weight * duration_score +
  packet_loss_weight * packet_loss_score +
  sampling_rate_weight * sampling_rate_score +
  signal_quality_weight * signal_quality_score
)

Where:
- duration_weight = 0.2
- packet_loss_weight = 0.3
- sampling_rate_weight = 0.2
- signal_quality_weight = 0.3
```

## Processing Pipeline

### 1. Data Ingestion
- Receive CSV file and metadata via API
- Validate file format and schema
- Compute SHA-256 hash for integrity

### 2. Quality Assessment
- Calculate quality metrics
- Apply inclusion criteria filters
- Generate quality score

### 3. Curation
- Sessions meeting criteria are marked for inclusion
- Failed sessions are logged with rejection reasons
- Quality reports generated for monitoring

### 4. Publication
- Approved sessions added to public dataset
- Metadata index updated
- Contributor attribution recorded

## File Naming Convention

### Session Files
```
sessions/{session_id}.csv
```

### Metadata Files
```
metadata/sessions.json          # Complete session index
metadata/contributors.json      # Contributor registry
metadata/quality_report.json    # Quality statistics
```

## API Endpoints

### Dataset Access
```
GET /api/dataset/sessions       # List all public sessions
GET /api/dataset/metadata       # Get dataset metadata
GET /api/dataset/quality        # Get quality statistics
GET /api/dataset/contributors   # Get contributor information
```

### Quality Filtering
```
GET /api/dataset/sessions?min_duration=5.0
GET /api/dataset/sessions?hand=left&finger=index
GET /api/dataset/sessions?min_quality=0.8
```

## Blockchain Integration

### Smart Contract
- **Network**: Mantle Sepolia Testnet
- **Contract Type**: ERC-1155 (Multi-token standard)
- **Token ID**: `uint256(keccak256(session_hash))`

### Attribution Records
Each session is linked to its contributor via:
- Session hash → Wallet address mapping
- On-chain contribution events
- NFT metadata with session attributes

## Privacy and Security

### Data Minimization
- Only motion sensor data is collected
- No personally identifiable information
- Pseudonymous wallet addresses only

### Security Measures
- SHA-256 hashing for data integrity
- Secure cloud storage with access controls
- API rate limiting and authentication
- Regular security audits

## Version History

- **v1.0** (January 2024): Initial specification
- Future versions will be documented here

---

**Maintained by**: Kinetic Development Team
**Last Updated**: January 2024