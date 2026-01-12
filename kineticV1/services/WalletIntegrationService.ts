import { User, UserPreferences } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Wallet Integration Service
 * 
 * This service provides a bridge between Privy wallet functionality
 * and the new profile/settings interface. It ensures seamless integration
 * of wallet identity management with the enhanced user interface.
 */
export class WalletIntegrationService {
    private static instance: WalletIntegrationService;
    private privyUser: any = null;
    private embeddedWalletAddress: string | null = null;
    private onUserChangeCallback?: (user: any) => void;

    private constructor() { }

    static getInstance(): WalletIntegrationService {
        if (!WalletIntegrationService.instance) {
            WalletIntegrationService.instance = new WalletIntegrationService();
        }
        return WalletIntegrationService.instance;
    }

    /**
     * Initialize the service with Privy user
     */
    initialize(privyUser: any) {
        this.privyUser = privyUser;
        console.log('Wallet Integration Service initialized with user:', privyUser?.id);
    }

    /**
     * Get current user information
     */
    getCurrentUser(): any {
        return this.privyUser;
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        return !!this.privyUser;
    }

    /**
     * Set embedded wallet address (called from components with access to useEmbeddedEthereumWallet)
     */
    setEmbeddedWalletAddress(address: string | null): void {
        this.embeddedWalletAddress = address;
        console.log('Embedded wallet address set:', address);
    }

    /**
     * Get wallet address from Privy user
     */
    getWalletAddress(): string | null {
        if (!this.privyUser) return null;

        // Try embedded wallet first
        if (this.embeddedWalletAddress) {
            return this.embeddedWalletAddress;
        }

        // Check linked accounts for external wallet
        const walletAccount = this.privyUser.linked_accounts?.find(
            (account: any) => account.type === 'wallet'
        );

        return walletAccount?.address || null;
    }

    /**
     * Get email address from Privy user
     */
    getEmailAddress(): string | null {
        if (!this.privyUser) return null;

        const emailAccount = this.privyUser.linked_accounts?.find(
            (account: any) => account.type === 'email'
        );

        return emailAccount?.address || null;
    }

    /**
     * Get user display name or alias
     */
    async getUserAlias(): Promise<string> {
        if (!this.privyUser) return '';

        try {
            const storedAlias = await AsyncStorage.getItem(`alias_${this.privyUser.id}`);
            return storedAlias || '';
        } catch (error) {
            console.error('Failed to get user alias:', error);
            return '';
        }
    }

    /**
     * Set user display name or alias
     */
    async setUserAlias(alias: string): Promise<void> {
        if (!this.privyUser) {
            throw new Error('No authenticated user');
        }

        try {
            await AsyncStorage.setItem(`alias_${this.privyUser.id}`, alias);
            console.log('User alias updated:', alias);
        } catch (error) {
            console.error('Failed to set user alias:', error);
            throw error;
        }
    }

    /**
     * Get user preferences
     */
    async getUserPreferences(): Promise<UserPreferences> {
        if (!this.privyUser) {
            throw new Error('No authenticated user');
        }

        const defaultPreferences: UserPreferences = {
            dailyGoalTarget: 2,
            notifications: {
                dailyReminders: true,
                streakReminders: true,
                goalAchievements: true,
                newFeatures: false,
            },
            theme: 'dark',
            dataSharing: {
                allowAnonymousSharing: true,
                allowResearchUse: true,
                allowCommercialUse: false,
            },
        };

        try {
            const storedPreferences = await AsyncStorage.getItem(`preferences_${this.privyUser.id}`);
            if (storedPreferences) {
                return { ...defaultPreferences, ...JSON.parse(storedPreferences) };
            }
            return defaultPreferences;
        } catch (error) {
            console.error('Failed to get user preferences:', error);
            return defaultPreferences;
        }
    }

    /**
     * Save user preferences
     */
    async saveUserPreferences(preferences: UserPreferences): Promise<void> {
        if (!this.privyUser) {
            throw new Error('No authenticated user');
        }

        try {
            await AsyncStorage.setItem(`preferences_${this.privyUser.id}`, JSON.stringify(preferences));
            console.log('User preferences saved');
        } catch (error) {
            console.error('Failed to save user preferences:', error);
            throw error;
        }
    }

