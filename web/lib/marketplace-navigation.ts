"use client"

import type { MarketplaceFilters } from "@/hooks/use-marketplace-state"

export interface MarketplaceNavigationService {
    navigateToMarketplace: (filters?: Partial<MarketplaceFilters>) => string
    navigateToDataset: (datasetId: string) => string
    getMarketplaceUrl: (filters?: Partial<MarketplaceFilters>) => string
    parseFiltersFromUrl: (searchParams: URLSearchParams) => Partial<MarketplaceFilters>
    buildUrlFromFilters: (filters: Partial<MarketplaceFilters>) => string
}

const DEFAULT_FILTERS: MarketplaceFilters = {
    search: "",
    categories: [],
    actionTypes: [],
    minHz: 1,
    maxHz: 1000,
    verifiedOnly: false,
    excludeLegacy: false,
    sort: "newest",
}

export const marketplaceNavigation: MarketplaceNavigationService = {
    navigateToMarketplace: (filters?: Partial<MarketplaceFilters>) => {
        return marketplaceNavigation.getMarketplaceUrl(filters)
    },

    navigateToDataset: (datasetId: string) => {
        return `/marketplace/dataset/${datasetId}`
    },

    getMarketplaceUrl: (filters?: Partial<MarketplaceFilters>) => {
        if (!filters || Object.keys(filters).length === 0) {
            return '/marketplace'
        }

        const params = new URLSearchParams()

        // Add non-default filter values to URL
        if (filters.search) params.set('search', filters.search)
        if (filters.categories && filters.categories.length > 0) {
            params.set('categories', filters.categories.join(','))
        }
        if (filters.actionTypes && filters.actionTypes.length > 0) {
            params.set('actionTypes', filters.actionTypes.join(','))
        }
        if (filters.minHz !== undefined && filters.minHz !== DEFAULT_FILTERS.minHz) {
            params.set('minHz', filters.minHz.toString())
        }
        if (filters.maxHz !== undefined && filters.maxHz !== DEFAULT_FILTERS.maxHz) {
            params.set('maxHz', filters.maxHz.toString())
        }
        if (filters.verifiedOnly !== undefined && filters.verifiedOnly !== DEFAULT_FILTERS.verifiedOnly) {
            params.set('verifiedOnly', filters.verifiedOnly.toString())
        }
        if (filters.excludeLegacy !== undefined && filters.excludeLegacy !== DEFAULT_FILTERS.excludeLegacy) {
            params.set('excludeLegacy', filters.excludeLegacy.toString())
        }
        if (filters.sort && filters.sort !== DEFAULT_FILTERS.sort) {
            params.set('sort', filters.sort)
        }

        const queryString = params.toString()
        return queryString ? `/marketplace?${queryString}` : '/marketplace'
    },

    parseFiltersFromUrl: (searchParams: URLSearchParams) => {
        const filters: Partial<MarketplaceFilters> = {}

        const search = searchParams.get('search')
        if (search) filters.search = search

        const categories = searchParams.get('categories')
        if (categories) filters.categories = categories.split(',').filter(Boolean)

        const actionTypes = searchParams.get('actionTypes')
        if (actionTypes) filters.actionTypes = actionTypes.split(',').filter(Boolean)

        const minHz = searchParams.get('minHz')
        if (minHz) {
            const parsed = parseInt(minHz, 10)
            if (!isNaN(parsed)) filters.minHz = parsed
        }

        const maxHz = searchParams.get('maxHz')
        if (maxHz) {
            const parsed = parseInt(maxHz, 10)
            if (!isNaN(parsed)) filters.maxHz = parsed
        }

        const verifiedOnly = searchParams.get('verifiedOnly')
        if (verifiedOnly) filters.verifiedOnly = verifiedOnly === 'true'

        const excludeLegacy = searchParams.get('excludeLegacy')
        if (excludeLegacy) filters.excludeLegacy = excludeLegacy === 'true'

        const sort = searchParams.get('sort')
        if (sort) filters.sort = sort

        return filters
    },

    buildUrlFromFilters: (filters: Partial<MarketplaceFilters>) => {
        return marketplaceNavigation.getMarketplaceUrl(filters)
    },
}

// Deep linking utilities
export const createMarketplaceLink = (filters?: Partial<MarketplaceFilters>) => {
    return marketplaceNavigation.getMarketplaceUrl(filters)
}

export const createDatasetLink = (datasetId: string) => {
    return marketplaceNavigation.navigateToDataset(datasetId)
}

// Predefined filter combinations for common use cases
export const COMMON_FILTER_PRESETS = {
    tapGestures: {
        actionTypes: ['Tap'],
        excludeLegacy: true,
    },
    swipeGestures: {
        actionTypes: ['Swipe'],
        excludeLegacy: true,
    },
    highFrequency: {
        minHz: 100,
        excludeLegacy: true,
    },
    leftHand: {
        categories: ['Left Hand'],
    },
    rightHand: {
        categories: ['Right Hand'],
    },
    verifiedOnly: {
        verifiedOnly: true,
    },
    noLegacy: {
        excludeLegacy: true,
    },
} as const

export type FilterPreset = keyof typeof COMMON_FILTER_PRESETS

export const applyFilterPreset = (preset: FilterPreset): Partial<MarketplaceFilters> => {
    return COMMON_FILTER_PRESETS[preset]
}

export const createPresetLink = (preset: FilterPreset) => {
    return createMarketplaceLink(applyFilterPreset(preset))
}