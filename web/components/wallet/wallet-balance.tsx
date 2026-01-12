"use client"

import { useState, useEffect } from "react"
import { Wallet, RefreshCw, TrendingUp, TrendingDown, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { walletService } from "@/lib/wallet-provider"
import { getTransactionUrl } from "@/lib/blockchain-config"

interface WalletBalanceProps {
    className?: string
    showTransactionHistory?: boolean
}

interface TransactionHistoryItem {
    hash: string
    type: 'purchase' | 'transfer' | 'other'
    amount: string
    timestamp: Date
    status: 'confirmed' | 'pending' | 'failed'
    description?: string
    blockNumber?: number
}

export function WalletBalance({ className, showTransactionHistory = true }: WalletBalanceProps) {
    const [balance, setBalance] = useState<string>('0')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [transactions, setTransactions] = useState<TransactionHistoryItem[]>([])
    const [isRefreshing, setIsRefreshing] = useState(false)

    // Get wallet state
    const walletState = walletService.getState()
    const isConnected = walletState.connection?.isConnected || false
    const userAddress = walletState.connection?.address

    // Load balance and transaction history
    useEffect(() => {
        if (isConnected && userAddress) {
            loadWalletData()
        } else {
            setBalance('0')
            setTransactions([])
            setError(null)
        }
    }, [isConnected, userAddress])

    // Subscribe to wallet state changes
    useEffect(() => {
        const unsubscribe = walletService.subscribe((state) => {
            if (state.connection?.isConnected && state.balance !== balance) {
                setBalance(state.balance)
            }
        })

        return unsubscribe
    }, [balance])

    const loadWalletData = async () => {
        if (!userAddress) return

        try {
            setIsLoading(true)
            setError(null)

            // Refresh balance
            await walletService.refreshBalance()
            const currentState = walletService.getState()
            setBalance(currentState.balance)

            // Load transaction history
            if (showTransactionHistory) {
                await loadTransactionHistory(userAddress)
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    const loadTransactionHistory = async (address: string) => {
        try {
            // This would typically call your backend API to get transaction history
            // For now, we'll simulate with mock data and some real blockchain queries
            const mockTransactions: TransactionHistoryItem[] = [
                {
                    hash: '0x1234567890abcdef1234567890abcdef12345678',
                    type: 'purchase',
                    amount: '0.001',
                    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
                    status: 'confirmed',
                    description: 'Dataset License Purchase',
                    blockNumber: 12345678,
                },
                {
                    hash: '0xabcdef1234567890abcdef1234567890abcdef12',
                    type: 'transfer',
                    amount: '0.1',
                    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
                    status: 'confirmed',
                    description: 'Received MNT',
                    blockNumber: 12345600,
                },
                {
                    hash: '0x567890abcdef1234567890abcdef1234567890ab',
                    type: 'purchase',
                    amount: '0.002',
                    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
                    status: 'confirmed',
                    description: 'Dataset License Purchase',
                    blockNumber: 12345500,
                },
            ]

            setTransactions(mockTransactions)
        } catch (err: any) {
            console.error('Failed to load transaction history:', err)
            // Don't set error for transaction history failure
        }
    }

    const handleRefresh = async () => {
        setIsRefreshing(true)
        await loadWalletData()
        setIsRefreshing(false)
    }

    const formatAmount = (amount: string): string => {
        const num = parseFloat(amount)
        if (num === 0) return '0'
        if (num < 0.001) return '<0.001'
        return num.toFixed(4)
    }

    const formatTimestamp = (timestamp: Date): string => {
        const now = new Date()
        const diff = now.getTime() - timestamp.getTime()
        const minutes = Math.floor(diff / (1000 * 60))
        const hours = Math.floor(diff / (1000 * 60 * 60))
        const days = Math.floor(diff / (1000 * 60 * 60 * 24))

        if (minutes < 60) return `${minutes}m ago`
        if (hours < 24) return `${hours}h ago`
        return `${days}d ago`
    }

    const getTransactionIcon = (type: string) => {
        switch (type) {
            case 'purchase':
                return <TrendingDown className="h-4 w-4 text-red-400" />
            case 'transfer':
                return <TrendingUp className="h-4 w-4 text-green-400" />
            default:
                return <Wallet className="h-4 w-4 text-gray-400" />
        }
    }

    if (!isConnected) {
        return (
            <Card className={`border-white/5 bg-white/[0.02] ${className}`}>
                <CardContent className="flex items-center justify-center p-6">
                    <div className="text-center">
                        <Wallet className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                        <p className="text-sm text-gray-400">Connect your wallet to view balance</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className={`space-y-4 ${className}`}>
            {/* Balance Card */}
            <Card className="border-white/5 bg-white/[0.02]">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-white">Wallet Balance</CardTitle>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-gray-400 hover:text-white"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                    >
                        <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    </Button>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                            <span className="text-sm text-gray-400">Loading balance...</span>
                        </div>
                    ) : error ? (
                        <div className="text-sm text-red-400">{error}</div>
                    ) : (
                        <div>
                            <div className="text-2xl font-bold text-white">{formatAmount(balance)} MNT</div>
                            <div className="text-xs text-gray-400">
                                {userAddress && (
                                    <>
                                        {userAddress.slice(0, 6)}...{userAddress.slice(-4)}
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Transaction History */}
            {showTransactionHistory && transactions.length > 0 && (
                <Card className="border-white/5 bg-white/[0.02]">
                    <CardHeader>
                        <CardTitle className="text-sm font-medium text-white">Recent Transactions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {transactions.slice(0, 5).map((tx) => (
                            <div key={tx.hash} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {getTransactionIcon(tx.type)}
                                    <div>
                                        <div className="text-sm text-white">
                                            {tx.description || `${tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}`}
                                        </div>
                                        <div className="text-xs text-gray-400">{formatTimestamp(tx.timestamp)}</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="text-right">
                                        <div className={`text-sm font-medium ${tx.type === 'purchase' ? 'text-red-400' : 'text-green-400'
                                            }`}>
                                            {tx.type === 'purchase' ? '-' : '+'}{formatAmount(tx.amount)} MNT
                                        </div>
                                        <div className={`text-xs ${tx.status === 'confirmed' ? 'text-green-400' :
                                                tx.status === 'pending' ? 'text-yellow-400' : 'text-red-400'
                                            }`}>
                                            {tx.status}
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-gray-400 hover:text-white"
                                        onClick={() => window.open(getTransactionUrl(tx.hash), '_blank')}
                                    >
                                        <ExternalLink className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>
                        ))}

                        {transactions.length > 5 && (
                            <div className="pt-2 text-center">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-xs text-gray-400 hover:text-white"
                                    onClick={() => window.open(`https://explorer.sepolia.mantle.xyz/address/${userAddress}`, '_blank')}
                                >
                                    View all transactions on explorer
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}