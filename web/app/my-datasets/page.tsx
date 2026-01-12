"use client"

import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { MyDatasetsView } from "@/components/my-datasets/my-datasets-view"
import { AssetModal } from "@/components/marketplace/asset-modal"
import { AuthModal } from "@/components/auth-modal"
import { WalletConnectionModal } from "@/components/wallet-connection-modal"
import { NetworkSwitchModal, useNetworkDetection } from "@/components/network-switch-modal"
import { Footer } from "@/components/footer"
import { useWallet } from "@/hooks/use-wallet"
import { walletService } from "@/lib/wallet-provider"
import type { Asset } from "@/components/marketplace/asset-card"

export default function MyDatasetsPage() {
    const [authModalOpen, setAuthModalOpen] = useState(false)
    const [walletModalOpen, setWalletModalOpen] = useState(false)
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
    const [assetModalOpen, setAssetModalOpen] = useState(false)
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [pageLoading, setPageLoading] = useState(true)

    const { isConnected } = useWallet()
    const { showNetworkModal, setShowNetworkModal } = useNetworkDetection()

    // Check wallet connection on mount
    useEffect(() => {
        const checkConnection = () => {
            const walletState = walletService.getState()
            setIsAuthenticated(!!walletState.connection)
            setPageLoading(false)
        }

        checkConnection()

        // Subscribe to wallet state changes
        const unsubscribe = walletService.subscribe(checkConnection)
        return unsubscribe
    }, [])

    const handleAssetView = (asset: Asset) => {
        setSelectedAsset(asset)
        setAssetModalOpen(true)
    }

    const handleAuth = () => {
        setWalletModalOpen(true)
    }

    const handleWalletConnectionSuccess = () => {
        setIsAuthenticated(true)
        setWalletModalOpen(false)
    }

    // Show loading state
    if (pageLoading) {
        return (
            <main className="min-h-screen bg-[#0a0a0f]">
                <Navigation onAuthClick={() => setAuthModalOpen(true)} />
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent mx-auto"></div>
                        <p className="text-gray-400">Loading...</p>
                    </div>
                </div>
                <Footer />
            </main>
        )
    }

    // Show auth required state
    if (!isAuthenticated) {
        return (
            <main className="min-h-screen bg-[#0a0a0f]">
                <Navigation onAuthClick={() => setAuthModalOpen(true)} />

                <div className="pt-16">
                    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
                        <div className="text-center">
                            <div className="mb-8">
                                <div className="mx-auto h-24 w-24 rounded-full border-2 border-purple-500/20 bg-purple-500/10 flex items-center justify-center">
                                    <svg className="h-12 w-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                            </div>

                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4">
                                Connect Your Wallet
                            </h1>
                            <p className="text-lg text-gray-400 mb-8 max-w-2xl mx-auto">
                                To view your owned datasets, you need to connect your wallet.
                                This allows us to check which datasets you've created or purchased licenses for.
                            </p>

                            <div className="space-y-4">
                                <button
                                    onClick={handleAuth}
                                    className="inline-flex items-center px-6 py-3 border border-purple-500/20 bg-purple-500/10 text-white font-medium rounded-lg hover:bg-purple-500/20 transition-all duration-300"
                                >
                                    <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    Connect Wallet
                                </button>

                                <div className="text-sm text-gray-500">
                                    <p>Supported wallets: MetaMask, WalletConnect, and more</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <Footer />

                {/* Modals */}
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
                <NetworkSwitchModal
                    isOpen={showNetworkModal}
                    onClose={() => setShowNetworkModal(false)}
                />
            </main>
        )
    }

    return (
        <main className="min-h-screen bg-[#0a0a0f]">
            <Navigation onAuthClick={() => setAuthModalOpen(true)} />

            {/* Page Header */}
            <div className="pt-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                    <div className="text-center">
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                            My Datasets
                        </h1>
                        <p className="mt-4 lg:mt-6 text-lg lg:text-xl text-gray-400 max-w-3xl mx-auto">
                            Manage and download your owned motion datasets.
                            View datasets you've created and licenses you've purchased.
                        </p>
                    </div>
                </div>
            </div>

            {/* My Datasets Component */}
            <MyDatasetsView onAssetView={handleAssetView} />

            <Footer />

            {/* Modals */}
            <AssetModal
                asset={selectedAsset}
                isOpen={assetModalOpen}
                onClose={() => setAssetModalOpen(false)}
                onRequestAccess={() => { }} // Not needed for owned datasets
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
            <NetworkSwitchModal
                isOpen={showNetworkModal}
                onClose={() => setShowNetworkModal(false)}
            />
        </main>
    )
}