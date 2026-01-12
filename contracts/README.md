# ⛓️ Kinetic Smart Contracts

Blockchain infrastructure for the Kinetic Motion Intelligence Network - enabling decentralized ownership, licensing, and monetization of human motion data.

## 🎯 Overview

The Kinetic smart contract system provides:
- **Dataset NFTs**: Each motion recording becomes a tradeable ERC-721 token
- **Licensing System**: Automated royalty distribution to data contributors
- **Marketplace**: Decentralized trading of motion datasets
- **Provenance Tracking**: Full chain of custody for motion data

## 🏗️ Contract Architecture

### Core Contracts

#### `KineticDatasetLicenses.sol`
Main NFT contract implementing ERC-721 with licensing extensions:
- **Minting**: Create NFTs for motion datasets
- **Licensing**: Purchase usage rights with automatic royalties
- **Metadata**: On-chain dataset information (hand, finger, action type)
- **Royalties**: EIP-2981 compliant royalty distribution

#### `KineticMarketplace.sol` (Future)
Decentralized marketplace for dataset trading:
- **Listing**: Put datasets up for sale or license
- **Bidding**: Auction-style dataset acquisition
- **Escrow**: Secure payment handling
- **Governance**: Community-driven marketplace rules

## ✨ Key Features

### 🎨 NFT Minting
```solidity
function mintDataset(
    address to,
    string memory metadataURI,
    uint256 royaltyPercentage
) external returns (uint256 tokenId)
```
- Mints new dataset NFT to contributor's wallet
- Sets royalty percentage for future sales
- Stores metadata URI pointing to IPFS/Arweave

### 💰 Licensing System
```solidity
function purchaseLicense(
    uint256 tokenId,
    LicenseType licenseType
) external payable
```
- **Research License**: Academic/non-commercial use
- **Commercial License**: Full commercial rights
- **Exclusive License**: Sole usage rights
- Automatic royalty distribution to original contributor

### 📊 Metadata Standards
```json
{
  "name": "Motion Dataset #1234",
  "description": "Right hand index finger gesture data",
  "attributes": [
    {"trait_type": "Hand", "value": "Right"},
    {"trait_type": "Finger", "value": "Index"},
    {"trait_type": "Action", "value": "Gesture"},
    {"trait_type": "Duration", "value": "14.2s"},
    {"trait_type": "Sample_Rate", "value": "100Hz"},
    {"trait_type": "Quality_Score", "value": "4.8/5"}
  ],
  "dataset_url": "ipfs://QmHash...",
  "contributor": "0x742d35Cc6634C0532925a3b8D4C9db96590b5b8c"
}
```

## 🛠 Tech Stack

- **Solidity** ^0.8.19 for smart contracts
- **Hardhat** for development, testing, and deployment
- **OpenZeppelin** for secure contract patterns
- **EIP-2981** for royalty standards
- **Mantle Network** for low-cost, high-throughput transactions

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Hardhat development environment
- Wallet with testnet tokens (Mantle Sepolia)

### Installation
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Configure environment variables
# Compile contracts
npx hardhat compile
```

### Environment Variables
Create `.env` with:
```bash
# Deployment Configuration
PRIVATE_KEY=your_deployer_wallet_private_key
MANTLE_SEPOLIA_RPC_URL=https://rpc.sepolia.mantle.xyz
MANTLE_MAINNET_RPC_URL=https://rpc.mantle.xyz

# Contract Configuration
INITIAL_OWNER=deployer_wallet_address
ROYALTY_RECIPIENT=platform_fee_recipient
PLATFORM_FEE_PERCENTAGE=250  # 2.5%

# Verification (Optional)
MANTLESCAN_API_KEY=your_mantlescan_api_key
```

### Local Development
```bash
# Start local Hardhat network
npx hardhat node

# Deploy to local network
npx hardhat run scripts/deploy.js --network localhost

# Run tests
npx hardhat test
```

## 🧪 Testing

### Test Suite
```bash
# Run all tests
npm test

# Run specific test files
npx hardhat test test/KineticDatasetLicenses.test.js
npx hardhat test test/Marketplace.test.js

# Run with gas reporting
REPORT_GAS=true npx hardhat test

# Run with coverage
npx hardhat coverage
```

### Test Categories
- **Unit Tests**: Individual contract functions
- **Integration Tests**: Multi-contract interactions
- **Gas Optimization**: Transaction cost analysis
- **Security Tests**: Reentrancy, overflow, access control

## 🚀 Deployment

### Testnet Deployment (Mantle Sepolia)
```bash
# Deploy to testnet
npx hardhat run scripts/deploy.js --network mantle-sepolia

# Verify contracts
npx hardhat verify --network mantle-sepolia DEPLOYED_CONTRACT_ADDRESS
```

### Mainnet Deployment (Mantle)
```bash
# Deploy to mainnet
npx hardhat run scripts/deploy.js --network mantle

# Verify contracts
npx hardhat verify --network mantle DEPLOYED_CONTRACT_ADDRESS
```

### Post-Deployment Setup
```bash
# Set up initial configuration
npx hardhat run scripts/configure.js --network mantle-sepolia

