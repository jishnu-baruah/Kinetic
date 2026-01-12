import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    TouchableOpacity,
    Modal,
} from 'react-native';
import Papa from 'papaparse';
import { DesignSystem } from '../constants/designSystem';
import { SectionIcon } from './SectionIcon';
import { Button } from './ui/Button';

interface CSVViewerProps {
    visible: boolean;
    fileUri: string;
    fileName: string;
    onClose: () => void;
    onShare?: () => void;
}

interface CSVData {
    headers: string[];
    rows: string[][];
}

export function CSVViewer({ visible, fileUri, fileName, onClose, onShare }: CSVViewerProps) {
    const [csvData, setCsvData] = useState<CSVData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (visible && fileUri) {
            loadCSVData();
        }
    }, [visible, fileUri]);

    const loadCSVData = async () => {
        try {
            setLoading(true);
            setError(null);

            console.log('📊 Loading CSV from:', fileUri);

            // Read file content
            const response = await fetch(fileUri);
            const csvText = await response.text();

            console.log('📊 CSV content length:', csvText.length);

            // Parse CSV
            Papa.parse(csvText, {
                complete: (results) => {
                    console.log('📊 Parsed CSV:', results.data.length, 'rows');

                    if (results.data && results.data.length > 0) {
                        const headers = results.data[0] as string[];
                        const rows = results.data.slice(1) as string[][];

                        setCsvData({ headers, rows });
                    } else {
                        setError('No data found in CSV file');
                    }
                },
                error: (error) => {
                    console.error('📊 CSV parse error:', error);
                    setError('Failed to parse CSV file');
                },
                header: false,
                skipEmptyLines: true,
            });
        } catch (err) {
            console.error('📊 Failed to load CSV:', err);
            setError(err instanceof Error ? err.message : 'Failed to load CSV file');
        } finally {
            setLoading(false);
        }
    };

    const renderTable = () => {
        if (!csvData) return null;

        const { headers, rows } = csvData;
        const displayRows = rows.slice(0, 100); // Limit to first 100 rows for performance

        return (
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View style={styles.table}>
                    {/* Header Row */}
                    <View style={styles.headerRow}>
                        {headers.map((header, index) => (
                            <View key={index} style={styles.headerCell}>
                                <Text style={styles.headerText} numberOfLines={2}>
                                    {header}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Data Rows - Now with vertical scrolling */}
                    <ScrollView
                        style={styles.tableBody}
                        showsVerticalScrollIndicator={true}
                        nestedScrollEnabled={true}
                    >
                        {displayRows.map((row, rowIndex) => (
                            <View key={rowIndex} style={styles.dataRow}>
                                {row.map((cell, cellIndex) => (
                                    <View key={cellIndex} style={styles.dataCell}>
                                        <Text style={styles.cellText} numberOfLines={1}>
                                            {cell}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </ScrollView>
        );
    };

    const renderStats = () => {
        if (!csvData) return null;

        return (
            <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                    <SectionIcon name="grid-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.statLabel}>Columns</Text>
                    <Text style={styles.statValue}>{csvData.headers.length}</Text>
                </View>
                <View style={styles.statItem}>
                    <SectionIcon name="list-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.statLabel}>Rows</Text>
                    <Text style={styles.statValue}>{csvData.rows.length}</Text>
                </View>
                <View style={styles.statItem}>
                    <SectionIcon name="document-text-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.statLabel}>Size</Text>
                    <Text style={styles.statValue}>{fileName.split('_').pop()}</Text>
                </View>
            </View>
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <SectionIcon name="close" color={DesignSystem.Colors.foreground} size={24} />
                    </TouchableOpacity>
                    <View style={styles.titleContainer}>
                        <Text style={styles.title}>CSV Viewer</Text>
                        <Text style={styles.subtitle} numberOfLines={1}>
                            {fileName}
                        </Text>
                    </View>
                    <TouchableOpacity onPress={onShare} style={styles.shareButton}>
                        <SectionIcon name="share-outline" color={DesignSystem.Colors.primary} size={24} />
                    </TouchableOpacity>
                </View>

                {loading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={DesignSystem.Colors.primary} />
                        <Text style={styles.loadingText}>Loading CSV data...</Text>
                    </View>
                )}

                {error && (
                    <View style={styles.errorContainer}>
                        <SectionIcon name="alert-circle-outline" color={DesignSystem.Colors.destructive} size={48} />
                        <Text style={styles.errorTitle}>Failed to Load CSV</Text>
                        <Text style={styles.errorText}>{error}</Text>
                        <Button
                            title="Retry"
                            onPress={loadCSVData}
                            variant="secondary"
                            size="sm"
                        />
                    </View>
                )}

                {csvData && !loading && !error && (
                    <View style={styles.content}>
                        {renderStats()}
                        <View style={styles.tableContainer}>
                            <Text style={styles.tableTitle}>Data Preview</Text>
                            {csvData.rows.length > 100 && (
                                <Text style={styles.tableNote}>
                                    Showing first 100 rows of {csvData.rows.length} total
                                </Text>
                            )}
                            {renderTable()}
                        </View>
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
        paddingTop: DesignSystem.Layout.safeAreaTop,
    },
    closeButton: {
        padding: DesignSystem.Spacing.sm,
    },
    shareButton: {
        padding: DesignSystem.Spacing.sm,
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: DesignSystem.Spacing.base,
    },
    title: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
    },
    subtitle: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginTop: 2,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    loadingText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        marginTop: DesignSystem.Spacing.base,
    },
    errorContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    errorTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.sm,
    },
    errorText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.destructive,
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.lg,
    },
    content: {
        flex: 1,
        padding: DesignSystem.Spacing.lg,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: DesignSystem.Colors.card,
        borderRadius: DesignSystem.BorderRadius.lg,
        padding: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.lg,
    },
    statItem: {
        alignItems: 'center',
    },
    statLabel: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[400],
        marginTop: 4,
    },
    statValue: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: 2,
    },
    tableContainer: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.card,
        borderRadius: DesignSystem.BorderRadius.lg,
        padding: DesignSystem.Spacing.base,
    },
    tableTitle: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.sm,
    },
    tableNote: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[400],
        marginBottom: DesignSystem.Spacing.base,
    },
    table: {
        borderWidth: 1,
        borderColor: DesignSystem.Colors.border,
        borderRadius: DesignSystem.BorderRadius.base,
        overflow: 'hidden',
    },
    headerRow: {
        flexDirection: 'row',
        backgroundColor: DesignSystem.Colors.gray[800],
    },
    headerCell: {
        width: 120,
        padding: DesignSystem.Spacing.sm,
        borderRightWidth: 1,
        borderRightColor: DesignSystem.Colors.border,
        justifyContent: 'center',
    },
    headerText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        textAlign: 'center',
    },
    tableBody: {
        maxHeight: 400,
    },
    dataRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
    },
    dataCell: {
        width: 120,
        padding: DesignSystem.Spacing.sm,
        borderRightWidth: 1,
        borderRightColor: DesignSystem.Colors.border,
        justifyContent: 'center',
    },
    cellText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[300],
        textAlign: 'center',
    },
});