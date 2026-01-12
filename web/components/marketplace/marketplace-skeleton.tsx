"use client"

import { Skeleton } from "@/components/ui/skeleton"

export function MarketplaceSkeleton() {
    return (
        <div className="py-8 lg:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Breadcrumb Skeleton */}
                <div className="mb-6 lg:mb-8">
                    <Skeleton className="h-4 w-32 bg-white/5" />
                </div>

                {/* Header Skeleton */}
                <div className="mb-6 lg:mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <Skeleton className="h-8 lg:h-10 w-48 lg:w-64 bg-white/5 mb-2" />
                        <Skeleton className="h-4 lg:h-5 w-80 lg:w-96 bg-white/5" />
                    </div>
                    <div className="flex items-center gap-2 lg:gap-3">
                        <Skeleton className="h-9 w-20 bg-white/5 lg:hidden" />
                        <div className="hidden sm:flex gap-1">
                            <Skeleton className="h-8 w-8 bg-white/5" />
                            <Skeleton className="h-8 w-8 bg-white/5" />
                        </div>
                    </div>
                </div>

                {/* Main Content Skeleton */}
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                    {/* Sidebar Skeleton */}
                    <div className="hidden lg:block w-80 space-y-6">
                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6">
                            <Skeleton className="h-5 w-16 bg-white/5 mb-4" />
                            <Skeleton className="h-10 w-full bg-white/5" />
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6">
                            <Skeleton className="h-5 w-20 bg-white/5 mb-4" />
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="flex items-center space-x-2">
                                        <Skeleton className="h-4 w-4 bg-white/5" />
                                        <Skeleton className="h-4 w-24 bg-white/5" />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6">
                            <Skeleton className="h-5 w-28 bg-white/5 mb-4" />
                            <div className="space-y-3">
                                {Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="flex items-center space-x-2">
                                        <Skeleton className="h-4 w-4 bg-white/5" />
                                        <Skeleton className="h-4 w-20 bg-white/5" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Assets Grid Skeleton */}
                    <div className="flex-1 min-w-0">
                        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <AssetCardSkeleton key={i} />
                            ))}
                        </div>

                        {/* Pagination Skeleton */}
                        <div className="mt-8 flex items-center justify-center gap-2">
                            <Skeleton className="h-9 w-9 bg-white/5" />
                            <Skeleton className="h-4 w-24 bg-white/5" />
                            <Skeleton className="h-9 w-9 bg-white/5" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export function AssetCardSkeleton() {
    return (
        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6">
            {/* Header */}
            <div className="mb-4 flex items-start justify-between">
                <div className="flex-1">
                    <Skeleton className="h-5 w-32 bg-white/5 mb-2" />
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-4 bg-white/5" />
                        <Skeleton className="h-4 w-24 bg-white/5" />
                    </div>
                </div>
                <Skeleton className="h-6 w-16 bg-white/5" />
            </div>

            {/* Metadata */}
            <div className="mb-4 space-y-2">
                <div className="flex justify-between">
                    <Skeleton className="h-4 w-20 bg-white/5" />
                    <Skeleton className="h-4 w-12 bg-white/5" />
                </div>
                <div className="flex justify-between">
                    <Skeleton className="h-4 w-16 bg-white/5" />
                    <Skeleton className="h-4 w-8 bg-white/5" />
                </div>
                <div className="flex justify-between">
                    <Skeleton className="h-4 w-18 bg-white/5" />
                    <Skeleton className="h-4 w-16 bg-white/5" />
                </div>
            </div>

            {/* Categories */}
            <div className="mb-4 flex flex-wrap gap-2">
                <Skeleton className="h-6 w-16 bg-white/5" />
                <Skeleton className="h-6 w-12 bg-white/5" />
                <Skeleton className="h-6 w-20 bg-white/5" />
            </div>

            {/* Price and Actions */}
            <div className="flex items-center justify-between">
                <div>
                    <Skeleton className="h-6 w-20 bg-white/5 mb-1" />
                    <Skeleton className="h-4 w-16 bg-white/5" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-16 bg-white/5" />
                    <Skeleton className="h-8 w-20 bg-white/5" />
                </div>
            </div>
        </div>
    )
}

export function MarketplacePageSkeleton() {
    return (
        <main className="min-h-screen bg-[#0a0a0f]">
            {/* Navigation Skeleton */}
            <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Skeleton className="h-6 w-16 bg-white/5" />
                    <div className="hidden md:flex items-center gap-8">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Skeleton key={i} className="h-4 w-16 bg-white/5" />
                        ))}
                    </div>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-9 w-24 bg-white/5" />
                        <Skeleton className="h-9 w-28 bg-white/5" />
                    </div>
                </div>
            </nav>

            {/* Page Header Skeleton */}
            <div className="pt-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                    <div className="text-center">
                        <Skeleton className="h-12 lg:h-16 w-80 lg:w-96 bg-white/5 mx-auto mb-4 lg:mb-6" />
                        <Skeleton className="h-5 lg:h-6 w-full max-w-3xl bg-white/5 mx-auto mb-2" />
                        <Skeleton className="h-5 lg:h-6 w-2/3 max-w-2xl bg-white/5 mx-auto" />
                    </div>
                </div>
            </div>

            {/* Marketplace Content Skeleton */}
            <MarketplaceSkeleton />
        </main>
    )
}