import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, ActivityIndicator, TextInput, Modal } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePrivy, useEmbeddedEthereumWallet } from '@privy-io/expo';
import { privacyService, DataSummary, DeletionRequest } from '../../services/PrivacyService';

// Colors from STYLE.md
const colors = {
    background: '#0f0f14',
    foreground: '#ffffff',
    card: '#1a1a1f',
    cardForeground: '#ffffff',
    primary: '#9333ea',
    primaryForeground: '#ffffff',
    accent: '#06b6d4',
    destructive: '#ef4444',
    gray: {
        400: '#9ca3af',
        500: '#6b7280',
        700: '#374151',
        800: '#1f2937',
    },
};

interface PrivacySetting {
    id: string;
    title: string;
    description: string;
    enabled: boolean;
    icon: string;
    type: 'toggle' | 'action';
}

export default function PrivacyControlsScreen() {
    const { user } = usePrivy();
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const embeddedWallet = embeddedWallets?.[0];

    const [dataSummary, setDataSummary] = useState<DataSummary | null>(null);
    const [loading, setLoading] = useState(false);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteType, setDeleteType] = useState<'sessions' | 'all' | 'account'>('sessions');
    const [confirmationText, setConfirmationText] = useState('');
    const [deleting, setDeleting] = useState(false);

    const [settings, setSettings] = useState<PrivacySetting[]>([
        {
            id: 'data-sharing',
            title: 'Data Sharing',
            description: 'Allow your anonymized motion data to be used for AI research',
            enabled: true,
            icon: 'share-outline',
            type: 'toggle'
        },
        {
            id: 'analytics',
            title: 'Usage Analytics',
            description: 'Help improve the app by sharing anonymous usage statistics',
            enabled: true,
            icon: 'analytics-outline',
            type: 'toggle'
        },
        {
            id: 'notifications',
            title: 'Data Processing Notifications',
            description: 'Get notified when your data is used in AI training',
            enabled: false,
            icon: 'notifications-outline',
            type: 'toggle'
        }
    ]);

    // Load user's data summary when component mounts
    useEffect(() => {
        if (embeddedWallet?.address) {
            loadDataSummary();
        }
    }, [embeddedWallet?.address]);

    const loadDataSummary = async () => {
        if (!embeddedWallet?.address) return;

        try {
            setLoading(true);
            const summary = await privacyService.getDataSummary(embeddedWallet.address);
            setDataSummary(summary);
        } catch (error) {
            console.error('Failed to load data summary:', error);
            Alert.alert('Error', 'Failed to load your data summary');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleSetting = (id: string) => {
        setSettings(prev => prev.map(setting =>
            setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
        ));
    };

    const handleViewConsent = () => {
        Alert.alert(
            'Data Consent',
            'View your current consent agreements and data usage permissions.',
            [{ text: 'OK' }]
        );
    };

    const handleExportData = async () => {
        if (!embeddedWallet?.address) {
            Alert.alert('Error', 'Please connect your wallet first');
            return;
        }

        try {
            setLoading(true);
            const downloadUrl = await privacyService.exportUserData(embeddedWallet.address);

            Alert.alert(
                'Data Export Ready',
                'Your data export has been prepared. The download will begin shortly.',
                [
                    {
                        text: 'Download',
                        onPress: () => {
                            // In a real React Native app, you would use a library like react-native-fs
                            // or expo-file-system to handle file downloads
                            console.log('Download URL:', downloadUrl);
                            Alert.alert('Download Started', 'Your data export is being downloaded.');
                        }
                    },
                    { text: 'Cancel', style: 'cancel' }
                ]
            );
        } catch (error) {
            console.error('Export failed:', error);
            Alert.alert('Error', 'Failed to export your data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteData = (type: 'sessions' | 'all' | 'account') => {
        if (!embeddedWallet?.address) {
            Alert.alert('Error', 'Please connect your wallet first');
            return;
        }

        setDeleteType(type);
        setConfirmationText('');
        setDeleteModalVisible(true);
    };

    const handleConfirmDeletion = async () => {
        if (!embeddedWallet?.address || !dataSummary) return;

        const expectedConfirmation = deleteType === 'account' ? 'DELETE MY ACCOUNT' : 'DELETE MY DATA';

        if (confirmationText !== expectedConfirmation) {
            Alert.alert('Error', `Please type exactly: "${expectedConfirmation}"`);
            return;
        }

        try {
            setDeleting(true);

            const request: DeletionRequest = {
                wallet: embeddedWallet.address,
                deleteType,
                confirmation: confirmationText,
            };

            const result = await privacyService.deleteUserData(request);

            setDeleteModalVisible(false);
            setConfirmationText('');

            Alert.alert(
                'Data Deleted',
                `Successfully deleted ${result.deleted.sessions} sessions, ${result.deleted.purchases} purchases, and ${result.deleted.files} files.`,
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            // Reload data summary
                            loadDataSummary();
                        }
                    }
                ]
            );

        } catch (error) {
            console.error('Deletion failed:', error);
            Alert.alert('Error', error instanceof Error ? error.message : 'Failed to delete data');
        } finally {
            setDeleting(false);
        }
    };

    const handleDeleteDataLegacy = () => {
        handleDeleteData('all');
    };

    const handleDeleteAccount = () => {
        handleDeleteData('account');
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Privacy Controls</Text>
                    <Text style={styles.subtitle}>
                        Manage how your data is used and shared
                    </Text>
                </View>

                {/* Privacy Principles */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="shield-checkmark-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Our Privacy Promise</Text>
                    </View>
                    <Text style={styles.cardText}>
                        • Your identity stays private{'\n'}
                        • You choose what to record{'\n'}
                        • You can delete your data anytime{'\n'}
                        • We explain how it&apos;s used{'\n'}
                        • You remain the owner
                    </Text>
                </View>

                {/* Privacy Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Data Sharing Settings</Text>
                    {settings.map((setting) => (
                        <View key={setting.id} style={styles.settingCard}>
                            <View style={styles.settingIcon}>
                                <Ionicons name={setting.icon as any} size={24} color={colors.primary} />
                            </View>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingTitle}>{setting.title}</Text>
                                <Text style={styles.settingDescription}>{setting.description}</Text>
                            </View>
                            <Switch
                                value={setting.enabled}
                                onValueChange={() => handleToggleSetting(setting.id)}
                                trackColor={{ false: colors.gray[700], true: colors.primary }}
                                thumbColor={setting.enabled ? colors.primaryForeground : colors.gray[400]}
                            />
                        </View>
                    ))}
                </View>

                {/* Data Summary */}
                {user && embeddedWallet && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Your Data</Text>

                        {loading ? (
                            <View style={styles.loadingCard}>
                                <ActivityIndicator size="small" color={colors.primary} />
                                <Text style={styles.loadingText}>Loading your data summary...</Text>
                            </View>
                        ) : dataSummary ? (
                            <View style={styles.card}>
                                <View style={styles.cardHeader}>
                                    <Ionicons name="analytics-outline" size={24} color={colors.accent} />
                                    <Text style={styles.cardTitle}>Data Summary</Text>
                                </View>
                                <View style={styles.dataSummaryGrid}>
                                    <View style={styles.dataSummaryItem}>
                                        <Text style={styles.dataSummaryNumber}>{dataSummary.summary.sessions}</Text>
                                        <Text style={styles.dataSummaryLabel}>Sessions</Text>
                                    </View>
                                    <View style={styles.dataSummaryItem}>
                                        <Text style={styles.dataSummaryNumber}>{dataSummary.summary.purchases}</Text>
                                        <Text style={styles.dataSummaryLabel}>Purchases</Text>
                                    </View>
                                </View>
                                {dataSummary.summary.oldestData && (
                                    <Text style={styles.cardText}>
                                        Oldest data: {new Date(dataSummary.summary.oldestData).toLocaleDateString()}
                                    </Text>
                                )}
                                {!dataSummary.summary.hasData && (
                                    <Text style={styles.cardText}>
                                        No data found for your wallet address.
                                    </Text>
                                )}
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={styles.actionCard}
                                onPress={loadDataSummary}
                                activeOpacity={0.7}
                            >
                                <View style={styles.actionIcon}>
                                    <Ionicons name="refresh-outline" size={24} color={colors.accent} />
                                </View>
                                <View style={styles.actionInfo}>
                                    <Text style={styles.actionTitle}>Load Data Summary</Text>
                                    <Text style={styles.actionDescription}>
                                        Check what data is stored for your wallet
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {/* Data Management */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Data Management</Text>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={handleExportData}
                        activeOpacity={0.7}
                    >
                        <View style={styles.actionIcon}>
                            <Ionicons name="download-outline" size={24} color={colors.accent} />
                        </View>
                        <View style={styles.actionInfo}>
                            <Text style={styles.actionTitle}>Export My Data</Text>
                            <Text style={styles.actionDescription}>
                                Download all your data in a portable format (GDPR compliance)
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={handleViewConsent}
                        activeOpacity={0.7}
                    >
                        <View style={styles.actionIcon}>
                            <Ionicons name="document-text-outline" size={24} color={colors.accent} />
                        </View>
                        <View style={styles.actionInfo}>
                            <Text style={styles.actionTitle}>View Consent</Text>
                            <Text style={styles.actionDescription}>
                                Review your current data usage agreements
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => handleDeleteData('sessions')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.actionIcon}>
                            <Ionicons name="document-outline" size={24} color={colors.destructive} />
                        </View>
                        <View style={styles.actionInfo}>
                            <Text style={[styles.actionTitle, { color: colors.destructive }]}>Delete Sessions Only</Text>
                            <Text style={styles.actionDescription}>
                                Delete all your motion recording sessions but keep purchases
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={handleDeleteDataLegacy}
                        activeOpacity={0.7}
                    >
                        <View style={styles.actionIcon}>
                            <Ionicons name="trash-outline" size={24} color={colors.destructive} />
                        </View>
                        <View style={styles.actionInfo}>
                            <Text style={[styles.actionTitle, { color: colors.destructive }]}>Delete All Data</Text>
                            <Text style={styles.actionDescription}>
                                Permanently remove all your motion sessions and purchases
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={handleDeleteAccount}
                        activeOpacity={0.7}
                    >
                        <View style={styles.actionIcon}>
                            <Ionicons name="person-remove-outline" size={24} color={colors.destructive} />
                        </View>
                        <View style={styles.actionInfo}>
                            <Text style={[styles.actionTitle, { color: colors.destructive }]}>Delete Account</Text>
                            <Text style={styles.actionDescription}>
                                Permanently delete your account and all associated data
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                    </TouchableOpacity>
                </View>

                {/* Transparency */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="eye-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Transparency</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We believe in complete transparency about how your data is used.
                        If your data contributes to AI training or research, we&apos;ll notify you
                        and explain the impact of your contribution.
                    </Text>
                </View>
            </ScrollView>

            {/* Deletion Confirmation Modal */}
            <Modal
                visible={deleteModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setDeleteModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity
                            onPress={() => setDeleteModalVisible(false)}
                            style={styles.modalCloseButton}
                            disabled={deleting}
                        >
                            <Ionicons name="close" color={colors.foreground} size={24} />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>Confirm Deletion</Text>
                        <View style={styles.modalHeaderSpacer} />
                    </View>

                    <ScrollView style={styles.modalContent} contentContainerStyle={styles.modalContentContainer}>
                        <View style={styles.warningCard}>
                            <Ionicons name="warning" color={colors.destructive} size={48} />
                            <Text style={styles.warningTitle}>
                                {deleteType === 'account' ? 'Delete Account' : 'Delete Data'}
                            </Text>
                            <Text style={styles.warningText}>
                                {dataSummary?.deletionOptions[deleteType]?.description}
                            </Text>
                        </View>

                        {dataSummary && (
                            <View style={styles.deletionSummary}>
                                <Text style={styles.deletionSummaryTitle}>What will be deleted:</Text>
                                <View style={styles.deletionItems}>
                                    {deleteType !== 'sessions' && (
                                        <>
                                            <Text style={styles.deletionItem}>
                                                • {dataSummary.summary.sessions} motion recording sessions
                                            </Text>
                                            <Text style={styles.deletionItem}>
                                                • {dataSummary.summary.purchases} marketplace purchases
                                            </Text>
                                        </>
                                    )}
                                    {deleteType === 'sessions' && (
                                        <Text style={styles.deletionItem}>
                                            • {dataSummary.summary.sessions} motion recording sessions
                                        </Text>
                                    )}
                                    {deleteType === 'account' && (
                                        <Text style={styles.deletionItem}>
                                            • Your entire account and profile
                                        </Text>
                                    )}
                                    <Text style={styles.deletionItem}>
                                        • All associated files and metadata
                                    </Text>
                                </View>
                            </View>
                        )}

                        <View style={styles.confirmationSection}>
                            <Text style={styles.confirmationLabel}>
                                To confirm, type: <Text style={styles.confirmationPhrase}>
                                    {dataSummary?.deletionOptions[deleteType]?.confirmation}
                                </Text>
                            </Text>
                            <TextInput
                                style={styles.confirmationInput}
                                value={confirmationText}
                                onChangeText={setConfirmationText}
                                placeholder="Type confirmation phrase"
                                placeholderTextColor={colors.gray[500]}
                                editable={!deleting}
                                autoCapitalize="characters"
                            />
                        </View>

                        <View style={styles.warningFooter}>
                            <Text style={styles.warningFooterText}>
                                ⚠️ This action cannot be undone. All data will be permanently deleted.
                            </Text>
                        </View>
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => setDeleteModalVisible(false)}
                            disabled={deleting}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.deleteButton,
                                (!confirmationText || deleting) && styles.deleteButtonDisabled
                            ]}
                            onPress={handleConfirmDeletion}
                            disabled={!confirmationText || deleting}
                        >
                            {deleting ? (
                                <ActivityIndicator size="small" color={colors.primaryForeground} />
                            ) : (
                                <Text style={styles.deleteButtonText}>
                                    {deleteType === 'account' ? 'Delete Account' : 'Delete Data'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 20,
    },
    header: {
        padding: 20,
        paddingBottom: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[400],
        lineHeight: 22,
    },
    card: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        marginHorizontal: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    cardText: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
    section: {
        marginHorizontal: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    settingCard: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    settingIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.gray[800],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    settingInfo: {
        flex: 1,
        marginRight: 12,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    settingDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 18,
    },
    actionCard: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    actionIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.gray[800],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    actionInfo: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    actionDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 18,
    },
    loadingCard: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        fontSize: 14,
        color: colors.gray[400],
        marginLeft: 12,
    },
    dataSummaryGrid: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginVertical: 16,
    },
    dataSummaryItem: {
        alignItems: 'center',
    },
    dataSummaryNumber: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.accent,
        marginBottom: 4,
    },
    dataSummaryLabel: {
        fontSize: 12,
        color: colors.gray[500],
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: colors.background,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[700],
        paddingTop: 60, // Account for status bar
    },
    modalCloseButton: {
        padding: 8,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
    },
    modalHeaderSpacer: {
        width: 40,
    },
    modalContent: {
        flex: 1,
    },
    modalContentContainer: {
        padding: 20,
    },
    warningCard: {
        backgroundColor: colors.destructive + '10',
        borderColor: colors.destructive + '30',
        borderWidth: 1,
        padding: 24,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 20,
    },
    warningTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.destructive,
        marginTop: 12,
        marginBottom: 8,
    },
    warningText: {
        fontSize: 14,
        color: colors.destructive,
        textAlign: 'center',
        lineHeight: 20,
    },
    deletionSummary: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginBottom: 20,
    },
    deletionSummaryTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    deletionItems: {
        gap: 8,
    },
    deletionItem: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
    confirmationSection: {
        marginBottom: 20,
    },
    confirmationLabel: {
        fontSize: 14,
        color: colors.foreground,
        marginBottom: 12,
    },
    confirmationPhrase: {
        fontWeight: '600',
        color: colors.destructive,
        fontFamily: 'monospace',
    },
    confirmationInput: {
        backgroundColor: colors.gray[800],
        borderWidth: 1,
        borderColor: colors.gray[700],
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: colors.foreground,
        fontFamily: 'monospace',
    },
    warningFooter: {
        backgroundColor: colors.gray[800],
        padding: 16,
        borderRadius: 8,
        marginBottom: 20,
    },
    warningFooterText: {
        fontSize: 12,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 18,
    },
    modalFooter: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.gray[700],
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.gray[400],
    },
    deleteButton: {
        flex: 2,
        backgroundColor: colors.destructive,
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    deleteButtonDisabled: {
        opacity: 0.5,
    },
    deleteButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primaryForeground,
    },
});