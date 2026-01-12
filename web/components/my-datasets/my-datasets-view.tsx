"use client"

import { useState, useEffect } from "react"
import { Grid3X3, List, Filter, ChevronLeft, ChevronRight, AlertCircle, ArrowLeft, Download, Eye, Calendar, Database, User, ShoppingCart } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { AssetCard, type Asset } from "@/components/marketplace/asset-card"
import { AssetList } from "@/components/marketplace/asset-list"
import { MarketplaceSkeleton, AssetCardSkeleton } from "@/components/marketplace/marketplace-skeleton"
import { DatasetLoadError, EmptyMarketplace } from "@/components/marketplace/marketplace-error"
import { Dataset } from "@/types/dataset"
import { walletService } from "@/lib/wallet-provider"

interface MyDatasetsViewProps {
    onAssetView: (asset: Asset) => void
}

interface MyDataset extends Dataset {
    ownership_type: 'created' | 'purchased'
}

interface DatasetSummary {
    total: number
    created: number
    purchased: number
}

export function MyDatasetsView({ onAssetView }: MyDatasetsViewProps) {
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
    const [filterType, setFilterType] = useState<"all" | "created" | "purchased">("all")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [datasets, setDatasets] = useState<MyDataset[]>([])
    const [summary, setSummary] = useState<DatasetSummary>({ total: 0, created: 0, purchased: 0 })
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    // Get current wallet address
    const walletState = walletService.getState()
    const userAddress = walletState.connection?.address

    // Convert dataset to asset format for existing components
    const convertDatasetToAsset = (dataset: MyDataset): Asset => {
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

        // Add ownership type
        categories.push(dataset.ownership_type === 'created' ? 'Created by You' : 'Licensed');

        return {
            id: dataset.session_id,
            title: `${dataset.hand.charAt(0).toUpperCase() + dataset.hand.slice(1)} ${dataset.finger.charAt(0).toUpperCase() + dataset.finger.slice(1)} Motion`,
            creator: dataset.ownership_type === 'created' ? 'You' : `${dataset.wallet.slice(0, 6)}...${dataset.wallet.slice(-4)}`,
            verified: true,
            samplingRate: dataset.sampling_hz,
            duration: `${dataset.duration_sec.toFixed(1)}s`,
            mintDate: new Date(dataset.created_at).toISOString().split('T')[0],
            categories,
            price_wei: dataset.price_wei,
            price_eth: dataset.price_eth,
            token_id: dataset.token_id,
            session_id: dataset.session_id,
            max_supply: dataset.max_supply,
            description: dataset.description,
            hash: dataset.hash,
            action_type: dataset.action_type,
            action_description: dataset.action_description,
            is_legacy: dataset.is_legacy
        };
    };

    // Fetch user's datasets
    const fetchMyDatasets = async (page: number = 1) => {
        if (!userAddress) {
            setError('Wallet not connected')
            setLoading(false)
            return
        }

        try {
            setLoading(true);
            setError(null);

            const params = new URLSearchParams({
                address: userAddress,
                page: page.toString(),
                limit: '12'
            });

            const response = await fetch(`/api/my-datasets?${params}`);

            if (!response.ok) {
                throw new Error('Failed to fetch your datasets');
            }

            const data = await response.json();

            setDatasets(data.datasets || []);
            setSummary(data.summary || { total: 0, created: 0, purchased: 0 });
            setTotalPages(data.pagination?.totalPages || 1);

        } catch (err) {
            console.error('Failed to fetch my datasets:', err);
            setError(err instanceof Error ? err.message : 'Failed to load your datasets');
        } finally {
            setLoading(false);
        }
    };

    // Fetch data on component mount and when page changes
    useEffect(() => {
        fetchMyDatasets(currentPage);
    }, [currentPage, userAddress]);

    // Filter datasets based on ownership type
    const filteredDatasets = datasets.filter(dataset => {
        if (filterType === 'all') return true;
        return dataset.ownership_type === filterType;
    });

    // Convert datasets to assets for display
    const assets = filteredDatasets.map(convertDatasetToAsset);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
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
                        <span className="text-white">My Datasets</span>
                    </nav>
                </div>

                {/* Summary Cards */}
                {!loading && !error && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                                    <Database className="h-5 w-5 text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-400">Total Datasets</p>
                                    <p className="text-2xl font-semibold text-white">{summary.total}</p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                                    <User className="h-5 w-5 text-green-400" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-400">Created by You</p>
                                    <p className="text-2xl font-semibold text-white">{summary.created}</p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                                    <ShoppingCart className="h-5 w-5 text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-400">Licensed</p>
                                    <p className="text-2xl font-semibold text-white">{summary.purchased}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Header with Filters */}
                <div className="mb-6 lg:mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-2xl lg:text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                            {filterType === 'all' ? 'All Datasets' :
                                filterType === 'created' ? 'Created Datasets' : 'Licensed Datasets'}
                        </h2>
                        <p className="mt-1 lg:mt-2 text-base lg:text-lg text-gray-400">
                            {filterType === 'all' ? 'All your owned datasets' :
                                filterType === 'created' ? 'Datasets you created and minted' : 'Datasets you purchased licenses for'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 lg:gap-3">
                        {/* Filter Buttons */}
                        <div className="flex rounded-lg border border-white/5 bg-white/[0.02] p-1">
                            <button
                                onClick={() => setFilterType('all')}
                                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-300 ${filterType === 'all'
                                        ? 'bg-purple-500/20 text-white'
                                        : 'text-gray-400 hover:text-white'
                                    }`}
                            >
                                All ({summary.total})
                            </button>
                            <button
                                onClick={() => setFilterType('created')}
                                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-300 ${filterType === 'created'
                                        ? 'bg-green-500/20 text-white'
                                        : 'text-gray-400 hover:text-white'
                                    }`}
                            >
                                Created ({summary.created})
                            </button>
                            <button
                                onClick={() => setFilterType('purchased')}
                                className={`px-3 py-1.5 text-sm rounded-md transition-all duration-300 ${filterType === 'purchased'
                                        ? 'bg-blue-500/20 text-white'
                                        : 'text-gray-400 hover:text-white'
                                    }`}
                            >
                                Licensed ({summary.purchased})
                            </button>
                        </div>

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
                <div className="min-w-0">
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
                            onRetry={() => fetchMyDatasets(currentPage)}
                        />
                    ) : assets.length === 0 ? (
                        /* Empty State */
                        <div className="text-center py-16">
                            <div className="mb-8">
                                <div className="mx-auto h-24 w-24 rounded-full border-2 border-gray-600/20 bg-gray-600/10 flex items-center justify-center">
                                    <Database className="h-12 w-12 text-gray-500" />
                                </div>
                            </div>

                            <h3 className="text-xl font-semibold text-white mb-2">
                                {filterType === 'all' ? 'No datasets found' :
                                    filterType === 'created' ? 'No created datasets' : 'No licensed datasets'}
                            </h3>
                            <p className="text-gray-400 mb-8 max-w-md mx-auto">
                                {filterType === 'all' ? 'You haven\'t created any datasets or purchased any licenses yet.' :
                                    filterType === 'created' ? 'You haven\'t created any datasets yet. Start by recording motion data with the mobile app.' :
                                        'You haven\'t purchased any dataset licenses yet. Browse the marketplace to find datasets.'}
                            </p>

                            <div className="space-x-4">
                                {filterType !== 'purchased' && (
                                    <Link
                                        href="/marketplace"
                                        className="inline-flex items-center px-4 py-2 border border-purple-500/20 bg-purple-500/10 text-white rounded-lg hover:bg-purple-500/20 transition-all duration-300"
                                    >
                                        Browse Marketplace
                                    </Link>
                                )}
                                {filterType !== 'all' && (
                                    <button
                                        onClick={() => setFilterType('all')}
                                        className="inline-flex items-center px-4 py-2 border border-white/10 bg-transparent text-gray-400 rounded-lg hover:text-white hover:border-white/20 transition-all duration-300"
                                    >
                                        View All Datasets
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : viewMode === "grid" ? (
                        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                            {assets.map((asset) => (
                                <AssetCard
                                    key={asset.id}
                                    asset={asset}
                                    onView={onAssetView}
                                    onRequestAccess={() => { }} // Not needed for owned datasets
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-white/5 bg-white/[0.02]">
                            <AssetList
                                assets={assets}
                                onView={onAssetView}
                                onRequestAccess={() => { }} // Not needed for owned datasets
                            />
                        </div>
                    )}

                    {/* Pagination */}
                    {assets.length > 0 && totalPages > 1 && (
                        <div className="mt-8 flex items-center justify-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-9 w-9 border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
                                disabled={currentPage === 1}
                                onClick={() => handlePageChange(currentPage - 1)}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="px-4 text-sm text-gray-400">
                                Page {currentPage} of {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-9 w-9 border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
                                disabled={currentPage === totalPages}
                                onClick={() => handlePageChange(currentPage + 1)}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}