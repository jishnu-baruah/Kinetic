import {
    ActionType,
    ValidationResult,
    COMMON_ACTIONS,
    LEGACY_ACTION,
    CUSTOM_ACTION_TEMPLATE,
    VALIDATION_RULES
} from '../constants/ActionTypes';

/**
 * Service for managing action types during IMU recording sessions
 */
export class ActionTypeService {
    /**
     * Get all common action types available for selection
     */
    static getCommonActions(): ActionType[] {
        return [...COMMON_ACTIONS];
    }

    /**
     * Get the legacy action type for datasets without action type information
     */
    static getLegacyAction(): ActionType {
        return { ...LEGACY_ACTION };
    }

    /**
     * Create a custom action type from user input
     */
    static createCustomAction(name: string, description: string): ActionType {
        const customId = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        return {
            id: customId,
            name: name.trim(),
            description: description.trim(),
            ...CUSTOM_ACTION_TEMPLATE
        };
    }

    /**
     * Validate custom action input
     */
    static validateCustomAction(name: string, description?: string): ValidationResult {
        const errors: string[] = [];
        const trimmedName = name?.trim() || '';
        const trimmedDescription = description?.trim() || '';

        // Check if name is provided
        if (!trimmedName) {
            errors.push('Action name is required');
        } else {
            // Check name length
            if (trimmedName.length < VALIDATION_RULES.CUSTOM_ACTION_MIN_LENGTH) {
                errors.push(`Action name must be at least ${VALIDATION_RULES.CUSTOM_ACTION_MIN_LENGTH} characters long`);
            }

            if (trimmedName.length > VALIDATION_RULES.CUSTOM_ACTION_MAX_LENGTH) {
                errors.push(`Action name must be no more than ${VALIDATION_RULES.CUSTOM_ACTION_MAX_LENGTH} characters long`);
            }

            // Check name pattern
            if (!VALIDATION_RULES.CUSTOM_ACTION_PATTERN.test(trimmedName)) {
                errors.push('Action name contains invalid characters. Use only letters, numbers, spaces, and basic punctuation');
            }
        }

        // Check description if provided
        if (description !== undefined) {
            if (trimmedDescription.length > VALIDATION_RULES.CUSTOM_ACTION_MAX_LENGTH) {
                errors.push(`Action description must be no more than ${VALIDATION_RULES.CUSTOM_ACTION_MAX_LENGTH} characters long`);
            }

            if (trimmedDescription && !VALIDATION_RULES.CUSTOM_ACTION_PATTERN.test(trimmedDescription)) {
                errors.push('Action description contains invalid characters. Use only letters, numbers, spaces, and basic punctuation');
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Check if an action type is a common action
     */
    static isCommonAction(actionType: ActionType): boolean {
        return COMMON_ACTIONS.some(action => action.id === actionType.id);
    }

    /**
     * Check if an action type is a custom action
     */
    static isCustomAction(actionType: ActionType): boolean {
        return actionType.category === 'custom';
    }

    /**
     * Check if an action type is a legacy action
     */
    static isLegacyAction(actionType: ActionType): boolean {
        return actionType.id === LEGACY_ACTION.id || actionType.category === 'legacy';
    }

    /**
     * Get action type by ID from common actions
     */
    static getActionById(id: string): ActionType | null {
        const commonAction = COMMON_ACTIONS.find(action => action.id === id);
        if (commonAction) {
            return { ...commonAction };
        }

        if (id === LEGACY_ACTION.id) {
            return { ...LEGACY_ACTION };
        }

        return null;
    }

    /**
     * Format action type for display
     */
    static formatActionForDisplay(actionType: ActionType): string {
        if (this.isLegacyAction(actionType)) {
            return actionType.name;
        }

        if (this.isCustomAction(actionType)) {
            return `${actionType.name} (Custom)`;
        }

        return actionType.name;
    }

    /**
     * Get action type for session metadata
     */
    static getActionForSession(actionType: ActionType): {
        id: string;
        name: string;
        description: string;
        category: string;
    } {
        return {
            id: actionType.id,
            name: actionType.name,
            description: actionType.description,
            category: actionType.category
        };
    }

    /**
     * Validate that an action type is properly formed
     */
    static validateActionType(actionType: any): actionType is ActionType {
        if (!actionType || typeof actionType !== 'object') {
            return false;
        }

        const requiredFields = ['id', 'name', 'description', 'category', 'icon'];
        return requiredFields.every(field =>
            typeof actionType[field] === 'string' && actionType[field].length > 0
        );
    }
}

export default ActionTypeService;