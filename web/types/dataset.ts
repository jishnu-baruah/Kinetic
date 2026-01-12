/**
 * Dataset Types and Interfaces
 * Shared types for dataset models with action type support
 */

// Action Type Interface
export interface ActionType {
    id: string;
    name: string;
    description: string;
    category: 'common' | 'custom' | 'legacy';
    icon?: string;
}

// Common Action Types
export const COMMON_ACTIONS: ActionType[] = [
    {
        id: 'tap',
        name: 'Tap',
        description: 'Single finger tap gesture',
        category: 'common',
        icon: 'finger-tap'
    },
    {
        id: 'swipe',
        name: 'Swipe',
        description: 'Directional swipe motion',
        category: 'common',
        icon: 'swipe'
    },
    {
        id: 'pinch',
        name: 'Pinch',
        description: 'Pinch to zoom gesture',
        category: 'common',
        icon: 'pinch'
    },
    {
        id: 'rotate',
        name: 'Rotate',
        description: 'Rotational finger movement',
        category: 'common',
        icon: 'rotate'
    },
    {
        id: 'shake',
        name: 'Shake',
        description: 'Rapid back-and-forth motion',
        category: 'common',
        icon: 'shake'
    },
    {
        id: 'draw',
        name: 'Draw',
        description: 'Drawing or writing motion',
        category: 'common',
        icon: 'draw'
    }
];

// Legacy action type for datasets without action type data
export const LEGACY_ACTION: ActionType = {
    id: 'legacy',
    name: 'Random Test Movement',
    description: 'Legacy dataset without specific action type information',
    category: 'legacy',
    icon: 'help-circle'
};

// Enhanced Dataset Interface with Action Type Support
export interface Dataset {
    // Existing fields
    session_id: string;
    wallet: string;
    hand: string;
    finger: string;
    duration_sec: number;
    sampling_hz: number;
    hash: string;
    token_id: string | null;
    price_wei: string | null;
    max_supply: number | null;
    created_at: string;

    // New action type fields
    action_type: ActionType | null;
    action_description: string;
    is_legacy: boolean;

    // Computed fields
    price_eth: string;
    price_usd?: string;
    description: string;
}

// Dataset Listing Interface (from API)
export interface DatasetListing {
    session_id: string;
    wallet: string;
    hand: string;
    finger: string;
    duration_sec: number;
    sampling_hz: number;
    hash: string;
    token_id: string | null;
    price_wei: string | null;
    max_supply: number | null;
    created_at: string;

    // Action type fields from database
    action_type_id?: string | null;
    action_type_name?: string | null;
    action_type_description?: string | null;
    action_type_category?: 'common' | 'custom' | 'legacy' | null;
    custom_action_description?: string | null;
}

// Dataset with enhanced metadata for marketplace display
export interface MarketplaceDataset extends Dataset {
    // Additional marketplace-specific fields
    quality_score?: number;
    download_count?: number;
    rating?: number;
    tags?: string[];
    creator_verified?: boolean;
}

