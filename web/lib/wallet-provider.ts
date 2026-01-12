/**
 * Wallet Provider Interface and Service
 * Handles wallet connections, network switching, and transaction management
 */

import { ethers } from 'ethers';
import { MANTLE_SEPOLIA_CONFIG, NETWORK_SWITCH_PARAMS } from './blockchain-config';

// Wallet Provider Interface
export interface WalletProvider {
    connect(): Promise<WalletConnection>;
    disconnect(): Promise<void>;
    switchNetwork(chainId: number): Promise<void>;
    getBalance(): Promise<string>;
    signTransaction(transaction: ethers.TransactionRequest): Promise<string>;
    isConnected(): boolean;
    getAddress(): string | null;
    getChainId(): number | null;
}

// Wallet Connection Interface
export interface WalletConnection {
    address: string;
    chainId: number;
    isConnected: boolean;
    provider: ethers.BrowserProvider;
}

// Wallet State Interface
export interface WalletState {
    connection: WalletConnection | null;
    balance: string;
    isConnecting: boolean;
    error: string | null;
}

// Wallet Provider Types
export type WalletProviderType = 'metamask' | 'walletconnect' | 'injected';

// Error Types
export class WalletError extends Error {
    constructor(message: string, public code?: string) {
        super(message);
        this.name = 'WalletError';
    }
}

// MetaMask Wallet Provider Implementation
export class MetaMaskWalletProvider implements WalletProvider {
    private provider: ethers.BrowserProvider | null = null;
    private address: string | null = null;
    private chainId: number | null = null;

    async connect(): Promise<WalletConnection> {
        if (!window.ethereum) {
            throw new WalletError('MetaMask is not installed', 'METAMASK_NOT_FOUND');
        }

        try {
            // Request account access
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts',
            });

            if (!accounts || accounts.length === 0) {
                throw new WalletError('No accounts found', 'NO_ACCOUNTS');
            }

            // Create provider
            this.provider = new ethers.BrowserProvider(window.ethereum);
            this.address = accounts[0];

            // Get chain ID
            const network = await this.provider.getNetwork();
            this.chainId = Number(network.chainId);

            // Set up event listeners
            this.setupEventListeners();

            return {
                address: this.address,
                chainId: this.chainId,
                isConnected: true,
                provider: this.provider,
            };
        } catch (error: any) {
            if (error.code === 4001) {
                throw new WalletError('User rejected the connection', 'USER_REJECTED');
            }
            throw new WalletError(`Failed to connect: ${error.message}`, 'CONNECTION_FAILED');
        }
    }

    async disconnect(): Promise<void> {
        this.provider = null;
        this.address = null;
        this.chainId = null;

        // Remove event listeners
        if (window.ethereum) {
            window.ethereum.removeAllListeners?.();
        }
    }

    async switchNetwork(chainId: number): Promise<void> {
        if (!window.ethereum) {
            throw new WalletError('MetaMask is not installed', 'METAMASK_NOT_FOUND');
        }

        try {
            // Try to switch to the network
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: `0x${chainId.toString(16)}` }],
            });

            this.chainId = chainId;
        } catch (error: any) {
            // If the network doesn't exist, add it
            if (error.code === 4902) {
                await this.addNetwork(chainId);
            } else if (error.code === 4001) {
                throw new WalletError('User rejected network switch', 'USER_REJECTED');
            } else {
                throw new WalletError(`Failed to switch network: ${error.message}`, 'NETWORK_SWITCH_FAILED');
            }
        }
    }

    private async addNetwork(chainId: number): Promise<void> {
        if (!window.ethereum) {
            throw new WalletError('MetaMask is not installed', 'METAMASK_NOT_FOUND');
        }

        // Only support Mantle Sepolia for now
        if (chainId !== MANTLE_SEPOLIA_CONFIG.chainId) {
            throw new WalletError('Unsupported network', 'UNSUPPORTED_NETWORK');
        }

        try {
            await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [NETWORK_SWITCH_PARAMS],
            });

            this.chainId = chainId;
        } catch (error: any) {
            if (error.code === 4001) {
                throw new WalletError('User rejected adding network', 'USER_REJECTED');
            }
            throw new WalletError(`Failed to add network: ${error.message}`, 'ADD_NETWORK_FAILED');
        }
    }

    async getBalance(): Promise<string> {
        if (!this.provider || !this.address) {
            throw new WalletError('Wallet not connected', 'NOT_CONNECTED');
        }

        try {
            const balance = await this.provider.getBalance(this.address);
            return ethers.formatEther(balance);
        } catch (error: any) {
            throw new WalletError(`Failed to get balance: ${error.message}`, 'BALANCE_FAILED');
        }
    }

    async signTransaction(transaction: ethers.TransactionRequest): Promise<string> {
        if (!this.provider) {
            throw new WalletError('Wallet not connected', 'NOT_CONNECTED');
        }

        try {
            const signer = await this.provider.getSigner();
            const txResponse = await signer.sendTransaction(transaction);
            return txResponse.hash;
        } catch (error: any) {
            if (error.code === 4001) {
                throw new WalletError('User rejected transaction', 'USER_REJECTED');
            }
            throw new WalletError(`Failed to sign transaction: ${error.message}`, 'TRANSACTION_FAILED');
        }
    }

    isConnected(): boolean {
        return this.provider !== null && this.address !== null;
    }

    getAddress(): string | null {
        return this.address;
    }

    getChainId(): number | null {
        return this.chainId;
    }

    private setupEventListeners(): void {
        if (!window.ethereum) return;

        // Account changed
        window.ethereum.on('accountsChanged', (accounts: string[]) => {
            if (accounts.length === 0) {
                this.disconnect();
            } else {
                this.address = accounts[0];
            }
            // Emit custom event for components to listen to
            window.dispatchEvent(new CustomEvent('walletAccountChanged', {
                detail: { address: this.address }
            }));
        });

        // Chain changed
        window.ethereum.on('chainChanged', (chainId: string) => {
            this.chainId = parseInt(chainId, 16);
            // Emit custom event for components to listen to
            window.dispatchEvent(new CustomEvent('walletChainChanged', {
                detail: { chainId: this.chainId }
            }));
        });

        // Disconnect
        window.ethereum.on('disconnect', () => {
            this.disconnect();
            // Emit custom event for components to listen to
            window.dispatchEvent(new CustomEvent('walletDisconnected'));
        });
    }
}

