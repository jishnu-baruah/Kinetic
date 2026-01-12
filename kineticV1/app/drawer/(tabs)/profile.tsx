import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Alert,
    Switch,
} from 'react-native';
import { usePrivy, useEmbeddedEthereumWallet, type User as PrivyUser } from '@privy-io/expo';
import { useLogin } from '@privy-io/expo/ui';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SectionIcon } from '../../../components/SectionIcon';
import { useTheme } from '../../../contexts/ThemeContext';
import { useApp } from '../../../contexts/AppContext';
import { UserPreferences, NotificationSettings, DataSharingSettings } from '../../../types';
import { walletIntegrationService } from '../../../services/WalletIntegrationService';

export default function ProfileScreen() {
    const { theme } = useTheme();
    const { state, dispatch, setError } = useApp();
    const { isReady, user, logout } = usePrivy();
    const { login } = useLogin();
    const { wallets: embeddedWallets, create: createEmbeddedWallet } = useEmbeddedEthereumWallet();

    // Get embedded wallet
    const embeddedWallet = embeddedWallets?.[0];

    // Initialize wallet integration service
    useEffect(() => {
        if (user) {
            walletIntegrationService.initialize(user);

            // Set embedded wallet address if available
            if (embeddedWallet?.address) {
                walletIntegrationService.setEmbeddedWalletAddress(embeddedWallet.address);
            }
        }
    }, [user, embeddedWallet]);

    // Local state for profile management
    const [alias, setAlias] = useState('');
    const [isEditingAlias, setIsEditingAlias] = useState(false);
    const [mantleBalance, setMantleBalance] = useState<string>('0.000');
    const [loadingBalance, setLoadingBalance] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [preferences, setPreferences] = useState<UserPreferences>({
        dailyGoalTarget: 2,
        notifications: {
            dailyReminders: true,
            streakReminders: true,
            goalAchievements: true,
            newFeatures: false,
        },
        theme: 'dark',
        dataSharing: {
            allowAnonymousSharing: true,
            allowResearchUse: true,
            allowCommercialUse: false,
        },
    });

    // Load user preferences on mount using integration service
    useEffect(() => {
        loadUserPreferences();
        fetchMantleBalance();

        // Auto-create embedded wallet if user is logged in but has no wallet
        if (user && !embeddedWallet) {
            createEmbeddedWalletForUser();
        }
    }, [user, embeddedWallet]);

    const loadUserPreferences = async () => {
        if (!user) return;

        try {
            const [storedAlias, storedPreferences] = await Promise.all([
                walletIntegrationService.getUserAlias(),
                walletIntegrationService.getUserPreferences(),
            ]);

            if (storedAlias) {
                setAlias(storedAlias);
            }

            setPreferences(storedPreferences);
        } catch (error) {
            console.error('Failed to load user preferences:', error);
        }
    };

    // Fetch Mantle balance
    const fetchMantleBalance = async () => {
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

    // Auto-create embedded wallet for new users
    const createEmbeddedWalletForUser = async () => {
        if (!user || embeddedWallet) return;

        try {
            console.log('Creating embedded wallet for new user...');
            await createEmbeddedWallet();
            console.log('Embedded wallet created successfully');
        } catch (error) {
            console.error('Failed to create embedded wallet:', error);
            // Don't show alert for wallet creation failure as it might be automatic
        }
    };

    const saveAlias = async () => {
        if (!user) return;

        try {
            await walletIntegrationService.setUserAlias(alias);
            setIsEditingAlias(false);
            Alert.alert('Success', 'Display name updated successfully');
        } catch (error) {
            console.error('Failed to save alias:', error);
            Alert.alert('Error', 'Failed to update display name');
        }
    };

    const savePreferences = async (newPreferences: UserPreferences) => {
        if (!user) return;

        try {
            await walletIntegrationService.saveUserPreferences(newPreferences);
            setPreferences(newPreferences);
        } catch (error) {
            console.error('Failed to save preferences:', error);
            Alert.alert('Error', 'Failed to save preferences');
        }
    };

    const updateNotificationSetting = (key: keyof NotificationSettings, value: boolean) => {
        const newPreferences = {
            ...preferences,
            notifications: {
                ...preferences.notifications,
                [key]: value,
            },
        };
        savePreferences(newPreferences);
    };

    const updateDataSharingSetting = (key: keyof DataSharingSettings, value: boolean) => {
        const newPreferences = {
            ...preferences,
            dataSharing: {
                ...preferences.dataSharing,
                [key]: value,
            },
        };
        savePreferences(newPreferences);
    };

    const copyWalletAddress = async () => {
        const walletAddress = walletIntegrationService.getWalletAddress();
        if (!walletAddress) return;

        try {
            await Clipboard.setStringAsync(walletAddress);
            Alert.alert('Copied!', 'Wallet address copied to clipboard');
        } catch (error) {
            console.error('Failed to copy:', error);
            Alert.alert('Error', 'Failed to copy address');
        }
    };

    const handleLogin = () => {
        if (user || isLoggingIn) return;

        setIsLoggingIn(true);
        // Clear any existing errors
        setError('');

        // Add a small delay to ensure clean state
        setTimeout(() => {
            login({
                loginMethods: ['email', 'google'],
                // Ensure clean modal state
                disableSignup: false
            })
                .then((session) => {
                    console.log('User logged in', session.user);
                })
                .catch((err) => {
                    console.error('Login error:', err);
                    // Only show alert if it's not a user cancellation
                    if (!err.message?.includes('cancelled') && !err.message?.includes('dismissed')) {
                        Alert.alert('Error', 'Failed to sign in');
                    }
                })
                .finally(() => {
                    setIsLoggingIn(false);
                });
        }, 100);
    };

    const handleLogout = () => {
        Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: () => logout()
                },
            ]
        );
    };

    const handleViewConsent = () => {
        Alert.alert(
            'Data Consent',
            'By using Kinetic, you agree to share anonymized motion data for AI research and development. You can opt-out anytime in privacy settings.\n\n• Your identity stays private\n• Data is anonymized before sharing\n• You can delete your data anytime\n• We explain how it\'s used transparently',
            [{ text: 'OK' }]
        );
    };

    const handleExportData = () => {
        Alert.alert(
            'Export Data',
            'Choose what data to export:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'All Sessions',
                    onPress: () => exportUserData('all')
                },
                {
                    text: 'Recent Only',
                    onPress: () => exportUserData('recent')
                },
            ]
        );
    };

    const exportUserData = async (type: 'all' | 'recent') => {
        try {
            const exportData = await walletIntegrationService.exportUserData(type);

            // In a real implementation, this would generate and download the export
            Alert.alert(
                'Export Started',
                `Preparing your ${type === 'all' ? 'complete' : 'recent'} data export. You'll be notified when it's ready for download.`,
                [{ text: 'OK' }]
            );

            console.log('Export data prepared:', exportData);
        } catch (error) {
            Alert.alert('Error', 'Failed to export data. Please try again.');
        }
    };

    const handleDeleteAllData = () => {
        Alert.alert(
            'Delete All Recordings',
            'This will permanently delete all your motion sessions and progress data. Your account and settings will remain. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete All Data',
                    style: 'destructive',
                    onPress: () => confirmDeleteAllData()
                },
            ]
        );
    };

    const confirmDeleteAllData = async () => {
        try {
            await walletIntegrationService.deleteAllUserData();

            Alert.alert(
                'Data Deleted',
                'All your motion sessions and progress have been permanently deleted.',
                [{ text: 'OK' }]
            );
        } catch (error) {
            Alert.alert('Error', 'Failed to delete data. Please try again.');
        }
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete Account',
            'This will permanently delete your account and ALL associated data including:\n\n• All motion sessions\n• Progress and achievements\n• Account settings\n• Wallet identity\n\nThis action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete Account',
                    style: 'destructive',
                    onPress: () => confirmDeleteAccount()
                },
            ]
        );
    };

    const confirmDeleteAccount = async () => {
        try {
            // In a real implementation, this would delete the user account
            // and all associated data, then sign them out
            Alert.alert(
                'Account Deleted',
                'Your account has been permanently deleted. Thank you for contributing to AI research.',
                [{
                    text: 'OK',
                    onPress: () => logout()
                }]
            );
        } catch (error) {
            Alert.alert('Error', 'Failed to delete account. Please try again.');
        }
    };

    const handleHowDataHelps = () => {
        Alert.alert(
            'How Your Data Helps',
            'Your finger motion data contributes to:\n\n• Gesture recognition AI\n• Accessibility technology\n• Human-computer interaction research\n• Medical rehabilitation tools\n\nAll data is anonymized and used ethically to benefit humanity.',
            [{ text: 'Learn More' }, { text: 'OK' }]
        );
    };

    const handleEthicalPromise = () => {
        Alert.alert(
            'Our Ethical Promise',
            'We believe ethical AI starts with informed contributors:\n\n• Complete transparency about data use\n• Respect for contributor privacy\n• Fair compensation when possible\n• Open research collaboration\n• Human-centered AI development',
            [{ text: 'OK' }]
        );
    };

    const handleTermsAndPrivacy = () => {
        Alert.alert(
            'Terms & Privacy',
            'View our legal documents:',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Terms of Service' },
                { text: 'Privacy Policy' },
            ]
        );
    };

    const handleHelpSupport = () => {
        Alert.alert(
            'Help & Support',
            'Get help with the app:',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'FAQ' },
                { text: 'Contact Support' },
                { text: 'Report Issue' },
            ]
        );
    };

    if (!isReady) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <View style={styles.loadingContainer}>
                    <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                        Loading...
                    </Text>
                </View>
            </View>
        );
    }

    if (!user) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <ScrollView contentContainerStyle={styles.contentContainer}>
                    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                        <SectionIcon name="person-outline" color={theme.colors.primary} />
                        <Text style={[styles.title, { color: theme.colors.text }]}>
                            Profile & Settings
                        </Text>
                        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                            Sign in to manage your identity and preferences
                        </Text>

                        <TouchableOpacity
                            style={[
                                styles.primaryButton,
                                { backgroundColor: theme.colors.primary },
                                isLoggingIn && { opacity: 0.6 }
                            ]}
                            onPress={handleLogin}
                            activeOpacity={0.7}
                            disabled={isLoggingIn}
                        >
                            <Text style={[styles.buttonText, { color: theme.colors.text }]}>
                                {isLoggingIn ? 'Signing In...' : 'Sign In'}
                            </Text>
                        </TouchableOpacity>

                        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                            Create a secure wallet identity to track your contributions
                        </Text>
                    </View>
                </ScrollView>
            </View>
        );
    }

    const identitySummary = walletIntegrationService.getUserIdentitySummary();
    const walletAddress = identitySummary.walletAddress;
    const emailAccount = user?.linked_accounts?.find((account: any) => account.type === 'email');

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: theme.colors.background }]}
            contentContainerStyle={styles.contentContainer}
        >
            {/* Header */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.cardHeader}>
                    <View style={styles.headerLeft}>
                        <SectionIcon name="person-outline" color={theme.colors.primary} />
                        <Text style={[styles.title, { color: theme.colors.text }]}>
                            Profile & Settings
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.secondaryButton, { borderColor: theme.colors.border }]}
                        onPress={handleLogout}
                        activeOpacity={0.7}
                    >
                        <Text style={[styles.secondaryButtonText, { color: theme.colors.textSecondary }]}>
                            Sign Out
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Identity Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.sectionHeader}>
                    <SectionIcon name="wallet-outline" color={theme.colors.accent} />
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                        Identity
                    </Text>
                </View>

                {/* Wallet Address */}
                {walletAddress && (
                    <View style={styles.infoSection}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                            Wallet
                        </Text>
                        <TouchableOpacity
                            style={styles.addressContainer}
                            onPress={copyWalletAddress}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.addressText, { color: theme.colors.text }]}>
                                {identitySummary.formattedAddress}
                            </Text>
                            <SectionIcon name="copy-outline" color={theme.colors.textSecondary} />
                        </TouchableOpacity>
                        {identitySummary.walletType !== 'none' && (
                            <Text style={[styles.walletType, { color: theme.colors.accent }]}>
                                {identitySummary.walletType === 'embedded' ? 'Embedded Wallet' : 'External Wallet'}
                            </Text>
                        )}
                    </View>
                )}

                {/* Create Wallet Button for users without wallet */}
                {user && !walletAddress && (
                    <View style={styles.infoSection}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                            Wallet
                        </Text>
                        <TouchableOpacity
                            style={[styles.primaryButton, { backgroundColor: theme.colors.primary }]}
                            onPress={createEmbeddedWalletForUser}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.buttonText, { color: theme.colors.text }]}>
                                Create Wallet
                            </Text>
                        </TouchableOpacity>
                        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                            Create a secure embedded wallet to start earning rewards
                        </Text>
                    </View>
                )}

                {/* Mantle Balance */}
                {embeddedWallet?.address && (
                    <View style={styles.infoSection}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                            Balance
                        </Text>
                        <Text style={[styles.balanceValue, { color: theme.colors.accent }]}>
                            {loadingBalance ? 'Loading...' : `${mantleBalance} MNT`}
                        </Text>
                    </View>
                )}

                {/* Email */}
                {emailAccount && (
                    <View style={styles.infoSection}>
                        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                            Email
                        </Text>
                        <Text style={[styles.value, { color: theme.colors.text }]}>
                            {(emailAccount as any).address}
                        </Text>
                    </View>
                )}

                {/* Alias */}
                <View style={styles.infoSection}>
                    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                        Alias
                    </Text>
                    {isEditingAlias ? (
                        <View style={styles.aliasEditContainer}>
                            <TextInput
                                style={[styles.aliasInput, {
                                    color: theme.colors.text,
                                    borderColor: theme.colors.border,
                                }]}
                                value={alias}
                                onChangeText={setAlias}
                                placeholder="Add a display name (optional)"
                                placeholderTextColor={theme.colors.textSecondary}
                                autoFocus
                            />
                            <View style={styles.aliasButtons}>
                                <TouchableOpacity
                                    style={[styles.aliasButton, { backgroundColor: theme.colors.primary }]}
                                    onPress={saveAlias}
                                >
                                    <Text style={[styles.aliasButtonText, { color: theme.colors.text }]}>
                                        Save
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.aliasButton, { borderColor: theme.colors.border }]}
                                    onPress={() => setIsEditingAlias(false)}
                                >
                                    <Text style={[styles.aliasButtonText, { color: theme.colors.textSecondary }]}>
                                        Cancel
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={styles.aliasDisplayContainer}
                            onPress={() => setIsEditingAlias(true)}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.value, { color: theme.colors.text }]}>
                                {alias || 'Add a display name (optional)'}
                            </Text>
                            <SectionIcon name="pencil-outline" color={theme.colors.textSecondary} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Privacy & Data Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.sectionHeader}>
                    <SectionIcon name="shield-checkmark-outline" color={theme.colors.success} />
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                        Privacy & Data
                    </Text>
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Anonymous sharing
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Allow anonymized motion data for AI research
                        </Text>
                    </View>
                    <Switch
                        value={preferences.dataSharing.allowAnonymousSharing}
                        onValueChange={(value) => updateDataSharingSetting('allowAnonymousSharing', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Research use
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Allow data use in academic research
                        </Text>
                    </View>
                    <Switch
                        value={preferences.dataSharing.allowResearchUse}
                        onValueChange={(value) => updateDataSharingSetting('allowResearchUse', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Commercial use
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Allow data use in commercial AI training
                        </Text>
                    </View>
                    <Switch
                        value={preferences.dataSharing.allowCommercialUse}
                        onValueChange={(value) => updateDataSharingSetting('allowCommercialUse', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>
            </View>

            {/* App Settings Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.sectionHeader}>
                    <SectionIcon name="settings-outline" color={theme.colors.accent} />
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                        App Settings
                    </Text>
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Daily reminders
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Gentle reminders to record sessions
                        </Text>
                    </View>
                    <Switch
                        value={preferences.notifications.dailyReminders}
                        onValueChange={(value) => updateNotificationSetting('dailyReminders', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Streak reminders
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Notifications to maintain your streak
                        </Text>
                    </View>
                    <Switch
                        value={preferences.notifications.streakReminders}
                        onValueChange={(value) => updateNotificationSetting('streakReminders', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            Goal achievements
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Celebrate when you reach goals
                        </Text>
                    </View>
                    <Switch
                        value={preferences.notifications.goalAchievements}
                        onValueChange={(value) => updateNotificationSetting('goalAchievements', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                            New features
                        </Text>
                        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                            Updates about new app features
                        </Text>
                    </View>
                    <Switch
                        value={preferences.notifications.newFeatures}
                        onValueChange={(value) => updateNotificationSetting('newFeatures', value)}
                        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                        thumbColor={theme.colors.text}
                    />
                </View>
            </View>

            {/* Data Management Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.sectionHeader}>
                    <SectionIcon name="folder-outline" color={theme.colors.warning} />
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                        Data Management
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleViewConsent}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            View consent
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Review your data usage agreements
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleExportData}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            Export data
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Download your motion sessions and progress
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleDeleteAllData}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.error }]}>
                            Delete recordings
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Permanently remove all motion sessions
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleDeleteAccount}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.error }]}>
                            Delete account
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Permanently delete your account and all data
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>
            </View>

            {/* Help & Support Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.sectionHeader}>
                    <SectionIcon name="help-circle-outline" color={theme.colors.accent} />
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                        Help & Support
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleHowDataHelps}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            How your data helps
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Learn about AI research and your contribution
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleEthicalPromise}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            Our ethical promise
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Our commitment to responsible AI development
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleTermsAndPrivacy}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            Terms & privacy
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Legal terms and privacy policy
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionItem}
                    onPress={handleHelpSupport}
                    activeOpacity={0.7}
                >
                    <View style={styles.actionInfo}>
                        <Text style={[styles.actionLabel, { color: theme.colors.text }]}>
                            Help & support
                        </Text>
                        <Text style={[styles.actionDescription, { color: theme.colors.textSecondary }]}>
                            Get help or contact support
                        </Text>
                    </View>
                    <SectionIcon name="chevron-forward" color={theme.colors.textSecondary} />
                </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
                    Made with care 💙
                </Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
        paddingTop: 60,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
    },
    card: {
        padding: 20,
        borderRadius: 12,
        marginBottom: 16,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    title: {
        fontSize: 24,
        fontWeight: '600',
        marginLeft: 12,
    },
    subtitle: {
        fontSize: 16,
        marginTop: 8,
        marginBottom: 24,
        textAlign: 'center',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 12,
    },
    infoSection: {
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    value: {
        fontSize: 16,
    },
    addressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    addressText: {
        fontSize: 16,
        fontFamily: 'monospace',
    },
    aliasEditContainer: {
        marginTop: 8,
    },
    aliasInput: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 12,
    },
    aliasButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    aliasButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    aliasButtonText: {
        fontSize: 14,
        fontWeight: '600',
    },
    aliasDisplayContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    settingInfo: {
        flex: 1,
        marginRight: 16,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 2,
    },
    settingDescription: {
        fontSize: 14,
        lineHeight: 20,
    },
    primaryButton: {
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 16,
    },
    secondaryButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryButtonText: {
        fontSize: 14,
        fontWeight: '500',
    },
    infoText: {
        fontSize: 14,
        marginTop: 16,
        textAlign: 'center',
        lineHeight: 20,
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    footerText: {
        fontSize: 14,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    actionInfo: {
        flex: 1,
        marginRight: 16,
    },
    actionLabel: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 2,
    },
    actionDescription: {
        fontSize: 14,
        lineHeight: 20,
    },
    walletType: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 4,
    },
    balanceValue: {
        fontSize: 16,
        fontWeight: '600',
        fontFamily: 'monospace',
    },
});