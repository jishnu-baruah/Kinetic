/**
 * Privacy Service
 * Handles data deletion, privacy controls, and GDPR compliance
 */

export interface DataSummary {
    wallet: string;
    summary: {
        sessions: number;
        purchases: number;
        oldestData: string | null;
        hasData: boolean;
    };
    deletionOptions: {
        sessions: DeletionOption;
        all: DeletionOption;
        account: DeletionOption;
    };
}

export interface DeletionOption {
    description: string;
    confirmation: string;
    reversible: boolean;
}

export interface DeletionRequest {
    wallet: string;
    deleteType: 'sessions' | 'all' | 'account';
    confirmation: string;
}

export interface DeletionResult {
    success: boolean;
    message: string;
    deleted: {
        sessions: number;
        purchases: number;
        files: number;
    };
    timestamp: string;
}

export interface PrivacySettings {
    dataSharing: boolean;
    analytics: boolean;
    notifications: boolean;
    consentDate: string | null;
    lastUpdated: string | null;
}

export class PrivacyService {
    private static instance: PrivacyService;
    private baseUrl: string;

    private constructor() {
        // Use environment variable or fallback for development
        this.baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
    }

    public static getInstance(): PrivacyService {
        if (!PrivacyService.instance) {
            PrivacyService.instance = new PrivacyService();
        }
        return PrivacyService.instance;
    }

    /**
     * Get user's data summary and deletion options
     */
    async getDataSummary(walletAddress: string): Promise<DataSummary> {
        try {
            const response = await fetch(
                `${this.baseUrl}/api/privacy/delete?wallet=${encodeURIComponent(walletAddress)}`
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data: DataSummary = await response.json();
            return data;

        } catch (error) {
            console.error('Failed to get data summary:', error);
            throw error;
        }
    }

    /**
     * Delete user data based on deletion type
     */
    async deleteUserData(request: DeletionRequest): Promise<DeletionResult> {
        try {
            const response = await fetch(`${this.baseUrl}/api/privacy/delete`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(request),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            const result: DeletionResult = await response.json();
            return result;

        } catch (error) {
            console.error('Failed to delete user data:', error);
            throw error;
        }
    }

    /**
     * Get user's privacy settings (stored locally)
     */
    async getPrivacySettings(): Promise<PrivacySettings> {
        try {
            // In React Native, we'd use AsyncStorage
            // For now, return default settings
            return {
                dataSharing: true,
                analytics: true,
                notifications: false,
                consentDate: new Date().toISOString(),
                lastUpdated: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Failed to get privacy settings:', error);
            throw error;
        }
    }

    /**
     * Update user's privacy settings (stored locally)
     */
    async updatePrivacySettings(settings: Partial<PrivacySettings>): Promise<PrivacySettings> {
        try {
            // In React Native, we'd use AsyncStorage to persist settings
            // For now, just return the updated settings
            const currentSettings = await this.getPrivacySettings();
            const updatedSettings = {
                ...currentSettings,
                ...settings,
                lastUpdated: new Date().toISOString(),
            };

            // TODO: Persist to AsyncStorage
            // await AsyncStorage.setItem('privacy_settings', JSON.stringify(updatedSettings));

            return updatedSettings;
        } catch (error) {
            console.error('Failed to update privacy settings:', error);
            throw error;
        }
    }

    /**
     * Record user consent for data usage
     */
    async recordConsent(consentType: string, granted: boolean): Promise<void> {
        try {
            const consentRecord = {
                type: consentType,
                granted,
                timestamp: new Date().toISOString(),
                version: '1.0', // Consent version for tracking changes
            };

            // TODO: Store consent record locally and/or send to backend
            console.log('Consent recorded:', consentRecord);

        } catch (error) {
            console.error('Failed to record consent:', error);
            throw error;
        }
    }

    /**
     * Get user's consent history
     */
    async getConsentHistory(): Promise<any[]> {
        try {
            // TODO: Retrieve consent history from storage
            return [
                {
                    type: 'data_sharing',
                    granted: true,
                    timestamp: new Date().toISOString(),
                    version: '1.0',
                },
                {
                    type: 'analytics',
                    granted: true,
                    timestamp: new Date().toISOString(),
                    version: '1.0',
                },
            ];
        } catch (error) {
            console.error('Failed to get consent history:', error);
            throw error;
        }
    }

    /**
     * Validate deletion confirmation phrase
     */
    validateDeletionConfirmation(deleteType: 'sessions' | 'all' | 'account', confirmation: string): boolean {
        const expectedConfirmation = deleteType === 'account' ? 'DELETE MY ACCOUNT' : 'DELETE MY DATA';
        return confirmation === expectedConfirmation;
    }

    /**
     * Get GDPR compliance information
     */
    getGDPRInfo() {
        return {
            dataController: 'Kinetic Motion Data Platform',
            contactEmail: 'privacy@kinetic.app',
            rights: [
                'Right to access your personal data',
                'Right to rectify inaccurate data',
                'Right to erase your data',
                'Right to restrict processing',
                'Right to data portability',
                'Right to object to processing',
            ],
            retentionPeriod: 'Data is retained until you request deletion',
            legalBasis: 'Consent for data processing and legitimate interest for service provision',
        };
    }

    /**
     * Export user data for GDPR compliance
     */
    async exportUserData(walletAddress: string): Promise<string> {
        try {
            const response = await fetch(
                `${this.baseUrl}/api/privacy/export?wallet=${encodeURIComponent(walletAddress)}`
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            // Return the download URL or blob URL for the exported data
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            return url;

        } catch (error) {
            console.error('Failed to export user data:', error);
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
export const privacyService = PrivacyService.getInstance();