# Marketplace Interface

This directory contains the marketplace interface components for browsing and purchasing motion datasets.

## Components

### MarketplaceScreen
The main marketplace screen that displays available datasets and handles the overall marketplace flow.

**Features:**
- Browse available datasets with pagination
- Filter datasets by hand, finger, duration, and price
- Purchase datasets using wallet integration
- Download purchased datasets
- View dataset details and specifications

### MarketplaceFilters
A modal component for filtering marketplace listings.

**Filters:**
- Hand: left/right
- Finger: thumb/index/middle/ring/pinky
- Minimum Duration: in seconds
- Maximum Price: in MNT tokens

### DatasetCard
Individual dataset listing card component.

**Displays:**
- Hand and finger information
- Quality indicators (based on sampling rate and duration)
- Dataset specifications (duration, sampling rate, supply)
- Price information
- Purchase/download buttons

### PurchaseModal
Modal for purchasing and downloading datasets.

**Features:**
- Dataset details view
- Purchase flow with wallet integration
- Download access verification
- Transaction status tracking
- Error handling

## Services

### MarketplaceService
Service class for handling marketplace API calls.

**Methods:**
- `getMarketplaceListings()` - Fetch paginated marketplace listings
- `checkDatasetAccess()` - Verify user access to datasets
- `getDownloadUrl()` - Get secure download URLs
- `searchDatasets()` - Search datasets by query
- `getUserPurchases()` - Get user's purchased datasets

## Integration

The marketplace is integrated into the main app navigation:

1. **Tab Navigation**: Added as a tab in the main tab bar
2. **Drawer Navigation**: Included in the drawer menu under "Core" section
3. **Wallet Integration**: Uses existing Privy wallet system
4. **Smart Contract**: Integrates with KineticDatasetLicenses contract

## API Requirements

The marketplace requires the following backend API endpoints:

- `GET /api/marketplace` - Get marketplace listings with filters
- `GET /api/access/:sessionId` - Check dataset access
- `GET /api/marketplace/:sessionId` - Get dataset details
- `GET /api/marketplace/purchases` - Get user purchases
- `GET /api/marketplace/search` - Search datasets

## Environment Variables

- `EXPO_PUBLIC_API_URL` - Backend API base URL (defaults to http://localhost:3000)
- `EXPO_PUBLIC_CONTRACT_ADDRESS` - Smart contract address for dataset licensing

## Usage

1. Users can browse datasets in the marketplace tab
2. Apply filters to find specific types of motion data
3. View dataset details including quality metrics
4. Purchase datasets using their connected wallet
5. Download purchased datasets with access verification
6. Track purchase history and owned datasets

## Requirements Validation

This implementation addresses the following requirements:

- **6.5**: Paginated query responses for marketplace listings
- **9.4**: Marketplace interface for browsing datasets
- **9.5**: Purchase flow using existing wallet integration

The marketplace provides a complete interface for dataset discovery, purchase, and access management within the existing app infrastructure.