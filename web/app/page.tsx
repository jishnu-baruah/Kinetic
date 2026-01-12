"use client"

import { useState } from "react"
import { Navigation } from "@/components/navigation"
import { Hero } from "@/components/hero"
import { WhyKinetic } from "@/components/why-kinetic"
import { FeaturesGrid } from "@/components/features-grid"
import { HowItWorks } from "@/components/how-it-works"
import { HardwareShowcase } from "@/components/hardware-showcase"
import { MarketplaceCTA } from "@/components/marketplace-cta"
import { AuthModal } from "@/components/auth-modal"
import { WalletConnectionModal } from "@/components/wallet-connection-modal"
import { NetworkSwitchModal, useNetworkDetection } from "@/components/network-switch-modal"
import { DeveloperPanel } from "@/components/developer-panel"
import { Footer } from "@/components/footer"
import { useWallet } from "@/hooks/use-wallet"

export default function Home() {
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [walletModalOpen, setWalletModalOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authMethod, setAuthMethod] = useState<"wallet" | null>(null)

  const { isConnected } = useWallet()
  const { showNetworkModal, setShowNetworkModal } = useNetworkDetection()

  const handleAuth = (method: "wallet") => {
    setWalletModalOpen(true)
  }

  const handleWalletConnectionSuccess = () => {
    setIsAuthenticated(true)
    setAuthMethod("wallet")
  }

  return (
    <main className="min-h-screen">
      <Navigation onAuthClick={() => setAuthModalOpen(true)} />
      <Hero />
      <WhyKinetic />
      <FeaturesGrid />
      <HowItWorks />
      <HardwareShowcase />
      <MarketplaceCTA />
      <DeveloperPanel />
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
