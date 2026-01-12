import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { usePrivy, useEmbeddedEthereumWallet } from '@privy-io/expo';
import { walletIntegrationService } from '../services/WalletIntegrationService';

interface WalletContextType {
    walletAddress: string | null;
    isWalletConnected: boolean;
    embeddedWallet: any;
}

const WalletContext = createContext<WalletContextType>({
    walletAddress: null,
    isWalletConnected: false,
    embeddedWallet: null,
});

export const useWallet = () => {
    const context = useContext(WalletContext);
    if (!context) {
        throw new Error('useWallet must be used within a WalletProvider');
    }
    return context;
};

interface WalletProviderProps {
    children: ReactNode;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
    const { user } = usePrivy();
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();

    const embeddedWallet = embeddedWallets?.[0];
    const walletAddress = embeddedWallet?.address || null;
    const isWalletConnected = !!walletAddress;

    // Update wallet integration service whenever wallet changes
    useEffect(() => {
        if (user) {
            walletIntegrationService.initialize(user);
        }
    }, [user]);

    useEffect(() => {
        if (walletAddress) {
            walletIntegrationService.setEmbeddedWalletAddress(walletAddress);
            console.log('Wallet context updated with address:', walletAddress);
        } else {
            walletIntegrationService.setEmbeddedWalletAddress(null);
            console.log('Wallet context cleared - no wallet address');
        }
    }, [walletAddress]);

    const value: WalletContextType = {
        walletAddress,
        isWalletConnected,
        embeddedWallet,
    };

    return (
        <WalletContext.Provider value={value}>
            {children}
        </WalletContext.Provider>
    );
};