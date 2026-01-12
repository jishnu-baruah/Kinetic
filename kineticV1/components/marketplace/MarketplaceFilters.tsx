import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    ScrollView,
    TextInput,
} from 'react-native';
import { DesignSystem } from '../../constants/designSystem';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { SectionIcon } from '../SectionIcon';

interface MarketplaceFiltersProps {
    filters: {
        hand?: string;
        finger?: string;
        minDuration?: string;
        maxPrice?: string;
    };
    onFiltersChange: (filters: any) => void;
    loading?: boolean;
}

const HAND_OPTIONS = [
    { value: '', label: 'Any Hand' },
    { value: 'left', label: 'Left Hand' },
    { value: 'right', label: 'Right Hand' },
];

const FINGER_OPTIONS = [
    { value: '', label: 'Any Finger' },
    { value: 'thumb', label: 'Thumb' },
    { value: 'index', label: 'Index' },
    { value: 'middle', label: 'Middle' },
    { value: 'ring', label: 'Ring' },
    { value: 'pinky', label: 'Pinky' },
];

export function MarketplaceFilters({ filters, onFiltersChange, loading }: MarketplaceFiltersProps) {
    const [modalVisible, setModalVisible] = useState(false);
    const [tempFilters, setTempFilters] = useState(filters);

    const handleApplyFilters = () => {
        onFiltersChange(tempFilters);
        setModalVisible(false);
    };

    const handleClearFilters = () => {
        const clearedFilters = {};
        setTempFilters(clearedFilters);
        onFiltersChange(clearedFilters);
        setModalVisible(false);
    };

    const getActiveFilterCount = () => {
        return Object.values(filters).filter(value => value && value !== '').length;
    };

    const getFilterSummary = () => {
        const parts = [];
        if (filters.hand) parts.push(filters.hand);
        if (filters.finger) parts.push(filters.finger);
        if (filters.minDuration) parts.push(`≥${filters.minDuration}s`);
        if (filters.maxPrice) parts.push(`≤${filters.maxPrice} MNT`);

        if (parts.length === 0) return 'All datasets';
        return parts.join(' • ');
    };

    return (
        <>
            <Card style={styles.filtersCard}>
                <TouchableOpacity
                    style={styles.filtersButton}
                    onPress={() => setModalVisible(true)}
                    disabled={loading}
                    activeOpacity={DesignSystem.Animations.activeOpacity}
                >
                    <View style={styles.filtersContent}>
                        <SectionIcon name="filter-outline" color={DesignSystem.Colors.primary} size={20} />
                        <View style={styles.filtersText}>
                            <Text style={styles.filtersTitle}>Filters</Text>
                            <Text style={styles.filtersSubtitle}>{getFilterSummary()}</Text>
                        </View>
                        {getActiveFilterCount() > 0 && (
                            <View style={styles.filterBadge}>
                                <Text style={styles.filterBadgeText}>{getActiveFilterCount()}</Text>
                            </View>
                        )}
                        <SectionIcon name="chevron-forward-outline" color={DesignSystem.Colors.gray[400]} size={16} />
                    </View>
                </TouchableOpacity>
            </Card>

            <Modal
                visible={modalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity
                            onPress={() => setModalVisible(false)}
                            style={styles.modalCloseButton}
                        >
                            <SectionIcon name="close" color={DesignSystem.Colors.foreground} size={24} />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>Filter Datasets</Text>
                        <View style={styles.modalHeaderSpacer} />
                    </View>

                    <ScrollView style={styles.modalContent} contentContainerStyle={styles.modalContentContainer}>
                        {/* Hand Filter */}
                        <View style={styles.filterSection}>
                            <Text style={styles.filterSectionTitle}>Hand</Text>
                            <View style={styles.optionsGrid}>
                                {HAND_OPTIONS.map((option) => (
                                    <TouchableOpacity
                                        key={option.value}
                                        style={[
                                            styles.optionButton,
                                            tempFilters.hand === option.value && styles.optionButtonActive
                                        ]}
                                        onPress={() => setTempFilters(prev => ({ ...prev, hand: option.value }))}
                                    >
                                        <Text style={[
                                            styles.optionText,
                                            tempFilters.hand === option.value && styles.optionTextActive
                                        ]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Finger Filter */}
                        <View style={styles.filterSection}>
                            <Text style={styles.filterSectionTitle}>Finger</Text>
                            <View style={styles.optionsGrid}>
                                {FINGER_OPTIONS.map((option) => (
                                    <TouchableOpacity
                                        key={option.value}
                                        style={[
                                            styles.optionButton,
                                            tempFilters.finger === option.value && styles.optionButtonActive
                                        ]}
                                        onPress={() => setTempFilters(prev => ({ ...prev, finger: option.value }))}
                                    >
                                        <Text style={[
                                            styles.optionText,
                                            tempFilters.finger === option.value && styles.optionTextActive
                                        ]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Duration Filter */}
                        <View style={styles.filterSection}>
                            <Text style={styles.filterSectionTitle}>Minimum Duration (seconds)</Text>
                            <TextInput
                                style={styles.textInput}
                                value={tempFilters.minDuration || ''}
                                onChangeText={(text) => setTempFilters(prev => ({ ...prev, minDuration: text }))}
                                placeholder="e.g. 2.0"
                                placeholderTextColor={DesignSystem.Colors.gray[500]}
                                keyboardType="numeric"
                            />
                        </View>

                        {/* Price Filter */}
                        <View style={styles.filterSection}>
                            <Text style={styles.filterSectionTitle}>Maximum Price (MNT)</Text>
                            <TextInput
                                style={styles.textInput}
                                value={tempFilters.maxPrice || ''}
                                onChangeText={(text) => setTempFilters(prev => ({ ...prev, maxPrice: text }))}
                                placeholder="e.g. 0.01"
                                placeholderTextColor={DesignSystem.Colors.gray[500]}
                                keyboardType="numeric"
                            />
                        </View>
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <Button
                            title="Clear All"
                            onPress={handleClearFilters}
                            variant="ghost"
                            style={styles.clearButton}
                        />
                        <Button
                            title="Apply Filters"
                            onPress={handleApplyFilters}
                            style={styles.applyButton}
                        />
                    </View>
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    filtersCard: {
        marginBottom: DesignSystem.Spacing.base,
        padding: 0,
    },
    filtersButton: {
        padding: DesignSystem.Spacing.base,
    },
    filtersContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    filtersText: {
        flex: 1,
        marginLeft: DesignSystem.Spacing.base,
    },
    filtersTitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
    },
    filtersSubtitle: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        marginTop: 2,
    },
    filterBadge: {
        backgroundColor: DesignSystem.Colors.primary,
        borderRadius: DesignSystem.BorderRadius.full,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: DesignSystem.Spacing.sm,
    },
    filterBadgeText: {
        fontSize: 12,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.primaryForeground,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
        paddingTop: DesignSystem.Layout.safeAreaTop,
    },
    modalCloseButton: {
        padding: DesignSystem.Spacing.sm,
    },
    modalTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
    },
    modalHeaderSpacer: {
        width: 40,
    },
    modalContent: {
        flex: 1,
    },
    modalContentContainer: {
        padding: DesignSystem.Spacing.lg,
    },
    filterSection: {
        marginBottom: DesignSystem.Spacing['2xl'],
    },
    filterSectionTitle: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.base,
    },
    optionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: DesignSystem.Spacing.sm,
    },
    optionButton: {
        paddingHorizontal: DesignSystem.Spacing.base,
        paddingVertical: DesignSystem.Spacing.sm,
        borderRadius: DesignSystem.BorderRadius.md,
        borderWidth: 1,
        borderColor: DesignSystem.Colors.border,
        backgroundColor: DesignSystem.Colors.card,
    },
    optionButtonActive: {
        borderColor: DesignSystem.Colors.primary,
        backgroundColor: DesignSystem.Colors.primary + '20',
    },
    optionText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        fontWeight: DesignSystem.Typography.weights.medium,
    },
    optionTextActive: {
        color: DesignSystem.Colors.primary,
        fontWeight: DesignSystem.Typography.weights.semibold,
    },
    textInput: {
        ...DesignSystem.ComponentStyles.input,
        fontSize: DesignSystem.Typography.sizes.base,
    },
    modalFooter: {
        flexDirection: 'row',
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
        gap: DesignSystem.Spacing.base,
    },
    clearButton: {
        flex: 1,
    },
    applyButton: {
        flex: 2,
    },
});