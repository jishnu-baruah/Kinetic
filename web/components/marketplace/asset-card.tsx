"use client"

import { useState } from "react"
import { BadgeCheck, MoreHorizontal, Play, Share, Flag, CheckCircle, Lock, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { WaveformVisual } from "@/components/waveform-visual"
import { useLicenseCheck } from "@/lib/license-service"
import { walletService } from "@/lib/wallet-provider"
import { ActionType } from "@/types/dataset"
import { useBlockchainValidation } from "@/hooks/use-blockchain-validation"

export interface Asset {
  id: string
  title: string
  creator: string
  verified: boolean
  samplingRate: number
  duration: string
  mintDate: string
  categories: string[]
  thumbnail?: string
  // Additional fields from real dataset
  price_wei?: string | null
  price_eth?: string
  token_id?: string | null
  session_id?: string // Add session_id for fallback
  max_supply?: number | null
  description?: string
  hash?: string
  // Action type fields
  action_type?: ActionType | null
  action_description?: string
  is_legacy?: boolean
}

interface AssetCardProps {
  asset: Asset
  onView: (asset: Asset) => void
  onRequestAccess: (asset: Asset) => void
}

export function AssetCard({ asset, onView, onRequestAccess }: AssetCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  // Get current wallet address
  const walletState = walletService.getState()
  const userAddress = walletState.connection?.address

  // Check license ownership - use token_id if available, fallback to session_id
  const licenseCheckId = asset.token_id || asset.session_id;
  const { hasLicense, isLoading: licenseLoading } = useLicenseCheck(licenseCheckId, userAddress)

  // Check blockchain validation
  const { isValidating, exists: blockchainExists, error: blockchainError } = useBlockchainValidation(asset.token_id)

  return (
    <div
      className="group relative rounded-xl border border-white/5 bg-white/[0.02] p-4 transition-all duration-300 hover:border-purple-500/20 hover:bg-white/[0.03] hover:shadow-lg hover:shadow-purple-500/5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Thumbnail / Waveform */}
      <div className="relative mb-4 h-32 overflow-hidden rounded-lg border border-white/5 bg-white/[0.02]">
        <WaveformVisual animated={isHovered} color="#a78bfa" />

        {/* Hover Play Button */}
        <div
          className={`
            absolute inset-0 flex items-center justify-center bg-black/40 
            transition-opacity duration-300 ${isHovered ? "opacity-100" : "opacity-0"}
          `}
        >
          <button className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/20 text-white backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:bg-purple-500/30">
            <Play className="h-5 w-5 translate-x-0.5" fill="currentColor" />
          </button>
        </div>

        {/* Device Icon & Ownership Status */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          {/* Blockchain validation indicator - informational only */}
          {asset.token_id && (
            <div className={`flex h-6 w-6 items-center justify-center rounded border backdrop-blur ${isValidating
              ? 'border-blue-400/40 bg-blue-500/20'
              : blockchainExists
                ? 'border-green-400/40 bg-green-500/20'
                : 'border-yellow-400/40 bg-yellow-500/20'
              }`} title={
                isValidating
                  ? 'Checking blockchain...'
                  : blockchainExists
                    ? 'Verified on blockchain'
                    : 'Pending blockchain verification'
              }>
              {isValidating ? (
                <div className="h-3 w-3 animate-spin rounded-full border border-blue-400 border-t-transparent" />
              ) : blockchainExists ? (
                <CheckCircle className="h-3 w-3 text-green-400" />
              ) : (
                <AlertTriangle className="h-3 w-3 text-yellow-400" />
              )}
            </div>
          )}

          {/* Ownership indicator */}
          {userAddress && !licenseLoading && (
            <div className={`flex h-6 w-6 items-center justify-center rounded border backdrop-blur ${hasLicense
              ? 'border-green-400/40 bg-green-500/20'
              : 'border-yellow-400/40 bg-yellow-500/20'
              }`}>
              {hasLicense ? (
                <CheckCircle className="h-3 w-3 text-green-400" />
              ) : (
                <Lock className="h-3 w-3 text-yellow-400" />
              )}
            </div>
          )}

          {/* Device Icon */}
          <div className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-black/40 backdrop-blur">
            <div className="h-3 w-2 rounded-sm border border-purple-400/40" />
          </div>
        </div>
      </div>

      {/* Title & Creator */}
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-semibold text-white line-clamp-1 flex-1">{asset.title}</h3>
          {asset.is_legacy && (
            <div className="flex h-5 w-5 items-center justify-center rounded border border-amber-400/40 bg-amber-500/20">
              <AlertTriangle className="h-3 w-3 text-amber-400" />
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-gray-400">{asset.creator}</span>
          {asset.verified && <BadgeCheck className="h-4 w-4 text-purple-300" fill="rgb(88, 28, 135)" />}
        </div>
      </div>

      {/* Action Type & Metadata */}
      <div className="mb-3">
        {/* Action Type Display */}
        {asset.action_type && (
          <div className="mb-2">
            <div className="flex items-center gap-2">
              <span className={`text-sm font-medium ${asset.is_legacy ? 'text-amber-300' : 'text-purple-300'
                }`}>
                {asset.action_type.name}
              </span>
              {asset.is_legacy && (
                <span className="text-xs text-amber-400/80 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                  Legacy
                </span>
              )}
            </div>
            {asset.action_description && asset.action_description !== asset.action_type.description && (
              <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                {asset.action_description}
              </p>
            )}
          </div>
        )}

        {/* Technical Metadata */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            {asset.samplingRate}Hz • {asset.duration} • {asset.mintDate}
          </p>
          {asset.price_eth && (
            <p className="text-xs font-semibold text-purple-300">
              {parseFloat(asset.price_eth) === 0 ? 'Free' : `${asset.price_eth} MNT`}
            </p>
          )}
        </div>
      </div>

      {/* Categories */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {asset.categories.slice(0, 2).map((cat) => (
          <span
            key={cat}
            className={`rounded-full border px-2 py-0.5 text-xs ${cat === 'Legacy Data'
              ? 'border-amber-500/20 bg-amber-500/10 text-amber-300'
              : 'border-white/5 bg-white/[0.02] text-gray-400'
              }`}
          >
            {cat}
          </span>
        ))}
        {asset.categories.length > 2 && (
          <span className="rounded-full border border-white/5 bg-white/[0.02] px-2 py-0.5 text-xs text-gray-400">
            +{asset.categories.length - 2}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 border-white/5 bg-transparent text-gray-300 transition-all duration-300 hover:border-purple-500/20 hover:bg-purple-500/5 hover:text-white"
          onClick={() => onView(asset)}
        >
          View
        </Button>
        <Button
          size="sm"
          className={`flex-1 border transition-all duration-300 ${hasLicense
            ? 'border-green-500/20 bg-green-500/10 text-green-300 hover:bg-green-500/20'
            : 'border-purple-500/20 bg-purple-500/10 text-white hover:bg-purple-500/20'
            }`}
          onClick={() => onRequestAccess(asset)}
          disabled={licenseLoading || isValidating}
        >
          {licenseLoading || isValidating
            ? 'Checking...'
            : hasLicense
              ? 'Owned'
              : 'Request Access'
          }
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-gray-400 transition-all duration-300 hover:bg-white/5 hover:text-white"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-white/10 bg-[#0a0a0f]/95 backdrop-blur">
            <DropdownMenuItem className="text-gray-300 focus:bg-white/5 focus:text-white">
              <Share className="mr-2 h-4 w-4" />
              Share
            </DropdownMenuItem>
            <DropdownMenuItem className="text-gray-300 focus:bg-white/5 focus:text-white">
              <Flag className="mr-2 h-4 w-4" />
              Report
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
