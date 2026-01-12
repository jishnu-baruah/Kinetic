"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Github, Wallet, LogOut, AlertTriangle, Copy, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWallet } from "@/hooks/use-wallet"
import { NetworkStatusIndicator, useNetworkDetection } from "@/components/network-switch-modal"

const navLinks = [
  { href: "#features", label: "Features", isHomepageSection: true },
  { href: "#how-it-works", label: "How It Works", isHomepageSection: true },
  { href: "#hardware", label: "Hardware", isHomepageSection: true },
  { href: "/marketplace", label: "Marketplace", isHomepageSection: false },
  { href: "/my-datasets", label: "My Datasets", isHomepageSection: false, requiresAuth: true },
  { href: "#docs", label: "Docs", isHomepageSection: true },
]

interface NavigationProps {
  onAuthClick: () => void
}

export function Navigation({ onAuthClick }: NavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showWalletDropdown, setShowWalletDropdown] = useState(false)
  const [copiedAddress, setCopiedAddress] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  const {
    isConnected,
    connection,
    balance,
    isConnecting,
    error,
    isCorrectNetwork,
    connect,
    disconnect,
    formatAddress,
    clearError
  } = useWallet()

  const { showNetworkModal } = useNetworkDetection()

  // Function to get the correct href for navigation links
  const getNavigationHref = (link: typeof navLinks[0]) => {
    if (!link.isHomepageSection) {
      return link.href // Direct routes like /marketplace
    }

    // For homepage sections, always navigate to homepage with hash
    return `/${link.href}` // This converts #features to /#features
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowWalletDropdown(false)
      }
    }

    if (showWalletDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showWalletDropdown])

  // Handle wallet connection
  const handleConnectWallet = async () => {
    clearError()
    try {
      await connect('metamask')
    } catch (error) {
      console.error('Failed to connect wallet:', error)
    }
  }

  // Handle wallet disconnection
  const handleDisconnectWallet = async () => {
    try {
      await disconnect()
      setShowWalletDropdown(false)
    } catch (error) {
      console.error('Failed to disconnect wallet:', error)
    }
  }

  // Copy address to clipboard
  const handleCopyAddress = async () => {
    if (connection?.address) {
      try {
        await navigator.clipboard.writeText(connection.address)
        setCopiedAddress(true)
        setTimeout(() => setCopiedAddress(false), 2000)
      } catch (error) {
        console.error('Failed to copy address:', error)
      }
    }
  }

  // Wallet button component
  const WalletButton = () => {
    if (isConnecting) {
      return (
        <Button
          variant="outline"
          size="sm"
          disabled
          className="border-purple-500/20 bg-transparent text-purple-300"
        >
          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-purple-300 border-t-transparent" />
          Connecting...
        </Button>
      )
    }

    if (!isConnected) {
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={handleConnectWallet}
          className="border-purple-500/20 bg-transparent text-purple-300 hover:bg-purple-500/10 hover:border-purple-500/30"
        >
          <Wallet className="mr-2 h-4 w-4" />
          Connect Wallet
        </Button>
      )
    }

    return (
      <div className="relative">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowWalletDropdown(!showWalletDropdown)}
          className={`border-purple-500/20 bg-transparent text-purple-300 hover:bg-purple-500/10 hover:border-purple-500/30 ${!isCorrectNetwork ? 'border-orange-500/20 text-orange-300' : ''
            }`}
        >
          {!isCorrectNetwork && <AlertTriangle className="mr-2 h-4 w-4" />}
          <Wallet className="mr-2 h-4 w-4" />
          {formatAddress(connection?.address || '')}
        </Button>

        {/* Wallet Dropdown */}
        {showWalletDropdown && (
          <div
            ref={dropdownRef}
            className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#0a0a0f] p-4 shadow-2xl backdrop-blur-xl"
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-white">Wallet Connected</h3>
              <button
                onClick={() => setShowWalletDropdown(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Network Status */}
            <div className="mb-4">
              <NetworkStatusIndicator />
            </div>

            {/* Address */}
            <div className="mb-4">
              <label className="mb-2 block text-xs font-medium text-gray-400">Address</label>
              <div className="flex items-start gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-3">
                <span className="flex-1 font-mono text-xs text-white break-all leading-relaxed min-w-0">
                  {connection?.address}
                </span>
                <button
                  onClick={handleCopyAddress}
                  className="rounded p-1 text-gray-400 hover:bg-white/5 hover:text-white"
                  title="Copy address"
                >
                  {copiedAddress ? (
                    <Check className="h-4 w-4 text-green-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Balance */}
            <div className="mb-4">
              <label className="mb-2 block text-xs font-medium text-gray-400">Balance</label>
              <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
                <span className="font-mono text-sm text-white">
                  {parseFloat(balance).toFixed(4)} MNT
                </span>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnectWallet}
                className="w-full border-white/10 bg-transparent text-gray-300 hover:bg-white/5"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Disconnect
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="text-xl font-semibold tracking-tight text-white">
          Kinetic
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 md:flex">
          {navLinks
            .filter(link => !link.requiresAuth || isConnected)
            .map((link) => (
              <Link
                key={link.href}
                href={getNavigationHref(link)}
                className="text-sm font-medium text-gray-400 transition-colors hover:text-white"
              >
                {link.label}
              </Link>
            ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {/* Legacy Auth Button - only show if wallet not connected */}
          {!isConnected && (
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:bg-white/5 hover:text-white"
              onClick={onAuthClick}
            >
              Log in
            </Button>
          )}

          <Link
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 w-9 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Github className="h-5 w-5" />
            <span className="sr-only">GitHub</span>
          </Link>

          {/* Wallet Button */}
          <WalletButton />

          <Button
            variant="outline"
            size="sm"
            className="border-purple-500/20 bg-transparent text-purple-300 hover:bg-purple-500/10 hover:border-purple-500/30"
          >
            Get Device
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="flex h-10 w-10 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/5 hover:text-white md:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          <span className="sr-only">Toggle menu</span>
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-white/5 bg-[#0a0a0f] md:hidden">
          <div className="space-y-1 px-4 py-4">
            {navLinks
              .filter(link => !link.requiresAuth || isConnected)
              .map((link) => (
                <Link
                  key={link.href}
                  href={getNavigationHref(link)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-gray-400 transition-colors hover:bg-white/5 hover:text-white"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
            <div className="flex items-center gap-3 pt-4">
              {/* Legacy Auth Button - only show if wallet not connected */}
              {!isConnected && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:bg-white/5 hover:text-white"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    onAuthClick()
                  }}
                >
                  Log in
                </Button>
              )}

              {/* Mobile Wallet Button */}
              <div className="flex-1">
                <WalletButton />
              </div>

              <Button
                variant="outline"
                size="sm"
                className="border-purple-500/20 bg-transparent text-purple-300 hover:bg-purple-500/10 hover:border-purple-500/30"
              >
                Get Device
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
