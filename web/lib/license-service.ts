/**
 * License Service
 * Handles license ownership checking, access control, and download permissions
 */

import { ethers } from 'ethers';
import { MANTLE_SEPOLIA_CONFIG, CONTRACT_CONFIG } from './blockchain-config';
import { walletService } from './wallet-provider';
import { supabase } from './supabase';

// License Ownership Interface
export interface LicenseOwnership {
    sessionId: string;
    userAddress: string;
    hasLicense: boolean;
    purchaseDate?: Date;
    transactionHash?: string;
    blockNumber?: number;
}

// Access Control Result
export interface AccessControlResult {
    hasAccess: boolean;
    reason: string;
    licenseOwnership?: LicenseOwnership;
    downloadUrl?: string;
}

// License Check Result
export interface LicenseCheckResult {
    sessionId: string;
    userAddress: string;
    hasLicense: boolean;
    isLoading: boolean;
    error?: string;
    lastChecked: Date;
}

// Smart Contract ABI for license checking
const LICENSE_CONTRACT_ABI = [
    "function balanceOf(address account, uint256 id) external view returns (uint256)",
    "function getTokenIdByHash(string memory sessionHash) external view returns (uint256)",
    "function getDatasetInfo(uint256 tokenId) external view returns (tuple(address creator, uint256 price, uint256 maxSupply, uint256 currentSupply, string sessionHash, bool exists))",
    "event LicensePurchased(uint256 indexed tokenId, address indexed buyer, uint256 amount, uint256 totalPrice)"
];

// License Service Implementation
export class LicenseService {
    private licenseCache: Map<string, LicenseCheckResult> = new Map();
    private cacheExpiry = 5 * 60 * 1000; // 5 minutes
    private listeners: Array<(result: LicenseCheckResult) => void> = [];
    private pendingChecks: Map<string, Promise<LicenseOwnership>> = new Map();
    private rateLimitResetTime = 0;

    // Check if user has license for a dataset
    async checkLicenseOwnership(sessionIdOrTokenId: string, userAddress?: string): Promise<LicenseOwnership> {
        try {
            // Use provided address or get from wallet
            const address = userAddress || walletService.getState().connection?.address;
            if (!address) {
                return {
                    sessionId: sessionIdOrTokenId,
                    userAddress: '',
                    hasLicense: false,
                };
            }

            // Check if we're rate limited
            if (Date.now() < this.rateLimitResetTime) {
                const waitTime = Math.ceil((this.rateLimitResetTime - Date.now()) / 1000);
                console.warn(`⏱️ Rate limited, waiting ${waitTime}s before retrying`);
                throw new Error(`Rate limited. Please wait ${waitTime} seconds.`);
            }

            // Check cache first
            const cacheKey = `${address.toLowerCase()}_${sessionIdOrTokenId}`;
            const cached = this.licenseCache.get(cacheKey);
            if (cached && !this.isCacheExpired(cached.lastChecked)) {
                console.log('✅ Using cached license check result');
                return {
                    sessionId: sessionIdOrTokenId,
                    userAddress: address,
                    hasLicense: cached.hasLicense,
                };
            }

            // Check if there's already a pending check for this key
            const pendingCheck = this.pendingChecks.get(cacheKey);
            if (pendingCheck) {
                console.log('⏳ Reusing pending license check');
                return pendingCheck;
            }

            // Start new check and store promise to deduplicate concurrent requests
            const checkPromise = this.performLicenseCheck(sessionIdOrTokenId, address, cacheKey);
            this.pendingChecks.set(cacheKey, checkPromise);

            try {
                const result = await checkPromise;
                return result;
            } finally {
                this.pendingChecks.delete(cacheKey);
            }
        } catch (error: any) {
            console.error('Failed to check license ownership:', error?.message || error);
            console.error('Full error details:', error);

            const address = userAddress || walletService.getState().connection?.address || '';
            const result: LicenseCheckResult = {
                sessionId: sessionIdOrTokenId,
                userAddress: address,
                hasLicense: false,
                isLoading: false,
                error: error.message,
                lastChecked: new Date(),
            };

            // Cache error result briefly
            const cacheKey = `${address.toLowerCase()}_${sessionIdOrTokenId}`;
            this.licenseCache.set(cacheKey, result);

            return {
                sessionId: sessionIdOrTokenId,
                userAddress: address,
                hasLicense: false,
            };
        }
    }

