import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useGamification } from '../../hooks/useGamification';
import { usePrivy, useEmbeddedEthereumWallet } from '@privy-io/expo';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';

interface HeaderBalanceDisplayProps {
    compact?: boolean;
}

export default function HeaderBalanceDisplay({ compact = false }: HeaderBalanceDisplayProps) {
    const { gamificationData, isLoading } = useGamification();
    const { user } = usePrivy();
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const [mantleBalance, setMantleBalance] = useState<string>('0.000');
    const [loadingBalance, setLoadingBalance] = useState(false);

    const embeddedWallet = embeddedWallets?.[0];

    // Fetch Mantle balance
    useEffect(() => {
        const fetchBalance = async () => {
            if (!embeddedWallet?.address) return;

            setLoadingBalance(true);
            try {
                const provider = await embeddedWallet.getProvider();

                const balance = await provider.request({
                    method: 'eth_getBalance',
                    params: [embeddedWallet.address, 'latest'],
                });

                // Convert from wei to MNT (18 decimals)
                const balanceInMnt = parseInt(balance, 16) / Math.pow(10, 18);
                setMantleBalance(balanceInMnt.toFixed(3));
            } catch (error) {
                console.error('Failed to fetch balance:', error);
                setMantleBalance('0.000');
            } finally {
                setLoadingBalance(false);
            }
        };

        fetchBalance();

        // Refresh balance every 30 seconds
        const interval = setInterval(fetchBalance, 30000);
        return () => clearInterval(interval);
    }, [embeddedWallet]);

    const handleCopyAddress = async () => {
        if (!embeddedWallet?.address) return;

        try {
            await Clipboard.setStringAsync(embeddedWallet.address);
            Alert.alert('Copied!', 'Wallet address copied to clipboard');
        } catch (error) {
            Alert.alert('Error', 'Failed to copy address');
        }
    };

    const handleBalancePress = () => {
        if (!embeddedWallet?.address) {
            // No wallet connected, redirect to profile
            router.push('/drawer/(tabs)/profile');
        } else {
            // Wallet connected, go to rewards
            router.push('/drawer/(tabs)/rewards');
        }
    };

    const getFormattedAddress = () => {
        if (!embeddedWallet?.address) return 'No wallet';
        return `${embeddedWallet.address.slice(0, 4)}...${embeddedWallet.address.slice(-4)}`;
    };

    if (isLoading || !gamificationData) {
        return (
            <View style={[styles.container, compact && styles.compact]}>
                <View style={styles.loadingDot} />
            </View>
        );
    }

    const points = gamificationData.totalPoints || 0;

    return (
        <View style={[styles.container, compact && styles.compact]}>
            <TouchableOpacity
                style={styles.addressContainer}
                onPress={handleCopyAddress}
                activeOpacity={0.7}
            >
                <Text style={styles.addressText}>{getFormattedAddress()}</Text>
                <Ionicons name="copy-outline" size={12} color="#9ca3af" style={styles.copyIcon} />
            </TouchableOpacity>

            <View style={styles.separator} />

            <TouchableOpacity
                style={styles.pointsContainer}
                onPress={handleBalancePress}
                activeOpacity={0.7}
            >
                <Ionicons name="star" size={12} color="#fbbf24" />
                <Text style={styles.pointsText}>{points.toLocaleString()}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginRight: 16,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: 'rgba(147, 51, 234, 0.08)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(147, 51, 234, 0.15)',
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 120,
    },
    compact: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginRight: 12,
        minWidth: 100,
    },
    addressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    addressText: {
        color: '#d1d5db',
        fontSize: 9,
        fontWeight: '500',
        fontFamily: 'monospace',
    },
    copyIcon: {
        marginLeft: 3,
    },
    balanceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    balanceText: {
        color: '#06b6d4',
        fontSize: 10,
        fontWeight: '600',
    },
    separator: {
        width: 1,
        height: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        marginHorizontal: 4,
    },
    pointsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    pointsText: {
        color: '#ffffff',
        fontSize: 10,
        fontWeight: '600',
        marginLeft: 2,
    },
    loadingDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        alignSelf: 'center',
    },
});