import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    RefreshControl,
    Alert,
    ActivityIndicator,
    TouchableOpacity,
    Linking,
} from 'react-native';
import { usePrivy, useEmbeddedEthereumWallet } from '@privy-io/expo';
import { DesignSystem } from '../constants/designSystem';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { SectionIcon } from './SectionIcon';
import { MarketplaceFilters } from './marketplace/MarketplaceFilters';
import { DatasetCard } from './marketplace/DatasetCard';
import { DatasetDetailsModal } from './marketplace/DatasetDetailsModal';
import { smartContractService } from '../services/SmartContractService';
import { marketplaceService, DatasetListing, MarketplaceFilters as MarketplaceFiltersState } from '../services/MarketplaceService';

export default function MarketplaceScreen() {
    const [listings, setListings] = useState<DatasetListing[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<MarketplaceFiltersState>({});
    const [page, setPage] = useState(1);
    const [hasMorePages, setHasMorePages] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [detailsModalVisible, setDetailsModalVisible] = useState(false);
    const [selectedDataset, setSelectedDataset] = useState<DatasetListing | null>(null);

    const { user } = usePrivy();
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const embeddedWallet = embeddedWallets?.[0];

    // Set embedded wallet in smart contract service
    useEffect(() => {
        if (embeddedWallet) {
            smartContractService.setEmbeddedWallet(embeddedWallet);
        }
    }, [embeddedWallet]);

    const fetchMarketplaceData = async (pageNum: number = 1, currentFilters: MarketplaceFiltersState = {}, append: boolean = false) => {
        try {
            if (!append) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }
            setError(null);

            const data = await marketplaceService.getMarketplaceListings(pageNum, 20, currentFilters);

            if (append) {
                setListings(prev => [...prev, ...data.listings]);
            } else {
                setListings(data.listings);
            }

            setHasMorePages(pageNum < data.pagination.totalPages);

        } catch (err) {
            console.error('Failed to fetch marketplace data:', err);
            setError(err instanceof Error ? err.message : 'Failed to load marketplace data');
        } finally {
            setLoading(false);
            setLoadingMore(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        setPage(1);
        fetchMarketplaceData(1, filters, false);
    };

    const handleLoadMore = () => {
        if (!loadingMore && hasMorePages) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchMarketplaceData(nextPage, filters, true);
        }
    };

    const handleFiltersChange = (newFilters: MarketplaceFiltersState) => {
        setFilters(newFilters);
        setPage(1);
        fetchMarketplaceData(1, newFilters, false);
    };

    const handleDatasetAction = async (dataset: DatasetListing) => {
        if (!user) {
            Alert.alert('Authentication Required', 'Please sign in to interact with datasets');
            return;
        }

        if (!embeddedWallet) {
            Alert.alert('Wallet Required', 'Please ensure your wallet is connected');
            return;
        }

        // Check if user owns this dataset
        const isOwned = await checkDatasetOwnership(dataset);

        if (isOwned) {
            // Handle download for owned dataset
            handleDownload(dataset);
        } else {
            // Redirect to website for purchase
            const websiteUrl = process.env.EXPO_PUBLIC_WEBSITE_URL || 'https://kinetic.com';
            const marketplaceUrl = `${websiteUrl}#marketplace`;

            Alert.alert(
                'Purchase on Website',
                'To purchase this dataset, you\'ll be redirected to our website where you can complete the transaction securely.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Open Website',
                        onPress: async () => {
                            try {
                                const supported = await Linking.canOpenURL(marketplaceUrl);
                                if (supported) {
                                    await Linking.openURL(marketplaceUrl);
                                } else {
                                    Alert.alert('Cannot Open Website', 'Please visit the Kinetic website manually to purchase datasets.');
                                }
                            } catch (error) {
                                console.error('Failed to open website:', error);
                                Alert.alert('Error', 'Failed to open the website. Please try again.');
                            }
                        }
                    }
                ]
            );
        }
    };

    const checkDatasetOwnership = async (dataset: DatasetListing): Promise<boolean> => {
        if (!dataset.token_id || !embeddedWallet?.address) {
            return false;
        }

        try {
            const balance = await smartContractService.checkLicenseOwnership(
                dataset.token_id,
                embeddedWallet.address
            );
            return balance > 0;
        } catch (error) {
            console.error('Failed to check ownership:', error);
            return false;
        }
    };

    const handleDownload = (dataset: DatasetListing) => {
        Alert.alert(
            'Download Dataset',
            `Download ${dataset.hand} ${dataset.finger} motion data?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Download',
                    onPress: () => {
                        // TODO: Implement actual download functionality
                        Alert.alert('Download Started', 'Your dataset download will begin shortly.');
                    }
                }
            ]
        );
    };

    const handleViewDetails = (dataset: DatasetListing) => {
        setSelectedDataset(dataset);
        setDetailsModalVisible(true);
    };

    const handleCloseDetailsModal = () => {
        setDetailsModalVisible(false);
        setSelectedDataset(null);
    };

    // Initial load
    useEffect(() => {
        fetchMarketplaceData();
    }, []);

    if (!user) {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
                <Card style={styles.authCard}>
                    <View style={styles.authContent}>
                        <SectionIcon name="storefront-outline" color={DesignSystem.Colors.primary} size={48} />
                        <Text style={styles.authTitle}>Marketplace</Text>
                        <Text style={styles.authSubtitle}>
                            Sign in to browse and purchase motion datasets from contributors around the world
                        </Text>
                        <Text style={styles.authDescription}>
                            • Browse high-quality finger motion data
                            • Purchase licenses for AI training
                            • Support data contributors
                            • Access verified datasets
                        </Text>
                    </View>
                </Card>
            </ScrollView>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={DesignSystem.Colors.primary}
                    />
                }
                onScroll={({ nativeEvent }) => {
                    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
                    const paddingToBottom = 20;
                    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
                        handleLoadMore();
                    }
                }}
                scrollEventThrottle={400}
            >
                {/* Header */}
                <Card style={styles.headerCard}>
                    <View style={styles.headerContent}>
                        <SectionIcon name="storefront" color={DesignSystem.Colors.primary} size={32} />
                        <View style={styles.headerText}>
                            <Text style={styles.headerTitle}>Dataset Marketplace</Text>
                            <Text style={styles.headerSubtitle}>
                                Browse datasets • Purchase on website • Download owned
                            </Text>
                        </View>
                    </View>
                </Card>

                {/* Filters */}
                <MarketplaceFilters
                    filters={filters}
                    onFiltersChange={handleFiltersChange}
                    loading={loading}
                />

                {/* Error State */}
                {error && (
                    <Card style={styles.errorCard}>
                        <View style={styles.errorContent}>
                            <SectionIcon name="warning-outline" color={DesignSystem.Colors.destructive} size={24} />
                            <Text style={styles.errorText}>{error}</Text>
                            <Button
                                title="Retry"
                                onPress={() => fetchMarketplaceData(1, filters, false)}
                                variant="secondary"
                                size="sm"
                            />
                        </View>
                    </Card>
                )}

                {/* Loading State */}
                {loading && listings.length === 0 && (
                    <Card style={styles.loadingCard}>
                        <ActivityIndicator size="large" color={DesignSystem.Colors.primary} />
                        <Text style={styles.loadingText}>Loading marketplace...</Text>
                    </Card>
                )}

                {/* Empty State */}
                {!loading && !error && listings.length === 0 && (
                    <Card style={styles.emptyCard}>
                        <SectionIcon name="storefront-outline" color={DesignSystem.Colors.gray[500]} size={48} />
                        <Text style={styles.emptyTitle}>No datasets found</Text>
                        <Text style={styles.emptySubtitle}>
                            Try adjusting your filters or check back later for new datasets
                        </Text>
                    </Card>
                )}

                {/* Dataset Listings */}
                {listings.map((dataset) => (
                    <DatasetCard
                        key={dataset.session_id}
                        dataset={dataset}
                        onDownload={() => handleDownload(dataset)}
                        onViewDetails={handleViewDetails}
                        userWallet={embeddedWallet?.address}
                    />
                ))}

                {/* Load More Button */}
                {hasMorePages && !loading && (
                    <Card style={styles.loadMoreCard}>
                        <Button
                            title={loadingMore ? "Loading..." : "Load More"}
                            onPress={handleLoadMore}
                            disabled={loadingMore}
                            loading={loadingMore}
                            variant="secondary"
                            fullWidth
                        />
                    </Card>
                )}

                {/* Footer Info */}
                {listings.length > 0 && (
                    <Card style={styles.footerCard}>
                        <Text style={styles.footerText}>
                            Showing {listings.length} datasets • Pull to refresh
                        </Text>
                    </Card>
                )}
            </ScrollView>

            {/* Dataset Details Modal */}
            <DatasetDetailsModal
                visible={detailsModalVisible}
                dataset={selectedDataset}
                onClose={handleCloseDetailsModal}
                onDownload={handleDownload}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        padding: DesignSystem.Layout.containerPadding,
        paddingTop: DesignSystem.Layout.safeAreaTop,
        minHeight: '100%',
    },
    headerCard: {
        marginBottom: DesignSystem.Spacing.base,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerText: {
        marginLeft: DesignSystem.Spacing.base,
        flex: 1,
    },
    headerTitle: {
        fontSize: DesignSystem.Typography.sizes['2xl'],
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
    },
    authCard: {
        alignItems: 'center',
        paddingVertical: DesignSystem.Spacing['2xl'],
    },
    authContent: {
        alignItems: 'center',
        maxWidth: 300,
    },
    authTitle: {
        fontSize: DesignSystem.Typography.sizes['2xl'],
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.sm,
    },
    authSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.lg,
        lineHeight: 22,
    },
    authDescription: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[500],
        textAlign: 'left',
        lineHeight: 20,
    },
    errorCard: {
        backgroundColor: DesignSystem.Colors.destructive + '10',
        borderColor: DesignSystem.Colors.destructive + '30',
    },
    errorContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    errorText: {
        flex: 1,
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.destructive,
        marginHorizontal: DesignSystem.Spacing.base,
    },
    loadingCard: {
        alignItems: 'center',
        paddingVertical: DesignSystem.Spacing['2xl'],
    },
    loadingText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        marginTop: DesignSystem.Spacing.base,
    },
    emptyCard: {
        alignItems: 'center',
        paddingVertical: DesignSystem.Spacing['2xl'],
    },
    emptyTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.base,
        marginBottom: DesignSystem.Spacing.sm,
    },
    emptySubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        lineHeight: 22,
    },
    loadMoreCard: {
        marginTop: DesignSystem.Spacing.base,
    },
    footerCard: {
        marginTop: DesignSystem.Spacing.lg,
        alignItems: 'center',
    },
    footerText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[500],
    },
});