    /**
     * Get formatted wallet address for display
     */
    getFormattedWalletAddress(): string {
        const address = this.getWalletAddress();
        if (!address) return 'No wallet connected';

        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    /**
     * Get wallet type (embedded vs external)
     */
    getWalletType(): 'embedded' | 'external' | 'none' {
        if (!this.privyUser) return 'none';

        if (this.privyUser.wallet?.address) {
            return 'embedded';
        }

        const walletAccount = this.privyUser.linked_accounts?.find(
            (account: any) => account.type === 'wallet'
        );

        return walletAccount ? 'external' : 'none';
    }

    /**
     * Get user identity summary
     */
    getUserIdentitySummary(): {
        id: string;
        email: string | null;
        walletAddress: string | null;
        walletType: 'embedded' | 'external' | 'none';
        formattedAddress: string;
        hasWallet: boolean;
    } {
        const walletAddress = this.getWalletAddress();
        const walletType = this.getWalletType();

        return {
            id: this.privyUser?.id || '',
            email: this.getEmailAddress(),
            walletAddress,
            walletType,
            formattedAddress: this.getFormattedWalletAddress(),
            hasWallet: !!walletAddress,
        };
    }

    /**
     * Export user data
     */
    async exportUserData(type: 'all' | 'recent' = 'all'): Promise<any> {
        if (!this.privyUser) {
            throw new Error('No authenticated user');
        }

        try {
            const userId = this.privyUser.id;
            const [sessions, gamification, preferences, alias] = await Promise.all([
                AsyncStorage.getItem(`sessions_${userId}`),
                AsyncStorage.getItem(`gamification_${userId}`),
                AsyncStorage.getItem(`preferences_${userId}`),
                AsyncStorage.getItem(`alias_${userId}`),
            ]);

            const exportData = {
                user: {
                    id: userId,
                    email: this.getEmailAddress(),
                    walletAddress: this.getWalletAddress(),
                    alias: alias || null,
                    exportedAt: new Date().toISOString(),
                },
                sessions: sessions ? JSON.parse(sessions) : [],
                gamification: gamification ? JSON.parse(gamification) : null,
                preferences: preferences ? JSON.parse(preferences) : null,
            };

            // Filter recent data if requested
            if (type === 'recent') {
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

                exportData.sessions = exportData.sessions.filter((session: any) =>
                    new Date(session.recordedAt) > thirtyDaysAgo
                );
            }

            return exportData;
        } catch (error) {
            console.error('Failed to export user data:', error);
            throw error;
        }
    }

    /**
     * Delete all user data
     */
    async deleteAllUserData(): Promise<void> {
        if (!this.privyUser) {
            throw new Error('No authenticated user');
        }

        try {
            const userId = this.privyUser.id;
            await Promise.all([
                AsyncStorage.removeItem(`sessions_${userId}`),
                AsyncStorage.removeItem(`gamification_${userId}`),
                AsyncStorage.removeItem(`preferences_${userId}`),
                AsyncStorage.removeItem(`alias_${userId}`),
            ]);

            console.log('All user data deleted');
        } catch (error) {
            console.error('Failed to delete user data:', error);
            throw error;
        }
    }

    /**
     * Register callback for user changes
     */
    onUserChanged(callback: (user: any) => void): void {
        this.onUserChangeCallback = callback;
    }

    /**
     * Notify user change
     */
    notifyUserChanged(user: any): void {
        this.privyUser = user;
        if (this.onUserChangeCallback) {
            this.onUserChangeCallback(user);
        }
    }

    /**
     * Get privacy and data sharing status
     */
    async getPrivacyStatus(): Promise<{
        hasConsent: boolean;
        dataSharing: {
            anonymous: boolean;
            research: boolean;
            commercial: boolean;
        };
        lastUpdated: Date | null;
    }> {
        try {
            const preferences = await this.getUserPreferences();
            return {
                hasConsent: true, // User is authenticated, so they've given basic consent
                dataSharing: {
                    anonymous: preferences.dataSharing.allowAnonymousSharing,
                    research: preferences.dataSharing.allowResearchUse,
                    commercial: preferences.dataSharing.allowCommercialUse,
                },
                lastUpdated: new Date(), // Could track this separately if needed
            };
        } catch (error) {
            console.error('Failed to get privacy status:', error);
            return {
                hasConsent: false,
                dataSharing: {
                    anonymous: false,
                    research: false,
                    commercial: false,
                },
                lastUpdated: null,
            };
        }
    }

    /**
     * Get debug information
     */
    getDebugInfo(): any {
        return {
            isAuthenticated: this.isAuthenticated(),
            userId: this.privyUser?.id,
            hasWallet: !!this.getWalletAddress(),
            walletType: this.getWalletType(),
            email: this.getEmailAddress(),
            identitySummary: this.getUserIdentitySummary(),
        };
    }
}

// Export singleton instance
export const walletIntegrationService = WalletIntegrationService.getInstance();