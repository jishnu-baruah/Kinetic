import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Linking,
    Alert,
} from 'react-native';
import { DesignSystem } from '../../constants/designSystem';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { SectionIcon } from '../SectionIcon';

interface DatasetListing {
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

interface DatasetCardProps {
    dataset: DatasetListing;
    onDownload?: () => void;
    onViewDetails?: (dataset: DatasetListing) => void;
    userWallet?: string;
    isOwned?: boolean;
}

export function DatasetCard({ dataset, onDownload, onViewDetails, userWallet, isOwned }: DatasetCardProps) {
    const isOwnDataset = userWallet && dataset.wallet.toLowerCase() === userWallet.toLowerCase();
    const isFree = !dataset.price_wei || dataset.price_wei === '0';
    const priceDisplay = isFree ? 'Free' : `${dataset.price_eth} MNT`;

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const getHandIcon = (hand: string) => {
        return hand === 'left' ? 'hand-left-outline' : 'hand-right-outline';
    };

    const getFingerEmoji = (finger: string) => {
        const emojiMap: { [key: string]: string } = {
            thumb: '👍',
            index: '☝️',
            middle: '🖕',
            ring: '💍',
            pinky: '🤙',
        };
        return emojiMap[finger] || '👆';
    };

    const getQualityColor = (samplingHz: number, duration: number) => {
        if (samplingHz >= 100 && duration >= 5) return DesignSystem.Colors.success;
        if (samplingHz >= 50 && duration >= 2) return DesignSystem.Colors.warning;
        return DesignSystem.Colors.gray[500];
    };

    const getQualityLabel = (samplingHz: number, duration: number) => {
        if (samplingHz >= 100 && duration >= 5) return 'High Quality';
        if (samplingHz >= 50 && duration >= 2) return 'Good Quality';
        return 'Basic Quality';
    };

    const handlePurchaseRedirect = async () => {
        const websiteUrl = process.env.EXPO_PUBLIC_WEBSITE_URL || 'https://kinetic.com';
        const marketplaceUrl = `${websiteUrl}#marketplace`;

        try {
            const supported = await Linking.canOpenURL(marketplaceUrl);
            if (supported) {
                await Linking.openURL(marketplaceUrl);
            } else {
                Alert.alert(
                    'Cannot Open Website',
                    'Please visit the Kinetic website to purchase datasets.',
                    [{ text: 'OK' }]
                );
            }
        } catch (error) {
            console.error('Failed to open website:', error);
            Alert.alert(
                'Error',
                'Failed to open the website. Please try again.',
                [{ text: 'OK' }]
            );
        }
    };

    const handleAction = () => {
        if (isOwnDataset) {
            // Open details modal for own dataset
            if (onViewDetails) {
                onViewDetails(dataset);
            } else {
                // Fallback to alert if no handler provided
                Alert.alert(
                    'Dataset Details',
                    `Session ID: ${dataset.session_id}\nHash: ${dataset.hash}\nToken ID: ${dataset.token_id}`,
                    [{ text: 'OK' }]
                );
            }
        } else if (isOwned && onDownload) {
            // Download owned dataset
            onDownload();
        } else {
            // Redirect to website for purchase
            handlePurchaseRedirect();
        }
    };

    const getButtonTitle = () => {
        if (isOwnDataset) return "View Details";
        if (isOwned) return "Download";
        return "Purchase on Website";
    };

    const getButtonIcon = () => {
        if (isOwnDataset) return "eye-outline";
        if (isOwned) return "download-outline";
        return "globe-outline";
    };

    const getButtonVariant = () => {
        if (isOwnDataset) return "secondary";
        if (isOwned) return "primary";
        return "primary";
    };

    return (
        <Card style={styles.card}>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <View style={styles.handFingerInfo}>
                        <SectionIcon
                            name={getHandIcon(dataset.hand)}
                            color={DesignSystem.Colors.primary}
                            size={20}
                        />
                        <Text style={styles.handText}>
                            {dataset.hand} {dataset.finger}
                        </Text>
                        <Text style={styles.fingerEmoji}>
                            {getFingerEmoji(dataset.finger)}
                        </Text>
                    </View>
                    <View style={styles.priceContainer}>
                        <Text style={[styles.price, isFree && styles.freePrice]}>
                            {priceDisplay}
                        </Text>
                    </View>
                </View>

                <View style={styles.metadataRow}>
                    <View style={styles.qualityBadge}>
                        <View style={[
                            styles.qualityDot,
                            { backgroundColor: getQualityColor(dataset.sampling_hz, dataset.duration_sec) }
                        ]} />
                        <Text style={styles.qualityText}>
                            {getQualityLabel(dataset.sampling_hz, dataset.duration_sec)}
                        </Text>
                    </View>
                    <Text style={styles.dateText}>
                        {formatDate(dataset.created_at)}
                    </Text>
                </View>
            </View>

            <View style={styles.specs}>
                <View style={styles.specItem}>
                    <SectionIcon name="time-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.specLabel}>Duration</Text>
                    <Text style={styles.specValue}>{dataset.duration_sec.toFixed(1)}s</Text>
                </View>
                <View style={styles.specItem}>
                    <SectionIcon name="pulse-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.specLabel}>Sampling</Text>
                    <Text style={styles.specValue}>{dataset.sampling_hz}Hz</Text>
                </View>
                <View style={styles.specItem}>
                    <SectionIcon name="layers-outline" color={DesignSystem.Colors.accent} size={16} />
                    <Text style={styles.specLabel}>Supply</Text>
                    <Text style={styles.specValue}>{dataset.max_supply || 'Unlimited'}</Text>
                </View>
            </View>

            <View style={styles.description}>
                <Text style={styles.descriptionText}>
                    {dataset.description}
                </Text>
            </View>

            {/* Website Purchase Notice */}
            {!isOwnDataset && !isOwned && (
                <View style={styles.purchaseNotice}>
                    <SectionIcon name="globe-outline" color={DesignSystem.Colors.primary} size={16} />
                    <Text style={styles.purchaseNoticeText}>
                        Purchase on website to download
                    </Text>
                </View>
            )}

            <View style={styles.footer}>
                <View style={styles.contributorInfo}>
                    <SectionIcon name="person-outline" color={DesignSystem.Colors.gray[500]} size={14} />
                    <Text style={styles.contributorText}>
                        {dataset.wallet.slice(0, 6)}...{dataset.wallet.slice(-4)}
                    </Text>
                    {isOwnDataset && (
                        <View style={styles.ownBadge}>
                            <Text style={styles.ownBadgeText}>Your Dataset</Text>
                        </View>
                    )}
                    {isOwned && !isOwnDataset && (
                        <View style={styles.ownedBadge}>
                            <Text style={styles.ownedBadgeText}>Owned</Text>
                        </View>
                    )}
                </View>

                <Button
                    title={getButtonTitle()}
                    onPress={handleAction}
                    variant={getButtonVariant()}
                    size="sm"
                    icon={getButtonIcon()}
                />
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    card: {
        marginBottom: DesignSystem.Spacing.base,
    },
    header: {
        marginBottom: DesignSystem.Spacing.base,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: DesignSystem.Spacing.sm,
    },
    handFingerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    handText: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginLeft: DesignSystem.Spacing.sm,
        textTransform: 'capitalize',
    },
    fingerEmoji: {
        fontSize: 18,
        marginLeft: DesignSystem.Spacing.sm,
    },
    priceContainer: {
        alignItems: 'flex-end',
    },
    price: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.primary,
    },
    freePrice: {
        color: DesignSystem.Colors.success,
    },
    metadataRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    qualityBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: DesignSystem.Colors.gray[800],
        paddingHorizontal: DesignSystem.Spacing.sm,
        paddingVertical: 4,
        borderRadius: DesignSystem.BorderRadius.base,
    },
    qualityDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: DesignSystem.Spacing.xs,
    },
    qualityText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        fontWeight: DesignSystem.Typography.weights.medium,
        color: DesignSystem.Colors.gray[400],
    },
    dateText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[500],
    },
    specs: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: DesignSystem.Spacing.base,
        paddingVertical: DesignSystem.Spacing.sm,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: DesignSystem.Colors.border,
    },
    specItem: {
        flex: 1,
        alignItems: 'center',
    },
    specLabel: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[500],
        marginTop: 4,
        marginBottom: 2,
    },
    specValue: {
        fontSize: DesignSystem.Typography.sizes.sm,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
    },
    description: {
        marginBottom: DesignSystem.Spacing.base,
    },
    descriptionText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
        lineHeight: 18,
    },
    purchaseNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: DesignSystem.Colors.primary + '10',
        paddingHorizontal: DesignSystem.Spacing.sm,
        paddingVertical: DesignSystem.Spacing.xs,
        borderRadius: DesignSystem.BorderRadius.base,
        marginBottom: DesignSystem.Spacing.base,
    },
    purchaseNoticeText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.primary,
        marginLeft: DesignSystem.Spacing.xs,
        fontWeight: DesignSystem.Typography.weights.medium,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: 32, // Ensure minimum height for proper spacing
    },
    contributorInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: DesignSystem.Spacing.sm, // Add margin to prevent overlap
        flexWrap: 'wrap', // Allow wrapping if needed
    },
    contributorText: {
        fontSize: DesignSystem.Typography.sizes.xs,
        color: DesignSystem.Colors.gray[500],
        marginLeft: DesignSystem.Spacing.xs,
        fontFamily: 'monospace',
        flexShrink: 1, // Allow text to shrink if needed
    },
    ownBadge: {
        backgroundColor: DesignSystem.Colors.primary + '20',
        paddingHorizontal: DesignSystem.Spacing.sm,
        paddingVertical: 2,
        borderRadius: DesignSystem.BorderRadius.base,
        marginLeft: DesignSystem.Spacing.sm,
        flexShrink: 0, // Prevent shrinking
        maxWidth: 80, // Limit width to prevent overflow
        marginTop: 20
    },
    ownBadgeText: {
        fontSize: DesignSystem.Typography.sizes.xs - 2,
        color: DesignSystem.Colors.primary,
        fontWeight: DesignSystem.Typography.weights.semibold,
    },
    ownedBadge: {
        backgroundColor: DesignSystem.Colors.success + '20',
        paddingHorizontal: DesignSystem.Spacing.sm,
        paddingVertical: 2,
        borderRadius: DesignSystem.BorderRadius.base,
        marginLeft: DesignSystem.Spacing.sm,
        flexShrink: 0,
        maxWidth: 80,
        marginTop: 20
    },
    ownedBadgeText: {
        fontSize: DesignSystem.Typography.sizes.xs - 2,
        color: DesignSystem.Colors.success,
        fontWeight: DesignSystem.Typography.weights.semibold,
    },
});