/**
 * Network Switch Modal Component
 * Handles network switching prompts and automatic detection
 */

"use client"

import { useState, useEffect } from "react"
import { AlertTriangle, Loader2, CheckCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWallet, useNetworkStatus } from "@/hooks/use-wallet"
import { MANTLE_SEPOLIA_CONFIG } from "@/lib/blockchain-config"

interface NetworkSwitchModalProps {
    isOpen: boolean
    onClose: () => void
    onSwitchComplete?: () => void
}

export function NetworkSwitchModal({ isOpen, onClose, onSwitchComplete }: NetworkSwitchModalProps) {
    const { switchToMantleSepolia, error, clearError } = useWallet()
    const { chainId, isCorrectNetwork, networkName } = useNetworkStatus()
    const [isSwitching, setIsSwitching] = useState(false)
    const [switchSuccess, setSwitchSuccess] = useState(false)

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setIsSwitching(false)
            setSwitchSuccess(false)
            clearError()
        }
    }, [isOpen, clearError])

    // Auto-close modal if network is correct
    useEffect(() => {
        if (isCorrectNetwork && switchSuccess) {
            const timer = setTimeout(() => {
                onClose()
                onSwitchComplete?.()
            }, 1500)
            return () => clearTimeout(timer)
        }
    }, [isCorrectNetwork, switchSuccess, onClose, onSwitchComplete])

    const handleSwitchNetwork = async () => {
        setIsSwitching(true)
        clearError()

        try {
            await switchToMantleSepolia()
            setSwitchSuccess(true)
        } catch (error) {
            console.error('Network switch failed:', error)
        } finally {
            setIsSwitching(false)
        }
    }

    const handleClose = () => {
        if (!isSwitching) {
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0a0a0f] p-6 shadow-2xl">
                {/* Close button */}
                {!isSwitching && (
                    <button
                        onClick={handleClose}
                        className="absolute right-4 top-4 rounded-full p-1 text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
                    >
                        <X className="h-5 w-5" />
                    </button>
                )}

                <div className="text-center">
                    {/* Success State */}
                    {switchSuccess && isCorrectNetwork ? (
                        <div className="space-y-4">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
                                <CheckCircle className="h-8 w-8 text-green-500" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Network Switched!</h3>
                                <p className="mt-2 text-sm text-gray-400">
                                    Successfully connected to {MANTLE_SEPOLIA_CONFIG.name}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Icon */}
                            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/10">
                                {isSwitching ? (
                                    <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
                                ) : (
                                    <AlertTriangle className="h-8 w-8 text-orange-500" />
                                )}
                            </div>

                            {/* Content */}
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-lg font-semibold text-white">
                                        {isSwitching ? 'Switching Network...' : 'Wrong Network Detected'}
                                    </h3>
                                    <p className="mt-2 text-sm text-gray-400">
                                        {isSwitching ? (
                                            'Please confirm the network switch in your wallet'
                                        ) : (
                                            <>
                                                You're currently on <span className="font-medium text-white">{networkName}</span>.
                                                <br />
                                                Please switch to <span className="font-medium text-purple-400">{MANTLE_SEPOLIA_CONFIG.name}</span> to continue.
                                            </>
                                        )}
                                    </p>
                                </div>

                                {/* Current vs Required Network Info */}
                                {!isSwitching && (
                                    <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3 text-left">
                                        <div className="space-y-2 text-xs">
                                            <div className="flex justify-between">
                                                <span className="text-gray-400">Current Network:</span>
                                                <span className="text-white">{networkName} ({chainId})</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-400">Required Network:</span>
                                                <span className="text-purple-400">
                                                    {MANTLE_SEPOLIA_CONFIG.name} ({MANTLE_SEPOLIA_CONFIG.chainId})
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Error Message */}
                                {error && !isSwitching && (
                                    <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                                        <p className="text-sm text-red-400">{error}</p>
                                    </div>
                                )}

                                {/* Actions */}
                                {!isSwitching && (
                                    <div className="flex gap-3">
                                        <Button
                                            variant="outline"
                                            onClick={handleClose}
                                            className="flex-1 border-white/10 bg-transparent text-gray-300 hover:bg-white/5"
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            onClick={handleSwitchNetwork}
                                            className="flex-1 bg-purple-600 text-white hover:bg-purple-700"
                                        >
                                            Switch Network
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

// Network Status Indicator Component
export function NetworkStatusIndicator() {
    const { isCorrectNetwork, networkName, chainId } = useNetworkStatus()
    const { isConnected } = useWallet()

    if (!isConnected) return null

    return (
        <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${isCorrectNetwork
                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
            }`}>
            <div className={`h-2 w-2 rounded-full ${isCorrectNetwork ? 'bg-green-400' : 'bg-orange-400'
                }`} />
            {networkName}
            {chainId && ` (${chainId})`}
        </div>
    )
}

// Hook for automatic network detection
export function useNetworkDetection() {
    const { isConnected, isCorrectNetwork } = useWallet()
    const [showNetworkModal, setShowNetworkModal] = useState(false)

    useEffect(() => {
        // Show network switch modal if connected but on wrong network
        if (isConnected && !isCorrectNetwork) {
            setShowNetworkModal(true)
        } else {
            setShowNetworkModal(false)
        }
    }, [isConnected, isCorrectNetwork])

    return {
        showNetworkModal,
        setShowNetworkModal,
    }
}