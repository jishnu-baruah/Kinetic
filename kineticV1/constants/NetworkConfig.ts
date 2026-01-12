/**
 * Mantle Sepolia Network Configuration for Mobile App
 * Centralized configuration for all blockchain-related settings
 */

export const MANTLE_SEPOLIA_CONFIG = {
    chainId: parseInt(process.env.EXPO_PUBLIC_CHAIN_ID || '5003'),
    chainIdHex: '0x138b',
    name: process.env.EXPO_PUBLIC_NETWORK_NAME || 'Mantle Sepolia',
    displayName: process.env.EXPO_PUBLIC_NETWORK_NAME || 'Mantle Sepolia Testnet',
    rpcUrl: process.env.EXPO_PUBLIC_RPC_URL || 'https://rpc.sepolia.mantle.xyz',
    explorerUrl: process.env.EXPO_PUBLIC_EXPLORER_URL || 'https://explorer.sepolia.mantle.xyz',
    nativeCurrency: {
        name: process.env.EXPO_PUBLIC_NETWORK_CURRENCY_NAME || 'Mantle',
        symbol: process.env.EXPO_PUBLIC_NETWORK_CURRENCY_SYMBOL || 'MNT',
        decimals: parseInt(process.env.EXPO_PUBLIC_NETWORK_CURRENCY_DECIMALS || '18'),
    },
    isTestnet: true,
} as const;

export const CONTRACT_CONFIG = {
    address: process.env.EXPO_PUBLIC_CONTRACT_ADDRESS || '0x2C26867a80f682c8600f46f868b86545E5dA2E1C',
    chainId: MANTLE_SEPOLIA_CONFIG.chainId,
    chainIdHex: MANTLE_SEPOLIA_CONFIG.chainIdHex,
    networkName: MANTLE_SEPOLIA_CONFIG.name,
    rpcUrl: MANTLE_SEPOLIA_CONFIG.rpcUrl,
    explorerUrl: MANTLE_SEPOLIA_CONFIG.explorerUrl,
} as const;

// Network validation helper
export function validateNetworkConfig(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!process.env.EXPO_PUBLIC_CONTRACT_ADDRESS) {
        errors.push('EXPO_PUBLIC_CONTRACT_ADDRESS environment variable is not set');
    }

    if (!process.env.EXPO_PUBLIC_RPC_URL && !MANTLE_SEPOLIA_CONFIG.rpcUrl) {
        errors.push('RPC URL is not configured');
    }

    if (!process.env.EXPO_PUBLIC_EXPLORER_URL && !MANTLE_SEPOLIA_CONFIG.explorerUrl) {
        errors.push('Explorer URL is not configured');
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

// Helper to get transaction explorer URL
export function getTransactionUrl(txHash: string): string {
    return `${CONTRACT_CONFIG.explorerUrl}/tx/${txHash}`;
}

// Helper to get address explorer URL
export function getAddressUrl(address: string): string {
    return `${CONTRACT_CONFIG.explorerUrl}/address/${address}`;
}

// Helper to format chain ID for wallet requests
export function getChainIdHex(): string {
    return MANTLE_SEPOLIA_CONFIG.chainIdHex;
}

// Network switch parameters for wallet providers
export const NETWORK_SWITCH_PARAMS = {
    chainId: MANTLE_SEPOLIA_CONFIG.chainIdHex,
    chainName: MANTLE_SEPOLIA_CONFIG.displayName,
    nativeCurrency: MANTLE_SEPOLIA_CONFIG.nativeCurrency,
    rpcUrls: [MANTLE_SEPOLIA_CONFIG.rpcUrl],
    blockExplorerUrls: [MANTLE_SEPOLIA_CONFIG.explorerUrl],
} as const;

// Supported networks (only Mantle Sepolia for now)
export const SUPPORTED_NETWORKS = {
    mantleSepolia: MANTLE_SEPOLIA_CONFIG,
} as const;

// Check if a chain ID is supported
export function isSupportedNetwork(chainId: number): boolean {
    return chainId === MANTLE_SEPOLIA_CONFIG.chainId;
}

// Get network info by chain ID
export function getNetworkByChainId(chainId: number) {
    if (chainId === MANTLE_SEPOLIA_CONFIG.chainId) {
        return MANTLE_SEPOLIA_CONFIG;
    }
    return null;
}