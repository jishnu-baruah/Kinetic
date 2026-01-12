import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    RefreshControl,
    Alert,
    TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useGamification } from '../../../hooks/useGamification';
import RewardsDashboard from '../../../components/rewards/RewardsDashboard';

export default function RewardsScreen() {
    const {
        gamificationData,
        isLoading,
        error,
        refreshData,
    } = useGamification();

    const [refreshing, setRefreshing] = useState(false);

    // Refresh rewards data when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            console.log('🎯 Rewards screen focused - refreshing data');
            refreshData();
        }, [refreshData])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await refreshData();
        } catch (err) {
            Alert.alert('Error', 'Failed to refresh rewards data');
        } finally {
            setRefreshing(false);
        }
    };

    if (isLoading && !gamificationData) {
        return (
            <View style={styles.loadingContainer}>
                <Ionicons name="star" size={48} color="#9333ea" />
                <Text style={styles.loadingText}>Loading rewards...</Text>
            </View>
        );
    }

    if (error && !gamificationData) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={48} color="#ef4444" />
                <Text style={styles.errorText}>Failed to load rewards</Text>
                <Text style={styles.errorSubtext}>{error}</Text>
            </View>
        );
    }

    if (!gamificationData) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="star-outline" size={48} color="#9ca3af" />
                <Text style={styles.errorText}>No rewards data available</Text>
                <Text style={styles.errorSubtext}>Complete your first session to start earning rewards!</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <RewardsDashboard
                gamificationData={gamificationData}
                onRefresh={onRefresh}
                isRefreshing={refreshing}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0f14',
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#0f0f14',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: '#9ca3af',
        marginTop: 16,
    },
    errorContainer: {
        flex: 1,
        backgroundColor: '#0f0f14',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    errorText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#ef4444',
        marginTop: 16,
        textAlign: 'center',
    },
    errorSubtext: {
        fontSize: 14,
        color: '#9ca3af',
        marginTop: 8,
        textAlign: 'center',
    },
});