    // Perform the actual license check (separated for deduplication)
    private async performLicenseCheck(sessionIdOrTokenId: string, address: string, cacheKey: string): Promise<LicenseOwnership> {
        try {

            // First check if user is the creator by querying the database
            if (!supabase) {
                console.warn('⚠️ Supabase client not initialized, skipping creator check');
                // Continue to blockchain check
            }

            // Try to find session by session_id first, then by token_id
            let session = supabase ? await supabase
                .from('sessions')
                .select('token_id, session_id, wallet')
                .eq('session_id', sessionIdOrTokenId)
                .single() : { data: null, error: new Error('Supabase not initialized') };

            if (session.error && supabase) {
                session = await supabase
                    .from('sessions')
                    .select('token_id, session_id, wallet')
                    .eq('token_id', sessionIdOrTokenId)
                    .single();
            }

            // Check if user is the creator
            if (session.data && session.data.wallet && session.data.wallet.toLowerCase() === address.toLowerCase()) {
                console.log('✅ User is the creator of this dataset, granting license access');

                // Update cache
                const result: LicenseCheckResult = {
                    sessionId: sessionIdOrTokenId,
                    userAddress: address,
                    hasLicense: true,
                    isLoading: false,
                    lastChecked: new Date(),
                };
                this.licenseCache.set(cacheKey, result);
                this.notifyListeners(result);

                return {
                    sessionId: sessionIdOrTokenId,
                    userAddress: address,
                    hasLicense: true,
                };
            }

            // If not the creator or session not found, check blockchain license
            // Query blockchain
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, LICENSE_CONTRACT_ABI, provider);

            // Determine if input is a token ID or session ID
            let tokenId: bigint;
            try {
                // First, try to use it as a token ID directly (if it's a large number)
                if (sessionIdOrTokenId.length > 20) {
                    tokenId = BigInt(sessionIdOrTokenId);
                } else {
                    // Otherwise, treat it as a session ID and look up the token ID
                    tokenId = await contract.getTokenIdByHash(sessionIdOrTokenId);
                }
            } catch (error: any) {
                // Check for rate limit error
                if (error?.message?.includes('429') || error?.code === 'RATE_LIMIT' || error?.status === 429) {
                    console.error('🚫 Rate limit hit on RPC endpoint');
                    this.rateLimitResetTime = Date.now() + 10000; // Wait 10 seconds
                    throw new Error('Rate limited by RPC endpoint. Please wait a moment.');
                }
                // If we can't get token ID, the dataset doesn't exist
                console.warn('Failed to get token ID, dataset may not exist:', error);
                return {
                    sessionId: sessionIdOrTokenId,
                    userAddress: address,
                    hasLicense: false,
                };
            }

            // Check if user has license (balance > 0)
            let balance: bigint;
            try {
                balance = await contract.balanceOf(address, tokenId);
            } catch (error: any) {
                // Check for rate limit error
                if (error?.message?.includes('429') || error?.code === 'RATE_LIMIT' || error?.status === 429) {
                    console.error('🚫 Rate limit hit on RPC endpoint');
                    this.rateLimitResetTime = Date.now() + 10000; // Wait 10 seconds
                    throw new Error('Rate limited by RPC endpoint. Please wait a moment.');
                }
                throw error;
            }
            const hasLicense = balance > BigInt(0);

            let purchaseDate: Date | undefined;
            let transactionHash: string | undefined;
            let blockNumber: number | undefined;

            // If user has license, try to get additional info from events
            if (hasLicense) {
                try {
                    // Try to find purchase transaction from events (optional)
                    transactionHash = await this.findPurchaseTransaction(address, tokenId.toString());
                } catch (error) {
                    // Additional info is optional, continue without it
                    console.warn('Failed to get additional license info:', error);
                }
            }

            // Update cache
            const result: LicenseCheckResult = {
                sessionId: sessionIdOrTokenId,
                userAddress: address,
                hasLicense,
                isLoading: false,
                lastChecked: new Date(),
            };
            this.licenseCache.set(cacheKey, result);

            // Notify listeners
            this.notifyListeners(result);

            return {
                sessionId: sessionIdOrTokenId,
                userAddress: address,
                hasLicense,
                purchaseDate,
                transactionHash,
                blockNumber,
            };
        } catch (error: any) {
            // Check for rate limit error
            if (error?.message?.includes('429') || error?.code === 'RATE_LIMIT' || error?.status === 429) {
                console.error('🚫 Rate limit hit on RPC endpoint');
                this.rateLimitResetTime = Date.now() + 10000; // Wait 10 seconds
                throw new Error('Rate limited by RPC endpoint. Please wait a moment.');
            }
            // Re-throw to be handled by checkLicenseOwnership
            throw error;
        }
    }

    // Check access control for dataset download
    async checkDownloadAccess(sessionIdOrTokenId: string, userAddress?: string): Promise<AccessControlResult> {
        try {
            // Check license ownership
            const ownership = await this.checkLicenseOwnership(sessionIdOrTokenId, userAddress);

            if (!ownership.userAddress) {
                return {
                    hasAccess: false,
                    reason: 'Please connect your wallet to check access',
                };
            }

            if (!ownership.hasLicense) {
                return {
                    hasAccess: false,
                    reason: 'You need to purchase a license to download this dataset',
                    licenseOwnership: ownership,
                };
            }

            // Generate download URL (this would typically be a signed URL from your backend)
            const downloadUrl = await this.generateDownloadUrl(sessionIdOrTokenId, ownership.userAddress);

            return {
                hasAccess: true,
                reason: 'Access granted - you own a license for this dataset',
                licenseOwnership: ownership,
                downloadUrl,
            };
        } catch (error: any) {
            return {
                hasAccess: false,
                reason: `Failed to check access: ${error.message}`,
            };
        }
    }

    // Get all licenses owned by a user
    async getUserLicenses(userAddress?: string): Promise<LicenseOwnership[]> {
        try {
            const address = userAddress || walletService.getState().connection?.address;
            if (!address) {
                return [];
            }

            // This would typically query your backend API or index blockchain events
            // For now, we'll return cached results
            const userLicenses: LicenseOwnership[] = [];

            for (const [cacheKey, result] of this.licenseCache.entries()) {
                if (result.userAddress.toLowerCase() === address.toLowerCase() && result.hasLicense) {
                    userLicenses.push({
                        sessionId: result.sessionId,
                        userAddress: result.userAddress,
                        hasLicense: result.hasLicense,
                    });
                }
            }

            return userLicenses;
        } catch (error: any) {
            console.error('Failed to get user licenses:', error);
            return [];
        }
    }

    // Batch check multiple licenses
    async batchCheckLicenses(sessionIds: string[], userAddress?: string): Promise<Map<string, LicenseOwnership>> {
        const results = new Map<string, LicenseOwnership>();

        // Process in parallel but limit concurrency
        const batchSize = 5;
        for (let i = 0; i < sessionIds.length; i += batchSize) {
            const batch = sessionIds.slice(i, i + batchSize);
            const batchPromises = batch.map(sessionId =>
                this.checkLicenseOwnership(sessionId, userAddress)
                    .then(result => ({ sessionId, result }))
                    .catch(error => ({ sessionId, result: { sessionId, userAddress: userAddress || '', hasLicense: false } }))
            );

            const batchResults = await Promise.all(batchPromises);
            batchResults.forEach(({ sessionId, result }) => {
                results.set(sessionId, result);
            });
        }

        return results;
    }

    // Refresh license status (bypass cache)
    async refreshLicenseStatus(sessionIdOrTokenId: string, userAddress?: string): Promise<LicenseOwnership> {
        const address = userAddress || walletService.getState().connection?.address;
        if (address) {
            const cacheKey = `${address.toLowerCase()}_${sessionIdOrTokenId}`;
            this.licenseCache.delete(cacheKey);
        }

        return this.checkLicenseOwnership(sessionIdOrTokenId, userAddress);
    }

    // Subscribe to license updates
    subscribe(listener: (result: LicenseCheckResult) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    // Clear cache for user
    clearUserCache(userAddress: string): void {
        const addressLower = userAddress.toLowerCase();
        for (const [key] of this.licenseCache.entries()) {
            if (key.startsWith(addressLower)) {
                this.licenseCache.delete(key);
            }
        }
    }

    // Clear all cache
    clearCache(): void {
        this.licenseCache.clear();
    }

    // Private helper methods

    private isCacheExpired(lastChecked: Date): boolean {
        return Date.now() - lastChecked.getTime() > this.cacheExpiry;
    }

    private async findPurchaseTransaction(
        userAddress: string,
        tokenId: string
    ): Promise<string | undefined> {
        try {
            const provider = new ethers.JsonRpcProvider(MANTLE_SEPOLIA_CONFIG.rpcUrl);
            const contract = new ethers.Contract(CONTRACT_CONFIG.address, LICENSE_CONTRACT_ABI, provider);

            // Query recent events for this user and token
            const currentBlock = await provider.getBlockNumber();
            const fromBlock = Math.max(0, currentBlock - 10000); // Look back 10k blocks

            const filter = contract.filters.LicensePurchased(tokenId, userAddress);
            const events = await contract.queryFilter(filter, fromBlock, 'latest');

            if (events.length > 0) {
                // Return the most recent purchase
                return events[events.length - 1].transactionHash;
            }

            return undefined;
        } catch (error) {
            console.warn('Failed to find purchase transaction:', error);
            return undefined;
        }
    }

    private async generateDownloadUrl(sessionIdOrTokenId: string, userAddress: string): Promise<string> {
        try {
            // This would typically call your backend API to generate a signed download URL
            // For now, we'll return a placeholder URL
            const response = await fetch('/api/dataset/download', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    sessionId: sessionIdOrTokenId,
                    userAddress,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to generate download URL');
            }

            const data = await response.json();
            return data.downloadUrl;
        } catch (error) {
            // Fallback to direct download endpoint
            return `/api/dataset/${sessionIdOrTokenId}/download?address=${userAddress}`;
        }
    }

    private notifyListeners(result: LicenseCheckResult): void {
        this.listeners.forEach(listener => {
            try {
                listener(result);
            } catch (error) {
                console.error('Error in license listener:', error);
            }
        });
    }
}