// Action Type Validation Result
export interface ActionTypeValidation {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

// Dataset Filter Options
export interface DatasetFilters {
    search?: string;
    actionTypes?: string[];
    hands?: ('left' | 'right')[];
    fingers?: ('thumb' | 'index' | 'middle' | 'ring' | 'pinky')[];
    minSamplingRate?: number;
    maxSamplingRate?: number;
    minDuration?: number;
    maxDuration?: number;
    minPrice?: string;
    maxPrice?: string;
    excludeLegacy?: boolean;
    verifiedOnly?: boolean;
    sortBy?: 'price' | 'date' | 'popularity' | 'quality' | 'sampling_rate' | 'duration';
    sortOrder?: 'asc' | 'desc';
}

// Dataset Search Result
export interface DatasetSearchResult {
    datasets: Dataset[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    filters: DatasetFilters;
}

// Action Type Service Interface
export interface ActionTypeService {
    getCommonActions(): ActionType[];
    validateCustomAction(description: string): ActionTypeValidation;
    createCustomAction(name: string, description: string): ActionType;
    getActionTypeById(id: string): ActionType | null;
    getActionTypeForDataset(dataset: DatasetListing): ActionType;
}

// Utility functions for action types
export const ActionTypeUtils = {
    // Convert database fields to ActionType object
    fromDatabaseFields(listing: DatasetListing): ActionType | null {
        if (!listing.action_type_id) {
            return null;
        }

        return {
            id: listing.action_type_id,
            name: listing.action_type_name || 'Unknown Action',
            description: listing.custom_action_description || listing.action_type_description || '',
            category: listing.action_type_category || 'custom',
        };
    },

    // Get action type for dataset (with legacy fallback)
    getActionTypeForDataset(listing: DatasetListing): ActionType {
        const actionType = this.fromDatabaseFields(listing);
        return actionType || LEGACY_ACTION;
    },

    // Check if dataset is legacy (no action type data)
    isLegacyDataset(listing: DatasetListing): boolean {
        return !listing.action_type_id;
    },

    // Get display name for action type
    getDisplayName(actionType: ActionType): string {
        return actionType.category === 'legacy' ? 'Random Test Movement' : actionType.name;
    },

    // Get full description for action type
    getFullDescription(actionType: ActionType, customDescription?: string): string {
        if (actionType.category === 'custom' && customDescription) {
            return customDescription;
        }
        return actionType.description;
    },

    // Validate custom action description
    validateCustomAction(description: string): ActionTypeValidation {
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!description || description.trim().length === 0) {
            errors.push('Action description is required');
        } else if (description.trim().length < 3) {
            errors.push('Action description must be at least 3 characters long');
        } else if (description.trim().length > 100) {
            errors.push('Action description must be less than 100 characters');
        }

        // Check for inappropriate content (basic check)
        const inappropriateWords = ['test', 'random', 'unknown', 'placeholder'];
        const lowerDescription = description.toLowerCase();
        if (inappropriateWords.some(word => lowerDescription.includes(word))) {
            warnings.push('Consider using a more specific action description');
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
        };
    },

    // Create action type categories for filtering
    getActionTypeCategories(datasets: Dataset[]): string[] {
        const categories = new Set<string>();

        datasets.forEach(dataset => {
            if (dataset.action_type) {
                if (dataset.action_type.category === 'common') {
                    categories.add(dataset.action_type.name);
                } else if (dataset.action_type.category === 'custom') {
                    categories.add('Custom Actions');
                } else if (dataset.action_type.category === 'legacy') {
                    categories.add('Legacy Data');
                }
            }
        });

        return Array.from(categories).sort();
    },

    // Filter datasets by action type
    filterByActionType(datasets: Dataset[], actionTypeFilters: string[]): Dataset[] {
        if (actionTypeFilters.length === 0) {
            return datasets;
        }

        return datasets.filter(dataset => {
            if (!dataset.action_type) {
                return actionTypeFilters.includes('Legacy Data');
            }

            if (dataset.action_type.category === 'common') {
                return actionTypeFilters.includes(dataset.action_type.name);
            } else if (dataset.action_type.category === 'custom') {
                return actionTypeFilters.includes('Custom Actions');
            } else if (dataset.action_type.category === 'legacy') {
                return actionTypeFilters.includes('Legacy Data');
            }

            return false;
        });
    },

    // Search datasets by action description
    searchByActionDescription(datasets: Dataset[], searchQuery: string): Dataset[] {
        if (!searchQuery || searchQuery.trim().length === 0) {
            return datasets;
        }

        const query = searchQuery.toLowerCase().trim();

        return datasets.filter(dataset => {
            if (!dataset.action_type) {
                return false;
            }

            const name = dataset.action_type.name.toLowerCase();
            const description = dataset.action_type.description.toLowerCase();
            const customDescription = dataset.action_description?.toLowerCase() || '';

            return name.includes(query) ||
                description.includes(query) ||
                customDescription.includes(query);
        });
    }
};