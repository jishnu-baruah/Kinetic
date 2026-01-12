"use client"

import { useState, useEffect } from "react"
import { ExternalLink, TrendingUp, TrendingDown, Wallet, Filter, Calendar, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { walletService } from "@/lib/wallet-provider"
import { purchaseService } from "@/lib/purchase-service"
import { getTransactionUrl } from "@/lib/blockchain-config"

interface Transaction {
    id: string
    hash: string
    type: 'purchase' | 'transfer' | 'other'
    amount: string
    amountUsd?: string
    timestamp: Date
    status: 'confirmed' | 'pending' | 'failed'
    description: string
    blockNumber?: number
    gasUsed?: string
    gasPrice?: string
    from?: string
    to?: string
    sessionId?: string
    datasetTitle?: string
}

interface TransactionHistoryProps {
    className?: string
    limit?: number
    showFilters?: boolean
}

type FilterType = 'all' | 'purchase' | 'transfer' | 'other'
type SortOrder = 'newest' | 'oldest' | 'amount_high' | 'amount_low'

export function TransactionHistory({ className, limit, showFilters = true }: TransactionHistoryProps) {
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [filterType, setFilterType] = useState<FilterType>('all')
    const [sortOrder, setSortOrder] = useState<SortOrder>('newest')

    // Get wallet state
    const walletState = walletService.getState()
    const isConnected = walletState.connection?.isConnected || false
    const userAddress = walletState.connection?.address

    // Load transactions when wallet connects
    useEffect(() => {
        if (isConnected && userAddress) {
            loadTransactions()
        } else {
            setTransactions([])
            setFilteredTransactions([])
            setError(null)
        }
    }, [isConnected, userAddress])

    // Apply filters and sorting
    useEffect(() => {
        let filtered = [...transactions]

        // Apply search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            filtered = filtered.filter(tx =>
                tx.description.toLowerCase().includes(query) ||
                tx.hash.toLowerCase().includes(query) ||
                tx.datasetTitle?.toLowerCase().includes(query)
            )
        }

        // Apply type filter
        if (filterType !== 'all') {
            filtered = filtered.filter(tx => tx.type === filterType)
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch (sortOrder) {
                case 'newest':
                    return b.timestamp.getTime() - a.timestamp.getTime()
                case 'oldest':
                    return a.timestamp.getTime() - b.timestamp.getTime()
                case 'amount_high':
                    return parseFloat(b.amount) - parseFloat(a.amount)
                case 'amount_low':
                    return parseFloat(a.amount) - parseFloat(b.amount)
                default:
                    return 0
            }
        })

        // Apply limit
        if (limit) {
            filtered = filtered.slice(0, limit)
        }

        setFilteredTransactions(filtered)
    }, [transactions, searchQuery, filterType, sortOrder, limit])

    const loadTransactions = async () => {
        if (!userAddress) return

        try {
            setIsLoading(true)
            setError(null)

            // Load purchase transactions from purchase service
            const purchases = await purchaseService.getUserPurchases(userAddress)

            // Convert purchases to transaction format
            const purchaseTransactions: Transaction[] = purchases.map(purchase => ({
                id: purchase.id,
                hash: purchase.transactionHash,
                type: 'purchase' as const,
                amount: purchase.priceEth,
                timestamp: purchase.purchasedAt,
                status: purchase.status,
                description: 'Dataset License Purchase',
                blockNumber: purchase.blockNumber,
                gasUsed: purchase.gasUsed,
                sessionId: purchase.sessionId,
                datasetTitle: `Dataset ${purchase.sessionId.slice(0, 8)}...`,
            }))

            // Add mock transfer transactions (in a real app, these would come from blockchain indexing)
            const mockTransfers: Transaction[] = [
                {
                    id: 'transfer_1',
                    hash: '0xabcdef1234567890abcdef1234567890abcdef12',
                    type: 'transfer',
                    amount: '0.1',
                    amountUsd: '250.00',
                    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
                    status: 'confirmed',
                    description: 'Received MNT',
                    blockNumber: 12345600,
                    from: '0x742d35Cc6634C0532925a3b8D0C9e3e0C8b4C4d4',
                    to: userAddress,
                },
                {
                    id: 'transfer_2',
                    hash: '0x567890abcdef1234567890abcdef1234567890ab',
                    type: 'transfer',
                    amount: '0.05',
                    amountUsd: '125.00',
                    timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                    status: 'confirmed',
                    description: 'Sent MNT',
                    blockNumber: 12345400,
                    from: userAddress,
                    to: '0x8ba1f109551bD432803012645Hac136c22C501e',
                },
            ]

            // Combine all transactions
            const allTransactions = [...purchaseTransactions, ...mockTransfers]
            setTransactions(allTransactions)

        } catch (err: any) {
            setError(err.message)
        } finally {
            setIsLoading(false)
        }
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

        if (minutes < 1) return 'Just now'
        if (minutes < 60) return `${minutes}m ago`
        if (hours < 24) return `${hours}h ago`
        if (days < 30) return `${days}d ago`
        return timestamp.toLocaleDateString()
    }

    const getTransactionIcon = (type: string, amount: string, from?: string, to?: string) => {
        if (type === 'purchase') {
            return <TrendingDown className="h-4 w-4 text-red-400" />
        }

        if (type === 'transfer') {
            // Determine if it's incoming or outgoing based on addresses
            const isIncoming = to?.toLowerCase() === userAddress?.toLowerCase()
            return isIncoming
                ? <TrendingUp className="h-4 w-4 text-green-400" />
                : <TrendingDown className="h-4 w-4 text-red-400" />
        }

        return <Wallet className="h-4 w-4 text-gray-400" />
    }

    const getAmountColor = (type: string, from?: string, to?: string) => {
        if (type === 'purchase') return 'text-red-400'

        if (type === 'transfer') {
            const isIncoming = to?.toLowerCase() === userAddress?.toLowerCase()
            return isIncoming ? 'text-green-400' : 'text-red-400'
        }

        return 'text-gray-400'
    }

    const getAmountPrefix = (type: string, from?: string, to?: string) => {
        if (type === 'purchase') return '-'

        if (type === 'transfer') {
            const isIncoming = to?.toLowerCase() === userAddress?.toLowerCase()
            return isIncoming ? '+' : '-'
        }

        return ''
    }

    if (!isConnected) {
        return (
            <Card className={`border-white/5 bg-white/[0.02] ${className}`}>
                <CardContent className="flex items-center justify-center p-6">
                    <div className="text-center">
                        <Wallet className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                        <p className="text-sm text-gray-400">Connect your wallet to view transaction history</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className={`border-white/5 bg-white/[0.02] ${className}`}>
            <CardHeader>
                <CardTitle className="text-sm font-medium text-white">Transaction History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Filters */}
                {showFilters && (
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="flex-1">
                            <Input
                                placeholder="Search transactions..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="border-white/5 bg-white/[0.02] text-white placeholder:text-gray-400"
                                icon={<Search className="h-4 w-4" />}
                            />
                        </div>
                        <Select value={filterType} onValueChange={(value: FilterType) => setFilterType(value)}>
                            <SelectTrigger className="w-full border-white/5 bg-white/[0.02] text-white sm:w-32">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="border-white/10 bg-[#0a0a0f]/95">
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="purchase">Purchases</SelectItem>
                                <SelectItem value="transfer">Transfers</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={sortOrder} onValueChange={(value: SortOrder) => setSortOrder(value)}>
                            <SelectTrigger className="w-full border-white/5 bg-white/[0.02] text-white sm:w-32">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="border-white/10 bg-[#0a0a0f]/95">
                                <SelectItem value="newest">Newest</SelectItem>
                                <SelectItem value="oldest">Oldest</SelectItem>
                                <SelectItem value="amount_high">Amount ↓</SelectItem>
                                <SelectItem value="amount_low">Amount ↑</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {/* Transaction List */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                        <span className="ml-2 text-sm text-gray-400">Loading transactions...</span>
                    </div>
                ) : error ? (
                    <div className="py-8 text-center">
                        <p className="text-sm text-red-400">{error}</p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 border-white/5 bg-transparent text-white hover:border-purple-500/20 hover:bg-white/5"
                            onClick={loadTransactions}
                        >
                            Try Again
                        </Button>
                    </div>
                ) : filteredTransactions.length === 0 ? (
                    <div className="py-8 text-center">
                        <Wallet className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                        <p className="text-sm text-gray-400">
                            {transactions.length === 0 ? 'No transactions found' : 'No transactions match your filters'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredTransactions.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] p-3">
                                <div className="flex items-center gap-3">
                                    {getTransactionIcon(tx.type, tx.amount, tx.from, tx.to)}
                                    <div>
                                        <div className="text-sm text-white">{tx.description}</div>
                                        <div className="flex items-center gap-2 text-xs text-gray-400">
                                            <span>{formatTimestamp(tx.timestamp)}</span>
                                            <span>•</span>
                                            <span className={`${tx.status === 'confirmed' ? 'text-green-400' :
                                                    tx.status === 'pending' ? 'text-yellow-400' : 'text-red-400'
                                                }`}>
                                                {tx.status}
                                            </span>
                                            {tx.blockNumber && (
                                                <>
                                                    <span>•</span>
                                                    <span>Block {tx.blockNumber.toLocaleString()}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="text-right">
                                        <div className={`text-sm font-medium ${getAmountColor(tx.type, tx.from, tx.to)}`}>
                                            {getAmountPrefix(tx.type, tx.from, tx.to)}{formatAmount(tx.amount)} MNT
                                        </div>
                                        {tx.amountUsd && (
                                            <div className="text-xs text-gray-400">${tx.amountUsd}</div>
                                        )}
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
                    </div>
                )}

                {/* View All Link */}
                {!limit && filteredTransactions.length > 0 && userAddress && (
                    <div className="pt-2 text-center">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-gray-400 hover:text-white"
                            onClick={() => window.open(`https://explorer.sepolia.mantle.xyz/address/${userAddress}`, '_blank')}
                        >
                            <ExternalLink className="mr-1 h-3 w-3" />
                            View all on Mantle Explorer
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}