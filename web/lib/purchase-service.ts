/**
 * Purchase Service and Interfaces
 * Handles purchase flow management, transaction status tracking, and error handling
 */

import { ethers } from 'ethers';
import { walletService, WalletProvider } from './wallet-provider';
import { MANTLE_SEPOLIA_CONFIG, CONTRACT_CONFIG, getTransactionUrl } from './blockchain-config';
import { Dataset } from '@/types/dataset';
import { licenseService } from './license-service';

// Purchase Flow Interface
export interface PurchaseFlow {
    id: string;
    dataset: Dataset;
    priceWei: string;
    priceEth: string;
    priceUsd: string;
    gasEstimate: string;
    totalCostWei: string;
    totalCostEth: string;
    userAddress: string;
    createdAt: Date;
    expiresAt: Date;
}

// Purchase Interface
export interface Purchase {
    id: string;
    sessionId: string;
    userAddress: string;
    priceWei: string;
    priceEth: string;
    gasUsed?: string;
    gasPrice?: string;
    transactionHash: string;
    purchasedAt: Date;
    status: 'pending' | 'confirmed' | 'failed';
    blockNumber?: number;
    confirmations?: number;
}

// Dataset Interface (from marketplace) - now imported from types
// export interface Dataset { ... } - removed, using imported type

// Transaction Result Interface
export interface TransactionResult {
    hash: string;
    status: 'pending' | 'confirmed' | 'failed';
    blockNumber?: number;
    gasUsed?: string;
    gasPrice?: string;
    confirmations?: number;
    error?: string;
}

// Purchase Status Interface
export interface PurchaseStatus {
    purchaseId: string;
    status: 'pending' | 'confirmed' | 'failed';
    transactionHash?: string;
    blockNumber?: number;
    confirmations?: number;
    error?: string;
    receipt?: ethers.TransactionReceipt;
}

// Purchase Validation Result
export interface PurchaseValidation {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    requiredBalance: string;
    userBalance: string;
    hasInsufficientFunds: boolean;
}

// Gas Estimation Result
export interface GasEstimation {
    gasLimit: string;
    gasPrice: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    estimatedCost: string;
    estimatedCostEth: string;
    estimatedCostUsd?: string;
}

// Purchase Error Types
export class PurchaseError extends Error {
    constructor(message: string, public code?: string, public details?: any) {
        super(message);
        this.name = 'PurchaseError';
    }
}

// Smart Contract ABI (minimal for purchase functionality)
const CONTRACT_ABI = [
    "function buyLicense(uint256 tokenId, uint256 amount) external payable",
    "function balanceOf(address account, uint256 id) external view returns (uint256)",
    "function getTokenIdByHash(string memory sessionHash) external view returns (uint256)",
    "function getDatasetInfo(uint256 tokenId) external view returns (tuple(address creator, uint256 price, uint256 maxSupply, uint256 currentSupply, string sessionHash, bool exists))",
    "event LicensePurchased(uint256 indexed tokenId, address indexed buyer, uint256 amount, uint256 totalPrice)"
];

// Purchase Service Implementation
export class PurchaseService {
    private purchases: Map<string, Purchase> = new Map();
    private purchaseFlows: Map<string, PurchaseFlow> = new Map();
    private listeners: Array<(purchase: Purchase) => void> = [];

    // Initialize purchase flow
    async initiatePurchase(dataset: Dataset, userAddress: string): Promise<PurchaseFlow> {
        try {
            // Validate inputs
            if (!dataset.session_id) {
                throw new PurchaseError('Invalid dataset: missing session ID', 'INVALID_DATASET');
            }

            if (!userAddress || !ethers.isAddress(userAddress)) {
                throw new PurchaseError('Invalid user address', 'INVALID_ADDRESS');
            }

            // Check if dataset has a price
            if (!dataset.price_wei || dataset.price_wei === '0') {
                throw new PurchaseError('Dataset is not available for purchase', 'NOT_FOR_SALE');
            }

            // Get current provider
            const walletProvider = walletService.getCurrentProvider();
            if (!walletProvider) {
                throw new PurchaseError('Wallet not connected', 'WALLET_NOT_CONNECTED');
            }

            // Estimate gas
            const gasEstimation = await this.estimateGas(dataset, userAddress);

            // Calculate total cost
            const priceWei = dataset.price_wei;
            const totalCostWei = (BigInt(priceWei) + BigInt(gasEstimation.estimatedCost)).toString();

            // Convert to ETH
            const priceEth = ethers.formatEther(priceWei);
            const totalCostEth = ethers.formatEther(totalCostWei);

            // Get USD price (mock for now - would integrate with price API)
            const priceUsd = (parseFloat(priceEth) * 2500).toFixed(2); // Mock ETH price

            // Create purchase flow
            const purchaseFlow: PurchaseFlow = {
                id: this.generatePurchaseId(),
                dataset,
                priceWei,
                priceEth,
                priceUsd,
                gasEstimate: gasEstimation.estimatedCost,
                totalCostWei,
                totalCostEth,
                userAddress,
                createdAt: new Date(),
                expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
            };

            // Store purchase flow
            this.purchaseFlows.set(purchaseFlow.id, purchaseFlow);

            return purchaseFlow;
        } catch (error: any) {
            if (error instanceof PurchaseError) {
                throw error;
            }
            throw new PurchaseError(`Failed to initiate purchase: ${error.message}`, 'INITIATION_FAILED');
        }
    }

