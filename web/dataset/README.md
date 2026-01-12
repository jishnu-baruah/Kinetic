# Kinetic Finger Motion Dataset

## Overview

The Kinetic Finger Motion Dataset is a decentralized, contributor-owned collection of finger motion data recorded using wearable IMU sensors. This dataset is designed for AI training, research, and development of gesture recognition systems.

## Dataset Structure

```
/dataset
  /sessions          # Individual session CSV files
  /metadata          # Session metadata and index files
  /contributors      # Contributor attribution records
  README.md          # This file
  LICENSE.md         # Dataset license terms
  SPEC.md           # Technical specifications
```

## Data Format

### Session Files
Each session is stored as a CSV file with the following format:

```csv
timestamp_ms,ax,ay,az,gx,gy,gz
1000,1.23,-0.45,9.81,0.12,-0.34,0.56
1010,1.25,-0.43,9.79,0.14,-0.32,0.58
...
```

Where:
- `timestamp_ms`: Timestamp in milliseconds
- `ax`, `ay`, `az`: Accelerometer readings (m/s²)
- `gx`, `gy`, `gz`: Gyroscope readings (rad/s)

### Metadata Format
Each session includes structured metadata:

```json
{
  "session_id": "uuid-string",
  "user_wallet": "0x...",
  "device_id": "device-identifier",
  "app_version": "1.0.0",
  "start_time": "2024-01-01T00:00:00Z",
  "end_time": "2024-01-01T00:00:30Z",
  "sampling_rate_hz": 100,
  "hand": "left|right",
  "finger": "thumb|index|middle|ring|pinky",
  "mount_position": "proximal|middle|distal",
  "activity_type": "gesture|exercise|free-motion|other",
  "user_consented": true,
  "hash": "sha256-hash",
  "duration_sec": 30.0,
  "quality_score": 0.95
}
```

## Quality Standards

All sessions in this dataset meet the following quality criteria:

- **Minimum Duration**: 2 seconds
- **Maximum Packet Loss**: 3%
- **Minimum Sampling Rate**: 50Hz
- **Signal Quality**: Validated for noise and artifacts

## Usage

This dataset is provided under a research-only license. Commercial use requires separate licensing agreements with individual contributors.

### Citation

If you use this dataset in your research, please cite:

```
Kinetic Finger Motion Dataset. (2024). Decentralized Physical Infrastructure Network for Finger Motion Data Collection. Available at: https://github.com/kinetic-depin/dataset
```

## Contributing

Data contributions are made through the Kinetic mobile application. Contributors receive on-chain attribution via ERC-1155 tokens on the Mantle network.

## Privacy

This dataset contains only motion sensor data and pseudonymous wallet addresses. No personally identifiable information or biometric identifiers are included.

## Contact

For questions about this dataset, please contact the Kinetic team or open an issue in this repository.