"use client"

import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { MarketplaceStandalone } from "@/components/marketplace/marketplace-standalone"
import { MarketplacePageSkeleton, MarketplaceSkeleton } from "@/components/marketplace/marketplace-skeleton"
import { MarketplacePageError } from "@/components/marketplace/marketplace-error"
import { AssetModal } from "@/components/marketplace/asset-modal"
import { PurchaseModal } from "@/components/marketplace/purchase-modal"
import { AuthModal } from "@/components/auth-modal"
import { WalletConnectionModal } from "@/components/wallet-connection-modal"
import { NetworkSwitchModal, useNetworkDetection } from "@/components/network-switch-modal"
import { Footer } from "@/components/footer"
import { useWallet } from "@/hooks/use-wallet"
import { useMarketplaceState } from "@/hooks/use-marketplace-state"
import type { Asset } from "@/components/marketplace/asset-card"
import type { Dataset } from "@/lib/purchase-service"

export default function MarketplacePage() {
    const [authModalOpen, setAuthModalOpen] = useState(false)
    const [walletModalOpen, setWalletModalOpen] = useState(false)
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
    const [assetModalOpen, setAssetModalOpen] = useState(false)
    const [purchaseModalOpen, setPurchaseModalOpen] = useState(false)
    const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null)
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [authMethod, setAuthMethod] = useState<"wallet" | null>(null)
    const [pageLoading, setPageLoading] = useState(true)
    const [pageError, setPageError] = useState<string | null>(null)

    const { isConnected } = useWallet()
    const { showNetworkModal, setShowNetworkModal } = useNetworkDetection()

    // Simulate initial page load
    useEffect(() => {
        const timer = setTimeout(() => {
            setPageLoading(false)
        }, 1000) // Simulate loading time

        return () => clearTimeout(timer)
    }, [])

    const handleAssetView = (asset: Asset) => {
        setSelectedAsset(asset)
        setAssetModalOpen(true)
    }

    const handleRequestAccess = (asset: Asset) => {
        // If wallet is connected, proceed with purchase
        if (isConnected) {
            // Convert Asset to Dataset format for purchase service
            const dataset: Dataset = {
                session_id: asset.id,
                wallet: asset.creator,
                hand: asset.categories.includes('Left Hand') ? 'left' : 'right',
                finger: asset.categories.find(c => ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].includes(c))?.toLowerCase() || 'index',
                duration_sec: parseFloat(asset.duration.replace('s', '')),
                sampling_hz: asset.samplingRate,
                hash: asset.hash || '',
                token_id: asset.token_id,
                price_wei: asset.price_wei || '0',
                max_supply: asset.max_supply || null,
                created_at: asset.mintDate,
                price_eth: asset.price_eth || '0',
                description: asset.description || asset.title
            }

            setSelectedDataset(dataset)
            setPurchaseModalOpen(true)
        } else {
            // Show wallet connection modal
            setWalletModalOpen(true)
        }
    }

    const handleAuth = (method: "wallet") => {
        setWalletModalOpen(true)
    }

    const handleWalletConnectionSuccess = () => {
        setIsAuthenticated(true)
        setAuthMethod("wallet")
    }

    const handleRetry = () => {
        setPageError(null)
        setPageLoading(true)

        // Simulate retry
        setTimeout(() => {
            setPageLoading(false)
        }, 1000)
    }

    // Show loading state
    if (pageLoading) {
        return <MarketplacePageSkeleton />
    }

    // Show error state
    if (pageError) {
        return <MarketplacePageError error={pageError} onRetry={handleRetry} />
    }

    return (
        <main className="min-h-screen bg-[#0a0a0f]">
            <Navigation onAuthClick={() => setAuthModalOpen(true)} />

            {/* Page Header */}
            <div className="pt-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                    <div className="text-center">
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold tracking-tight text-white">
                            Motion Data Marketplace
                        </h1>
                        <p className="mt-4 lg:mt-6 text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto px-4">
                            Discover and license verified motion datasets captured from real human movements.
                            Each dataset is cryptographically verified and stored on the blockchain.
                        </p>
                    </div>
                </div>
            </div>

            {/* Marketplace Component */}
            <MarketplaceStandalone onAssetView={handleAssetView} onRequestAccess={handleRequestAccess} />

            <Footer />

            {/* Modals */}
            <AssetModal
                asset={selectedAsset}
                isOpen={assetModalOpen}
                onClose={() => setAssetModalOpen(false)}
                onRequestAccess={handleRequestAccess}
            />
            <AuthModal
                isOpen={authModalOpen}
                onClose={() => setAuthModalOpen(false)}
                onAuth={handleAuth}
            />
            <WalletConnectionModal
                isOpen={walletModalOpen}
                onClose={() => setWalletModalOpen(false)}
                onConnectionSuccess={handleWalletConnectionSuccess}
            />
            <PurchaseModal
                dataset={selectedDataset}
                isOpen={purchaseModalOpen}
                onClose={() => setPurchaseModalOpen(false)}
                onPurchaseComplete={(purchase) => {
                    console.log('Purchase completed:', purchase)
                    setPurchaseModalOpen(false)
                    // Optionally refresh marketplace or show success message
                }}
            />
            <NetworkSwitchModal
                isOpen={showNetworkModal}
                onClose={() => setShowNetworkModal(false)}
            />
        </main>
    )
}