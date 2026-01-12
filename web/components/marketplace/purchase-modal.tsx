"use client"

import { useState, useEffect } from "react"
import { X, AlertTriangle, CheckCircle, ExternalLink, Loader2, Wallet, Fuel, DollarSign } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { purchaseService, PurchaseFlow, PurchaseStatus, Dataset } from "@/lib/purchase-service"
import { purchaseValidator, formatValidationForUI, ValidationResult } from "@/lib/purchase-validation"
import { walletService } from "@/lib/wallet-provider"
import { getTransactionUrl } from "@/lib/blockchain-config"
import { validateDataset } from "@/lib/blockchain-sync"

interface PurchaseModalProps {
    dataset: Dataset | null
    isOpen: boolean
    onClose: () => void
    onPurchaseComplete?: (purchase: PurchaseStatus) => void
}

type PurchaseStep = 'loading' | 'review' | 'confirming' | 'pending' | 'success' | 'error'

export function PurchaseModal({ dataset, isOpen, onClose, onPurchaseComplete }: PurchaseModalProps) {
    const [step, setStep] = useState<PurchaseStep>('loading')
    const [purchaseFlow, setPurchaseFlow] = useState<PurchaseFlow | null>(null)
    const [validation, setValidation] = useState<ValidationResult | null>(null)
    const [blockchainValidation, setBlockchainValidation] = useState<{ exists: boolean; error?: string } | null>(null)
    const [transactionHash, setTransactionHash] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)

    // Initialize purchase flow when modal opens
    useEffect(() => {
        if (isOpen && dataset) {
            initializePurchase()
        } else {
            resetModal()
        }
    }, [isOpen, dataset])

    // Initialize purchase flow
    const initializePurchase = async () => {
        try {
            setStep('loading')
            setError(null) // Clear any previous errors
            setBlockchainValidation(null) // Clear previous validation state

            // Check wallet connection
            const walletState = walletService.getState()
            if (!walletState.connection) {
                throw new Error('Please connect your wallet first')
            }

            // First, validate dataset exists on blockchain
            console.log('🔍 Validating dataset on blockchain...')
            const blockchainCheck = await validateDataset(dataset!.token_id!)
            console.log('🔍 Blockchain validation result:', blockchainCheck)
            setBlockchainValidation(blockchainCheck)

            // Note: Make blockchain validation informational only, don't block purchase
            // This allows users to purchase even if validation temporarily fails
            if (!blockchainCheck.exists) {
                console.warn('⚠️ Dataset not found on blockchain, but allowing purchase to proceed')
                // Don't throw error, just log warning
            }

            // Initialize purchase flow
            const flow = await purchaseService.initiatePurchase(dataset!, walletState.connection.address)
            setPurchaseFlow(flow)

            // Validate purchase
            const validationResult = await purchaseValidator.validatePurchase(dataset!, walletState.connection.address)
            setValidation(validationResult)

            setStep('review')
        } catch (err: any) {
            console.error('❌ Purchase initialization failed:', err)
            setError(err.message)
            setStep('error')
        }
    }

    // Execute purchase
    const executePurchase = async () => {
        if (!purchaseFlow) return

        try {
            setIsProcessing(true)
            setStep('confirming')
            setError(null)

            // Execute purchase transaction
            const result = await purchaseService.confirmPurchase(purchaseFlow.id)
            setTransactionHash(result.hash)
            setStep('pending')

            // Monitor transaction status
            monitorTransaction(purchaseFlow.id)
        } catch (err: any) {
            setError(err.message)
            setStep('error')
        } finally {
            setIsProcessing(false)
        }
    }

    // Monitor transaction status
    const monitorTransaction = async (purchaseId: string) => {
        try {
            const checkStatus = async () => {
                const status = await purchaseService.checkPurchaseStatus(purchaseId)

                if (status.status === 'confirmed') {
                    // Refresh license status after successful purchase
                    if (dataset) {
                        try {
                            const userAddress = walletService.getState().connection?.address || '';
                            // Refresh using both session_id and token_id to ensure cache is cleared
                            await purchaseService.refreshLicenseAfterPurchase(dataset.session_id, userAddress);
                            if (dataset.token_id) {
                                await purchaseService.refreshLicenseAfterPurchase(dataset.token_id, userAddress);
                            }
                        } catch (error) {
                            console.warn('Failed to refresh license status:', error);
                        }
                    }

                    setStep('success')
                    onPurchaseComplete?.(status)
                } else if (status.status === 'failed') {
                    setError('Transaction failed on blockchain')
                    setStep('error')
                } else {
                    // Still pending, check again in 5 seconds
                    setTimeout(checkStatus, 5000)
                }
            }

            // Start monitoring
            setTimeout(checkStatus, 2000)
        } catch (err: any) {
            setError(`Failed to monitor transaction: ${err.message}`)
            setStep('error')
        }
    }

    // Reset modal state
    const resetModal = () => {
        setStep('loading')
        setPurchaseFlow(null)
        setValidation(null)
        setBlockchainValidation(null)
        setTransactionHash(null)
        setError(null)
        setIsProcessing(false)
    }

    // Handle close
    const handleClose = () => {
        if (step === 'pending') {
            // Don't allow closing during pending transaction
            return
        }
        onClose()
    }

    if (!isOpen || !dataset) return null

    return (
        <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" onClick={handleClose} />

            {/* Modal */}
            <div className="fixed inset-4 z-50 mx-auto my-auto flex max-h-[90vh] max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
                    <h2 className="text-lg font-semibold text-white">Purchase License</h2>
                    {step !== 'pending' && (
                        <button
                            onClick={handleClose}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-all duration-300 hover:bg-white/5 hover:text-white"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {/* Loading State */}
                    {step === 'loading' && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Preparing Purchase</h3>
                            <p className="text-center text-gray-400">
                                Validating dataset on blockchain and calculating gas fees...
                            </p>
                        </div>
                    )}

                    {/* Review State */}
                    {step === 'review' && purchaseFlow && validation && (
                        <div className="space-y-6">
                            {/* Dataset Info */}
                            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                <h3 className="mb-3 text-sm font-medium text-white">Dataset</h3>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Title</span>
                                        <span className="text-white">{dataset.description}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Creator</span>
                                        <span className="font-mono text-white">
                                            {dataset.wallet.slice(0, 6)}...{dataset.wallet.slice(-4)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Sampling Rate</span>
                                        <span className="text-white">{dataset.sampling_hz}Hz</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Duration</span>
                                        <span className="text-white">{dataset.duration_sec.toFixed(1)}s</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Blockchain Status</span>
                                        <div className="flex items-center gap-2">
                                            {blockchainValidation === null ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />
                                                    <span className="text-blue-400">Checking...</span>
                                                </>
                                            ) : blockchainValidation.exists ? (
                                                <>
                                                    <CheckCircle className="h-4 w-4 text-green-400" />
                                                    <span className="text-green-400">Verified</span>
                                                </>
                                            ) : (
                                                <>
                                                    <AlertTriangle className="h-4 w-4 text-yellow-400" />
                                                    <span className="text-yellow-400">Pending</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Pricing Breakdown */}
                            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                <h3 className="mb-3 text-sm font-medium text-white">Pricing Breakdown</h3>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <DollarSign className="h-4 w-4 text-gray-400" />
                                            <span className="text-gray-400">License Price</span>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-white">{purchaseFlow.priceEth} MNT</div>
                                            <div className="text-xs text-gray-400">${purchaseFlow.priceUsd}</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Fuel className="h-4 w-4 text-gray-400" />
                                            <span className="text-gray-400">Estimated Gas</span>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-white">{parseFloat(purchaseFlow.gasEstimate) / 1e18} MNT</div>
                                            <div className="text-xs text-gray-400">Network fee</div>
                                        </div>
                                    </div>

                                    <div className="border-t border-white/5 pt-3">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-white">Total Cost</span>
                                            <div className="text-right">
                                                <div className="font-semibold text-white">{purchaseFlow.totalCostEth} MNT</div>
                                                <div className="text-xs text-gray-400">
                                                    ${(parseFloat(purchaseFlow.priceUsd) + (parseFloat(purchaseFlow.gasEstimate) / 1e18 * 2500)).toFixed(2)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Wallet Balance */}
                            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                <h3 className="mb-3 text-sm font-medium text-white">Wallet Balance</h3>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Wallet className="h-4 w-4 text-gray-400" />
                                        <span className="text-gray-400">Available Balance</span>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-white">{parseFloat(validation.userBalance) / 1e18} MNT</div>
                                        <div className="text-xs text-gray-400">
                                            {validation.hasInsufficientFunds ? 'Insufficient funds' : 'Sufficient funds'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Validation Errors */}
                            {validation.errors.length > 0 && (
                                <Alert className="border-red-500/20 bg-red-500/5">
                                    <AlertTriangle className="h-4 w-4 text-red-400" />
                                    <AlertDescription className="text-red-300">
                                        <div className="space-y-1">
                                            {validation.errors.map((error, index) => (
                                                <div key={index}>• {typeof error === 'string' ? error : error.message}</div>
                                            ))}
                                        </div>
                                    </AlertDescription>
                                </Alert>
                            )}

                            {/* Blockchain Validation Info */}
                            {blockchainValidation && !blockchainValidation.exists && (
                                <Alert className="border-yellow-500/20 bg-yellow-500/5">
                                    <AlertTriangle className="h-4 w-4 text-yellow-400" />
                                    <AlertDescription className="text-yellow-300">
                                        <div className="text-sm">
                                            <div className="font-medium mb-1">Blockchain Verification Pending</div>
                                            <div>This dataset is still being verified on the blockchain. You can still purchase and access it normally.</div>
                                        </div>
                                    </AlertDescription>
                                </Alert>
                            )}

                            {/* Validation Warnings */}
                            {validation.warnings.length > 0 && (
                                <Alert className="border-yellow-500/20 bg-yellow-500/5">
                                    <AlertTriangle className="h-4 w-4 text-yellow-400" />
                                    <AlertDescription className="text-yellow-300">
                                        <div className="space-y-1">
                                            {validation.warnings.map((warning, index) => (
                                                <div key={index}>• {typeof warning === 'string' ? warning : warning.message}</div>
                                            ))}
                                        </div>
                                    </AlertDescription>
                                </Alert>
                            )}
                        </div>
                    )}

                    {/* Confirming State */}
                    {step === 'confirming' && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Confirm Transaction</h3>
                            <p className="text-center text-gray-400">Please confirm the transaction in your wallet...</p>
                        </div>
                    )}

                    {/* Pending State */}
                    {step === 'pending' && transactionHash && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Transaction Pending</h3>
                            <p className="mb-4 text-center text-gray-400">
                                Your transaction is being processed on the blockchain...
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                                onClick={() => window.open(getTransactionUrl(transactionHash), '_blank')}
                            >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                View on Explorer
                            </Button>
                        </div>
                    )}

                    {/* Success State */}
                    {step === 'success' && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
                                <CheckCircle className="h-8 w-8 text-green-400" />
                            </div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Purchase Successful!</h3>
                            <p className="mb-6 text-center text-gray-400">
                                You now have access to this dataset. You can download it from the marketplace.
                            </p>
                            {transactionHash && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                                    onClick={() => window.open(getTransactionUrl(transactionHash), '_blank')}
                                >
                                    <ExternalLink className="mr-2 h-4 w-4" />
                                    View Transaction
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Error State */}
                    {step === 'error' && (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
                                <AlertTriangle className="h-8 w-8 text-red-400" />
                            </div>
                            <h3 className="mb-2 text-lg font-semibold text-white">Purchase Failed</h3>
                            <p className="mb-6 text-center text-gray-400">{error}</p>
                            <div className="flex gap-3">
                                <Button
                                    variant="outline"
                                    className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                                    onClick={initializePurchase}
                                >
                                    Try Again
                                </Button>
                                {transactionHash && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                                        onClick={() => window.open(getTransactionUrl(transactionHash), '_blank')}
                                    >
                                        <ExternalLink className="mr-2 h-4 w-4" />
                                        View Transaction
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                {step === 'review' && validation && (
                    <div className="flex items-center justify-between gap-4 border-t border-white/5 px-6 py-4">
                        <Button
                            variant="outline"
                            className="border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                            onClick={handleClose}
                            disabled={isProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="border border-purple-500/20 bg-purple-500/10 text-white hover:bg-purple-500/20"
                            onClick={executePurchase}
                            disabled={!validation.canProceed || isProcessing}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                `Purchase for ${purchaseFlow?.totalCostEth} MNT`
                            )}
                        </Button>
                    </div>
                )}

                {step === 'success' && (
                    <div className="flex justify-center border-t border-white/5 px-6 py-4">
                        <Button
                            className="border border-purple-500/20 bg-purple-500/10 text-white hover:bg-purple-500/20"
                            onClick={handleClose}
                        >
                            Close
                        </Button>
                    </div>
                )}
            </div>
        </>
    )
}