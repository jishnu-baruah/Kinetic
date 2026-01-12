import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { usePrivy, useEmbeddedEthereumWallet } from '@privy-io/expo';
import { walletIntegrationService } from '../services/WalletIntegrationService';

export default function WalletDebug() {
    const { user } = usePrivy();
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const embeddedWallet = embeddedWallets?.[0];

    const showDebugInfo = () => {
        const debugInfo = {
            user: {
                id: user?.id,
                hasUser: !!user,
                linkedAccounts: user?.linked_accounts?.length || 0,
            },
            embeddedWallet: {
                hasWallet: !!embeddedWallet,
                address: embeddedWallet?.address,
            },
            walletService: walletIntegrationService.getDebugInfo(),
        };

        Alert.alert(
            'Wallet Debug Info',
            JSON.stringify(debugInfo, null, 2),
            [{ text: 'OK' }]
        );
    };

    const testWalletAddress = () => {
        const address = walletIntegrationService.getWalletAddress();
        Alert.alert(
            'Wallet Address Test',
            address ? `Address: ${address}` : 'No wallet address found',
            [{ text: 'OK' }]
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Wallet Debug</Text>

            <TouchableOpacity style={styles.button} onPress={showDebugInfo}>
                <Text style={styles.buttonText}>Show Debug Info</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button} onPress={testWalletAddress}>
                <Text style={styles.buttonText}>Test Wallet Address</Text>
            </TouchableOpacity>

            <View style={styles.info}>
                <Text style={styles.infoText}>User: {user ? '✅' : '❌'}</Text>
                <Text style={styles.infoText}>Embedded Wallet: {embeddedWallet ? '✅' : '❌'}</Text>
                <Text style={styles.infoText}>Address: {embeddedWallet?.address || 'None'}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        backgroundColor: '#1a1a1f',
        borderRadius: 8,
        margin: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 16,
        textAlign: 'center',
    },
    button: {
        backgroundColor: '#9333ea',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    buttonText: {
        color: '#ffffff',
        textAlign: 'center',
        fontWeight: '600',
    },
    info: {
        marginTop: 16,
        padding: 12,
        backgroundColor: '#0a0a0f',
        borderRadius: 8,
    },
    infoText: {
        color: '#9ca3af',
        fontSize: 14,
        marginBottom: 4,
    },
});