import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { useEmbeddedEthereumWallet } from '@privy-io/expo';
import { SectionIcon } from './SectionIcon';
import { smartContractService, MintingOptions, ContractTransaction } from '../services/SmartContractService';

// Colors from design system
const colors = {
    background: '#0a0a0f',
    foreground: '#ffffff',
    card: '#1a1a1f',
    cardForeground: '#ffffff',
    primary: '#9333ea',
    primaryForeground: '#ffffff',
    accent: '#06b6d4',
    destructive: '#ef4444',
    success: '#10b981',
    warning: '#f59e0b',
    gray: {
        400: '#9ca3af',
        500: '#6b7280',
        600: '#4b5563',
        700: '#374151',
        800: '#1f2937',
    },
    purple: {
        300: '#c084fc',
        500: '#a855f7',
        600: '#9333ea',
        700: '#7c3aed',
    }
};

interface MintingInterfaceProps {
    sessionHash: string;
    onMintSuccess?: (transaction: ContractTransaction) => void;
    onMintError?: (error: string) => void;
    onCancel?: () => void;
}

export default function MintingInterface({
    sessionHash,
    onMintSuccess,
    onMintError,
    onCancel
}: MintingInterfaceProps) {
    const [isMinting, setIsMinting] = useState(false);
    const [mintingStage, setMintingStage] = useState<string>('');
    const [connectionStatus, setConnectionStatus] = useState<{
        connected: boolean;
        correctNetwork: boolean;
        error?: string;
    } | null>(null);

    // Get embedded wallet from Privy
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const embeddedWallet = embeddedWallets?.[0];

    // Set the embedded wallet in the service when available
    React.useEffect(() => {
        if (embeddedWallet) {
            smartContractService.setEmbeddedWallet(embeddedWallet);
        }
    }, [embeddedWallet]);

    // Check connection status on component mount
    React.useEffect(() => {
        checkConnection();
    }, []);

    const checkConnection = async () => {
        try {
            const status = await smartContractService.checkConnection();
            setConnectionStatus(status);
        } catch (error) {
            console.error('Connection check failed:', error);
            setConnectionStatus({
                connected: false,
                correctNetwork: false,
                error: 'Failed to check connection'
            });
        }
    };

    const handleMint = async () => {
        if (!connectionStatus?.connected) {
            Alert.alert('Wallet Not Connected', 'Please connect your wallet first.');
            return;
        }

        if (!connectionStatus.correctNetwork) {
            Alert.alert('Wrong Network', 'Please switch to Mantle Sepolia network.');
            return;
        }

        setIsMinting(true);
        setMintingStage('Preparing transaction...');

        try {
            // Check if dataset already exists
            setMintingStage('Checking existing dataset...');
            const existingDataset = await smartContractService.getDatasetByHash(sessionHash);

            if (existingDataset && existingDataset.exists) {
                // Check if user is the contributor
                const isContributor = await smartContractService.isContributor(sessionHash);

                if (isContributor) {
                    Alert.alert(
                        'Already Minted',
                        'You have already minted an NFT for this session.',
                        [{ text: 'OK', onPress: onCancel }]
                    );
                } else {
                    Alert.alert(
                        'Dataset Exists',
                        'This session has already been contributed by another user.',
                        [{ text: 'OK', onPress: onCancel }]
                    );
                }
                return;
            }

            // Prepare minting options
            const mintingOptions: MintingOptions = {
                sessionHash,
                price: '0', // Free for now
                maxSupply: 1000 // Default max supply
            };

            setMintingStage('Creating dataset NFT...');

            // Create the dataset NFT
            const transaction = await smartContractService.createDataset(mintingOptions);

            setMintingStage('Transaction submitted!');

            // Show success message
            Alert.alert(
                'NFT Minted Successfully! 🎉',
                `Your contribution has been recorded on-chain.\n\n` +
                `Token ID: ${transaction.tokenId}\n` +
                `Transaction: ${transaction.hash.slice(0, 10)}...`,
                [
                    {
                        text: 'View on Explorer',
                        onPress: () => {
                            // In a real app, you'd open the browser to the explorer URL
                            console.log('Open explorer:', transaction.explorerUrl);
                        }
                    },
                    {
                        text: 'Done',
                        style: 'default',
                        onPress: () => onMintSuccess?.(transaction)
                    }
                ]
            );

        } catch (error) {
            console.error('Minting failed:', error);
            const errorMessage = error instanceof Error ? error.message : 'Minting failed';

            Alert.alert(
                'Minting Failed',
                errorMessage,
                [
                    { text: 'Retry', onPress: handleMint },
                    { text: 'Cancel', style: 'cancel', onPress: onCancel }
                ]
            );

            onMintError?.(errorMessage);
        } finally {
            setIsMinting(false);
            setMintingStage('');
        }
    };

    if (!connectionStatus) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Checking wallet connection...</Text>
            </View>
        );
    }

    if (!connectionStatus.connected) {
        return (
            <View style={styles.container}>
                <View style={styles.errorCard}>
                    <SectionIcon name="wallet-outline" color={colors.destructive} size={32} />
                    <Text style={styles.errorTitle}>Wallet Not Connected</Text>
                    <Text style={styles.errorMessage}>
                        {connectionStatus.error || 'Please connect your wallet to mint an NFT.'}
                    </Text>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity style={styles.retryButton} onPress={checkConnection}>
                            <Text style={styles.retryButtonText}>Check Again</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    }

    if (!connectionStatus.correctNetwork) {
        return (
            <View style={styles.container}>
                <View style={styles.errorCard}>
                    <SectionIcon name="swap-horizontal-outline" color={colors.warning} size={32} />
                    <Text style={styles.errorTitle}>Wrong Network</Text>
                    <Text style={styles.errorMessage}>
                        Please switch to Mantle Sepolia network to mint your NFT.
                    </Text>

                    <View style={styles.networkInfo}>
                        <Text style={styles.networkLabel}>Required Network:</Text>
                        <Text style={styles.networkValue}>Mantle Sepolia Testnet</Text>
                        <Text style={styles.networkValue}>Chain ID: 5003</Text>
                    </View>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity style={styles.retryButton} onPress={checkConnection}>
                            <Text style={styles.retryButtonText}>Check Again</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.mintCard}>
                <View style={styles.cardHeader}>
                    <SectionIcon name="diamond-outline" color={colors.accent} size={32} />
                    <Text style={styles.cardTitle}>Mint Contribution NFT</Text>
                </View>

                <Text style={styles.cardDescription}>
                    Create an NFT to prove your data contribution to the DePIN network.
                    This will record your session on the blockchain.
                </Text>

                <View style={styles.sessionInfo}>
                    <Text style={styles.sessionLabel}>Session Hash:</Text>
                    <Text style={styles.sessionValue}>
                        {sessionHash.slice(0, 10)}...{sessionHash.slice(-10)}
                    </Text>
                </View>

                <View style={styles.mintDetails}>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Price:</Text>
                        <Text style={styles.detailValue}>Free</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Network:</Text>
                        <Text style={styles.detailValue}>Mantle Sepolia</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Gas Fee:</Text>
                        <Text style={styles.detailValue}>~0.001 MNT</Text>
                    </View>
                </View>

                {isMinting && (
                    <View style={styles.mintingProgress}>
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text style={styles.mintingText}>{mintingStage}</Text>
                    </View>
                )}

                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.mintButton, isMinting && styles.disabledButton]}
                        onPress={handleMint}
                        disabled={isMinting}
                    >
                        {isMinting ? (
                            <ActivityIndicator size="small" color={colors.primaryForeground} />
                        ) : (
                            <SectionIcon name="diamond-outline" color={colors.primaryForeground} size={20} />
                        )}
                        <Text style={styles.mintButtonText}>
                            {isMinting ? 'Minting...' : 'Mint NFT'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={onCancel}
                        disabled={isMinting}
                    >
                        <Text style={styles.cancelButtonText}>Skip for Now</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    mintCard: {
        backgroundColor: colors.card,
        padding: 24,
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    errorCard: {
        backgroundColor: colors.card,
        padding: 24,
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: colors.destructive,
        alignItems: 'center',
    },
    cardHeader: {
        alignItems: 'center',
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 8,
        textAlign: 'center',
    },
    cardDescription: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    sessionInfo: {
        backgroundColor: colors.gray[800],
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
    },
    sessionLabel: {
        fontSize: 12,
        color: colors.gray[400],
        marginBottom: 4,
    },
    sessionValue: {
        fontSize: 14,
        color: colors.foreground,
        fontFamily: 'monospace',
    },
    mintDetails: {
        marginBottom: 20,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    detailLabel: {
        fontSize: 14,
        color: colors.gray[400],
    },
    detailValue: {
        fontSize: 14,
        color: colors.foreground,
        fontWeight: '500',
    },
    mintingProgress: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        padding: 12,
        backgroundColor: colors.gray[800],
        borderRadius: 8,
    },
    mintingText: {
        fontSize: 14,
        color: colors.accent,
        marginLeft: 8,
    },
    buttonContainer: {
        gap: 12,
    },
    mintButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabledButton: {
        opacity: 0.6,
    },
    mintButtonText: {
        color: colors.primaryForeground,
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },
    cancelButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.gray[600],
        alignItems: 'center',
    },
    cancelButtonText: {
        color: colors.gray[400],
        fontSize: 14,
        fontWeight: '500',
    },
    retryButton: {
        backgroundColor: colors.accent,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
    },
    retryButtonText: {
        color: colors.primaryForeground,
        fontSize: 14,
        fontWeight: '600',
    },
    errorTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 12,
        marginBottom: 8,
        textAlign: 'center',
    },
    errorMessage: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 16,
    },
    networkInfo: {
        backgroundColor: colors.gray[800],
        padding: 12,
        borderRadius: 8,
        marginBottom: 16,
        width: '100%',
    },
    networkLabel: {
        fontSize: 12,
        color: colors.gray[400],
        marginBottom: 4,
    },
    networkValue: {
        fontSize: 14,
        color: colors.foreground,
        marginBottom: 2,
    },
    loadingText: {
        fontSize: 16,
        color: colors.gray[400],
        marginTop: 16,
        textAlign: 'center',
    },
});