// Wallet Service - Main service for managing wallet connections
export class WalletService {
    private currentProvider: WalletProvider | null = null;
    private state: WalletState = {
        connection: null,
        balance: '0',
        isConnecting: false,
        error: null,
    };
    private listeners: Array<(state: WalletState) => void> = [];

    // Get available wallet providers
    getAvailableProviders(): Array<{ type: WalletProviderType; name: string; available: boolean }> {
        return [
            {
                type: 'metamask',
                name: 'MetaMask',
                available: typeof window !== 'undefined' && !!window.ethereum?.isMetaMask,
            },
            {
                type: 'injected',
                name: 'Browser Wallet',
                available: typeof window !== 'undefined' && !!window.ethereum && !window.ethereum.isMetaMask,
            },
            {
                type: 'walletconnect',
                name: 'WalletConnect',
                available: false, // TODO: Implement WalletConnect
            },
        ];
    }

    // Connect to a wallet
    async connect(providerType: WalletProviderType = 'metamask'): Promise<WalletConnection> {
        this.setState({ isConnecting: true, error: null });

        try {
            let provider: WalletProvider;

            switch (providerType) {
                case 'metamask':
                case 'injected':
                    provider = new MetaMaskWalletProvider();
                    break;
                case 'walletconnect':
                    throw new WalletError('WalletConnect not implemented yet', 'NOT_IMPLEMENTED');
                default:
                    throw new WalletError('Unsupported wallet provider', 'UNSUPPORTED_PROVIDER');
            }

            const connection = await provider.connect();
            this.currentProvider = provider;

            // Check if we're on the correct network
            if (connection.chainId !== MANTLE_SEPOLIA_CONFIG.chainId) {
                try {
                    await provider.switchNetwork(MANTLE_SEPOLIA_CONFIG.chainId);
                    connection.chainId = MANTLE_SEPOLIA_CONFIG.chainId;
                } catch (error) {
                    // Don't fail connection if network switch fails, just warn
                    console.warn('Failed to switch to Mantle Sepolia:', error);
                }
            }

            // Get balance
            const balance = await provider.getBalance();

            this.setState({
                connection,
                balance,
                isConnecting: false,
                error: null,
            });

            return connection;
        } catch (error: any) {
            this.setState({
                connection: null,
                balance: '0',
                isConnecting: false,
                error: error.message,
            });
            throw error;
        }
    }

    // Disconnect wallet
    async disconnect(): Promise<void> {
        if (this.currentProvider) {
            await this.currentProvider.disconnect();
            this.currentProvider = null;
        }

        this.setState({
            connection: null,
            balance: '0',
            isConnecting: false,
            error: null,
        });
    }

    // Switch network
    async switchNetwork(chainId: number): Promise<void> {
        if (!this.currentProvider) {
            throw new WalletError('No wallet connected', 'NOT_CONNECTED');
        }

        try {
            await this.currentProvider.switchNetwork(chainId);

            // Update connection state
            if (this.state.connection) {
                this.setState({
                    connection: {
                        ...this.state.connection,
                        chainId,
                    },
                });
            }
        } catch (error: any) {
            this.setState({ error: error.message });
            throw error;
        }
    }

    // Get current state
    getState(): WalletState {
        return this.state;
    }

    // Subscribe to state changes
    subscribe(listener: (state: WalletState) => void): () => void {
        this.listeners.push(listener);
        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    // Check if wallet is connected
    isConnected(): boolean {
        return this.currentProvider?.isConnected() ?? false;
    }

    // Get current provider
    getCurrentProvider(): WalletProvider | null {
        return this.currentProvider;
    }

    // Refresh balance
    async refreshBalance(): Promise<void> {
        if (!this.currentProvider) return;

        try {
            const balance = await this.currentProvider.getBalance();
            this.setState({ balance });
        } catch (error: any) {
            console.error('Failed to refresh balance:', error);
        }
    }

    private setState(updates: Partial<WalletState>): void {
        this.state = { ...this.state, ...updates };
        this.listeners.forEach(listener => listener(this.state));
    }
}

// Global wallet service instance
export const walletService = new WalletService();

// Type declarations for window.ethereum
declare global {
    interface Window {
        ethereum?: {
            isMetaMask?: boolean;
            request: (args: { method: string; params?: any[] }) => Promise<any>;
            on: (event: string, callback: (...args: any[]) => void) => void;
            removeAllListeners?: () => void;
        };
    }
}