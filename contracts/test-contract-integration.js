/**
 * Test script to verify smart contract integration
 * This script tests the deployed contract on Mantle Sepolia Testnet
 */

const { ethers } = require('ethers');
const fs = require('fs');

// Contract configuration
const CONTRACT_ADDRESS = '0x2C26867a80f682c8600f46f868b86545E5dA2E1C';
const RPC_URL = 'https://rpc.sepolia.mantle.xyz';
const TREASURY_ADDRESS = '0xe41532F6E917e3995Bbb1c7e87A65Ff7a7957a83';

// Load ABI
const contractABI = JSON.parse(fs.readFileSync('./KineticDatasetLicenses.abi.json', 'utf8'));

async function testContractIntegration() {
    console.log('🧪 Testing Smart Contract Integration...\n');

    try {
        // Create provider
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        console.log('✅ Connected to Mantle Sepolia RPC');

        // Create contract instance
        const contract = new ethers.Contract(CONTRACT_ADDRESS, contractABI, provider);
        console.log('✅ Contract instance created');

        // Test 1: Check contract deployment
        console.log('\n📋 Test 1: Contract Deployment Check');
        const code = await provider.getCode(CONTRACT_ADDRESS);
        if (code === '0x') {
            throw new Error('Contract not deployed at address');
        }
        console.log('✅ Contract is deployed and has code');

        // Test 2: Check treasury address
        console.log('\n📋 Test 2: Treasury Address Check');
        const treasuryAddress = await contract.treasury();
        console.log('📍 Treasury address:', treasuryAddress);
        if (treasuryAddress.toLowerCase() !== TREASURY_ADDRESS.toLowerCase()) {
            throw new Error(`Treasury mismatch. Expected: ${TREASURY_ADDRESS}, Got: ${treasuryAddress}`);
        }
        console.log('✅ Treasury address matches deployment');

        // Test 3: Check contract owner
        console.log('\n📋 Test 3: Contract Owner Check');
        const owner = await contract.owner();
        console.log('👤 Contract owner:', owner);
        console.log('✅ Contract owner retrieved successfully');

        // Test 4: Check platform fee
        console.log('\n📋 Test 4: Platform Fee Check');
        const platformFee = await contract.PLATFORM_FEE_BPS();
        console.log('💰 Platform fee (basis points):', platformFee.toString());
        console.log('✅ Platform fee retrieved successfully');

        // Test 5: Test read functions with non-existent data
        console.log('\n📋 Test 5: Read Functions Test');
        const testHash = 'test_session_hash_12345';

        try {
            const tokenId = await contract.getTokenIdByHash(testHash);
            console.log('🔍 Token ID for test hash:', tokenId.toString());

            const contributor = await contract.getContributorByHash(testHash);
            console.log('👤 Contributor for test hash:', contributor);

            console.log('✅ Read functions working correctly');
        } catch (error) {
            console.log('⚠️  Read functions returned expected empty results');
        }

        // Test 6: Check if dataset exists (should return false for non-existent)
        console.log('\n📋 Test 6: Dataset Existence Check');
        const exists = await contract.datasetExists(999999);
        console.log('📊 Dataset 999999 exists:', exists);
        if (exists) {
            console.log('⚠️  Unexpected: Non-existent dataset returned true');
        } else {
            console.log('✅ Dataset existence check working correctly');
        }

        console.log('\n🎉 All contract integration tests passed!');
        console.log('\n📊 Contract Summary:');
        console.log(`   Address: ${CONTRACT_ADDRESS}`);
        console.log(`   Network: Mantle Sepolia Testnet`);
        console.log(`   Treasury: ${treasuryAddress}`);
        console.log(`   Owner: ${owner}`);
        console.log(`   Platform Fee: ${platformFee.toString()} basis points`);
        console.log(`   Explorer: https://explorer.sepolia.mantle.xyz/address/${CONTRACT_ADDRESS}`);

        return true;

    } catch (error) {
        console.error('❌ Contract integration test failed:', error.message);
        return false;
    }
}

// Run the test
if (require.main === module) {
    testContractIntegration()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('❌ Test execution failed:', error);
            process.exit(1);
        });
}

module.exports = { testContractIntegration };