/**
 * Purchase Validation and Error Handling
 * Comprehensive validation for purchase transactions with detailed error handling
 */

import { ethers } from 'ethers';
import { walletService } from './wallet-provider';
import { MANTLE_SEPOLIA_CONFIG, CONTRACT_CONFIG } from './blockchain-config';
import { Dataset, PurchaseFlow } from './purchase-service';

// Validation Error Types
export enum ValidationErrorCode {
    WALLET_NOT_CONNECTED = 'WALLET_NOT_CONNECTED',
    INVALID_NETWORK = 'INVALID_NETWORK',
    INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
    INVALID_DATASET = 'INVALID_DATASET',
    DATASET_NOT_FOR_SALE = 'DATASET_NOT_FOR_SALE',
    GAS_ESTIMATION_FAILED = 'GAS_ESTIMATION_FAILED',
    HIGH_GAS_COST = 'HIGH_GAS_COST',
    NETWORK_CONGESTION = 'NETWORK_CONGESTION',
    CONTRACT_NOT_AVAILABLE = 'CONTRACT_NOT_AVAILABLE',
    PURCHASE_FLOW_EXPIRED = 'PURCHASE_FLOW_EXPIRED',
    ALREADY_OWNS_LICENSE = 'ALREADY_OWNS_LICENSE',
    INVALID_PRICE = 'INVALID_PRICE',
    BALANCE_CHECK_FAILED = 'BALANCE_CHECK_FAILED',
    RPC_ERROR = 'RPC_ERROR',
    UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

// Validation Result Interface
export interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
    recommendations: string[];
    canProceed: boolean;
    estimatedGasCost?: string;
    totalCost?: string;
    userBalance?: string;
    hasInsufficientFunds?: boolean;
}

// Validation Error Interface
export interface ValidationError {
    code: ValidationErrorCode;
    message: string;
    details?: any;
    severity: 'critical' | 'high' | 'medium' | 'low';
    userAction?: string;
    retryable: boolean;
}

// Validation Warning Interface
export interface ValidationWarning {
    message: string;
    type: 'gas_cost' | 'network' | 'price' | 'general';
    severity: 'high' | 'medium' | 'low';
    recommendation?: string;
}

// Gas Estimation Result
export interface GasEstimationResult {
    success: boolean;
    gasLimit?: string;
    gasPrice?: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    estimatedCost?: string;
    error?: ValidationError;
    networkCongestion?: 'low' | 'medium' | 'high';
}

// Purchase Validator Class
export class PurchaseValidator {
    private static instance: PurchaseValidator;
    private contractABI = [
        "function balanceOf(address account, uint256 id) external view returns (uint256)",
        "function getTokenIdByHash(string memory sessionHash) external view returns (uint256)",
        "function getDatasetInfo(uint256 tokenId) external view returns (tuple(address creator, uint256 price, uint256 maxSupply, uint256 currentSupply, string sessionHash, bool exists))",
        "function buyLicense(uint256 tokenId, uint256 amount) external payable"
    ];

    static getInstance(): PurchaseValidator {
        if (!PurchaseValidator.instance) {
            PurchaseValidator.instance = new PurchaseValidator();
        }
        return PurchaseValidator.instance;
    }

    // Comprehensive purchase validation
    async validatePurchase(dataset: Dataset, userAddress?: string): Promise<ValidationResult> {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];
        const recommendations: string[] = [];

