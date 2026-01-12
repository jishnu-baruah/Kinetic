import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    Alert,
} from 'react-native';
import { ActionType, ValidationResult } from '../types';
import ActionTypeService from '../services/ActionTypeService';
import { SectionIcon } from './SectionIcon';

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

interface ActionTypeSelectorProps {
    selectedActionType: ActionType | null;
    onActionTypeSelect: (actionType: ActionType) => void;
    disabled?: boolean;
}

export default function ActionTypeSelector({
    selectedActionType,
    onActionTypeSelect,
    disabled = false
}: ActionTypeSelectorProps) {
    const [showCustomInput, setShowCustomInput] = useState(false);
    const [customName, setCustomName] = useState('');
    const [customDescription, setCustomDescription] = useState('');
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const commonActions = ActionTypeService.getCommonActions();

    const handleCommonActionSelect = (action: ActionType) => {
        if (disabled) return;

        setShowCustomInput(false);
        setCustomName('');
        setCustomDescription('');
        setValidationErrors([]);
        onActionTypeSelect(action);
    };

    const handleCustomActionToggle = () => {
        if (disabled) return;

        if (showCustomInput) {
            // Cancel custom input
            setShowCustomInput(false);
            setCustomName('');
            setCustomDescription('');
            setValidationErrors([]);
        } else {
            // Show custom input
            setShowCustomInput(true);
        }
    };

    const handleCustomActionSave = () => {
        const validation = ActionTypeService.validateCustomAction(customName, customDescription);

        if (!validation.isValid) {
            setValidationErrors(validation.errors);
            return;
        }

        const customAction = ActionTypeService.createCustomAction(customName, customDescription);
        setValidationErrors([]);
        setShowCustomInput(false);
        setCustomName('');
        setCustomDescription('');
        onActionTypeSelect(customAction);
    };

    const isActionSelected = (action: ActionType): boolean => {
        return selectedActionType?.id === action.id;
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <SectionIcon name="hand-left-outline" color={colors.accent} size={20} />
                <Text style={styles.title}>Select Action Type</Text>
            </View>

            <Text style={styles.subtitle}>
                Choose the type of movement you'll be performing during recording
            </Text>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Common Actions Grid */}
                <View style={styles.actionsGrid}>
                    {commonActions.map((action) => (
                        <TouchableOpacity
                            key={action.id}
                            style={[
                                styles.actionCard,
                                isActionSelected(action) && styles.actionCardSelected,
                                disabled && styles.actionCardDisabled
                            ]}
                            onPress={() => handleCommonActionSelect(action)}
                            disabled={disabled}
                            activeOpacity={0.7}
                        >
                            <View style={styles.actionIconContainer}>
                                <SectionIcon
                                    name={action.icon}
                                    color={isActionSelected(action) ? colors.primaryForeground : colors.accent}
                                    size={24}
                                />
                            </View>
                            <Text style={[
                                styles.actionName,
                                isActionSelected(action) && styles.actionNameSelected
                            ]}>
                                {action.name}
                            </Text>
                            <Text style={[
                                styles.actionDescription,
                                isActionSelected(action) && styles.actionDescriptionSelected
                            ]}>
                                {action.description}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Custom Action Section */}
                <View style={styles.customSection}>
                    <TouchableOpacity
                        style={[
                            styles.customToggle,
                            showCustomInput && styles.customToggleActive,
                            disabled && styles.customToggleDisabled
                        ]}
                        onPress={handleCustomActionToggle}
                        disabled={disabled}
                        activeOpacity={0.7}
                    >
                        <SectionIcon
                            name="add-circle-outline"
                            color={showCustomInput ? colors.primaryForeground : colors.purple[500]}
                            size={20}
                        />
                        <Text style={[
                            styles.customToggleText,
                            showCustomInput && styles.customToggleTextActive
                        ]}>
                            Custom Action
                        </Text>
                    </TouchableOpacity>

                    {showCustomInput && (
                        <View style={styles.customInputContainer}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Action Name *</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={customName}
                                    onChangeText={setCustomName}
                                    placeholder="e.g., Double Tap, Long Press"
                                    placeholderTextColor={colors.gray[500]}
                                    maxLength={100}
                                    editable={!disabled}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Description (Optional)</Text>
                                <TextInput
                                    style={[styles.textInput, styles.textInputMultiline]}
                                    value={customDescription}
                                    onChangeText={setCustomDescription}
                                    placeholder="Describe the movement pattern..."
                                    placeholderTextColor={colors.gray[500]}
                                    maxLength={100}
                                    multiline
                                    numberOfLines={2}
                                    editable={!disabled}
                                />
                            </View>

                            {validationErrors.length > 0 && (
                                <View style={styles.errorContainer}>
                                    {validationErrors.map((error, index) => (
                                        <Text key={index} style={styles.errorText}>
                                            • {error}
                                        </Text>
                                    ))}
                                </View>
                            )}

                            <View style={styles.customActions}>
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={handleCustomActionToggle}
                                    disabled={disabled}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.saveButton,
                                        disabled && styles.saveButtonDisabled
                                    ]}
                                    onPress={handleCustomActionSave}
                                    disabled={disabled}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.saveButtonText}>Save</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>

                {/* Selected Action Display */}
                {selectedActionType && !showCustomInput && (
                    <View style={styles.selectedActionContainer}>
                        <View style={styles.selectedActionHeader}>
                            <SectionIcon name="checkmark-circle" color={colors.accent} size={20} />
                            <Text style={styles.selectedActionTitle}>Selected Action</Text>
                        </View>
                        <View style={styles.selectedActionInfo}>
                            <Text style={styles.selectedActionName}>
                                {ActionTypeService.formatActionForDisplay(selectedActionType)}
                            </Text>
                            <Text style={styles.selectedActionDescription}>
                                {selectedActionType.description}
                            </Text>
                        </View>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    subtitle: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 20,
        lineHeight: 20,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 20,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    actionCard: {
        width: '48%',
        backgroundColor: colors.gray[800],
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 2,
        borderColor: colors.gray[700],
        alignItems: 'center',
    },
    actionCardSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    actionCardDisabled: {
        opacity: 0.5,
    },
    actionIconContainer: {
        marginBottom: 8,
    },
    actionName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.foreground,
        textAlign: 'center',
        marginBottom: 4,
    },
    actionNameSelected: {
        color: colors.primaryForeground,
    },
    actionDescription: {
        fontSize: 12,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 16,
    },
    actionDescriptionSelected: {
        color: colors.primaryForeground,
        opacity: 0.9,
    },
    customSection: {
        marginBottom: 24,
    },
    customToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.gray[800],
        borderRadius: 12,
        padding: 16,
        borderWidth: 2,
        borderColor: colors.gray[700],
    },
    customToggleActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    customToggleDisabled: {
        opacity: 0.5,
    },
    customToggleText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    customToggleTextActive: {
        color: colors.primaryForeground,
    },
    customInputContainer: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 16,
        marginTop: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 8,
    },
    textInput: {
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: colors.foreground,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    textInputMultiline: {
        minHeight: 60,
        textAlignVertical: 'top',
    },
    errorContainer: {
        backgroundColor: colors.destructive + '20',
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.destructive + '40',
    },
    errorText: {
        fontSize: 14,
        color: colors.destructive,
        lineHeight: 20,
    },
    customActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: colors.gray[700],
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
    },
    saveButton: {
        flex: 1,
        backgroundColor: colors.accent,
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
    },
    saveButtonDisabled: {
        backgroundColor: colors.gray[500],
        opacity: 0.6,
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primaryForeground,
    },
    selectedActionContainer: {
        backgroundColor: colors.accent + '20',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.accent + '40',
    },
    selectedActionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    selectedActionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.accent,
        marginLeft: 8,
    },
    selectedActionInfo: {
        marginLeft: 28,
    },
    selectedActionName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 4,
    },
    selectedActionDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
});