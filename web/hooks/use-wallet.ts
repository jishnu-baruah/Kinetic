/**
 * React Hook for Wallet Integration
 * Provides wallet state management and actions for React components
 */

import { useState, useEffect, useCallback } from 'react';
import {
    walletService,
    WalletState,
    WalletConnection,
    WalletProviderType,
    WalletError
} from '@/lib/wallet-provider';
import { MANTLE_SEPOLIA_CONFIG } from '@/lib/blockchain-config';

export interface UseWalletReturn {
    // State
    connection: WalletConnection | null;
    balance: string;
    isConnecting: boolean;
    error: string | null;
    isConnected: boolean;
    isCorrectNetwork: boolean;

    // Actions
    connect: (providerType?: WalletProviderType) => Promise<void>;
    disconnect: () => Promise<void>;
    switchToMantleSepolia: () => Promise<void>;
    refreshBalance: () => Promise<void>;
    clearError: () => void;

    // Utilities
    getAvailableProviders: () => Array<{ type: WalletProviderType; name: string; available: boolean }>;
    formatAddress: (address: string) => string;
}

export function useWallet(): UseWalletReturn {
    const [state, setState] = useState<WalletState>(walletService.getState());

    // Subscribe to wallet service state changes
    useEffect(() => {
        const unsubscribe = walletService.subscribe(setState);
        return unsubscribe;
    }, []);

    // Listen for wallet events (account/chain changes)
    useEffect(() => {
        const handleAccountChanged = (event: CustomEvent) => {
            // Refresh the wallet state when account changes
            if (walletService.isConnected()) {
                walletService.refreshBalance();
            }
        };

        const handleChainChanged = async (event: CustomEvent) => {
            // Update state when chain changes
            setState(walletService.getState());

            // If we're now on the correct network, refresh balance
            const newState = walletService.getState();
            if (newState.connection?.chainId === MANTLE_SEPOLIA_CONFIG.chainId) {
                try {
                    // Small delay to let the network change settle
                    setTimeout(async () => {
                        await walletService.refreshBalance();
                    }, 1000);
                } catch (error) {
                    console.log('Balance refresh after network change failed, will retry on next interaction');
                }
            }
        };

        const handleDisconnected = () => {
            // Handle wallet disconnection
            walletService.disconnect();
        };

        window.addEventListener('walletAccountChanged', handleAccountChanged as EventListener);
        window.addEventListener('walletChainChanged', handleChainChanged as EventListener);
        window.addEventListener('walletDisconnected', handleDisconnected);

        return () => {
            window.removeEventListener('walletAccountChanged', handleAccountChanged as EventListener);
            window.removeEventListener('walletChainChanged', handleChainChanged as EventListener);
            window.removeEventListener('walletDisconnected', handleDisconnected);
        };
    }, []);

    // Connect to wallet
    const connect = useCallback(async (providerType: WalletProviderType = 'metamask') => {
        try {
            await walletService.connect(providerType);
        } catch (error) {
            console.error('Failed to connect wallet:', error);
            // Error is already set in the service state
        }
    }, []);

    // Disconnect wallet
    const disconnect = useCallback(async () => {
        try {
            await walletService.disconnect();
        } catch (error) {
            console.error('Failed to disconnect wallet:', error);
        }
    }, []);

    // Switch to Mantle Sepolia network
    const switchToMantleSepolia = useCallback(async () => {
        try {
            await walletService.switchNetwork(MANTLE_SEPOLIA_CONFIG.chainId);
        } catch (error) {
            console.error('Failed to switch network:', error);
            // Error is already set in the service state
        }
    }, []);

    // Refresh balance
    const refreshBalance = useCallback(async () => {
        try {
            await walletService.refreshBalance();
        } catch (error) {
            console.error('Failed to refresh balance:', error);
        }
    }, []);

    // Clear error
    const clearError = useCallback(() => {
        // Create a new state with cleared error
        setState(prevState => ({ ...prevState, error: null }));
    }, []);

    // Get available providers
    const getAvailableProviders = useCallback(() => {
        return walletService.getAvailableProviders();
    }, []);

    // Format address for display
    const formatAddress = useCallback((address: string): string => {
        if (!address) return '';
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }, []);

    // Computed values
    const isConnected = walletService.isConnected();
    const isCorrectNetwork = state.connection?.chainId === MANTLE_SEPOLIA_CONFIG.chainId;

    return {
        // State
        connection: state.connection,
        balance: state.balance,
        isConnecting: state.isConnecting,
        error: state.error,
        isConnected,
        isCorrectNetwork,

        // Actions
        connect,
        disconnect,
        switchToMantleSepolia,
        refreshBalance,
        clearError,

        // Utilities
        getAvailableProviders,
        formatAddress,
    };
}

// Hook for wallet connection status only (lighter version)
export function useWalletConnection() {
    const [isConnected, setIsConnected] = useState(walletService.isConnected());
    const [address, setAddress] = useState<string | null>(
        walletService.getCurrentProvider()?.getAddress() ?? null
    );

    useEffect(() => {
        const unsubscribe = walletService.subscribe((state) => {
            setIsConnected(!!state.connection);
            setAddress(state.connection?.address ?? null);
        });

        return unsubscribe;
    }, []);

    return {
        isConnected,
        address,
        formattedAddress: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : null,
    };
}

// Hook for network status
export function useNetworkStatus() {
    const [chainId, setChainId] = useState<number | null>(
        walletService.getCurrentProvider()?.getChainId() ?? null
    );

    useEffect(() => {
        const unsubscribe = walletService.subscribe((state) => {
            setChainId(state.connection?.chainId ?? null);
        });

        return unsubscribe;
    }, []);

    const isCorrectNetwork = chainId === MANTLE_SEPOLIA_CONFIG.chainId;
    const networkName = isCorrectNetwork ? MANTLE_SEPOLIA_CONFIG.name : 'Unknown Network';

    return {
        chainId,
        isCorrectNetwork,
        networkName,
        requiredChainId: MANTLE_SEPOLIA_CONFIG.chainId,
        requiredNetworkName: MANTLE_SEPOLIA_CONFIG.name,
    };
}