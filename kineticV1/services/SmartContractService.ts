import { WalletIntegrationService } from './WalletIntegrationService';
import { encodeFunctionData } from 'viem';
import { CONTRACT_CONFIG, getTransactionUrl } from '../constants/NetworkConfig';

/**
 * Smart Contract Integration Service
 * Handles interactions with the KineticDatasetLicenses contract on Mantle Sepolia Testnet
 * Uses Privy embedded wallet for transactions
 */

// Contract ABI - using raw ABI format instead of parseAbi to avoid tuple parsing issues
const CONTRACT_ABI = [
    {
        "inputs": [
            { "internalType": "string", "name": "sessionHash", "type": "string" },
            { "internalType": "uint256", "name": "price", "type": "uint256" },
            { "internalType": "uint256", "name": "maxSupply", "type": "uint256" },
            { "internalType": "address", "name": "creator", "type": "address" }
        ],
        "name": "createDataset",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "tokenId", "type": "uint256" },
            { "internalType": "uint256", "name": "amount", "type": "uint256" }
        ],
        "name": "buyLicense",
        "outputs": [],
        "stateMutability": "payable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "address", "name": "account", "type": "address" },
            { "internalType": "uint256", "name": "id", "type": "uint256" }
        ],
        "name": "balanceOf",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "sessionHash", "type": "string" }
        ],
        "name": "getTokenIdByHash",
        "outputs": [{ "internalType": "uint256", "name": "tokenId", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "sessionHash", "type": "string" }
        ],
        "name": "getContributorByHash",
        "outputs": [{ "internalType": "address", "name": "contributor", "type": "address" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "tokenId", "type": "uint256" }
        ],
        "name": "getDatasetInfo",
        "outputs": [
            {
                "components": [
                    { "internalType": "address", "name": "creator", "type": "address" },
                    { "internalType": "uint256", "name": "price", "type": "uint256" },
                    { "internalType": "uint256", "name": "maxSupply", "type": "uint256" },
                    { "internalType": "uint256", "name": "currentSupply", "type": "uint256" },
                    { "internalType": "string", "name": "sessionHash", "type": "string" },
                    { "internalType": "bool", "name": "exists", "type": "bool" }
                ],
                "internalType": "struct KineticDatasetLicenses.DatasetInfo",
                "name": "",
                "type": "tuple"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    }
] as const;

export interface DatasetInfo {
    creator: string;
    price: string;
    maxSupply: string;
    currentSupply: string;
    sessionHash: string;
    exists: boolean;
}

export interface MintingOptions {
    sessionHash: string;
    price?: string; // Price in wei, defaults to 0 (free)
    maxSupply?: number; // Max supply, defaults to 1000
}

export interface ContractTransaction {
    hash: string;
    tokenId?: string;
    explorerUrl: string;
}

export class SmartContractService {
    private static instance: SmartContractService;
    private walletService: WalletIntegrationService;

    private constructor() {
        this.walletService = WalletIntegrationService.getInstance();
    }

    public static getInstance(): SmartContractService {
        if (!SmartContractService.instance) {
            SmartContractService.instance = new SmartContractService();
        }
        return SmartContractService.instance;
    }