# Transfer ownership (if needed)
npx hardhat run scripts/transfer-ownership.js --network mantle-sepolia
```

## 📁 Project Structure

```
contracts/
├── contracts/                # Solidity contracts
│   ├── KineticDatasetLicenses.sol  # Main NFT contract
│   ├── KineticMarketplace.sol      # Marketplace (future)
│   └── interfaces/                 # Contract interfaces
├── scripts/                  # Deployment and setup scripts
│   ├── deploy.js            # Main deployment script
│   ├── configure.js         # Post-deployment configuration
│   └── verify.js            # Contract verification
├── test/                    # Contract tests
│   ├── KineticDatasetLicenses.test.js
│   └── fixtures/            # Test fixtures and helpers
├── artifacts/               # Compiled contract artifacts
├── cache/                   # Hardhat cache
├── deployments/             # Deployment records
├── hardhat.config.js        # Hardhat configuration
├── sketch.ino              # ESP32-C3 firmware for sensors
└── README.md               # This file
```

## 🔧 Contract Interaction

### Web3 Integration (Frontend)
```javascript
import { ethers } from 'ethers';
import KineticABI from './artifacts/contracts/KineticDatasetLicenses.sol/KineticDatasetLicenses.json';

// Connect to contract
const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
const contract = new ethers.Contract(CONTRACT_ADDRESS, KineticABI.abi, provider);

// Mint new dataset NFT
const tx = await contract.mintDataset(
  contributorAddress,
  metadataURI,
  royaltyPercentage
);

// Purchase license
const licenseTx = await contract.purchaseLicense(tokenId, licenseType, {
  value: ethers.utils.parseEther("0.1")
});
```

### Mobile App Integration
```typescript
// SmartContractService.ts
export class SmartContractService {
  async mintDatasetNFT(sessionData: SessionData): Promise<string> {
    const metadataURI = await this.uploadToIPFS(sessionData);
    const tx = await this.contract.mintDataset(
      this.walletAddress,
      metadataURI,
      this.defaultRoyalty
    );
    return tx.hash;
  }
}
```

## 🔍 Contract Addresses

### Mantle Sepolia (Testnet)
```
KineticDatasetLicenses: 0x742d35Cc6634C0532925a3b8D4C9db96590b5b8c
```

### Mantle Mainnet
```
KineticDatasetLicenses: TBD
```

## 🛡️ Security Considerations

### Implemented Protections
- **Access Control**: OpenZeppelin's `Ownable` and role-based permissions
- **Reentrancy Guard**: Protection against reentrancy attacks
- **Integer Overflow**: Solidity 0.8+ built-in overflow protection
- **Input Validation**: Comprehensive parameter checking

### Audit Checklist
- [ ] External security audit completed
- [ ] Formal verification of critical functions
- [ ] Gas optimization review
- [ ] Upgrade mechanism security review

### Best Practices
- Use OpenZeppelin's battle-tested contracts
- Implement comprehensive test coverage (>95%)
- Follow CEI (Checks-Effects-Interactions) pattern
- Regular security reviews and updates

## 🔄 Upgrade Strategy

### Current Approach
- **Immutable Contracts**: Core logic cannot be changed
- **Metadata Updates**: Off-chain metadata can be updated
- **New Versions**: Deploy new contracts for major updates

### Future Considerations
- **Proxy Patterns**: For upgradeable functionality
- **Migration Tools**: For moving to new contract versions
- **Governance**: Community-driven upgrade decisions

## 📊 Gas Optimization

### Current Gas Costs (Mantle Sepolia)
```
Mint Dataset NFT:     ~150,000 gas
Purchase License:     ~80,000 gas
Transfer NFT:         ~50,000 gas
Set Royalties:        ~30,000 gas
```

### Optimization Techniques
- **Packed Structs**: Efficient storage layout
- **Batch Operations**: Multiple actions in single transaction
- **Event Optimization**: Minimal indexed parameters
- **Storage Patterns**: Gas-efficient data structures

## 🐛 Troubleshooting

### Common Issues

**"Transaction reverted"**
- Check function parameters and requirements
- Ensure sufficient gas limit
- Verify contract state and permissions

**"Insufficient funds"**
- Ensure wallet has enough tokens for transaction + gas
- Check if license price is correctly calculated

**"Contract not deployed"**
- Verify contract address and network
- Check if deployment was successful

### Debug Tools
```bash
# Debug failed transactions
npx hardhat run scripts/debug-tx.js --network mantle-sepolia

# Check contract state
npx hardhat console --network mantle-sepolia
```

## 📚 Additional Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Mantle Network Docs](https://docs.mantle.xyz)
- [EIP-2981 Royalty Standard](https://eips.ethereum.org/EIPS/eip-2981)

## 🤝 Contributing

1. Follow Solidity style guide and best practices
2. Add comprehensive tests for new features
3. Update documentation and comments
4. Consider gas optimization in all changes
5. Security review for any critical changes

---

**Powering decentralized motion intelligence** ⛓️🧠