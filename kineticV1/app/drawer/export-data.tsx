import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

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

interface ExportOption {
    id: string;
    title: string;
    description: string;
    icon: string;
    format: string;
    size: string;
}

export default function ExportDataScreen() {
    const [isExporting, setIsExporting] = useState(false);

    const exportOptions: ExportOption[] = [
        {
            id: 'all-sessions',
            title: 'All Motion Sessions',
            description: 'Complete dataset including all recorded finger movements',
            icon: 'library-outline',
            format: 'JSON',
            size: '0 MB'
        },
        {
            id: 'recent-sessions',
            title: 'Recent Sessions (30 days)',
            description: 'Motion data from the last 30 days',
            icon: 'time-outline',
            format: 'JSON',
            size: '0 MB'
        },
        {
            id: 'metadata-only',
            title: 'Session Metadata',
            description: 'Session info without raw motion data (dates, duration, etc.)',
            icon: 'document-text-outline',
            format: 'CSV',
            size: '< 1 MB'
        },
        {
            id: 'gamification-data',
            title: 'Points & Achievements',
            description: 'Your rewards, streaks, and badge progress',
            icon: 'star-outline',
            format: 'JSON',
            size: '< 1 MB'
        }
    ];

    const handleExport = (option: ExportOption) => {
        Alert.alert(
            'Export Data',
            `Export ${option.title} as ${option.format}? This may take a moment.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Export',
                    onPress: async () => {
                        setIsExporting(true);
                        // Simulate export process
                        setTimeout(() => {
                            setIsExporting(false);
                            Alert.alert('Export Complete', 'Your data has been exported successfully.');
                        }, 2000);
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Export Data</Text>
                    <Text style={styles.subtitle}>
                        Download your motion data in standard formats
                    </Text>
                </View>

                {/* Info Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="shield-checkmark-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Your Data Rights</Text>
                    </View>
                    <Text style={styles.cardText}>
                        You own your motion data. Export it anytime in standard formats for personal use,
                        research, or to transfer to other platforms. All exports are secure and private.
                    </Text>
                </View>

                {/* Export Options */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Export Options</Text>
                    {exportOptions.map((option) => (
                        <TouchableOpacity
                            key={option.id}
                            style={styles.exportCard}
                            onPress={() => handleExport(option)}
                            activeOpacity={0.7}
                            disabled={isExporting}
                        >
                            <View style={styles.exportIcon}>
                                <Ionicons name={option.icon as any} size={24} color={colors.primary} />
                            </View>
                            <View style={styles.exportInfo}>
                                <Text style={styles.exportTitle}>{option.title}</Text>
                                <Text style={styles.exportDescription}>{option.description}</Text>
                                <View style={styles.exportMeta}>
                                    <Text style={styles.exportFormat}>Format: {option.format}</Text>
                                    <Text style={styles.exportSize}>Size: {option.size}</Text>
                                </View>
                            </View>
                            <View style={styles.exportAction}>
                                {isExporting ? (
                                    <Ionicons name="hourglass-outline" size={20} color={colors.gray[400]} />
                                ) : (
                                    <Ionicons name="download-outline" size={20} color={colors.accent} />
                                )}
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Technical Details */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="code-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Technical Details</Text>
                    </View>
                    <View style={styles.techDetails}>
                        <View style={styles.techRow}>
                            <Text style={styles.techLabel}>JSON Format:</Text>
                            <Text style={styles.techValue}>Structured data with timestamps</Text>
                        </View>
                        <View style={styles.techRow}>
                            <Text style={styles.techLabel}>CSV Format:</Text>
                            <Text style={styles.techValue}>Spreadsheet-compatible tables</Text>
                        </View>
                        <View style={styles.techRow}>
                            <Text style={styles.techLabel}>Compression:</Text>
                            <Text style={styles.techValue}>ZIP archives for large datasets</Text>
                        </View>
                        <View style={styles.techRow}>
                            <Text style={styles.techLabel}>Privacy:</Text>
                            <Text style={styles.techValue}>No personal identifiers included</Text>
                        </View>
                    </View>
                </View>

                {/* Future Features */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="rocket-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Coming Soon</Text>
                    </View>
                    <Text style={styles.cardText}>
                        • Automated exports to cloud storage{'\n'}
                        • Custom date range selection{'\n'}
                        • API access for developers{'\n'}
                        • Real-time data streaming
                    </Text>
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
    exportCard: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    exportIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.gray[800],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    exportInfo: {
        flex: 1,
    },
    exportTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    exportDescription: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 8,
        lineHeight: 18,
    },
    exportMeta: {
        flexDirection: 'row',
        gap: 16,
    },
    exportFormat: {
        fontSize: 12,
        color: colors.gray[500],
    },
    exportSize: {
        fontSize: 12,
        color: colors.gray[500],
    },
    exportAction: {
        padding: 8,
    },
    techDetails: {
        gap: 8,
    },
    techRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    techLabel: {
        fontSize: 14,
        color: colors.gray[400],
        fontWeight: '500',
    },
    techValue: {
        fontSize: 14,
        color: colors.foreground,
        flex: 1,
        textAlign: 'right',
    },
});