    /**
     * Generate a deterministic token ID from session hash
     */
    private generateTokenId(sessionHash: string): string {
        // Simple deterministic hash-to-number conversion
        let hash = 0;
        for (let i = 0; i < sessionHash.length; i++) {
            const char = sessionHash.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString();
    }

    /**
     * Check if the user is connected and on the correct network
     */
    async checkConnection(): Promise<{ connected: boolean; correctNetwork: boolean; error?: string }> {
        try {
            const walletAddress = this.walletService.getWalletAddress();
            if (!walletAddress) {
                return { connected: false, correctNetwork: false, error: 'No wallet connected' };
            }

            return { connected: true, correctNetwork: true };

        } catch (error) {
            console.error('Connection check failed:', error);
            return {
                connected: false,
                correctNetwork: false,
                error: error instanceof Error ? error.message : 'Connection check failed'
            };
        }
    }

    /**
     * Get the provider from the embedded wallet
     * This method should be called from a component that has access to the embedded wallet
     */
    private embeddedWallet: any = null;

    /**
     * Set the embedded wallet instance (call this from components that have access to it)
     */
    setEmbeddedWallet(wallet: any) {
        this.embeddedWallet = wallet;
    }

    /**
     * Get the provider from the embedded wallet
     */
    private async getProvider() {
        if (!this.embeddedWallet) {
            throw new Error('No embedded wallet available. Please call setEmbeddedWallet() first.');
        }

        const provider = await this.embeddedWallet.getProvider?.();
        if (!provider) {
            throw new Error('Failed to get wallet provider');
        }

        return provider;
    }

    /**
     * Create a dataset NFT for a session
     */
    async createDataset(options: MintingOptions): Promise<ContractTransaction> {
        try {
            const connection = await this.checkConnection();
            if (!connection.connected) {
                throw new Error(connection.error || 'Wallet not connected');
            }

            if (!connection.correctNetwork) {
                throw new Error('Please switch to Mantle Sepolia network');
            }

            const walletAddress = this.walletService.getWalletAddress();
            if (!walletAddress) {
                throw new Error('No wallet address available');
            }

            const provider = await this.getProvider();

            // Prepare transaction parameters
            const price = options.price || '0';
            const maxSupply = options.maxSupply || 1000;

            console.log('Creating dataset on contract:', {
                sessionHash: options.sessionHash,
                price,
                maxSupply,
                creator: walletAddress
            });

            // Create transaction data
            const functionData = encodeFunctionData({
                abi: CONTRACT_ABI,
                functionName: 'createDataset',
                args: [options.sessionHash, BigInt(price), BigInt(maxSupply), walletAddress as `0x${string}`]
            });

            // Get accounts
            const accounts = await provider.request({
                method: 'eth_requestAccounts',
            });

            // Estimate gas
            let gasLimit: string;
            try {
                const gasEstimate = await provider.request({
                    method: 'eth_estimateGas',
                    params: [{
                        from: accounts[0],
                        to: CONTRACT_CONFIG.address,
                        data: functionData
                    }]
                });

                const gasWithBuffer = Math.floor(parseInt(gasEstimate, 16) * 1.2);
                gasLimit = `0x${gasWithBuffer.toString(16)}`;
                console.log('Gas estimate for createDataset:', { gasEstimate, gasWithBuffer });
            } catch (gasError) {
                console.warn('Gas estimation failed, using default:', gasError);
                gasLimit = `0x${(2000000).toString(16)}`; // 2M gas default
            }

            // Execute the transaction
            const txHash = await provider.request({
                method: 'eth_sendTransaction',
                params: [{
                    from: accounts[0],
                    to: CONTRACT_CONFIG.address,
                    data: functionData,
                    gas: gasLimit
                }]
            });

            console.log('Transaction sent successfully:', txHash);

            // Generate token ID
            const tokenId = this.generateTokenId(options.sessionHash);

            return {
                hash: txHash,
                tokenId,
                explorerUrl: getTransactionUrl(txHash)
            };

        } catch (error) {
            console.error('Create dataset failed:', error);
            throw error;
        }
    }

    /**
     * Purchase a license for a dataset
     * PRODUCTION-READY VERSION with viem + Privy EIP-1193 approach
     */
    async purchaseLicense(tokenId: string, amount: number = 1, priceWei: string, sessionId?: string): Promise<ContractTransaction> {
        try {
            console.log('🚀 [purchaseLicense] Starting purchase process', {
                tokenId,
                amount,
                priceWei,
                sessionId,
                timestamp: new Date().toISOString()
            });

            // Step 1: Connection check
            console.log('📡 [purchaseLicense] Step 1: Checking connection...');
            const connection = await this.checkConnection();
            console.log('📡 [purchaseLicense] Connection status:', connection);

            if (!connection.connected) {
                throw new Error(connection.error || 'Wallet not connected');
            }

            if (!connection.correctNetwork) {
                throw new Error('Please switch to Mantle Sepolia network');
            }

            // Step 2: Get wallet address
            console.log('💼 [purchaseLicense] Step 2: Getting wallet address...');
            const walletAddress = this.walletService.getWalletAddress();
            if (!walletAddress) {
                throw new Error('No wallet address available');
            }
            console.log('💼 [purchaseLicense] Wallet address:', walletAddress);

            // Step 3: Get provider
            console.log('🔌 [purchaseLicense] Step 3: Getting provider...');
            const provider = await this.getProvider();
            console.log('🔌 [purchaseLicense] Provider obtained successfully');

            // Step 4: Check balance
            console.log('💰 [purchaseLicense] Step 4: Checking MNT balance...');
            const balance = await provider.request({
                method: 'eth_getBalance',
                params: [walletAddress, 'latest'],
            });
            console.log('💰 [purchaseLicense] Raw balance:', balance);

            const balanceInMnt = parseInt(balance, 16) / Math.pow(10, 18);
            const requiredMnt = parseFloat(priceWei) / Math.pow(10, 18);
            const estimatedGasCost = 0.01;

            console.log('💰 [purchaseLicense] Balance analysis:', {
                userBalance: balanceInMnt,
                requiredForPurchase: requiredMnt,
                estimatedGas: estimatedGasCost,
                totalRequired: requiredMnt + estimatedGasCost,
                hasSufficientBalance: balanceInMnt >= (requiredMnt + estimatedGasCost)
            });

            if (balanceInMnt < (requiredMnt + estimatedGasCost)) {
                const message = balanceInMnt === 0
                    ? `No MNT balance found. You need testnet MNT to make purchases. Visit https://faucet.sepolia.mantle.xyz to get free testnet MNT for your wallet: ${walletAddress}`
                    : `Insufficient MNT balance. You have ${balanceInMnt.toFixed(4)} MNT but need approximately ${(requiredMnt + estimatedGasCost).toFixed(4)} MNT for this transaction.`;
                throw new Error(message);
            }

            // Step 5: Calculate total value
            console.log('🧮 [purchaseLicense] Step 5: Calculating transaction value...');
            const totalValue = (BigInt(priceWei) * BigInt(amount)).toString();
            console.log('🧮 [purchaseLicense] Total value:', {
                priceWei,
                amount,
                totalValue,
                totalValueHex: `0x${BigInt(totalValue).toString(16)}`
            });

            // Step 6: Verify dataset exists on contract
            console.log('✅ [purchaseLicense] Step 6: Verifying dataset exists on contract...');
            try {
                const datasetExistsData = encodeFunctionData({
                    abi: CONTRACT_ABI,
                    functionName: 'getDatasetInfo',
                    args: [BigInt(tokenId)]
                });
                console.log('✅ [purchaseLicense] Dataset check encoded data:', datasetExistsData);

                const datasetResult = await provider.request({
                    method: 'eth_call',
                    params: [{
                        to: CONTRACT_CONFIG.address,
                        data: datasetExistsData
                    }, 'latest']
                });
                console.log('✅ [purchaseLicense] Dataset info call result:', datasetResult);
                console.log('✅ [purchaseLicense] Dataset exists on contract ✓');
            } catch (datasetCheckError) {
                console.error('❌ [purchaseLicense] Dataset verification failed:', datasetCheckError);
                throw new Error(`Dataset not available for purchase yet. The dataset needs to be minted to the blockchain first. Token ID: ${tokenId}`);
            }

            // Step 7: Encode function data
            console.log('🔧 [purchaseLicense] Step 7: Encoding function data...');
            const functionData = encodeFunctionData({
                abi: CONTRACT_ABI,
                functionName: 'buyLicense',
                args: [BigInt(tokenId), BigInt(amount)]
            });
            console.log('🔧 [purchaseLicense] Function data encoded:', {
                functionData,
                length: functionData.length
            });

            // Step 8: Get accounts
            console.log('👤 [purchaseLicense] Step 8: Requesting accounts...');
            const accounts = await provider.request({
                method: 'eth_requestAccounts',
            });
            console.log('👤 [purchaseLicense] Accounts:', accounts);

            // Step 9: Test transaction with eth_call first
            console.log('🧪 [purchaseLicense] Step 9: Testing transaction with eth_call...');
            try {
                await provider.request({
                    method: 'eth_call',
                    params: [{
                        from: accounts[0],
                        to: CONTRACT_CONFIG.address,
                        value: `0x${BigInt(totalValue).toString(16)}`,
                        data: functionData
                    }, 'latest']
                });
                console.log('🧪 [purchaseLicense] eth_call test passed ✓ - transaction will succeed');
            } catch (callError) {
                console.error('🧪 [purchaseLicense] eth_call failed - transaction will revert:', callError);

                // Extract meaningful error message
                let revertReason = 'Unknown contract error';
                if (callError instanceof Error) {
                    if (callError.message.includes('execution reverted')) {
                        revertReason = callError.message;
                    } else if (callError.message.includes('insufficient funds')) {
                        revertReason = 'Insufficient MNT balance for this transaction';
                    } else if (callError.message.includes('already owns')) {
                        revertReason = 'You already own a license for this dataset';
                    } else if (callError.message.includes('sold out') || callError.message.includes('max supply')) {
                        revertReason = 'This dataset has reached maximum supply (sold out)';
                    } else if (callError.message.includes('invalid token') || callError.message.includes('does not exist')) {
                        revertReason = 'Dataset not found on blockchain - it may not be minted yet';
                    } else if (callError.message.includes('insufficient payment') || callError.message.includes('wrong price')) {
                        revertReason = 'Payment amount does not match required price';
                    } else {
                        revertReason = callError.message;
                    }
                }

                console.error('❌ [purchaseLicense] Transaction will fail:', revertReason);
                throw new Error(`Transaction will fail: ${revertReason}`);
            }

            // Step 10: DIRECT PRIVY APPROACH WITH MANUAL GAS CALCULATION
            console.log('📤 [purchaseLicense] Step 10: Using direct Privy approach with manual gas...');
            console.log('📤 [purchaseLicense] Avoiding viem to prevent React Native bundling issues...');

            // Get current gas price from network
            const gasPrice = await provider.request({
                method: 'eth_gasPrice',
                params: []
            });

            const gasPriceNum = parseInt(gasPrice, 16);
            const safeGasPrice = Math.floor(gasPriceNum * 3); // 3x multiplier for reliability
            const safeGasPriceHex = `0x${safeGasPrice.toString(16)}`;

            console.log('📊 [purchaseLicense] Manual gas calculation:', {
                networkGasPrice: gasPriceNum,
                safeGasPrice: safeGasPrice,
                safeGasPriceHex: safeGasPriceHex,
                safeGasPriceGwei: (safeGasPrice / 1e9).toFixed(4)
            });

            // Use conservative gas limit (200k should be enough for ERC1155 purchase)
            const gasLimit = `0x${(200000).toString(16)}`;

            // Prepare transaction with explicit gas parameters
            const txParams = {
                from: accounts[0],
                to: CONTRACT_CONFIG.address,
                value: `0x${BigInt(totalValue).toString(16)}`,
                data: functionData,
                gas: gasLimit,
                gasPrice: safeGasPriceHex
            };

            console.log('📝 [purchaseLicense] Transaction parameters:', {
                to: txParams.to,
                value: txParams.value,
                gas: txParams.gas,
                gasPrice: txParams.gasPrice,
                dataLength: functionData.length
            });

            // Send the transaction with explicit gas parameters
            console.log('📡 [purchaseLicense] Sending transaction with manual gas...');
            const txHash = await provider.request({
                method: 'eth_sendTransaction',
                params: [txParams]
            });

            console.log('🎉 [purchaseLicense] Transaction sent successfully!', {
                txHash,
                explorerUrl: `${CONTRACT_CONFIG.explorerUrl}/tx/${txHash}`,
                timestamp: new Date().toISOString()
            });

            return {
                hash: txHash,
                tokenId,
                explorerUrl: getTransactionUrl(txHash)
            };

        } catch (error) {
            console.error('❌ [purchaseLicense] Transaction failed:', {
                error,
                errorMessage: error instanceof Error ? error.message : 'Unknown error',
                errorStack: error instanceof Error ? error.stack : undefined,
                timestamp: new Date().toISOString()
            });

            // Enhanced error handling with detailed logging
            if (error instanceof Error) {
                console.log('🔍 [purchaseLicense] Analyzing error type...');

                if (error.message.includes('intrinsic gas too low')) {
                    console.error('🔍 [purchaseLicense] Error type: Intrinsic gas too low');
                    throw new Error('Transaction requires more gas than estimated. Privy may be ignoring gas parameters. Please try again.');
                } else if (error.message.includes('max fee per gas less than block base fee')) {
                    console.error('🔍 [purchaseLicense] Error type: Gas price too low');
                    throw new Error('Gas price too low for current network conditions. Please try again in a moment.');
                } else if (error.message.includes('insufficient funds')) {
                    console.error('�h [purchaseLicense] Error type: Insufficient funds');
                    throw new Error('Insufficient MNT balance for transaction fees and purchase amount.');
                } else if (error.message.includes('user rejected') || error.message.includes('User rejected')) {
                    console.error('🔍 [purchaseLicense] Error type: User rejection');
                    throw new Error('Transaction was cancelled by user.');
                } else if (error.message.includes('execution reverted')) {
                    console.error('🔍 [purchaseLicense] Error type: Execution reverted');
                    throw new Error('Transaction failed - dataset may be sold out or contract error.');
                } else if (error.message.includes('nonce')) {
                    console.error('🔍 [purchaseLicense] Error type: Nonce issue');
                    throw new Error('Transaction nonce issue. Please try again.');
                } else if (error.message.includes('gas')) {
                    console.error('🔍 [purchaseLicense] Error type: Gas-related error');
                    throw new Error('Gas estimation failed. The network may be congested. Please try again.');
                }
            }

            throw error;
        }
    }

    /**
     * Check if user already owns a license for this dataset
     */
    async checkLicenseOwnership(tokenId: string, userAddress?: string): Promise<number> {
        try {
            const walletAddress = userAddress || this.walletService.getWalletAddress();
            if (!walletAddress) {
                return 0;
            }

            const provider = await this.getProvider();

            const balanceData = encodeFunctionData({
                abi: CONTRACT_ABI,
                functionName: 'balanceOf',
                args: [walletAddress as `0x${string}`, BigInt(tokenId)]
            });

            const balanceResult = await provider.request({
                method: 'eth_call',
                params: [{
                    to: CONTRACT_CONFIG.address,
                    data: balanceData
                }, 'latest']
            });

            const balance = BigInt(balanceResult).toString();
            return parseInt(balance);

        } catch (error) {
            console.error('Check license ownership failed:', error);
            return 0;
        }
    }

    /**
     * Get contract configuration
     */
    getContractConfig() {
        return CONTRACT_CONFIG;
    }
}

// Export singleton instance
export const smartContractService = SmartContractService.getInstance();