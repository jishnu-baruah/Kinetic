import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    ScrollView,
} from 'react-native';
import { ActionType } from '../types';
import { SectionIcon } from './SectionIcon';
import ActionTypeService from '../services/ActionTypeService';

// Colors from STYLE.md
const colors = {
    background: '#0a0a0f',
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
    purple: {
        300: '#c084fc',
        500: '#a855f7',
        600: '#9333ea',
        700: '#7c3aed',
    }
};

interface SessionConfirmationModalProps {
    visible: boolean;
    actionType: ActionType;
    duration: number;
    dataPoints: number;
    onConfirm: () => void;
    onCancel: () => void;
    isUploading?: boolean;
}

export default function SessionConfirmationModal({
    visible,
    actionType,
    duration,
    dataPoints,
    onConfirm,
    onCancel,
    isUploading = false
}: SessionConfirmationModalProps) {
    const formatDuration = (ms: number): string => {
        const seconds = Math.round(ms / 1000);
        if (seconds < 60) {
            return `${seconds}s`;
        }
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}m ${remainingSeconds}s`;
    };

    const getQualityIndicator = (): { text: string; color: string; icon: string } => {
        const samplingRate = dataPoints / (duration / 1000);

        if (samplingRate >= 50) {
            return { text: 'Excellent', color: colors.accent, icon: 'checkmark-circle' };
        } else if (samplingRate >= 30) {
            return { text: 'Good', color: colors.purple[500], icon: 'checkmark-circle-outline' };
        } else if (samplingRate >= 10) {
            return { text: 'Fair', color: colors.gray[400], icon: 'warning-outline' };
        } else {
            return { text: 'Poor', color: colors.destructive, icon: 'alert-circle-outline' };
        }
    };

    const quality = getQualityIndicator();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onCancel}
        >
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <ScrollView
                        style={styles.scrollView}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <SectionIcon name="save-outline" color={colors.accent} size={32} />
                            <Text style={styles.title}>Confirm Recording</Text>
                            <Text style={styles.subtitle}>
                                Review your recording before saving
                            </Text>
                        </View>

                        {/* Action Type Information */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <SectionIcon name="hand-left-outline" color={colors.purple[500]} size={20} />
                                <Text style={styles.sectionTitle}>Action Type</Text>
                            </View>
                            <View style={styles.actionTypeCard}>
                                <Text style={styles.actionTypeName}>
                                    {ActionTypeService.formatActionForDisplay(actionType)}
                                </Text>
                                <Text style={styles.actionTypeDescription}>
                                    {actionType.description}
                                </Text>
                                {ActionTypeService.isCustomAction(actionType) && (
                                    <View style={styles.customBadge}>
                                        <SectionIcon name="create-outline" color={colors.purple[500]} size={14} />
                                        <Text style={styles.customBadgeText}>Custom Action</Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* Recording Statistics */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <SectionIcon name="analytics-outline" color={colors.accent} size={20} />
                                <Text style={styles.sectionTitle}>Recording Statistics</Text>
                            </View>
                            <View style={styles.statsGrid}>
                                <View style={styles.statItem}>
                                    <Text style={styles.statLabel}>Duration</Text>
                                    <Text style={styles.statValue}>{formatDuration(duration)}</Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Text style={styles.statLabel}>Data Points</Text>
                                    <Text style={styles.statValue}>{dataPoints.toLocaleString()}</Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Text style={styles.statLabel}>Sample Rate</Text>
                                    <Text style={styles.statValue}>
                                        {Math.round(dataPoints / (duration / 1000))} Hz
                                    </Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Text style={styles.statLabel}>Quality</Text>
                                    <View style={styles.qualityIndicator}>
                                        <SectionIcon name={quality.icon} color={quality.color} size={16} />
                                        <Text style={[styles.statValue, { color: quality.color }]}>
                                            {quality.text}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        {/* Data Preview */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <SectionIcon name="document-text-outline" color={colors.gray[400]} size={20} />
                                <Text style={styles.sectionTitle}>Data Summary</Text>
                            </View>
                            <View style={styles.dataPreview}>
                                <Text style={styles.dataPreviewText}>
                                    This recording will be saved with the selected action type and can be uploaded to the marketplace for others to purchase and use in their projects.
                                </Text>
                                <Text style={styles.dataPreviewNote}>
                                    Action type: <Text style={styles.dataPreviewHighlight}>{actionType.name}</Text>
                                </Text>
                            </View>
                        </View>
                    </ScrollView>

                    {/* Action Buttons */}
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton]}
                            onPress={onCancel}
                            disabled={isUploading}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.button,
                                styles.confirmButton,
                                isUploading && styles.confirmButtonDisabled
                            ]}
                            onPress={onConfirm}
                            disabled={isUploading}
                            activeOpacity={0.7}
                        >
                            {isUploading ? (
                                <>
                                    <SectionIcon name="cloud-upload-outline" color={colors.primaryForeground} size={16} />
                                    <Text style={styles.confirmButtonText}>Saving...</Text>
                                </>
                            ) : (
                                <>
                                    <SectionIcon name="save-outline" color={colors.primaryForeground} size={16} />
                                    <Text style={styles.confirmButtonText}>Save Recording</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        backgroundColor: colors.card,
        borderRadius: 16,
        width: '100%',
        maxWidth: 400,
        maxHeight: '90%',
        borderWidth: 1,
        borderColor: colors.gray[700],
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 12,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 22,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    actionTypeCard: {
        backgroundColor: colors.gray[800],
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    actionTypeName: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    actionTypeDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
        marginBottom: 8,
    },
    customBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.purple[500] + '20',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: colors.purple[500] + '40',
    },
    customBadgeText: {
        fontSize: 12,
        color: colors.purple[500],
        fontWeight: '500',
        marginLeft: 4,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    statItem: {
        width: '48%',
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: colors.gray[700],
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 12,
        color: colors.gray[400],
        marginBottom: 4,
    },
    statValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        textAlign: 'center',
    },
    qualityIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dataPreview: {
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    dataPreviewText: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
        marginBottom: 12,
    },
    dataPreviewNote: {
        fontSize: 14,
        color: colors.foreground,
    },
    dataPreviewHighlight: {
        color: colors.accent,
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        padding: 24,
        paddingTop: 0,
        gap: 12,
    },
    button: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: colors.gray[700],
        borderWidth: 1,
        borderColor: colors.gray[600],
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
    },
    confirmButton: {
        backgroundColor: colors.accent,
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    confirmButtonDisabled: {
        backgroundColor: colors.gray[500],
        shadowOpacity: 0.1,
        opacity: 0.8,
    },
    confirmButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primaryForeground,
        marginLeft: 8,
    },
});