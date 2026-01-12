"use client"

import { useState, useEffect } from "react"
import { X, BadgeCheck, ExternalLink, Download, GitFork, Eye, Lock, CheckCircle, Loader2, AlertTriangle, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { WaveformVisual } from "@/components/waveform-visual"
import { licenseService } from "@/lib/license-service"
import { walletService } from "@/lib/wallet-provider"
import type { Asset } from "./asset-card"

interface AssetModalProps {
  asset: Asset | null
  isOpen: boolean
  onClose: () => void
  onRequestAccess: (asset: Asset) => void
}

interface AssetMetadata {
  hash: string
  session_id: string
  token_id: string | null
  created_at: string
  wallet: string
  uri: string
}

interface ActivityItem {
  type: 'mint' | 'purchase' | 'transfer'
  user: string
  date: string
  tx_hash?: string
}

export function AssetModal({ asset, isOpen, onClose, onRequestAccess }: AssetModalProps) {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [accessState, setAccessState] = useState<{
    hasAccess: boolean
    reason: string
    downloadUrl?: string
    isLoading: boolean
  }>({
    hasAccess: false,
    reason: 'Checking access...',
    isLoading: false
  })
  const [metadata, setMetadata] = useState<AssetMetadata | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)

  // Get current wallet address
  const walletState = walletService.getState()
  const userAddress = walletState.connection?.address

  // Fetch real metadata and activity
  const fetchAssetData = async () => {
    if (!asset || !isOpen) return

    setIsLoadingData(true)
    try {
      // Fetch from Supabase
      const response = await fetch('/api/marketplace/asset-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: asset.session_id || asset.id,
          tokenId: asset.token_id
        })
      })

      if (response.ok) {
        const data = await response.json()
        setMetadata(data.metadata)
        setActivity(data.activity || [])
      }
    } catch (error) {
      console.error('Failed to fetch asset data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }

  // Check access status only when modal is open
  const checkAccess = async () => {
    if (!asset || !isOpen) return

    const accessCheckId = asset.token_id || asset.session_id || asset.id || ''
    if (!accessCheckId) return

    try {
      setAccessState(prev => ({ ...prev, isLoading: true }))
      const result = await licenseService.checkDownloadAccess(accessCheckId, userAddress)
      setAccessState({
        hasAccess: result.hasAccess,
        reason: result.reason,
        downloadUrl: result.downloadUrl,
        isLoading: false
      })
    } catch (error: any) {
      setAccessState({
        hasAccess: false,
        reason: `Error checking access: ${error.message}`,
        isLoading: false
      })
    }
  }

  // Handle download
  const handleDownload = async () => {
    if (!accessState.hasAccess || !accessState.downloadUrl) {
      setDownloadError('Download access not available')
      return
    }

    try {
      setIsDownloading(true)
      setDownloadError(null)

      // Create download link
      const link = document.createElement('a')
      link.href = accessState.downloadUrl
      link.download = `dataset_${asset?.id}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error: any) {
      setDownloadError(`Download failed: ${error.message}`)
    } finally {
      setIsDownloading(false)
    }
  }

  // Reset state and fetch data when modal opens
  useEffect(() => {
    if (isOpen && asset) {
      setDownloadError(null)
      setIsDownloading(false)
      setAccessState({
        hasAccess: false,
        reason: 'Checking access...',
        isLoading: true
      })
      setMetadata(null)
      setActivity([])

      // Fetch asset details and check access
      fetchAssetData()

      // Check access after a short delay to avoid rate limiting
      const timer = setTimeout(() => {
        checkAccess()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [isOpen, asset?.id])

  if (!isOpen || !asset) return null

  // Helper to format addresses
  const formatAddress = (address: string) => {
    if (!address) return 'N/A'
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  // Helper to format date
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)

      if (diffMins < 60) return `${diffMins}m ago`
      if (diffHours < 24) return `${diffHours}h ago`
      if (diffDays < 7) return `${diffDays}d ago`
      return date.toLocaleDateString()
    } catch {
      return dateString
    }
  }

  // Get Explorer URL
  const getExplorerUrl = () => {
    const baseUrl = 'https://explorer.sepolia.mantle.xyz'
    const contractAddress = '0x2C26867a80f682c8600f46f868b86545E5dA2E1C'

    // Get token ID from asset or metadata
    const tokenId = asset.token_id || metadata?.token_id

    if (tokenId) {
      // Link to the specific NFT token in the contract
      // Format: /token/{contractAddress}?a={tokenId}
      return `${baseUrl}/token/${contractAddress}?a=${tokenId}`
    }

    // Fallback to contract address page
    return `${baseUrl}/address/${contractAddress}`
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-4 z-50 mx-auto my-auto flex max-h-[90vh] max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-white">{asset.title}</h2>
            {asset.is_legacy && (
              <div className="flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1">
                <AlertTriangle className="h-3 w-3 text-amber-400" />
                <span className="text-xs text-amber-300">Legacy Data</span>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-all duration-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left - Waveform Viewer */}
            <div>
              <div className="relative mb-4 h-64 overflow-hidden rounded-xl border border-white/5 bg-white/[0.02]">
                <WaveformVisual animated={true} color="#a855f7" />
              </div>

              {/* Playback Scrubber (mock) */}
              <div className="mb-6">
                <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-white/5">
                  <div className="h-full w-1/3 rounded-full bg-purple-500/70" />
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>0:02</span>
                  <span>{asset.duration}</span>
                </div>
              </div>

              {/* Metadata */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Dataset Metadata</h3>
                {isLoadingData ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  </div>
                ) : metadata ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-400">Session ID</span>
                      <span className="font-mono text-xs text-white truncate" title={metadata.session_id}>
                        {formatAddress(metadata.session_id)}
                      </span>
                    </div>
                    {metadata.token_id && (
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-400">Token ID</span>
                        <span className="font-mono text-xs text-white truncate" title={metadata.token_id}>
                          {formatAddress(metadata.token_id)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-400">Data Hash</span>
                      <span className="font-mono text-xs text-white truncate" title={metadata.hash}>
                        {formatAddress(metadata.hash)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-400">Creator</span>
                      <span className="font-mono text-xs text-white" title={metadata.wallet}>
                        {formatAddress(metadata.wallet)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Created</span>
                      <span className="text-white">{new Date(metadata.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Metadata unavailable</p>
                )}
              </div>

              {/* Technical Specifications */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Technical Specifications</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Sampling Rate</span>
                    <span className="text-white">{asset.samplingRate} Hz</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Duration</span>
                    <span className="text-white">{asset.duration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Estimated Data Points</span>
                    <span className="text-white">
                      {Math.round(parseFloat(asset.duration.replace('s', '')) * asset.samplingRate * 6).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Sensor Axes</span>
                    <span className="text-white">6-axis (3 accel + 3 gyro)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Data Format</span>
                    <span className="text-white">CSV (Time-series)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Estimated File Size</span>
                    <span className="text-white">
                      {Math.round(parseFloat(asset.duration.replace('s', '')) * asset.samplingRate * 6 * 20 / 1024).toLocaleString()} KB
                    </span>
                  </div>
                </div>
              </div>

              {/* Blockchain Information */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Blockchain Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Network</span>
                    <span className="text-white">Mantle Sepolia</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Standard</span>
                    <span className="text-white">ERC-1155</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Max Supply</span>
                    <span className="text-white">{asset.max_supply?.toLocaleString() || 'Unlimited'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">License Price</span>
                    <span className="text-white">
                      {asset.price_eth && parseFloat(asset.price_eth) > 0
                        ? `${asset.price_eth} MNT`
                        : 'Free'
                      }
                    </span>
                  </div>
                </div>
              </div>

              {/* Data Structure Preview */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Data Structure</h3>
                <div className="space-y-3">
                  <div className="text-xs text-gray-400">CSV columns included:</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                      <span className="text-white">timestamp</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
                      <span className="text-white">accel_x, accel_y, accel_z</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-400" />
                      <span className="text-white">gyro_x, gyro_y, gyro_z</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                      <span className="text-white">session_id, hand, finger</span>
                    </div>
                  </div>
                  <div className="mt-3 p-3 rounded border border-white/5 bg-black/20 overflow-hidden">
                    <div className="text-xs font-mono text-gray-300 space-y-1">
                      <div className="text-gray-500"># Sample data structure:</div>
                      <div className="text-gray-400 break-all">
                        timestamp,session_id,accel_x,accel_y,accel_z,gyro_x,gyro_y,gyro_z,hand,finger
                      </div>
                      <div className="text-gray-400 break-all">
                        2026-01-12T10:30:00.000Z,{asset.id?.slice(0, 8) || 'ba38d96a'}...,0.12,-0.45,9.81,0.02,-0.01,0.03,{asset.categories.find(c => c.includes('Hand'))?.toLowerCase().replace(' hand', '') || 'right'},{asset.categories.find(c => ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].includes(c))?.toLowerCase() || 'index'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right - Details */}
            <div className="space-y-6">
              {/* Creator */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Creator</h3>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-white">
                    {asset.creator.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-white">{asset.creator}</span>
                      {asset.verified && <BadgeCheck className="h-4 w-4 text-purple-400" fill="currentColor" />}
                    </div>
                    {asset.verified && <p className="text-xs text-gray-400">Wallet Verified</p>}
                  </div>
                </div>
              </div>

              {/* Action Type Information */}
              {asset.action_type && (
                <div className={`rounded-xl border p-4 ${asset.is_legacy
                  ? 'border-amber-500/20 bg-amber-500/5'
                  : 'border-white/5 bg-white/[0.02]'
                  }`}>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="text-sm font-medium text-white">Action Type</h3>
                    {asset.is_legacy && (
                      <Info className="h-4 w-4 text-amber-400" />
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Movement Type</p>
                      <p className={`font-medium ${asset.is_legacy ? 'text-amber-300' : 'text-purple-300'
                        }`}>
                        {asset.action_type.name}
                      </p>
                    </div>

                    {asset.action_description && (
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Description</p>
                        <p className="text-sm text-white leading-relaxed">
                          {asset.action_description}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-xs text-gray-400 mb-1">Data Quality</p>
                      <div className="flex items-center gap-2">
                        {asset.is_legacy ? (
                          <>
                            <div className="h-2 w-2 rounded-full bg-amber-400" />
                            <span className="text-xs text-amber-300">
                              Legacy dataset - action type inferred
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="h-2 w-2 rounded-full bg-green-400" />
                            <span className="text-xs text-green-300">
                              Action type recorded during capture
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {asset.is_legacy && (
                    <div className="mt-3 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
                      <p className="text-xs text-amber-200 leading-relaxed">
                        This dataset was created before action type tracking was implemented.
                        The movement type shown is our best estimate based on the data characteristics.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Data Collection Info */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Data Collection</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400">Hand</p>
                    <p className="font-medium text-white capitalize">{asset.categories.find(c => c.includes('Hand'))?.replace(' Hand', '') || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Finger</p>
                    <p className="font-medium text-white">{asset.categories.find(c => ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].includes(c)) || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Motion Type</p>
                    <p className="font-medium text-white">{asset.action_type?.name || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Data Quality</p>
                    <div className="flex items-center gap-1">
                      <div className={`h-2 w-2 rounded-full ${asset.is_legacy ? 'bg-amber-400' : 'bg-green-400'}`} />
                      <span className={`text-xs ${asset.is_legacy ? 'text-amber-300' : 'text-green-300'}`}>
                        {asset.is_legacy ? 'Legacy' : 'Verified'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Licensing Terms */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Licensing Terms</h3>
                <p className="text-sm leading-relaxed text-gray-400">
                  This motion dataset is available for purchase under our standard licensing terms. Commercial use is permitted with proper attribution. Redistribution requires separate licensing agreement.
                </p>
              </div>

              {/* Access Control Status */}
              {userAddress && (
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-white">Access Status</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-xs border-white/10 bg-transparent text-gray-400 hover:text-white hover:border-purple-500/20"
                      onClick={checkAccess}
                      disabled={accessState.isLoading}
                    >
                      {accessState.isLoading ? 'Checking...' : 'Refresh'}
                    </Button>
                  </div>
                  {accessState.isLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                      <span className="text-gray-400">Checking access...</span>
                    </div>
                  ) : accessState.hasAccess ? (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      <span className="text-green-400">You own a license for this dataset</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-yellow-400" />
                      <span className="text-yellow-400">{accessState.reason}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Download Error */}
              {downloadError && (
                <Alert className="border-red-500/20 bg-red-500/5">
                  <AlertDescription className="text-red-300">
                    {downloadError}
                  </AlertDescription>
                </Alert>
              )}

              {/* Activity */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <h3 className="mb-3 text-sm font-medium text-white">Recent Activity</h3>
                {isLoadingData ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  </div>
                ) : activity.length > 0 ? (
                  <div className="space-y-3">
                    {activity.map((item, index) => (
                      <div key={index} className="flex items-center gap-3 text-sm">
                        {item.type === "mint" && <BadgeCheck className="h-4 w-4 text-purple-400" />}
                        {item.type === "purchase" && <Download className="h-4 w-4 text-green-400" />}
                        {item.type === "transfer" && <ExternalLink className="h-4 w-4 text-blue-400" />}
                        <span className="text-gray-400 flex-1">
                          <span className="text-white font-mono text-xs" title={item.user}>
                            {formatAddress(item.user)}
                          </span>{" "}
                          {item.type === "mint" && "minted"}
                          {item.type === "purchase" && "purchased"}
                          {item.type === "transfer" && "transferred"}
                        </span>
                        <span className="ml-auto text-xs text-gray-400">{formatDate(item.date)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No recent activity</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 px-6 py-4">
          <Button
            variant="outline"
            className="border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
            onClick={() => window.open(getExplorerUrl(), "_blank")}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            View on Mantle Explorer
          </Button>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="border-white/5 bg-transparent text-white transition-all duration-300 hover:border-purple-500/20 hover:bg-white/5"
              onClick={handleDownload}
              disabled={!accessState.hasAccess || isDownloading || accessState.isLoading}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  {accessState.hasAccess ? 'Download' : 'Download (License Required)'}
                </>
              )}
            </Button>
            <Button
              className="border border-purple-500/20 bg-purple-500/10 text-white transition-all duration-300 hover:bg-purple-500/20"
              onClick={() => onRequestAccess(asset)}
              disabled={accessState.hasAccess}
            >
              {accessState.hasAccess ? 'License Owned' : 'Request Access / Buy License'}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
