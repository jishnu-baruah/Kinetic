"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import type { FilterState } from "@/components/marketplace/filters-sidebar"

export interface MarketplaceFilters {
    search: string
    categories: string[]
    actionTypes: string[]
    minHz: number
    maxHz: number
    verifiedOnly: boolean
    excludeLegacy: boolean
    sort: string
    priceRange?: {
        min: number
        max: number
    }
    hand?: ('left' | 'right')[]
    finger?: ('thumb' | 'index' | 'middle' | 'ring' | 'pinky')[]
    sortBy?: 'price' | 'date' | 'popularity' | 'quality'
    sortOrder?: 'asc' | 'desc'
}

export interface PaginationState {
    currentPage: number
    totalPages: number
    itemsPerPage: number
    totalItems: number
}

export interface MarketplaceState {
    filters: MarketplaceFilters
    searchQuery: string
    isLoading: boolean
    error: string | null
    pagination: PaginationState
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

const DEFAULT_PAGINATION: PaginationState = {
    currentPage: 1,
    totalPages: 1,
    itemsPerPage: 6,
    totalItems: 0,
}

export function useMarketplaceState() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const pathname = usePathname()

    // Initialize state from URL parameters
    const [filters, setFilters] = useState<MarketplaceFilters>(() => {
        const urlFilters = { ...DEFAULT_FILTERS }

        // Parse URL parameters
        const search = searchParams.get('search')
        if (search) urlFilters.search = search

        const categories = searchParams.get('categories')
        if (categories) urlFilters.categories = categories.split(',')

        const actionTypes = searchParams.get('actionTypes')
        if (actionTypes) urlFilters.actionTypes = actionTypes.split(',')

        const minHz = searchParams.get('minHz')
        if (minHz) urlFilters.minHz = parseInt(minHz, 10)

        const maxHz = searchParams.get('maxHz')
        if (maxHz) urlFilters.maxHz = parseInt(maxHz, 10)

        const verifiedOnly = searchParams.get('verifiedOnly')
        if (verifiedOnly) urlFilters.verifiedOnly = verifiedOnly === 'true'

        const excludeLegacy = searchParams.get('excludeLegacy')
        if (excludeLegacy) urlFilters.excludeLegacy = excludeLegacy === 'true'

        const sort = searchParams.get('sort')
        if (sort) urlFilters.sort = sort

        return urlFilters
    })

    const [pagination, setPagination] = useState<PaginationState>(() => {
        const page = searchParams.get('page')
        return {
            ...DEFAULT_PAGINATION,
            currentPage: page ? parseInt(page, 10) : 1,
        }
    })

    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Update URL when filters or pagination change
    const updateURL = useCallback((newFilters: MarketplaceFilters, newPagination: PaginationState) => {
        const params = new URLSearchParams()

        // Add non-default filter values to URL
        if (newFilters.search) params.set('search', newFilters.search)
        if (newFilters.categories.length > 0) params.set('categories', newFilters.categories.join(','))
        if (newFilters.actionTypes.length > 0) params.set('actionTypes', newFilters.actionTypes.join(','))
        if (newFilters.minHz !== DEFAULT_FILTERS.minHz) params.set('minHz', newFilters.minHz.toString())
        if (newFilters.maxHz !== DEFAULT_FILTERS.maxHz) params.set('maxHz', newFilters.maxHz.toString())
        if (newFilters.verifiedOnly !== DEFAULT_FILTERS.verifiedOnly) params.set('verifiedOnly', newFilters.verifiedOnly.toString())
        if (newFilters.excludeLegacy !== DEFAULT_FILTERS.excludeLegacy) params.set('excludeLegacy', newFilters.excludeLegacy.toString())
        if (newFilters.sort !== DEFAULT_FILTERS.sort) params.set('sort', newFilters.sort)
        if (newPagination.currentPage > 1) params.set('page', newPagination.currentPage.toString())

        const queryString = params.toString()
        const newUrl = queryString ? `${pathname}?${queryString}` : pathname

        // Use replace to avoid adding to browser history for every filter change
        router.replace(newUrl, { scroll: false })
    }, [router, pathname])

