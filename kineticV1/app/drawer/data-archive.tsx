import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, Shadows, BorderRadius, Spacing } from '../../constants/Colors';

// Remove the colors object and use imported Colors
// Colors from STYLE.md
const colors = Colors;

interface ArchivedSession {
    id: string;
    date: string;
    sessionCount: number;
    totalDuration: number;
    size: string;
}

export default function DataArchiveScreen() {
    const [archivedData] = useState<ArchivedSession[]>([
        // Mock data - in real app this would come from storage
    ]);

    const handleDownloadArchive = (archive: ArchivedSession) => {
        Alert.alert(
            'Download Archive',
            `Download ${archive.sessionCount} sessions from ${archive.date}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Download', onPress: () => console.log('Downloading archive:', archive.id) }
            ]
        );
    };

    const handleDeleteArchive = (archive: ArchivedSession) => {
        Alert.alert(
            'Delete Archive',
            `Permanently delete ${archive.sessionCount} sessions from ${archive.date}? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => console.log('Deleting archive:', archive.id) }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Data Archive</Text>
                    <Text style={styles.subtitle}>
                        Your historical motion data, organized by time period
                    </Text>
                </View>

                {/* Info Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="information-circle-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>About Archives</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We automatically archive your motion data monthly to keep your active sessions organized.
                        Archived data remains yours and can be downloaded or permanently deleted at any time.
                    </Text>
                </View>

                {/* Archives List */}
                {archivedData.length > 0 ? (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Archived Data</Text>
                        {archivedData.map((archive) => (
                            <View key={archive.id} style={styles.archiveCard}>
                                <View style={styles.archiveInfo}>
                                    <Text style={styles.archiveDate}>{archive.date}</Text>
                                    <Text style={styles.archiveDetails}>
                                        {archive.sessionCount} sessions • {archive.totalDuration} minutes • {archive.size}
                                    </Text>
                                </View>
                                <View style={styles.archiveActions}>
                                    <TouchableOpacity
                                        style={styles.actionButton}
                                        onPress={() => handleDownloadArchive(archive)}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name="download-outline" size={20} color={colors.accent} />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.actionButton}
                                        onPress={() => handleDeleteArchive(archive)}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name="trash-outline" size={20} color={colors.destructive} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </View>
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="archive-outline" size={64} color={colors.gray[500]} />
                        <Text style={styles.emptyStateTitle}>No Archived Data</Text>
                        <Text style={styles.emptyStateText}>
                            Your motion data will be automatically archived monthly.
                            Keep recording to build your data history!
                        </Text>
                    </View>
                )}

                {/* Storage Info */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="server-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Storage Information</Text>
                    </View>
                    <View style={styles.storageInfo}>
                        <View style={styles.storageRow}>
                            <Text style={styles.storageLabel}>Active Sessions:</Text>
                            <Text style={styles.storageValue}>0 MB</Text>
                        </View>
                        <View style={styles.storageRow}>
                            <Text style={styles.storageLabel}>Archived Data:</Text>
                            <Text style={styles.storageValue}>0 MB</Text>
                        </View>
                        <View style={styles.storageRow}>
                            <Text style={styles.storageLabel}>Total Storage:</Text>
                            <Text style={styles.storageValue}>0 MB</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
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
        padding: Spacing.xl,
        borderRadius: BorderRadius.lg,
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
        ...Shadows.card,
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
    archiveCard: {
        backgroundColor: colors.card,
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: Spacing.sm,
        ...Shadows.subtle,
    },
    archiveInfo: {
        flex: 1,
    },
    archiveDate: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    archiveDetails: {
        fontSize: 14,
        color: colors.gray[400],
    },
    archiveActions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        padding: Spacing.sm,
        borderRadius: BorderRadius.md,
        backgroundColor: colors.gray[800],
        ...Shadows.subtle,
    },
    emptyState: {
        alignItems: 'center',
        padding: 40,
        marginHorizontal: 20,
    },
    emptyStateTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 16,
        marginBottom: 8,
    },
    emptyStateText: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
    },
    storageInfo: {
        gap: 8,
    },
    storageRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    storageLabel: {
        fontSize: 14,
        color: colors.gray[400],
    },
    storageValue: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
    },
});