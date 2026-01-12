"use client"

import Link from "next/link"
import { ArrowRight, Database, Shield, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

export function MarketplaceCTA() {
    return (
        <section className="border-t border-white/5 py-20 lg:py-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="text-center">
                    <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                        Ready to Explore Motion Data?
                    </h2>
                    <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
                        Browse our marketplace of verified motion datasets captured from real human movements.
                        Each dataset is cryptographically verified and stored on the blockchain.
                    </p>
                </div>

                {/* Features Grid */}
                <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10">
                            <Database className="h-6 w-6 text-purple-400" />
                        </div>
                        <h3 className="mb-2 text-lg font-semibold text-white">Verified Datasets</h3>
                        <p className="text-sm text-gray-400">
                            All motion data is cryptographically verified and stored on the blockchain for authenticity.
                        </p>
                    </div>

                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
                            <Shield className="h-6 w-6 text-blue-400" />
                        </div>
                        <h3 className="mb-2 text-lg font-semibold text-white">Secure Licensing</h3>
                        <p className="text-sm text-gray-400">
                            Purchase licenses directly through smart contracts with transparent pricing and ownership.
                        </p>
                    </div>

                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-6 text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                            <Zap className="h-6 w-6 text-green-400" />
                        </div>
                        <h3 className="mb-2 text-lg font-semibold text-white">Instant Access</h3>
                        <p className="text-sm text-gray-400">
                            Download datasets immediately after purchase with full ownership rights and usage permissions.
                        </p>
                    </div>
                </div>

                {/* CTA Button */}
                <div className="mt-12 text-center">
                    <Link href="/marketplace">
                        <Button
                            size="lg"
                            className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white border-0"
                        >
                            Browse Marketplace
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                    </Link>
                </div>
            </div>
        </section>
    )
}