    // Update filters and sync with URL
    const updateFilters = useCallback((newFilters: Partial<MarketplaceFilters>) => {
        const updatedFilters = { ...filters, ...newFilters }
        const resetPagination = { ...pagination, currentPage: 1 } // Reset to page 1 when filters change

        setFilters(updatedFilters)
        setPagination(resetPagination)
        updateURL(updatedFilters, resetPagination)
    }, [filters, pagination, updateURL])

    // Update pagination and sync with URL
    const updatePagination = useCallback((newPagination: Partial<PaginationState>) => {
        const updatedPagination = { ...pagination, ...newPagination }
        setPagination(updatedPagination)
        updateURL(filters, updatedPagination)
    }, [filters, pagination, updateURL])

    // Reset all filters
    const resetFilters = useCallback(() => {
        setFilters(DEFAULT_FILTERS)
        setPagination(DEFAULT_PAGINATION)
        updateURL(DEFAULT_FILTERS, DEFAULT_PAGINATION)
    }, [updateURL])

    // Navigate to specific page
    const goToPage = useCallback((page: number) => {
        updatePagination({ currentPage: page })
    }, [updatePagination])

    // Get marketplace URL with current filters
    const getMarketplaceUrl = useCallback((customFilters?: Partial<MarketplaceFilters>) => {
        const filtersToUse = customFilters ? { ...filters, ...customFilters } : filters
        const params = new URLSearchParams()

        if (filtersToUse.search) params.set('search', filtersToUse.search)
        if (filtersToUse.categories.length > 0) params.set('categories', filtersToUse.categories.join(','))
        if (filtersToUse.actionTypes.length > 0) params.set('actionTypes', filtersToUse.actionTypes.join(','))
        if (filtersToUse.minHz !== DEFAULT_FILTERS.minHz) params.set('minHz', filtersToUse.minHz.toString())
        if (filtersToUse.maxHz !== DEFAULT_FILTERS.maxHz) params.set('maxHz', filtersToUse.maxHz.toString())
        if (filtersToUse.verifiedOnly !== DEFAULT_FILTERS.verifiedOnly) params.set('verifiedOnly', filtersToUse.verifiedOnly.toString())
        if (filtersToUse.excludeLegacy !== DEFAULT_FILTERS.excludeLegacy) params.set('excludeLegacy', filtersToUse.excludeLegacy.toString())
        if (filtersToUse.sort !== DEFAULT_FILTERS.sort) params.set('sort', filtersToUse.sort)

        const queryString = params.toString()
        return queryString ? `/marketplace?${queryString}` : '/marketplace'
    }, [filters])

    // Convert to FilterState format for existing components
    const getFilterState = useCallback((): FilterState => ({
        search: filters.search,
        categories: filters.categories,
        actionTypes: filters.actionTypes,
        minHz: filters.minHz,
        maxHz: filters.maxHz,
        verifiedOnly: filters.verifiedOnly,
        excludeLegacy: filters.excludeLegacy,
        sort: filters.sort,
    }), [filters])

    // Update from FilterState format
    const updateFromFilterState = useCallback((filterState: FilterState) => {
        updateFilters({
            search: filterState.search,
            categories: filterState.categories,
            actionTypes: filterState.actionTypes,
            minHz: filterState.minHz,
            maxHz: filterState.maxHz,
            verifiedOnly: filterState.verifiedOnly,
            excludeLegacy: filterState.excludeLegacy,
            sort: filterState.sort,
        })
    }, [updateFilters])

    const marketplaceState: MarketplaceState = {
        filters,
        searchQuery: filters.search,
        isLoading,
        error,
        pagination,
    }

    return {
        // State
        marketplaceState,
        filters,
        pagination,
        isLoading,
        error,

        // Actions
        updateFilters,
        updatePagination,
        resetFilters,
        goToPage,
        setIsLoading,
        setError,

        // URL and navigation
        getMarketplaceUrl,
        updateURL,

        // Compatibility with existing components
        getFilterState,
        updateFromFilterState,
    }
}