import { ActionType } from '../types';

/**
 * Predefined action types for motion recording
 * These represent common finger movements and gestures
 * IMPORTANT: These must match exactly with web/types/dataset.ts COMMON_ACTIONS
 */
export const COMMON_ACTION_TYPES: ActionType[] = [
    {
        id: 'tap',
        name: 'Tap',
        description: 'Single finger tap gesture',
        category: 'common',
        icon: 'finger-print'
    },
    {
        id: 'swipe',
        name: 'Swipe',
        description: 'Directional swipe motion',
        category: 'common',
        icon: 'arrow-up'
    },
    {
        id: 'pinch',
        name: 'Pinch',
        description: 'Pinch to zoom gesture',
        category: 'common',
        icon: 'contract'
    },
    {
        id: 'rotate',
        name: 'Rotate',
        description: 'Rotational finger movement',
        category: 'common',
        icon: 'refresh'
    },
    {
        id: 'shake',
        name: 'Shake',
        description: 'Rapid back-and-forth motion',
        category: 'common',
        icon: 'pulse'
    },
    {
        id: 'draw',
        name: 'Draw',
        description: 'Drawing or writing motion',
        category: 'common',
        icon: 'create-outline'
    }
];

/**
 * Default action type for legacy sessions or when no specific action is selected
 */
export const DEFAULT_ACTION_TYPE: ActionType = {
    id: 'legacy',
    name: 'Random Test Movement',
    description: 'Legacy dataset without specific action type information',
    category: 'legacy',
    icon: 'help-circle'
};

/**
 * Get action type by ID
 */
export function getActionTypeById(id: string): ActionType | undefined {
    return COMMON_ACTION_TYPES.find(action => action.id === id);
}

/**
 * Get all available action types including default
 */
export function getAllActionTypes(): ActionType[] {
    return [DEFAULT_ACTION_TYPE, ...COMMON_ACTION_TYPES];
}

/**
 * Create a custom action type
 */
export function createCustomActionType(name: string, description: string): ActionType {
    return {
        id: `custom-${Date.now()}`,
        name,
        description,
        category: 'custom',
        icon: 'create-outline'
    };
}