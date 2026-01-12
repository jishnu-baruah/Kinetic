/**
 * Test script to create a dataset NFT on the smart contract
 * This tests the full flow of creating a dataset from a session upload
 */

const { ethers } = require('ethers');
const fs = require('fs');

// Contract configuration
const CONTRACT_ADDRESS = '0x2C26867a80f682c8600f46f868b86545E5dA2E1C';
const RPC_URL = 'https://rpc.sepolia.mantle.xyz';
const PRIVATE_KEY = '2d0b3c7d8cf92649839f607e42d3bc23fd28d7cb0739fa4cba74b3b4d2c50550';

// Load ABI
const contractABI = JSON.parse(fs.readFileSync('./KineticDatasetLicenses.abi.json', 'utf8'));

async function testCreateDataset() {
    console.log('🧪 Testing Dataset Creation...\n');

    try {
        // Create provider and wallet
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        console.log('✅ Connected with wallet:', wallet.address);

        // Create contract instance with signer
        const contract = new ethers.Contract(CONTRACT_ADDRESS, contractABI, wallet);
        console.log('✅ Contract instance created with signer');

        // Check balance
        const balance = await provider.getBalance(wallet.address);
        console.log('💰 Wallet balance:', ethers.formatEther(balance), 'MNT');

        if (balance === 0n) {
            throw new Error('Wallet has no MNT for gas fees');
        }

        // Test dataset creation
        console.log('\n📋 Creating test dataset...');
        const testSessionHash = 'test_session_' + Date.now();
        const price = ethers.parseEther('0.001'); // 0.001 MNT
        const maxSupply = 1000;
        const creator = wallet.address;

        console.log('📊 Dataset parameters:');
        console.log('   Session Hash:', testSessionHash);
        console.log('   Price:', ethers.formatEther(price), 'MNT');
        console.log('   Max Supply:', maxSupply);
        console.log('   Creator:', creator);

        // Estimate gas
        const gasEstimate = await contract.createDataset.estimateGas(
            testSessionHash,
            price,
            maxSupply,
            creator
        );
        console.log('⛽ Estimated gas:', gasEstimate.toString());

        // Create the dataset
        console.log('\n🚀 Sending transaction...');
        const tx = await contract.createDataset(
            testSessionHash,
            price,
            maxSupply,
            creator,
            {
                gasLimit: gasEstimate * 120n / 100n // Add 20% buffer
            }
        );

        console.log('📝 Transaction hash:', tx.hash);
        console.log('🔗 Explorer:', `https://explorer.sepolia.mantle.xyz/tx/${tx.hash}`);

        // Wait for confirmation
        console.log('⏳ Waiting for confirmation...');
        const receipt = await tx.wait();
        console.log('✅ Transaction confirmed in block:', receipt.blockNumber);

        // Parse events to get token ID
        let tokenId = null;
        for (const log of receipt.logs) {
            try {
                const parsedLog = contract.interface.parseLog(log);
                if (parsedLog && parsedLog.name === 'ContributionMinted') {
                    tokenId = parsedLog.args.tokenId.toString();
                    console.log('🎉 Dataset created with Token ID:', tokenId);
                    break;
                }
            } catch (e) {
                // Skip logs that can't be parsed
            }
        }

        if (!tokenId) {
            console.log('⚠️  Could not parse token ID from events, trying to query...');
            tokenId = await contract.getTokenIdByHash(testSessionHash);
            console.log('🔍 Token ID from query:', tokenId.toString());
        }

        // Verify the dataset was created
        console.log('\n📋 Verifying dataset creation...');
        const datasetInfo = await contract.getDatasetInfo(tokenId);
        console.log('📊 Dataset Info:');
        console.log('   Creator:', datasetInfo.creator);
        console.log('   Price:', ethers.formatEther(datasetInfo.price), 'MNT');
        console.log('   Max Supply:', datasetInfo.maxSupply.toString());
        console.log('   Current Supply:', datasetInfo.currentSupply.toString());
        console.log('   Session Hash:', datasetInfo.sessionHash);
        console.log('   Exists:', datasetInfo.exists);

        // Verify hash mapping
        const retrievedTokenId = await contract.getTokenIdByHash(testSessionHash);
        console.log('🔍 Token ID from hash lookup:', retrievedTokenId.toString());

        const contributor = await contract.getContributorByHash(testSessionHash);
        console.log('👤 Contributor from hash lookup:', contributor);

        console.log('\n🎉 Dataset creation test completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`   Token ID: ${tokenId}`);
        console.log(`   Session Hash: ${testSessionHash}`);
        console.log(`   Transaction: ${tx.hash}`);
        console.log(`   Gas Used: ${receipt.gasUsed.toString()}`);
        console.log(`   Block: ${receipt.blockNumber}`);

        return {
            success: true,
            tokenId,
            sessionHash: testSessionHash,
            transactionHash: tx.hash,
            gasUsed: receipt.gasUsed.toString()
        };

    } catch (error) {
        console.error('❌ Dataset creation test failed:', error.message);
        if (error.reason) {
            console.error('   Reason:', error.reason);
        }
        return { success: false, error: error.message };
    }
}

// Run the test
if (require.main === module) {
    testCreateDataset()
        .then(result => {
            process.exit(result.success ? 0 : 1);
        })
        .catch(error => {
            console.error('❌ Test execution failed:', error);
            process.exit(1);
        });
}

module.exports = { testCreateDataset };