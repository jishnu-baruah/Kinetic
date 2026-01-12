/**
 * Wallet Connection Modal Component
 * Handles wallet provider selection and connection flow
 */

"use client"

import { useState, useEffect } from "react"
import { X, Wallet, AlertCircle, CheckCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWallet } from "@/hooks/use-wallet"
import { WalletProviderType } from "@/lib/wallet-provider"

interface WalletConnectionModalProps {
    isOpen: boolean
    onClose: () => void
    onConnectionSuccess?: () => void
}

export function WalletConnectionModal({
    isOpen,
    onClose,
    onConnectionSuccess
}: WalletConnectionModalProps) {
    const {
        connect,
        isConnecting,
        error,
        isConnected,
        clearError,
        getAvailableProviders
    } = useWallet()

    const [selectedProvider, setSelectedProvider] = useState<WalletProviderType | null>(null)
    const [connectionState, setConnectionState] = useState<'idle' | 'connecting' | 'success' | 'error'>('idle')

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setSelectedProvider(null)
            setConnectionState('idle')
            clearError()
        }
    }, [isOpen, clearError])

    // Handle successful connection
    useEffect(() => {
        if (isConnected && connectionState === 'connecting') {
            setConnectionState('success')
            setTimeout(() => {
                onClose()
                onConnectionSuccess?.()
            }, 1500)
        }
    }, [isConnected, connectionState, onClose, onConnectionSuccess])

    // Handle connection error
    useEffect(() => {
        if (error && connectionState === 'connecting') {
            setConnectionState('error')
        }
    }, [error, connectionState])

    const handleConnect = async (providerType: WalletProviderType) => {
        setSelectedProvider(providerType)
        setConnectionState('connecting')
        clearError()

        try {
            await connect(providerType)
        } catch (error) {
            console.error('Connection failed:', error)
            setConnectionState('error')
        }
    }

    const handleRetry = () => {
        if (selectedProvider) {
            handleConnect(selectedProvider)
        }
    }

    const handleClose = () => {
        if (connectionState !== 'connecting') {
            onClose()
        }
    }

    if (!isOpen) return null

    const availableProviders = getAvailableProviders()

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0a0a0f] p-6 shadow-2xl">
                {/* Close button */}
                {connectionState !== 'connecting' && (
                    <button
                        onClick={handleClose}
                        className="absolute right-4 top-4 rounded-full p-1 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}

                <div className="text-center">
                    {/* Success State */}
                    {connectionState === 'success' && (
                        <div className="space-y-4">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
                                <CheckCircle className="h-8 w-8 text-green-500" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Wallet Connected!</h3>
                                <p className="mt-2 text-sm text-gray-400">
                                    Successfully connected to your wallet
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Connecting State */}
                    {connectionState === 'connecting' && (
                        <div className="space-y-4">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-purple-500/10">
                                <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Connecting...</h3>
                                <p className="mt-2 text-sm text-gray-400">
                                    Please check your wallet and approve the connection
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Error State */}
                    {connectionState === 'error' && (
                        <div className="space-y-4">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
                                <AlertCircle className="h-8 w-8 text-red-500" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Connection Failed</h3>
                                <p className="mt-2 text-sm text-gray-400">
                                    {error || 'Failed to connect to wallet'}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <Button
                                    variant="outline"
                                    onClick={() => setConnectionState('idle')}
                                    className="flex-1 border-white/10 bg-transparent text-gray-300 hover:bg-white/5"
                                >
                                    Back
                                </Button>
                                <Button
                                    onClick={handleRetry}
                                    className="flex-1 bg-purple-600 text-white hover:bg-purple-700"
                                >
                                    Retry
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Initial State - Provider Selection */}
                    {connectionState === 'idle' && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-lg font-semibold text-white">Connect Wallet</h3>
                                <p className="mt-2 text-sm text-gray-400">
                                    Choose a wallet to connect to the Kinetic marketplace
                                </p>
                            </div>

                            <div className="space-y-3">
                                {availableProviders.map((provider) => (
                                    <button
                                        key={provider.type}
                                        onClick={() => handleConnect(provider.type)}
                                        disabled={!provider.available}
                                        className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all ${provider.available
                                                ? 'border-white/[0.06] bg-[#0f172a] hover:border-white/20 hover:bg-white/[0.02]'
                                                : 'border-white/[0.03] bg-white/[0.01] opacity-50 cursor-not-allowed'
                                            }`}
                                    >
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                                            <Wallet className="h-6 w-6 text-white" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-white">{provider.name}</p>
                                            <p className="text-sm text-[#94a3b8]">
                                                {provider.available
                                                    ? getProviderDescription(provider.type)
                                                    : 'Not available'
                                                }
                                            </p>
                                        </div>
                                        {!provider.available && (
                                            <div className="text-xs text-gray-500">
                                                Not installed
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>

                            {/* Help Text */}
                            <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
                                <p className="text-xs text-gray-400">
                                    Don't have a wallet? Download{' '}
                                    <a
                                        href="https://metamask.io"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-purple-400 hover:text-purple-300"
                                    >
                                        MetaMask
                                    </a>{' '}
                                    to get started.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// Helper function to get provider descriptions
function getProviderDescription(type: WalletProviderType): string {
    switch (type) {
        case 'metamask':
            return 'Connect using MetaMask browser extension'
        case 'walletconnect':
            return 'Connect using WalletConnect protocol'
        case 'injected':
            return 'Connect using browser wallet'
        default:
            return 'Connect to this wallet'
    }
}