// Global license service instance
export const licenseService = new LicenseService();

// React hook for license checking
export function useLicenseCheck(sessionIdOrTokenId: string, userAddress?: string) {
    const [result, setResult] = useState<LicenseCheckResult>({
        sessionId: sessionIdOrTokenId,
        userAddress: userAddress || '',
        hasLicense: false,
        isLoading: true,
        lastChecked: new Date(),
    });

    useEffect(() => {
        let mounted = true;

        const checkLicense = async () => {
            try {
                setResult(prev => ({ ...prev, isLoading: true, error: undefined }));

                const ownership = await licenseService.checkLicenseOwnership(sessionIdOrTokenId, userAddress);

                if (mounted) {
                    setResult({
                        sessionId: sessionIdOrTokenId,
                        userAddress: ownership.userAddress,
                        hasLicense: ownership.hasLicense,
                        isLoading: false,
                        lastChecked: new Date(),
                    });
                }
            } catch (error: any) {
                if (mounted) {
                    setResult(prev => ({
                        ...prev,
                        isLoading: false,
                        error: error.message,
                        lastChecked: new Date(),
                    }));
                }
            }
        };

        checkLicense();

        // Subscribe to updates
        const unsubscribe = licenseService.subscribe((update) => {
            if (update.sessionId === sessionIdOrTokenId && update.userAddress === (userAddress || result.userAddress)) {
                setResult(update);
            }
        });

        return () => {
            mounted = false;
            unsubscribe();
        };
    }, [sessionIdOrTokenId, userAddress]);

    const refresh = () => {
        licenseService.refreshLicenseStatus(sessionIdOrTokenId, userAddress);
    };

    return { ...result, refresh };
}

