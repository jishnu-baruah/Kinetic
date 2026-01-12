import type { Metadata } from "next"

export const metadata: Metadata = {
    title: "Marketplace — Kinetic Motion Data",
    description:
        "Discover and license verified motion datasets captured from real human movements. Each dataset is cryptographically verified and stored on the blockchain.",
    openGraph: {
        title: "Marketplace — Kinetic Motion Data",
        description:
            "Discover and license verified motion datasets captured from real human movements. Each dataset is cryptographically verified and stored on the blockchain.",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Marketplace — Kinetic Motion Data",
        description:
            "Discover and license verified motion datasets captured from real human movements. Each dataset is cryptographically verified and stored on the blockchain.",
    },
}

export default function MarketplaceLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return children
}