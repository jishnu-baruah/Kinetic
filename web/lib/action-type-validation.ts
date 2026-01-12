/**
 * Action Type Validation Service
 * Provides comprehensive validation for action type data
 */

import { COMMON_ACTIONS, LEGACY_ACTION, ActionType } from '@/types/dataset';

export interface ActionTypeValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    sanitizedData?: {
        action_type_id: string;
        action_type_name: string;
        action_type_description: string;
        action_type_category: 'common' | 'custom' | 'legacy';
        custom_action_description?: string;
    };
}

export class ActionTypeValidator {
    /**
     * Validate action type data for session upload
     */
    static validateActionTypeData(data: any): ActionTypeValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];

        // If no action type data provided, it's valid (will be treated as legacy)
        if (!data.action_type_category && !data.action_type_id && !data.action_type_name) {
            return {
                isValid: true,
                errors: [],
                warnings: ['No action type provided - will be treated as legacy data']
            };
        }

        // Validate category
        if (!data.action_type_category) {
            errors.push('action_type_category is required when providing action type data');
        } else if (!['common', 'custom', 'legacy'].includes(data.action_type_category)) {
            errors.push('action_type_category must be one of: common, custom, legacy');
        }

        // Validate based on category
        if (data.action_type_category === 'common') {
            const result = this.validateCommonAction(data);
            errors.push(...result.errors);
            warnings.push(...result.warnings);
        } else if (data.action_type_category === 'custom') {
            const result = this.validateCustomAction(data);
            errors.push(...result.errors);
            warnings.push(...result.warnings);
        } else if (data.action_type_category === 'legacy') {
            const result = this.validateLegacyAction(data);
            errors.push(...result.errors);
            warnings.push(...result.warnings);
        }

        // General field validation
        if (data.action_type_name && typeof data.action_type_name !== 'string') {
            errors.push('action_type_name must be a string');
        } else if (data.action_type_name && data.action_type_name.length > 50) {
            errors.push('action_type_name must be less than 50 characters');
        }

        if (data.action_type_description && typeof data.action_type_description !== 'string') {
            errors.push('action_type_description must be a string');
        } else if (data.action_type_description && data.action_type_description.length > 200) {
            errors.push('action_type_description must be less than 200 characters');
        }

        if (data.custom_action_description && typeof data.custom_action_description !== 'string') {
            errors.push('custom_action_description must be a string');
        } else if (data.custom_action_description && data.custom_action_description.length > 200) {
            errors.push('custom_action_description must be less than 200 characters');
        }

        // Create sanitized data if valid
        let sanitizedData;
        if (errors.length === 0) {
            sanitizedData = this.sanitizeActionTypeData(data);
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            sanitizedData
        };
    }

    /**
     * Validate common action type
     */
    private static validateCommonAction(data: any): { errors: string[]; warnings: string[] } {
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!data.action_type_id) {
            errors.push('action_type_id is required for common actions');
        } else {
            // Check if it's a valid common action
            const commonAction = COMMON_ACTIONS.find(action => action.id === data.action_type_id);
            if (!commonAction) {
                errors.push(`Invalid common action type: ${data.action_type_id}. Must be one of: ${COMMON_ACTIONS.map(a => a.id).join(', ')}`);
            } else {
                // Validate name matches (flexible matching)
                if (data.action_type_name && data.action_type_name !== commonAction.name) {
                    // Allow exact match or close match
                    const nameMatches = data.action_type_name.toLowerCase().trim() === commonAction.name.toLowerCase().trim();
                    if (!nameMatches) {
                        warnings.push(`action_type_name "${data.action_type_name}" does not match expected name "${commonAction.name}" for action type "${data.action_type_id}"`);
                    }
                }

                // Validate description (more flexible - allow variations)
                if (data.action_type_description && data.action_type_description !== commonAction.description) {
                    // Check if descriptions are similar (allow minor word differences)
                    const providedDesc = data.action_type_description.toLowerCase().trim();
                    const expectedDesc = commonAction.description.toLowerCase().trim();

                    // Allow if they contain similar key words
                    const providedWords = providedDesc.split(/\s+/);
                    const expectedWords = expectedDesc.split(/\s+/);
                    const commonWords = providedWords.filter(word => expectedWords.includes(word));

                    if (commonWords.length < 2) {
                        warnings.push(`action_type_description "${data.action_type_description}" differs from expected "${commonAction.description}" for action type "${data.action_type_id}"`);
                    }
                }
            }
        }

        if (!data.action_type_name) {
            errors.push('action_type_name is required for common actions');
        }

        // Custom description not typically needed for common actions
        if (data.custom_action_description) {
            warnings.push('custom_action_description is not typically used for common actions');
        }

        return { errors, warnings };
    }

    /**
     * Validate custom action type
     */
    private static validateCustomAction(data: any): { errors: string[]; warnings: string[] } {
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!data.action_type_id) {
            errors.push('action_type_id is required for custom actions');
        } else if (data.action_type_id.length < 3) {
            errors.push('action_type_id must be at least 3 characters for custom actions');
        } else if (data.action_type_id.length > 50) {
            errors.push('action_type_id must be less than 50 characters');
        }

        if (!data.action_type_name) {
            errors.push('action_type_name is required for custom actions');
        } else if (data.action_type_name.length < 3) {
            errors.push('action_type_name must be at least 3 characters for custom actions');
        }

        if (!data.custom_action_description) {
            errors.push('custom_action_description is required for custom actions');
        } else if (data.custom_action_description.trim().length < 3) {
            errors.push('custom_action_description must be at least 3 characters for custom actions');
        } else {
            // Check for low-quality descriptions
            const lowQualityWords = ['test', 'random', 'unknown', 'placeholder', 'temp', 'sample'];
            const description = data.custom_action_description.toLowerCase();
            if (lowQualityWords.some(word => description.includes(word))) {
                warnings.push('Consider using a more specific and descriptive action description');
            }
        }

        // Check if custom action conflicts with common actions
        if (data.action_type_name) {
            const conflictingCommon = COMMON_ACTIONS.find(action =>
                action.name.toLowerCase() === data.action_type_name.toLowerCase()
            );
            if (conflictingCommon) {
                warnings.push(`Custom action name "${data.action_type_name}" conflicts with common action. Consider using the common action type instead.`);
            }
        }

        return { errors, warnings };
    }

    /**
     * Validate legacy action type
     */
    private static validateLegacyAction(data: any): { errors: string[]; warnings: string[] } {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Legacy actions should use predefined values
        if (data.action_type_id && data.action_type_id !== LEGACY_ACTION.id) {
            warnings.push(`Legacy action type should use id "${LEGACY_ACTION.id}"`);
        }

        if (data.action_type_name && data.action_type_name !== LEGACY_ACTION.name) {
            warnings.push(`Legacy action type should use name "${LEGACY_ACTION.name}"`);
        }

        return { errors, warnings };
    }

    /**
     * Sanitize and normalize action type data
     */
    private static sanitizeActionTypeData(data: any): {
        action_type_id: string;
        action_type_name: string;
        action_type_description: string;
        action_type_category: 'common' | 'custom' | 'legacy';
        custom_action_description?: string;
    } {
        const category = data.action_type_category;

        if (category === 'common') {
            const commonAction = COMMON_ACTIONS.find(action => action.id === data.action_type_id);
            return {
                action_type_id: data.action_type_id,
                action_type_name: commonAction?.name || data.action_type_name,
                action_type_description: commonAction?.description || data.action_type_description || '',
                action_type_category: 'common'
            };
        } else if (category === 'custom') {
            return {
                action_type_id: data.action_type_id,
                action_type_name: data.action_type_name,
                action_type_description: data.action_type_description || data.custom_action_description || '',
                action_type_category: 'custom',
                custom_action_description: data.custom_action_description
            };
        } else {
            // Legacy
            return {
                action_type_id: LEGACY_ACTION.id,
                action_type_name: LEGACY_ACTION.name,
                action_type_description: LEGACY_ACTION.description,
                action_type_category: 'legacy'
            };
        }
    }

    /**
     * Validate action type query parameters for efficient database queries
     */
    static validateQueryParameters(params: {
        actionType?: string;
        actionCategory?: string;
        excludeLegacy?: boolean;
    }): { isValid: boolean; errors: string[]; sanitizedParams: any } {
        const errors: string[] = [];
        const sanitizedParams: any = {};

        // Validate actionType parameter
        if (params.actionType !== undefined) {
            if (typeof params.actionType !== 'string') {
                errors.push('actionType must be a string');
            } else if (params.actionType !== 'all' && params.actionType !== 'legacy' && params.actionType !== 'custom') {
                // Check if it's a valid common action name
                const isValidCommon = COMMON_ACTIONS.some(action => action.name === params.actionType);
                if (!isValidCommon) {
                    errors.push(`Invalid actionType: ${params.actionType}`);
                }
            }
            sanitizedParams.actionType = params.actionType;
        }

        // Validate actionCategory parameter
        if (params.actionCategory !== undefined) {
            if (typeof params.actionCategory !== 'string') {
                errors.push('actionCategory must be a string');
            } else if (!['all', 'common', 'custom', 'legacy'].includes(params.actionCategory)) {
                errors.push('actionCategory must be one of: all, common, custom, legacy');
            }
            sanitizedParams.actionCategory = params.actionCategory;
        }

        // Validate excludeLegacy parameter
        if (params.excludeLegacy !== undefined) {
            if (typeof params.excludeLegacy !== 'boolean') {
                errors.push('excludeLegacy must be a boolean');
            }
            sanitizedParams.excludeLegacy = params.excludeLegacy;
        }

        return {
            isValid: errors.length === 0,
            errors,
            sanitizedParams
        };
    }

    /**
     * Get optimized database query conditions for action type filtering
     */
    static getQueryConditions(params: {
        actionType?: string;
        actionCategory?: string;
        excludeLegacy?: boolean;
    }): {
        conditions: Array<{ field: string; operator: string; value: any }>;
        orderBy?: { field: string; ascending: boolean };
    } {
        const conditions: Array<{ field: string; operator: string; value: any }> = [];

        // Handle excludeLegacy first
        if (params.excludeLegacy) {
            conditions.push({
                field: 'action_type_id',
                operator: 'not.is',
                value: null
            });
        }

        // Handle actionCategory
        if (params.actionCategory && params.actionCategory !== 'all') {
            if (params.actionCategory === 'legacy') {
                conditions.push({
                    field: 'action_type_id',
                    operator: 'is',
                    value: null
                });
            } else {
                conditions.push({
                    field: 'action_type_category',
                    operator: 'eq',
                    value: params.actionCategory
                });
            }
        }

        // Handle specific actionType
        if (params.actionType && params.actionType !== 'all') {
            if (params.actionType === 'legacy') {
                conditions.push({
                    field: 'action_type_id',
                    operator: 'is',
                    value: null
                });
            } else if (params.actionType === 'custom') {
                conditions.push({
                    field: 'action_type_category',
                    operator: 'eq',
                    value: 'custom'
                });
            } else {
                conditions.push({
                    field: 'action_type_name',
                    operator: 'eq',
                    value: params.actionType
                });
            }
        }

        return {
            conditions,
            orderBy: {
                field: 'created_at',
                ascending: false
            }
        };
    }
}