    // Confirm purchase and execute transaction
    async confirmPurchase(purchaseId: string): Promise<TransactionResult> {
        try {
            // Get purchase flow
            const purchaseFlow = this.purchaseFlows.get(purchaseId);
            if (!purchaseFlow) {
                throw new PurchaseError('Purchase flow not found', 'FLOW_NOT_FOUND');
            }

            // Check if expired
            if (new Date() > purchaseFlow.expiresAt) {
                throw new PurchaseError('Purchase flow has expired', 'FLOW_EXPIRED');
            }

            // Get wallet provider
            const walletProvider = walletService.getCurrentProvider();
            if (!walletProvider) {
                throw new PurchaseError('Wallet not connected', 'WALLET_NOT_CONNECTED');
            }

            // Validate purchase before execution
            const validation = await this.validatePurchase(purchaseFlow);
            if (!validation.isValid) {
                throw new PurchaseError(
                    `Purchase validation failed: ${validation.errors.join(', ')}`,
                    'VALIDATION_FAILED',
                    validation
                );
            }

            // Create contract instance
            const provider = new ethers.BrowserProvider(window.ethereum!);
            const signer = await provider.getSigner();
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, CONTRACT_ABI, signer);

            // Get token ID for this dataset - use token_id directly if available
            let tokenId: bigint;
            if (purchaseFlow.dataset.token_id) {
                tokenId = BigInt(purchaseFlow.dataset.token_id);
            } else {
                // Fallback to looking up by hash if token_id is not available
                tokenId = await contract.getTokenIdByHash(purchaseFlow.dataset.session_id);
            }

            // Execute purchase transaction (buy 1 license)
            const transaction = await contract.buyLicense(tokenId, 1, {
                value: purchaseFlow.priceWei,
                gasLimit: await this.estimateGasLimit(purchaseFlow.dataset, purchaseFlow.userAddress),
            });

            // Create purchase record
            const purchase: Purchase = {
                id: purchaseId,
                sessionId: purchaseFlow.dataset.session_id,
                userAddress: purchaseFlow.userAddress,
                priceWei: purchaseFlow.priceWei,
                priceEth: purchaseFlow.priceEth,
                transactionHash: transaction.hash,
                purchasedAt: new Date(),
                status: 'pending',
            };

            // Store purchase
            this.purchases.set(purchaseId, purchase);

            // Notify listeners
            this.notifyListeners(purchase);

            // Start monitoring transaction
            this.monitorTransaction(transaction.hash, purchaseId);

            return {
                hash: transaction.hash,
                status: 'pending',
            };
        } catch (error: any) {
            if (error instanceof PurchaseError) {
                throw error;
            }

            // Handle specific error codes
            if (error.code === 4001) {
                throw new PurchaseError('Transaction rejected by user', 'USER_REJECTED');
            }

            if (error.code === 'INSUFFICIENT_FUNDS') {
                throw new PurchaseError('Insufficient funds for transaction', 'INSUFFICIENT_FUNDS');
            }

            throw new PurchaseError(`Transaction failed: ${error.message}`, 'TRANSACTION_FAILED');
        }
    }

    // Check purchase status
    async checkPurchaseStatus(purchaseId: string): Promise<PurchaseStatus> {
        const purchase = this.purchases.get(purchaseId);
        if (!purchase) {
            throw new PurchaseError('Purchase not found', 'PURCHASE_NOT_FOUND');
        }

        try {
            // If already confirmed or failed, return cached status
            if (purchase.status !== 'pending') {
                return {
                    purchaseId,
                    status: purchase.status,
                    transactionHash: purchase.transactionHash,
                    blockNumber: purchase.blockNumber,
                    confirmations: purchase.confirmations,
                };
            }

            // Check transaction status on blockchain
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const receipt = await provider.getTransactionReceipt(purchase.transactionHash);

            if (receipt) {
                // Transaction is mined
                const currentBlock = await provider.getBlockNumber();
                const confirmations = currentBlock - receipt.blockNumber + 1;

                // Update purchase record
                purchase.status = receipt.status === 1 ? 'confirmed' : 'failed';
                purchase.blockNumber = receipt.blockNumber;
                purchase.confirmations = confirmations;
                purchase.gasUsed = receipt.gasUsed.toString();

                // Notify listeners
                this.notifyListeners(purchase);

                return {
                    purchaseId,
                    status: purchase.status,
                    transactionHash: purchase.transactionHash,
                    blockNumber: purchase.blockNumber,
                    confirmations,
                    receipt,
                };
            }

            // Still pending
            return {
                purchaseId,
                status: 'pending',
                transactionHash: purchase.transactionHash,
            };
        } catch (error: any) {
            throw new PurchaseError(`Failed to check purchase status: ${error.message}`, 'STATUS_CHECK_FAILED');
        }
    }

    // Get user purchases
    async getUserPurchases(userAddress: string): Promise<Purchase[]> {
        if (!userAddress || !ethers.isAddress(userAddress)) {
            throw new PurchaseError('Invalid user address', 'INVALID_ADDRESS');
        }

        // Filter purchases by user address
        const userPurchases = Array.from(this.purchases.values())
            .filter(purchase => purchase.userAddress.toLowerCase() === userAddress.toLowerCase())
            .sort((a, b) => b.purchasedAt.getTime() - a.purchasedAt.getTime());

        return userPurchases;
    }

    // Validate purchase
    async validatePurchase(purchaseFlow: PurchaseFlow): Promise<PurchaseValidation> {
        const errors: string[] = [];
        const warnings: string[] = [];

        try {
            // Get wallet provider
            const walletProvider = walletService.getCurrentProvider();
            if (!walletProvider) {
                errors.push('Wallet not connected');
                return {
                    isValid: false,
                    errors,
                    warnings,
                    requiredBalance: purchaseFlow.totalCostWei,
                    userBalance: '0',
                    hasInsufficientFunds: true,
                };
            }

            // Get user balance
            const userBalance = await walletProvider.getBalance();
            const userBalanceWei = ethers.parseEther(userBalance).toString();

            // Check sufficient funds
            const hasInsufficientFunds = BigInt(userBalanceWei) < BigInt(purchaseFlow.totalCostWei);
            if (hasInsufficientFunds) {
                errors.push(`Insufficient funds. Required: ${purchaseFlow.totalCostEth} MNT, Available: ${userBalance} MNT`);
            }

            // Check network
            const chainId = walletProvider.getChainId();
            if (chainId !== MANTLE_SEPOLIA_CONFIG.chainId) {
                errors.push('Please switch to Mantle Sepolia network');
            }

            // Check if purchase flow is expired
            if (new Date() > purchaseFlow.expiresAt) {
                errors.push('Purchase flow has expired. Please restart the purchase process.');
            }

            // Add warnings for high gas costs
            const gasPercentage = (BigInt(purchaseFlow.gasEstimate) * 100n) / BigInt(purchaseFlow.priceWei);
            if (gasPercentage > 10n) {
                warnings.push('Gas costs are high relative to purchase price');
            }

            return {
                isValid: errors.length === 0,
                errors,
                warnings,
                requiredBalance: purchaseFlow.totalCostWei,
                userBalance: userBalanceWei,
                hasInsufficientFunds,
            };
        } catch (error: any) {
            errors.push(`Validation failed: ${error.message}`);
            return {
                isValid: false,
                errors,
                warnings,
                requiredBalance: purchaseFlow.totalCostWei,
                userBalance: '0',
                hasInsufficientFunds: true,
            };
        }
    }

    // Estimate gas for purchase
    private async estimateGas(dataset: Dataset, userAddress: string): Promise<GasEstimation> {
        try {
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, CONTRACT_ABI, provider);

            // Get token ID for this dataset - use token_id directly if available
            let tokenId: bigint;
            if (dataset.token_id) {
                tokenId = BigInt(dataset.token_id);
            } else {
                // Fallback to looking up by hash if token_id is not available
                tokenId = await contract.getTokenIdByHash(dataset.session_id);
            }

            // Estimate gas limit for buying 1 license
            const gasLimit = await contract.buyLicense.estimateGas(tokenId, 1, {
                value: dataset.price_wei,
                from: userAddress,
            });

            // Get current gas price
            const feeData = await provider.getFeeData();
            const gasPrice = feeData.gasPrice || ethers.parseUnits('20', 'gwei');

            // Calculate estimated cost
            const estimatedCost = (gasLimit * gasPrice).toString();
            const estimatedCostEth = ethers.formatEther(estimatedCost);

            return {
                gasLimit: gasLimit.toString(),
                gasPrice: gasPrice.toString(),
                maxFeePerGas: feeData.maxFeePerGas?.toString(),
                maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString(),
                estimatedCost,
                estimatedCostEth,
            };
        } catch (error: any) {
            // Fallback gas estimation
            const fallbackGasLimit = '100000';
            const fallbackGasPrice = ethers.parseUnits('20', 'gwei').toString();
            const estimatedCost = (BigInt(fallbackGasLimit) * BigInt(fallbackGasPrice)).toString();

            return {
                gasLimit: fallbackGasLimit,
                gasPrice: fallbackGasPrice,
                estimatedCost,
                estimatedCostEth: ethers.formatEther(estimatedCost),
            };
        }
    }

    // Estimate gas limit for transaction
    private async estimateGasLimit(dataset: Dataset, userAddress: string): Promise<bigint> {
        try {
            const gasEstimation = await this.estimateGas(dataset, userAddress);
            return BigInt(gasEstimation.gasLimit);
        } catch (error) {
            // Return fallback gas limit
            return BigInt('100000');
        }
    }

    // Monitor transaction status
    private async monitorTransaction(txHash: string, purchaseId: string): Promise<void> {
        const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);

        try {
            // Wait for transaction to be mined
            const receipt = await provider.waitForTransaction(txHash, 1, 300000); // 5 minute timeout

            const purchase = this.purchases.get(purchaseId);
            if (purchase && receipt) {
                purchase.status = receipt.status === 1 ? 'confirmed' : 'failed';
                purchase.blockNumber = receipt.blockNumber;
                purchase.gasUsed = receipt.gasUsed.toString();
                purchase.confirmations = 1;

                // If purchase was successful, clear license cache for this user and dataset
                if (purchase.status === 'confirmed') {
                    try {
                        // Clear license cache to force refresh of license status
                        await licenseService.refreshLicenseStatus(purchase.sessionId, purchase.userAddress);
                        console.log('✅ License cache cleared after successful purchase');
                    } catch (error) {
                        console.warn('Failed to clear license cache:', error);
                    }
                }

                this.notifyListeners(purchase);
            }
        } catch (error) {
            // Transaction failed or timed out
            const purchase = this.purchases.get(purchaseId);
            if (purchase) {
                purchase.status = 'failed';
                this.notifyListeners(purchase);
            }
        }
    }

    // Subscribe to purchase updates
    subscribe(listener: (purchase: Purchase) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    // Notify listeners of purchase updates
    private notifyListeners(purchase: Purchase): void {
        this.listeners.forEach(listener => listener(purchase));
    }

    // Generate unique purchase ID
    private generatePurchaseId(): string {
        return `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Clear transaction explorer URL
    getTransactionUrl(txHash: string): string {
        return getTransactionUrl(txHash);
    }

    // Refresh license status after purchase (call this from UI after successful purchase)
    async refreshLicenseAfterPurchase(sessionId: string, userAddress: string): Promise<void> {
        try {
            await licenseService.refreshLicenseStatus(sessionId, userAddress);
            console.log('✅ License status refreshed after purchase');
        } catch (error) {
            console.warn('Failed to refresh license status:', error);
        }
    }

    // Clear expired purchase flows
    clearExpiredFlows(): void {
        const now = new Date();
        for (const [id, flow] of this.purchaseFlows.entries()) {
            if (now > flow.expiresAt) {
                this.purchaseFlows.delete(id);
            }
        }
    }
}

// Global purchase service instance
export const purchaseService = new PurchaseService();

// Cleanup expired flows every 5 minutes
if (typeof window !== 'undefined') {
    setInterval(() => {
        purchaseService.clearExpiredFlows();
    }, 5 * 60 * 1000);
}