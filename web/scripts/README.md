# Dataset Curation Scripts

This directory contains scripts for managing the Kinetic Finger Motion Dataset curation pipeline.

## Overview

The curation pipeline processes uploaded sessions from the Supabase database, applies quality filtering based on the requirements, and maintains the public dataset repository structure.

## Scripts

### `curate-dataset.js`

Main curation script that processes all sessions and updates the dataset files.

**Usage:**
```bash
# Run normal curation
npm run curate

# Dry run (no files modified)
npm run curate:dry-run

# Force processing of all sessions
npm run curate:force

# Direct node execution with options
node scripts/curate-dataset.js [--dry-run] [--force]
```

**What it does:**
1. Fetches all sessions from Supabase database
2. Downloads CSV data for each session
3. Calculates quality metrics (duration, packet loss, sampling rate, signal quality)
4. Applies quality thresholds to accept/reject sessions
5. Updates dataset metadata files
6. Generates quality reports and contributor statistics

**Environment Variables Required:**
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key

## Quality Standards

Sessions must meet these criteria to be included in the public dataset:

| Metric | Threshold | Description |
|--------|-----------|-------------|
| Duration | ≥ 2.0 seconds | Minimum recording length |
| Packet Loss | ≤ 3% | Maximum acceptable data loss |
| Sampling Rate | ≥ 50 Hz | Minimum actual sampling frequency |
| Quality Score | ≥ 0.7 | Overall quality assessment |

### Quality Score Calculation

The overall quality score is a weighted combination of:
- **Duration Score** (20%): Normalized to 10 seconds
- **Packet Loss Score** (30%): Inverted and normalized to 10%
- **Sampling Rate Score** (20%): Normalized to 100 Hz
- **Signal Quality Score** (30%): Based on data validity and range

## Dataset Structure

The curation process maintains this structure:

```
frontend/dataset/
├── README.md              # Dataset documentation
├── LICENSE.md             # Usage license
├── SPEC.md               # Technical specifications
├── sessions/             # Individual session CSV files
│   ├── session-001.csv
│   └── session-002.csv
└── metadata/             # Dataset metadata
    ├── sessions.json     # Complete session index
    ├── contributors.json # Contributor statistics
    └── quality_report.json # Quality metrics
```

## Automated Curation

### GitHub Actions

The repository includes a GitHub Actions workflow (`.github/workflows/curate-dataset.yml`) that:

- Runs daily at 2 AM UTC
- Can be triggered manually with options
- Commits updated dataset files
- Creates releases for dataset versions
- Uploads artifacts for backup

### Manual Triggers

You can manually trigger curation via:

1. **GitHub Actions UI**: Go to Actions tab, select "Dataset Curation Pipeline", click "Run workflow"
2. **Local execution**: Use the npm scripts or node commands above
3. **API endpoint**: POST to `/api/dataset` with `{"action": "curate"}`

## API Endpoints

The curation system provides these API endpoints:

### Dataset Information
```
GET /api/dataset?action=sessions    # List curated sessions
GET /api/dataset?action=metadata    # Dataset metadata
GET /api/dataset?action=quality     # Quality report
GET /api/dataset?action=contributors # Contributor info
```

### Dataset Statistics
```
GET /api/dataset/stats              # Real-time statistics
```

### Trigger Curation
```
POST /api/dataset                   # Trigger curation process
Body: {"action": "curate"}
```

## Monitoring

### Quality Reports

The `quality_report.json` file contains:
- Total sessions processed
- Acceptance/rejection rates
- Average quality metrics
- Rejection reason breakdown
- Quality score distribution

### Contributor Statistics

The `contributors.json` file tracks:
- Individual contributor metrics
- Contribution counts and durations
- Top contributors leaderboard

## Development

### Adding New Quality Metrics

1. Update the `calculateQualityMetrics()` function in `curate-dataset.js`
2. Modify the quality thresholds in `QUALITY_THRESHOLDS`
3. Update the `meetsQualityStandards()` function
4. Test with `--dry-run` flag

### Testing

```bash
# Test with dry run
npm run curate:dry-run

# Test with sample data
node scripts/curate-dataset.js --dry-run --force
```

### Debugging

The script provides detailed logging:
- ✅ Accepted sessions with quality scores
- ❌ Rejected sessions with reasons
- 💥 Errors with stack traces
- 📈 Summary statistics

## Security

- Service role key required for database access
- File system access limited to dataset directory
- No sensitive data in logs or outputs
- Pseudonymous wallet addresses only

## Troubleshooting

### Common Issues

1. **Missing environment variables**
   ```
   Error: Missing Supabase configuration
   Solution: Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
   ```

2. **File permission errors**
   ```
   Error: EACCES: permission denied
   Solution: Check write permissions on dataset/ directory
   ```

3. **Database connection issues**
   ```
   Error: Failed to fetch sessions
   Solution: Verify Supabase credentials and network connectivity
   ```

### Logs

Check the console output for detailed information about:
- Session processing progress
- Quality assessment results
- File update operations
- Error details and stack traces

## Contributing

When modifying the curation pipeline:

1. Test changes with `--dry-run` first
2. Update quality thresholds carefully
3. Document new metrics or criteria
4. Consider backward compatibility
5. Update this README if needed