// React hook for download access
export function useDownloadAccess(sessionIdOrTokenId: string, userAddress?: string) {
    const [result, setResult] = useState<AccessControlResult>({
        hasAccess: false,
        reason: 'Checking access...',
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const checkAccess = async () => {
            try {
                setIsLoading(true);
                const accessResult = await licenseService.checkDownloadAccess(sessionIdOrTokenId, userAddress);

                if (mounted) {
                    setResult(accessResult);
                }
            } catch (error: any) {
                if (mounted) {
                    setResult({
                        hasAccess: false,
                        reason: `Failed to check access: ${error.message}`,
                    });
                }
            } finally {
                if (mounted) {
                    setIsLoading(false);
                }
            }
        };

        checkAccess();

        return () => {
            mounted = false;
        };
    }, [sessionIdOrTokenId, userAddress]);

    const refresh = async () => {
        setIsLoading(true);
        try {
            const accessResult = await licenseService.checkDownloadAccess(sessionIdOrTokenId, userAddress);
            setResult(accessResult);
        } catch (error: any) {
            setResult({
                hasAccess: false,
                reason: `Failed to check access: ${error.message}`,
            });
        } finally {
            setIsLoading(false);
        }
    };

    return { ...result, isLoading, refresh };
}

// Import React hooks
import { useState, useEffect } from 'react';