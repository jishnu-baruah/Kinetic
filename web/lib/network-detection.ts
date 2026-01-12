/**
 * Network Detection Service
 * Handles automatic network detection and switching logic
 */

import { walletService, WalletError } from './wallet-provider';
import { MANTLE_SEPOLIA_CONFIG } from './blockchain-config';

export interface NetworkDetectionOptions {
    autoSwitch?: boolean;
    showPrompt?: boolean;
    onNetworkMismatch?: (currentChainId: number, requiredChainId: number) => void;
    onSwitchSuccess?: () => void;
    onSwitchError?: (error: WalletError) => void;
}

export class NetworkDetectionService {
    private isDetecting = false;
    private listeners: Array<(isCorrectNetwork: boolean) => void> = [];

    // Start network detection
    startDetection(options: NetworkDetectionOptions = {}): () => void {
        if (this.isDetecting) {
            console.warn('Network detection is already running');
            return () => { };
        }

        this.isDetecting = true;

        // Initial check
        this.checkNetwork(options);

        // Listen for wallet state changes
        const unsubscribe = walletService.subscribe((state) => {
            if (state.connection) {
                this.checkNetwork(options);
            }
        });

        // Listen for chain changes
        const handleChainChanged = () => {
            this.checkNetwork(options);
        };

        window.addEventListener('walletChainChanged', handleChainChanged);

        // Return cleanup function
        return () => {
            this.isDetecting = false;
            unsubscribe();
            window.removeEventListener('walletChainChanged', handleChainChanged);
        };
    }

    // Check current network and handle mismatch
    private async checkNetwork(options: NetworkDetectionOptions): Promise<void> {
        const state = walletService.getState();

        if (!state.connection) {
            return;
        }

        const currentChainId = state.connection.chainId;
        const requiredChainId = MANTLE_SEPOLIA_CONFIG.chainId;
        const isCorrectNetwork = currentChainId === requiredChainId;

        // Notify listeners
        this.notifyListeners(isCorrectNetwork);

        if (!isCorrectNetwork) {
            // Call mismatch callback
            options.onNetworkMismatch?.(currentChainId, requiredChainId);

            // Auto-switch if enabled
            if (options.autoSwitch) {
                try {
                    await walletService.switchNetwork(requiredChainId);
                    options.onSwitchSuccess?.();
                } catch (error) {
                    options.onSwitchError?.(error as WalletError);
                }
            }
        }
    }

    // Subscribe to network status changes
    subscribe(listener: (isCorrectNetwork: boolean) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    // Get current network status
    getCurrentNetworkStatus(): {
        isConnected: boolean;
        isCorrectNetwork: boolean;
        currentChainId: number | null;
        requiredChainId: number;
        networkName: string;
    } {
        const state = walletService.getState();
        const currentChainId = state.connection?.chainId ?? null;
        const isCorrectNetwork = currentChainId === MANTLE_SEPOLIA_CONFIG.chainId;

        return {
            isConnected: !!state.connection,
            isCorrectNetwork,
            currentChainId,
            requiredChainId: MANTLE_SEPOLIA_CONFIG.chainId,
            networkName: this.getNetworkName(currentChainId),
        };
    }

    // Get network name by chain ID
    private getNetworkName(chainId: number | null): string {
        if (!chainId) return 'Unknown';

        switch (chainId) {
            case 1:
                return 'Ethereum Mainnet';
            case 5:
                return 'Goerli Testnet';
            case 11155111:
                return 'Sepolia Testnet';
            case 137:
                return 'Polygon Mainnet';
            case 80001:
                return 'Polygon Mumbai';
            case 5000:
                return 'Mantle Mainnet';
            case 5003:
                return 'Mantle Sepolia';
            default:
                return `Unknown Network (${chainId})`;
        }
    }

    // Manually trigger network switch
    async switchToMantleSepolia(): Promise<void> {
        if (!walletService.isConnected()) {
            throw new WalletError('Wallet not connected', 'NOT_CONNECTED');
        }

        await walletService.switchNetwork(MANTLE_SEPOLIA_CONFIG.chainId);
    }

    // Check if network switching is supported
    isNetworkSwitchSupported(): boolean {
        return typeof window !== 'undefined' && !!window.ethereum;
    }

    private notifyListeners(isCorrectNetwork: boolean): void {
        this.listeners.forEach(listener => listener(isCorrectNetwork));
    }
}

// Global network detection service instance
export const networkDetectionService = new NetworkDetectionService();

// Utility functions
export function isCorrectNetwork(chainId: number | null): boolean {
    return chainId === MANTLE_SEPOLIA_CONFIG.chainId;
}

export function getNetworkMismatchMessage(currentChainId: number): string {
    const currentName = networkDetectionService['getNetworkName'](currentChainId);
    return `You're connected to ${currentName}. Please switch to ${MANTLE_SEPOLIA_CONFIG.name} to continue.`;
}

export function shouldPromptNetworkSwitch(chainId: number | null): boolean {
    return chainId !== null && !isCorrectNetwork(chainId);
}

// React hook for network detection
export function useNetworkDetection(options: NetworkDetectionOptions = {}) {
    const [isCorrectNetwork, setIsCorrectNetwork] = useState(true);
    const [isDetecting, setIsDetecting] = useState(false);

    useEffect(() => {
        setIsDetecting(true);

        const cleanup = networkDetectionService.startDetection({
            ...options,
            onNetworkMismatch: (currentChainId, requiredChainId) => {
                setIsCorrectNetwork(false);
                options.onNetworkMismatch?.(currentChainId, requiredChainId);
            },
            onSwitchSuccess: () => {
                setIsCorrectNetwork(true);
                options.onSwitchSuccess?.();
            },
            onSwitchError: options.onSwitchError,
        });

        const unsubscribe = networkDetectionService.subscribe(setIsCorrectNetwork);

        setIsDetecting(false);

        return () => {
            cleanup();
            unsubscribe();
        };
    }, []);

    return {
        isCorrectNetwork,
        isDetecting,
        switchToMantleSepolia: networkDetectionService.switchToMantleSepolia.bind(networkDetectionService),
        getCurrentStatus: networkDetectionService.getCurrentNetworkStatus.bind(networkDetectionService),
    };
}

// Import useState for the hook
import { useState, useEffect } from 'react';