        try {
            // 1. Validate wallet connection
            const walletValidation = await this.validateWalletConnection(userAddress);
            if (!walletValidation.isValid) {
                errors.push(...walletValidation.errors);
            }

            // 2. Validate network
            const networkValidation = await this.validateNetwork();
            if (!networkValidation.isValid) {
                errors.push(...networkValidation.errors);
            }

            // 3. Validate dataset
            const datasetValidation = this.validateDataset(dataset);
            if (!datasetValidation.isValid) {
                errors.push(...datasetValidation.errors);
            }

            // If critical errors exist, return early
            const criticalErrors = errors.filter(e => e.severity === 'critical');
            if (criticalErrors.length > 0) {
                return {
                    isValid: false,
                    errors,
                    warnings,
                    recommendations,
                    canProceed: false
                };
            }

            // 4. Check if user already owns license
            const address = userAddress || walletService.getState().connection?.address;
            if (address) {
                const ownershipCheck = await this.checkExistingLicense(dataset, address);
                if (ownershipCheck.alreadyOwns) {
                    errors.push({
                        code: ValidationErrorCode.ALREADY_OWNS_LICENSE,
                        message: 'You already own a license for this dataset',
                        severity: 'high',
                        userAction: 'You can download this dataset directly',
                        retryable: false
                    });
                }
            }

            // 5. Validate gas estimation
            const gasEstimation = await this.estimateGas(dataset, address);
            if (!gasEstimation.success && gasEstimation.error) {
                errors.push(gasEstimation.error);
            }

            // 6. Validate balance and funds
            let hasInsufficientFunds = false;
            if (address && gasEstimation.success) {
                const balanceValidation = await this.validateBalance(
                    dataset,
                    address,
                    gasEstimation.estimatedCost || '0'
                );
                if (!balanceValidation.isValid) {
                    errors.push(...balanceValidation.errors);
                    warnings.push(...balanceValidation.warnings);
                    // Check if any error is insufficient funds
                    hasInsufficientFunds = balanceValidation.errors.some(e => e.code === ValidationErrorCode.INSUFFICIENT_FUNDS);
                }
            }

            // 7. Add gas cost warnings
            if (gasEstimation.success && gasEstimation.estimatedCost) {
                const gasWarnings = this.analyzeGasCosts(dataset, gasEstimation);
                warnings.push(...gasWarnings);
            }

            // 8. Network congestion warnings
            if (gasEstimation.networkCongestion === 'high') {
                warnings.push({
                    message: 'Network congestion is high, transaction may take longer to confirm',
                    type: 'network',
                    severity: 'medium',
                    recommendation: 'Consider waiting for lower network activity or increasing gas price'
                });
            }

            // 9. Generate recommendations
            recommendations.push(...this.generateRecommendations(errors, warnings, gasEstimation));

            const canProceed = errors.filter(e => e.severity === 'critical' || e.severity === 'high').length === 0;

            return {
                isValid: errors.length === 0,
                errors,
                warnings,
                recommendations,
                canProceed,
                estimatedGasCost: gasEstimation.estimatedCost,
                totalCost: gasEstimation.estimatedCost ?
                    (BigInt(dataset.price_wei || '0') + BigInt(gasEstimation.estimatedCost)).toString() :
                    undefined,
                userBalance: address ? await this.getUserBalance(address) : undefined,
                hasInsufficientFunds
            };

        } catch (error: any) {
            errors.push({
                code: ValidationErrorCode.UNKNOWN_ERROR,
                message: `Validation failed: ${error.message}`,
                severity: 'critical',
                retryable: true
            });

            return {
                isValid: false,
                errors,
                warnings,
                recommendations,
                canProceed: false,
                hasInsufficientFunds: false
            };
        }
    }

    // Validate purchase flow
    async validatePurchaseFlow(purchaseFlow: PurchaseFlow): Promise<ValidationResult> {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];
        const recommendations: string[] = [];

        // Check if purchase flow is expired
        if (new Date() > purchaseFlow.expiresAt) {
            errors.push({
                code: ValidationErrorCode.PURCHASE_FLOW_EXPIRED,
                message: 'Purchase flow has expired',
                severity: 'critical',
                userAction: 'Please restart the purchase process',
                retryable: true
            });
        }

        // Validate the underlying dataset
        const datasetValidation = await this.validatePurchase(purchaseFlow.dataset, purchaseFlow.userAddress);

        return {
            isValid: errors.length === 0 && datasetValidation.isValid,
            errors: [...errors, ...datasetValidation.errors],
            warnings: [...warnings, ...datasetValidation.warnings],
            recommendations: [...recommendations, ...datasetValidation.recommendations],
            canProceed: errors.length === 0 && datasetValidation.canProceed,
            estimatedGasCost: purchaseFlow.gasEstimate,
            totalCost: purchaseFlow.totalCostWei,
            userBalance: datasetValidation.userBalance
        };
    }

    // Validate wallet connection
    private async validateWalletConnection(userAddress?: string): Promise<{ isValid: boolean; errors: ValidationError[] }> {
        const errors: ValidationError[] = [];

        const walletState = walletService.getState();

        if (!walletState.connection?.isConnected) {
            errors.push({
                code: ValidationErrorCode.WALLET_NOT_CONNECTED,
                message: 'Wallet is not connected',
                severity: 'critical',
                userAction: 'Please connect your wallet to continue',
                retryable: true
            });
        }

        if (!userAddress && !walletState.connection?.address) {
            errors.push({
                code: ValidationErrorCode.WALLET_NOT_CONNECTED,
                message: 'No wallet address available',
                severity: 'critical',
                userAction: 'Please connect your wallet',
                retryable: true
            });
        }

        return { isValid: errors.length === 0, errors };
    }

    // Validate network
    private async validateNetwork(): Promise<{ isValid: boolean; errors: ValidationError[] }> {
        const errors: ValidationError[] = [];

        const walletState = walletService.getState();
        const currentChainId = walletState.connection?.chainId;

        if (currentChainId !== MANTLE_SEPOLIA_CONFIG.chainId) {
            errors.push({
                code: ValidationErrorCode.INVALID_NETWORK,
                message: `Please switch to Mantle Sepolia network (Chain ID: ${MANTLE_SEPOLIA_CONFIG.chainId})`,
                severity: 'critical',
                userAction: 'Switch network in your wallet',
                retryable: true,
                details: {
                    currentChainId,
                    requiredChainId: MANTLE_SEPOLIA_CONFIG.chainId
                }
            });
        }

        return { isValid: errors.length === 0, errors };
    }

    // Validate dataset
    private validateDataset(dataset: Dataset): { isValid: boolean; errors: ValidationError[] } {
        const errors: ValidationError[] = [];

        if (!dataset) {
            errors.push({
                code: ValidationErrorCode.INVALID_DATASET,
                message: 'Dataset is required',
                severity: 'critical',
                retryable: false
            });
            return { isValid: false, errors };
        }

        if (!dataset.session_id) {
            errors.push({
                code: ValidationErrorCode.INVALID_DATASET,
                message: 'Dataset session ID is missing',
                severity: 'critical',
                retryable: false
            });
        }

        if (!dataset.price_wei || dataset.price_wei === '0') {
            errors.push({
                code: ValidationErrorCode.DATASET_NOT_FOR_SALE,
                message: 'This dataset is not available for purchase',
                severity: 'critical',
                retryable: false
            });
        }

        // Validate price format
        if (dataset.price_wei) {
            try {
                BigInt(dataset.price_wei);
            } catch {
                errors.push({
                    code: ValidationErrorCode.INVALID_PRICE,
                    message: 'Dataset price format is invalid',
                    severity: 'critical',
                    retryable: false
                });
            }
        }

        return { isValid: errors.length === 0, errors };
    }

    // Check if user already owns license
    private async checkExistingLicense(dataset: Dataset, userAddress: string): Promise<{ alreadyOwns: boolean }> {
        try {
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, this.contractABI, provider);

            // Use the token_id directly from the dataset if available
            if (!dataset.token_id) {
                // If no token_id, the dataset isn't tokenized yet
                return { alreadyOwns: false };
            }

            // Check if user has license (balance > 0)
            const balance = await contract.balanceOf(userAddress, dataset.token_id);
            return { alreadyOwns: balance > 0n };
        } catch (error) {
            // If we can't check, assume they don't own it
            return { alreadyOwns: false };
        }
    }

    // Estimate gas for transaction
    private async estimateGas(dataset: Dataset, userAddress?: string): Promise<GasEstimationResult> {
        try {
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, this.contractABI, provider);

            if (!userAddress) {
                return {
                    success: false,
                    error: {
                        code: ValidationErrorCode.GAS_ESTIMATION_FAILED,
                        message: 'User address required for gas estimation',
                        severity: 'high',
                        retryable: true
                    }
                };
            }

            // Use the token_id directly from the dataset if available
            if (!dataset.token_id) {
                return {
                    success: false,
                    error: {
                        code: ValidationErrorCode.INVALID_DATASET,
                        message: 'Dataset not tokenized yet - NFT creation in progress',
                        severity: 'medium',
                        retryable: true
                    }
                };
            }

            // Estimate gas limit for buying 1 license
            const gasLimit = await contract.buyLicense.estimateGas(dataset.token_id, 1, {
                value: dataset.price_wei,
                from: userAddress
            });

            // Get current gas price
            const feeData = await provider.getFeeData();
            const gasPrice = feeData.gasPrice || ethers.parseUnits('20', 'gwei');

            // Calculate estimated cost
            const estimatedCost = (gasLimit * gasPrice).toString();

            // Determine network congestion based on gas price
            const gasPriceGwei = Number(ethers.formatUnits(gasPrice, 'gwei'));
            let networkCongestion: 'low' | 'medium' | 'high' = 'low';
            if (gasPriceGwei > 50) networkCongestion = 'high';
            else if (gasPriceGwei > 20) networkCongestion = 'medium';

            return {
                success: true,
                gasLimit: gasLimit.toString(),
                gasPrice: gasPrice.toString(),
                maxFeePerGas: feeData.maxFeePerGas?.toString(),
                maxPriorityFeePerGas: feeData.maxPriorityFeePerGas?.toString(),
                estimatedCost,
                networkCongestion
            };

        } catch (error: any) {
            let errorCode = ValidationErrorCode.GAS_ESTIMATION_FAILED;
            let message = 'Failed to estimate gas costs';
            let userAction = 'Try again or contact support';

            // Handle specific error types
            if (error.code === 'NETWORK_ERROR') {
                errorCode = ValidationErrorCode.RPC_ERROR;
                message = 'Network connection failed';
                userAction = 'Check your internet connection and try again';
            } else if (error.message?.includes('insufficient funds')) {
                errorCode = ValidationErrorCode.INSUFFICIENT_FUNDS;
                message = 'Insufficient funds for gas estimation';
                userAction = 'Add more MNT to your wallet';
            } else if (error.message?.includes('contract')) {
                errorCode = ValidationErrorCode.CONTRACT_NOT_AVAILABLE;
                message = 'Smart contract is not available';
                userAction = 'Try again later or contact support';
            } else if (error.message?.includes('execution reverted')) {
                // This could be because the dataset doesn't exist on blockchain yet
                errorCode = ValidationErrorCode.INVALID_DATASET;
                message = 'Dataset verification in progress - please try again in a moment';
                userAction = 'Wait for blockchain confirmation and try again';
            }

            return {
                success: false,
                error: {
                    code: errorCode,
                    message,
                    severity: errorCode === ValidationErrorCode.INVALID_DATASET ? 'medium' : 'high',
                    userAction,
                    retryable: true,
                    details: error
                }
            };
        }
    }

    // Validate user balance
    private async validateBalance(
        dataset: Dataset,
        userAddress: string,
        gasEstimate: string
    ): Promise<{ isValid: boolean; errors: ValidationError[]; warnings: ValidationWarning[] }> {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];

        try {
            const balance = await this.getUserBalance(userAddress);
            const balanceWei = ethers.parseEther(balance);
            const totalCost = BigInt(dataset.price_wei || '0') + BigInt(gasEstimate);

            if (balanceWei < totalCost) {
                const shortfall = totalCost - balanceWei;
                const shortfallEth = ethers.formatEther(shortfall);

                errors.push({
                    code: ValidationErrorCode.INSUFFICIENT_FUNDS,
                    message: `Insufficient funds. You need ${shortfallEth} more MNT`,
                    severity: 'critical',
                    userAction: 'Add more MNT to your wallet',
                    retryable: true,
                    details: {
                        required: ethers.formatEther(totalCost),
                        available: balance,
                        shortfall: shortfallEth
                    }
                });
            } else {
                // Check if balance is close to total cost (less than 10% buffer)
                const buffer = totalCost / 10n; // 10% buffer
                if (balanceWei < totalCost + buffer) {
                    warnings.push({
                        message: 'Your balance is close to the total cost. Consider adding more MNT for future transactions',
                        type: 'general',
                        severity: 'low',
                        recommendation: 'Add more MNT to your wallet for a buffer'
                    });
                }
            }

        } catch (error: any) {
            errors.push({
                code: ValidationErrorCode.BALANCE_CHECK_FAILED,
                message: 'Failed to check wallet balance',
                severity: 'high',
                userAction: 'Try refreshing your wallet connection',
                retryable: true,
                details: error
            });
        }

        return { isValid: errors.length === 0, errors, warnings };
    }

    // Get user balance
    private async getUserBalance(userAddress: string): Promise<string> {
        try {
            const provider = walletService.getCurrentProvider();
            if (provider) {
                return await provider.getBalance();
            }

            // Fallback to direct RPC call
            const rpcProvider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const balance = await rpcProvider.getBalance(userAddress);
            return ethers.formatEther(balance);
        } catch (error) {
            throw new Error('Failed to get user balance');
        }
    }

    // Analyze gas costs and generate warnings
    private analyzeGasCosts(dataset: Dataset, gasEstimation: GasEstimationResult): ValidationWarning[] {
        const warnings: ValidationWarning[] = [];

        if (!gasEstimation.estimatedCost || !dataset.price_wei) {
            return warnings;
        }

        const gasPercentage = (BigInt(gasEstimation.estimatedCost) * 100n) / BigInt(dataset.price_wei);

        if (gasPercentage > 50n) {
            warnings.push({
                message: 'Gas costs are very high relative to the purchase price',
                type: 'gas_cost',
                severity: 'high',
                recommendation: 'Consider waiting for lower network congestion'
            });
        } else if (gasPercentage > 20n) {
            warnings.push({
                message: 'Gas costs are high relative to the purchase price',
                type: 'gas_cost',
                severity: 'medium',
                recommendation: 'You may want to wait for lower gas prices'
            });
        }

        return warnings;
    }

    // Generate recommendations based on errors and warnings
    private generateRecommendations(
        errors: ValidationError[],
        warnings: ValidationWarning[],
        gasEstimation: GasEstimationResult
    ): string[] {
        const recommendations: string[] = [];

        // Add error-specific recommendations
        errors.forEach(error => {
            if (error.userAction) {
                recommendations.push(error.userAction);
            }
        });

        // Add warning-specific recommendations
        warnings.forEach(warning => {
            if (warning.recommendation) {
                recommendations.push(warning.recommendation);
            }
        });

        // Add general recommendations
        if (gasEstimation.networkCongestion === 'high') {
            recommendations.push('Consider transacting during off-peak hours for lower gas costs');
        }

        if (warnings.some(w => w.type === 'gas_cost')) {
            recommendations.push('Monitor gas prices using tools like GasTracker for optimal timing');
        }

        // Remove duplicates
        return [...new Set(recommendations)];
    }
}

// Export singleton instance
export const purchaseValidator = PurchaseValidator.getInstance();

// Helper function for quick validation
export async function validatePurchaseQuick(dataset: Dataset, userAddress?: string): Promise<boolean> {
    try {
        const result = await purchaseValidator.validatePurchase(dataset, userAddress);
        return result.canProceed;
    } catch {
        return false;
    }
}

// Helper function to get user-friendly error messages
export function getErrorMessage(error: ValidationError): string {
    const baseMessage = error.message;
    const actionMessage = error.userAction ? ` ${error.userAction}` : '';
    return `${baseMessage}.${actionMessage}`;
}

// Helper function to format validation results for UI
export function formatValidationForUI(result: ValidationResult): {
    canProceed: boolean;
    criticalErrors: string[];
    warnings: string[];
    recommendations: string[];
} {
    const criticalErrors = result.errors
        .filter(e => e.severity === 'critical' || e.severity === 'high')
        .map(getErrorMessage);

    const warnings = result.warnings.map(w => w.message);

    return {
        canProceed: result.canProceed,
        criticalErrors,
        warnings,
        recommendations: result.recommendations
    };
}