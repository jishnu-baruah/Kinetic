"use client"

import { AlertTriangle, RefreshCw, Home, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface MarketplaceErrorProps {
    error: string
    onRetry?: () => void
    showRetry?: boolean
}

export function MarketplaceError({ error, onRetry, showRetry = true }: MarketplaceErrorProps) {
    return (
        <div className="py-8 lg:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col items-center justify-center rounded-xl border border-red-500/20 bg-red-500/5 py-16 lg:py-20">
                    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
                        <AlertTriangle className="h-8 w-8 text-red-400" />
                    </div>

                    <h3 className="mb-4 text-xl lg:text-2xl font-semibold text-white text-center">
                        Failed to Load Marketplace
                    </h3>

                    <p className="mb-8 max-w-md text-center text-gray-400 px-4">
                        {error || "We're having trouble loading the marketplace data. Please try again."}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">
                        {showRetry && onRetry && (
                            <Button
                                variant="outline"
                                className="border-red-500/20 bg-transparent text-white hover:border-red-500/40 hover:bg-red-500/10"
                                onClick={onRetry}
                            >
                                <RefreshCw className="mr-2 h-4 w-4" />
                                Try Again
                            </Button>
                        )}

                        <Link href="/">
                            <Button
                                variant="outline"
                                className="border-white/10 bg-transparent text-gray-300 hover:bg-white/5"
                            >
                                <Home className="mr-2 h-4 w-4" />
                                Go Home
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}

export function MarketplacePageError({ error, onRetry }: MarketplaceErrorProps) {
    return (
        <main className="min-h-screen bg-[#0a0a0f] flex flex-col">
            {/* Simple Header */}
            <div className="pt-16 pb-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <nav className="flex items-center space-x-2 text-sm mb-6">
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

                    <div className="text-center">
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                            Motion Data Marketplace
                        </h1>
                    </div>
                </div>
            </div>

            {/* Error Content */}
            <div className="flex-1 flex items-center justify-center">
                <MarketplaceError error={error} onRetry={onRetry} />
            </div>
        </main>
    )
}

export function DatasetLoadError({ error, onRetry }: MarketplaceErrorProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-500/20 bg-red-500/5 py-12 lg:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                <AlertTriangle className="h-6 w-6 text-red-400" />
            </div>

            <h3 className="mb-2 text-lg font-semibold text-white text-center">
                Failed to Load Datasets
            </h3>

            <p className="mb-6 max-w-sm text-center text-gray-400 text-sm px-4">
                {error || "Unable to fetch dataset information from the blockchain."}
            </p>

            {onRetry && (
                <Button
                    variant="outline"
                    size="sm"
                    className="border-red-500/20 bg-transparent text-white hover:border-red-500/40 hover:bg-red-500/10"
                    onClick={onRetry}
                >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Try Again
                </Button>
            )}
        </div>
    )
}

export function EmptyMarketplace({ onClearFilters }: { onClearFilters?: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-white/[0.02] py-12 lg:py-16">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.02]">
                <AlertTriangle className="h-6 w-6 text-gray-400" />
            </div>

            <h3 className="mb-2 text-lg font-semibold text-white text-center">
                No Datasets Found
            </h3>

            <p className="mb-6 max-w-sm text-center text-gray-400 text-sm px-4">
                No motion datasets match your current filters. Try adjusting your search criteria.
            </p>

            {onClearFilters && (
                <Button
                    variant="outline"
                    size="sm"
                    className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                    onClick={onClearFilters}
                >
                    Clear Filters
                </Button>
            )}
        </div>
    )
}