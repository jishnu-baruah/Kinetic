"use client"

import { useState, useEffect } from "react"
import { Grid3X3, List, Filter, ChevronLeft, ChevronRight, AlertCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FiltersSidebar, type FilterState } from "./filters-sidebar"
import { AssetCard, type Asset } from "./asset-card"
import { AssetList } from "./asset-list"
import { MarketplaceSkeleton, AssetCardSkeleton } from "./marketplace-skeleton"
import { DatasetLoadError, EmptyMarketplace } from "./marketplace-error"
import { Dataset } from "@/types/dataset"
import { useMarketplaceState } from "@/hooks/use-marketplace-state"

interface MarketplaceStandaloneProps {
    onAssetView: (asset: Asset) => void
    onRequestAccess: (asset: Asset) => void
}

export function MarketplaceStandalone({ onAssetView, onRequestAccess }: MarketplaceStandaloneProps) {
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [datasets, setDatasets] = useState<Dataset[]>([])
    const [legacyCount, setLegacyCount] = useState(0)

    const {
        filters,
        pagination,
        updateFilters,
        updatePagination,
        resetFilters,
        goToPage,
        getFilterState,
        updateFromFilterState,
    } = useMarketplaceState()

    // Convert dataset to asset format for existing components
    const convertDatasetToAsset = (dataset: Dataset): Asset => {
        const categories = [
            dataset.hand === 'left' ? 'Left Hand' : 'Right Hand',
            dataset.finger.charAt(0).toUpperCase() + dataset.finger.slice(1)
        ];

        // Add action type category
        if (dataset.action_type) {
            if (dataset.action_type.category === 'legacy') {
                categories.push('Legacy Data');
            } else {
                categories.push(dataset.action_type.name);
            }
        }

        return {
            id: dataset.session_id,
            title: `${dataset.hand.charAt(0).toUpperCase() + dataset.hand.slice(1)} ${dataset.finger.charAt(0).toUpperCase() + dataset.finger.slice(1)} Motion`,
            creator: `${dataset.wallet.slice(0, 6)}...${dataset.wallet.slice(-4)}`,
            verified: true, // All tokenized datasets are considered verified
            samplingRate: dataset.sampling_hz,
            duration: `${dataset.duration_sec.toFixed(1)}s`,
            mintDate: new Date(dataset.created_at).toISOString().split('T')[0],
            categories,
            price_wei: dataset.price_wei,
            price_eth: dataset.price_eth,
            token_id: dataset.token_id,
            max_supply: dataset.max_supply,
            description: dataset.description,
            hash: dataset.hash,
            // Add action type information
            action_type: dataset.action_type,
            action_description: dataset.action_description,
            is_legacy: dataset.is_legacy
        };
    };

    // Fetch datasets from API
    const fetchDatasets = async (page: number = 1) => {
        try {
            setLoading(true);
            setError(null);

            const params = new URLSearchParams({
                page: page.toString(),
                limit: pagination.itemsPerPage.toString()
            });

            // Apply filters to API call
            if (filters.search) {
                params.append('search', filters.search);
            }

            if (filters.excludeLegacy) {
                params.append('excludeLegacy', 'true');
            }

            const response = await fetch(`/api/marketplace?${params}`);

            if (!response.ok) {
                throw new Error('Failed to fetch marketplace data');
            }

            const data = await response.json();
            let filteredDatasets = data.listings || [];

            // Count legacy datasets
            const legacyDatasets = filteredDatasets.filter((dataset: Dataset) => dataset.is_legacy);
            setLegacyCount(legacyDatasets.length);

            // Apply client-side filters
            if (filters.categories.length > 0) {
                filteredDatasets = filteredDatasets.filter((dataset: Dataset) => {
                    const datasetCategories = [
                        dataset.hand === 'left' ? 'Left Hand' : 'Right Hand',
                        dataset.finger.charAt(0).toUpperCase() + dataset.finger.slice(1)
                    ];

                    // Add action type category
                    if (dataset.action_type) {
                        if (dataset.action_type.category === 'legacy') {
                            datasetCategories.push('Legacy Data');
                        } else {
                            datasetCategories.push(dataset.action_type.name);
                        }
                    }

                    return filters.categories.some(filterCategory =>
                        datasetCategories.includes(filterCategory)
                    );
                });
            }

            // Apply action type filters
            if (filters.actionTypes && filters.actionTypes.length > 0) {
                filteredDatasets = filteredDatasets.filter((dataset: Dataset) => {
                    if (!dataset.action_type) {
                        return filters.actionTypes.includes('Legacy Data');
                    }

                    if (dataset.action_type.category === 'legacy') {
                        return filters.actionTypes.includes('Legacy Data');
                    }

                    return filters.actionTypes.includes(dataset.action_type.name);
                });
            }

            if (filters.minHz || filters.maxHz) {
                filteredDatasets = filteredDatasets.filter((dataset: Dataset) =>
                    dataset.sampling_hz >= filters.minHz && dataset.sampling_hz <= filters.maxHz
                );
            }

            setDatasets(filteredDatasets);
            updatePagination({
                totalPages: data.pagination?.totalPages || 1,
                totalItems: data.pagination?.totalItems || filteredDatasets.length,
            });

        } catch (err) {
            console.error('Failed to fetch datasets:', err);
            setError(err instanceof Error ? err.message : 'Failed to load marketplace data');
        } finally {
            setLoading(false);
        }
    };

    // Fetch data on component mount and when filters change
    useEffect(() => {
        fetchDatasets(pagination.currentPage);
    }, [pagination.currentPage, filters]);

    // Convert datasets to assets for display
    const assets = datasets.map(convertDatasetToAsset);

    // Handle filter changes from sidebar
    const handleFiltersChange = (newFilters: FilterState) => {
        updateFromFilterState(newFilters);
    };

    return (
        <div className="py-8 lg:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Breadcrumb Navigation */}
                <div className="mb-6 lg:mb-8">
                    <nav className="flex items-center space-x-2 text-sm">
                        <Link
                            href="/"
                            className="text-gray-400 hover:text-white transition-colors flex items-center"
                        >
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            <span className="hidden sm:inline">Home</span>
                            <span className="sm:hidden">Back</span>
                        </Link>
                        <span className="text-gray-600">/</span>
                        <span className="text-white">Marketplace</span>
                    </nav>
                </div>

                {/* Header */}
                <div className="mb-6 lg:mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight text-white sm:text-4xl">All Datasets</h2>
                        <p className="mt-1 lg:mt-2 text-base lg:text-lg text-gray-400">Browse and license verified motion datasets</p>
                    </div>

                    <div className="flex items-center gap-2 lg:gap-3">
                        {/* Mobile Filter Toggle */}
                        <Button
                            variant="outline"
                            size="sm"
                            className="border-purple-500/20 bg-transparent text-white hover:bg-purple-500/10 lg:hidden flex-1 sm:flex-none"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Filter className="mr-2 h-4 w-4" />
                            Filters
                        </Button>

                        {/* View Toggle - Hidden on mobile */}
                        <div className="hidden sm:flex rounded-lg border border-white/5 bg-white/[0.02] p-1">
                            <button
                                onClick={() => setViewMode("grid")}
                                className={`flex h-8 w-8 items-center justify-center rounded-md transition-all duration-300 ${viewMode === "grid" ? "bg-purple-500/20 text-white" : "text-gray-400 hover:text-white"
                                    }`}
                            >
                                <Grid3X3 className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setViewMode("list")}
                                className={`flex h-8 w-8 items-center justify-center rounded-md transition-all duration-300 ${viewMode === "list" ? "bg-purple-500/20 text-white" : "text-gray-400 hover:text-white"
                                    }`}
                            >
                                <List className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                    {/* Sidebar */}
                    <FiltersSidebar
                        filters={getFilterState()}
                        onFiltersChange={handleFiltersChange}
                        isOpen={sidebarOpen}
                        onClose={() => setSidebarOpen(false)}
                    />

                    {/* Assets */}
                    <div className="flex-1 min-w-0">
                        {loading ? (
                            /* Loading State */
                            <div className="space-y-4 sm:space-y-6">
                                <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                                    {Array.from({ length: 6 }).map((_, i) => (
                                        <AssetCardSkeleton key={i} />
                                    ))}
                                </div>
                            </div>
                        ) : error ? (
                            /* Error State */
                            <DatasetLoadError
                                error={error}
                                onRetry={() => fetchDatasets(pagination.currentPage)}
                            />
                        ) : assets.length === 0 ? (
                            /* Empty State */
                            <EmptyMarketplace onClearFilters={resetFilters} />
                        ) : viewMode === "grid" ? (
                            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                                {assets.map((asset) => (
                                    <AssetCard key={asset.id} asset={asset} onView={onAssetView} onRequestAccess={onRequestAccess} />
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-xl border border-white/5 bg-white/[0.02]">
                                <AssetList assets={assets} onView={onAssetView} onRequestAccess={onRequestAccess} />
                            </div>
                        )}

                        {/* Pagination */}
                        {assets.length > 0 && pagination.totalPages > 1 && (
                            <div className="mt-8 flex items-center justify-center gap-2">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
                                    disabled={pagination.currentPage === 1}
                                    onClick={() => goToPage(pagination.currentPage - 1)}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="px-4 text-sm text-gray-400">
                                    Page {pagination.currentPage} of {pagination.totalPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
                                    disabled={pagination.currentPage === pagination.totalPages}
                                    onClick={() => goToPage(pagination.currentPage + 1)}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        )}

                        {/* Dataset Count and Legacy Info */}
                        {assets.length > 0 && (
                            <div className="mt-8 space-y-4">
                                {/* Legacy Data Info */}
                                {legacyCount > 0 && !filters.excludeLegacy && (
                                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                                        <div className="flex items-start gap-3">
                                            <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                                            <div>
                                                <h4 className="text-sm font-medium text-amber-300 mb-1">
                                                    Legacy Data Notice
                                                </h4>
                                                <p className="text-sm text-amber-200/80">
                                                    {legacyCount} dataset{legacyCount !== 1 ? 's' : ''} shown as "Random Test Movement"
                                                    {legacyCount !== 1 ? ' are' : ' is'} from before action type tracking was implemented.
                                                    These datasets may contain various types of motion data.
                                                </p>
                                                <button
                                                    onClick={() => updateFilters({ excludeLegacy: true })}
                                                    className="mt-2 text-xs text-amber-300 hover:text-amber-200 underline"
                                                >
                                                    Hide legacy datasets
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Dataset Count */}
                                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                    <p className="text-sm text-gray-400">
                                        Showing {assets.length} verified motion datasets from the blockchain
                                        {legacyCount > 0 && !filters.excludeLegacy && (
                                            <span className="text-amber-400"> • {legacyCount} legacy dataset{legacyCount !== 1 ? 's' : ''}</span>
                                        )}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}