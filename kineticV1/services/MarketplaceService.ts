/**
 * Marketplace Service
 * Handles API calls to the marketplace backend
 */

export interface DatasetListing {
    session_id: string;
    wallet: string;
    hand: string;
    finger: string;
    duration_sec: number;
    sampling_hz: number;
    hash: string;
    token_id: string | null;
    price_wei: string | null;
    max_supply: number | null;
    created_at: string;
    price_eth: string;
    description: string;
}

export interface MarketplaceResponse {
    listings: DatasetListing[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    filters: {
        hand?: string;
        finger?: string;
        minDuration?: string;
        maxPrice?: string;
    };
}

export interface MarketplaceFilters {
    hand?: string;
    finger?: string;
    minDuration?: string;
    maxPrice?: string;
}

export interface AccessResponse {
    authorized: boolean;
    downloadUrl?: string;
    message?: string;
}

export class MarketplaceService {
    private static instance: MarketplaceService;
    private baseUrl: string;

    private constructor() {
        // Use environment variable or fallback for development
        this.baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
    }

    public static getInstance(): MarketplaceService {
        if (!MarketplaceService.instance) {
            MarketplaceService.instance = new MarketplaceService();
        }
        return MarketplaceService.instance;
    }

    /**
     * Fetch marketplace listings with optional filters
     */
    async getMarketplaceListings(
        page: number = 1,
        limit: number = 20,
        filters: MarketplaceFilters = {}
    ): Promise<MarketplaceResponse> {
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: limit.toString(),
            });

            // Add filters to query parameters
            if (filters.hand) params.append('hand', filters.hand);
            if (filters.finger) params.append('finger', filters.finger);
            if (filters.minDuration) params.append('minDuration', filters.minDuration);
            if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);

            const response = await fetch(`${this.baseUrl}/api/marketplace?${params.toString()}`);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: MarketplaceResponse = await response.json();
            return data;

        } catch (error) {
            console.error('Failed to fetch marketplace listings:', error);
            throw error;
        }
    }

    /**
     * Check if user has access to download a specific dataset
     */
    async checkDatasetAccess(sessionId: string, walletAddress: string): Promise<AccessResponse> {
        try {
            const response = await fetch(
                `${this.baseUrl}/api/access/${sessionId}?wallet=${walletAddress}`
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: AccessResponse = await response.json();
            return data;

        } catch (error) {
            console.error('Failed to check dataset access:', error);
            throw error;
        }
    }

    /**
     * Get download URL for a dataset (requires ownership verification)
     */
    async getDownloadUrl(sessionId: string, walletAddress: string): Promise<string> {
        try {
            const accessResponse = await this.checkDatasetAccess(sessionId, walletAddress);

            if (!accessResponse.authorized) {
                throw new Error(accessResponse.message || 'Access denied');
            }

            if (!accessResponse.downloadUrl) {
                throw new Error('Download URL not available');
            }

            return accessResponse.downloadUrl;

        } catch (error) {
            console.error('Failed to get download URL:', error);
            throw error;
        }
    }

    /**
     * Search datasets by query string
     */
    async searchDatasets(
        query: string,
        page: number = 1,
        limit: number = 20
    ): Promise<MarketplaceResponse> {
        try {
            const params = new URLSearchParams({
                q: query,
                page: page.toString(),
                limit: limit.toString(),
            });

            const response = await fetch(`${this.baseUrl}/api/marketplace/search?${params.toString()}`);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: MarketplaceResponse = await response.json();
            return data;

        } catch (error) {
            console.error('Failed to search datasets:', error);
            throw error;
        }
    }

    /**
     * Get dataset details by session ID
     */
    async getDatasetDetails(sessionId: string): Promise<DatasetListing | null> {
        try {
            const response = await fetch(`${this.baseUrl}/api/marketplace/${sessionId}`);

            if (response.status === 404) {
                return null;
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: DatasetListing = await response.json();
            return data;

        } catch (error) {
            console.error('Failed to get dataset details:', error);
            throw error;
        }
    }

    /**
     * Get user's purchased datasets
     */
    async getUserPurchases(walletAddress: string): Promise<DatasetListing[]> {
        try {
            const response = await fetch(
                `${this.baseUrl}/api/marketplace/purchase?wallet=${walletAddress}`
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: { purchases: any[] } = await response.json();

            // Transform purchase records to DatasetListing format
            return data.purchases.map(purchase => ({
                session_id: purchase.session_id,
                token_id: purchase.token_id,
                wallet: purchase.buyer_wallet,
                hand: purchase.sessions?.hand || 'unknown',
                finger: purchase.sessions?.finger || 'unknown',
                duration_sec: purchase.sessions?.duration_sec || 0,
                sampling_hz: purchase.sessions?.sampling_hz || 0,
                hash: purchase.sessions?.hash || '',
                price_wei: purchase.price_wei,
                price_eth: (BigInt(purchase.price_wei || '0') / BigInt(10 ** 18)).toString(),
                max_supply: 1000, // Default value
                current_supply: purchase.amount,
                created_at: purchase.created_at,
                description: `${purchase.sessions?.hand || 'unknown'} ${purchase.sessions?.finger || 'unknown'} finger motion data`
            }));

        } catch (error) {
            console.error('Failed to get user purchases:', error);
            throw error;
        }
    }

    /**
     * Update base URL (useful for testing or different environments)
     */
    setBaseUrl(url: string) {
        this.baseUrl = url;
    }

    /**
     * Get current base URL
     */
    getBaseUrl(): string {
        return this.baseUrl;
    }
}

// Export singleton instance
export const marketplaceService = MarketplaceService.getInstance();