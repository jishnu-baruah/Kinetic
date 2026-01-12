# Deployment Guide for Kinetic Dataset Smart Contracts

This guide walks you through deploying the KineticDatasetLicenses smart contract to Mantle Testnet.

## Prerequisites

1. **Node.js and npm** installed
2. **Mantle Testnet MNT tokens** in your wallet
3. **Private key** of the deploying wallet
4. **Treasury address** for receiving platform fees

## Step 1: Environment Setup

1. Navigate to the contracts directory:
```bash
cd contracts
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Edit `.env` file with your details:
```env
# Private key for deployment (without 0x prefix)
PRIVATE_KEY=your_private_key_here

# Treasury address for receiving platform fees
TREASURY_ADDRESS=0x1234567890123456789012345678901234567890

# Optional: Mantle API key for contract verification
MANTLE_API_KEY=your_mantle_api_key_here
```

## Step 2: Get Testnet Tokens

1. Visit the Mantle Sepolia faucet: https://faucet.sepolia.mantle.xyz
2. Request testnet MNT tokens for your deploying wallet
3. Verify you have sufficient balance (at least 0.1 MNT recommended)

## Step 3: Compile Contract

```bash
npm run compile
```

This should output: `Compiled 14 Solidity files successfully`

## Step 4: Run Tests (Optional but Recommended)

```bash
npm test
```

All tests should pass before deployment.

## Step 5: Deploy to Mantle Testnet

```bash
npm run deploy:testnet
```

Expected output:
```
Deploying KineticDatasetLicenses contract to Mantle Testnet...
Deploying contracts with the account: 0x...
Account balance: 1.0 MNT
Treasury address: 0x...
KineticDatasetLicenses deployed to: 0x...
Transaction hash: 0x...
Deployment info saved to deployments/mantleTestnet.json
Environment variables saved to contract-env.txt
Waiting for block confirmations...
Deployment completed successfully!
```

## Step 6: Copy Environment Variables

The deployment script generates `contract-env.txt` with environment variables. Copy these to your applications:

### For Web Dashboard (Next.js)
Add to `web/.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=5003
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.mantle.xyz
NEXT_PUBLIC_EXPLORER_URL=https://explorer.sepolia.mantle.xyz
```

### For Mobile App (React Native/Expo)
Add to `kineticV1/.env` or `expo-starter/.env`:
```env
EXPO_PUBLIC_CONTRACT_ADDRESS=0x...
EXPO_PUBLIC_CHAIN_ID=5003
EXPO_PUBLIC_RPC_URL=https://rpc.sepolia.mantle.xyz
EXPO_PUBLIC_EXPLORER_URL=https://explorer.sepolia.mantle.xyz
```

## Step 7: Generate ABI Files

```bash
npm run generate-abi
```

This creates:
- `KineticDatasetLicenses.abi.json` - Contract ABI for general use
- `KineticDatasetLicenses.types.ts` - TypeScript interface with types

Copy these files to your web/mobile projects as needed.

## Step 8: Test Deployed Contract (Optional)

```bash
npm run test-contract
```

This runs integration tests against the deployed contract to verify all functions work correctly.

## Step 9: Verify Contract (Optional)

```bash
npx hardhat verify --network mantleTestnet <CONTRACT_ADDRESS> "<TREASURY_ADDRESS>"
```

Replace `<CONTRACT_ADDRESS>` and `<TREASURY_ADDRESS>` with actual values from deployment.

## Deployment Files Generated

After successful deployment, you'll have:

```
contracts/
├── deployments/
│   └── mantleTestnet.json          # Deployment info
├── contract-env.txt                # Environment variables
├── KineticDatasetLicenses.abi.json # Contract ABI
└── KineticDatasetLicenses.types.ts # TypeScript types
```

## Network Information

**Mantle Sepolia Testnet:**
- Chain ID: 5003
- RPC URL: https://rpc.sepolia.mantle.xyz
- Explorer: https://explorer.sepolia.mantle.xyz
- Faucet: https://faucet.sepolia.mantle.xyz

## Troubleshooting

### Common Issues

1. **"Insufficient funds" error**
   - Get more testnet MNT from the faucet
   - Check your wallet balance

2. **"Network not found" error**
   - Verify your `.env` file has the correct private key
   - Ensure you're connected to the internet

3. **"Contract verification failed"**
   - Wait a few minutes and try again
   - Ensure you're using the exact same constructor parameters

4. **"Transaction underpriced" error**
   - The network might be congested
   - Try again in a few minutes

### Getting Help

1. Check the contract on the explorer using the provided URL
2. Verify transaction hash on the explorer
3. Review deployment logs for specific error messages
4. Ensure all environment variables are set correctly

## Next Steps

After successful deployment:

1. **Update Web Dashboard**: Copy contract address and ABI to your web application
2. **Update Mobile App**: Copy contract address and ABI to your mobile application
3. **Test Integration**: Verify that your applications can interact with the deployed contract
4. **Document Contract Address**: Save the contract address for future reference

## Security Notes

- **Never commit your private key** to version control
- **Use a dedicated deployment wallet** for testnet deployments
- **Verify contract source code** on the explorer after deployment
- **Test thoroughly** before deploying to mainnet

## Contract Functions Summary

The deployed contract provides these key functions:

- `createDataset()` - Create new dataset tokens
- `buyLicense()` - Purchase dataset licenses
- `withdrawCreatorFunds()` - Withdraw creator earnings
- `getDatasetInfo()` - Query dataset information
- `getContributorByHash()` - Get contributor by session hash

Refer to the contract documentation for detailed function signatures and usage examples.