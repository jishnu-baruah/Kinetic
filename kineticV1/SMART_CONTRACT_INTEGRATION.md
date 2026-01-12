# Smart Contract Integration

This document describes the smart contract integration implemented for the Kinetic DePIN mobile app.

## Overview

The smart contract integration allows users to mint NFTs for their motion data contributions to the DePIN network. This creates a permanent, on-chain record of their data contributions.

## Components

### 1. SmartContractService (`services/SmartContractService.ts`)

Main service for interacting with the KineticDatasetLicenses smart contract on Mantle Sepolia Testnet.

**Key Features:**
- Contract interaction using Privy embedded wallet
- Uses `eth_signTransaction` method (required for Expo SDK)
- Dataset creation (NFT minting)
- Dataset existence checking
- Contributor verification

**Methods:**
- `createDataset(options)` - Mint an NFT for a session
- `getDatasetByHash(sessionHash)` - Check if dataset exists
- `isContributor(sessionHash)` - Verify if user is the contributor
- `checkConnection()` - Verify wallet connection and network

### 2. MintingInterface (`components/MintingInterface.tsx`)

React Native component that provides the user interface for NFT minting.

**Features:**
- Wallet connection status checking
- Network verification (Mantle Sepolia)
- Minting progress tracking
- Error handling and retry functionality
- Success confirmation with transaction details

### 3. ContractUtils (`utils/ContractUtils.ts`)

Utility functions for contract interaction encoding/decoding.

**Functions:**
- `createTransactionData()` - Encode function calls
- `generateTokenId()` - Create deterministic token IDs
- `parseAddress()` / `parseUint256()` - Decode contract responses
- `estimateGas()` - Gas estimation for transactions

### 4. Recording Flow Integration

The minting functionality is integrated into the existing recording flow (`app/modals/recording-flow.tsx`):

1. **Record** → User records motion data
2. **Save** → Session is saved locally
3. **Upload** → Session is uploaded to backend (optional)
4. **Mint** → User can mint NFT to prove contribution (optional)

## Configuration

### Environment Variables

Create a `.env` file in the `kineticV1` directory:

```env
EXPO_PUBLIC_CONTRACT_ADDRESS=0x[CONTRACT_ADDRESS_ON_MANTLE_SEPOLIA]
```

### Network Configuration

The app is configured for Mantle Sepolia Testnet:
- Chain ID: 5003
- RPC URL: https://rpc.sepolia.mantle.xyz
- Explorer: https://explorer.sepolia.mantle.xyz

## Important Implementation Notes

### Transaction Signing

The implementation uses `eth_signTransaction` instead of `eth_sendTransaction` as required by the Privy Expo SDK:

```typescript
// Correct method for Expo SDK
const signedTx = await provider.request({
    method: 'eth_signTransaction',
    params: [{
        from: walletAddress,
        to: CONTRACT_CONFIG.address,
        data: functionData,
        gas: gasLimit,
    }]
});
```

This gives complete control over the transaction experience and UI, which is essential for mobile apps.

## Contract Interface

The integration uses the following contract functions:

- `createDataset(sessionHash, price, maxSupply, creator)` - Create new dataset NFT
- `getTokenIdByHash(sessionHash)` - Get token ID for session hash
- `getContributorByHash(sessionHash)` - Get contributor address
- `getDatasetInfo(tokenId)` - Get dataset information

## User Flow

1. **Connect Wallet**: User connects Privy embedded wallet
2. **Record Session**: User records motion data
3. **Upload Data**: Session is uploaded to DePIN backend
4. **Mint NFT**: User can mint NFT to prove their contribution
5. **Transaction**: Smart contract creates NFT with session hash
6. **Confirmation**: User receives transaction hash and token ID

## Error Handling

The integration includes comprehensive error handling:
- Wallet connection issues
- Network mismatch (wrong chain)
- Transaction failures
- Gas estimation errors
- Duplicate dataset detection

## Security Considerations

- All contract interactions use the user's own wallet
- Session hashes are used as unique identifiers
- Duplicate contributions are prevented
- Gas fees are estimated before transactions
- All transactions are user-initiated and confirmed

## Future Enhancements

- Proper ABI encoding/decoding (currently simplified)
- Mainnet deployment support
- Enhanced gas optimization
- Batch operations for multiple sessions
- Marketplace integration for dataset trading

## Testing

To test the integration:

1. Ensure Mantle Sepolia testnet is configured
2. Deploy the KineticDatasetLicenses contract
3. Update the contract address in environment variables
4. Test the complete flow: record → upload → mint
5. Verify transactions on Mantle Sepolia explorer

## Dependencies

- `@privy-io/expo` - Wallet integration
- React Native - Mobile app framework
- Expo - Development platform

The integration is designed to be minimal and focused on the core functionality needed for the DePIN MVP while maintaining extensibility for future features.