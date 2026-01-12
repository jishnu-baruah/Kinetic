import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    ScrollView,
    Alert,
    ActivityIndicator,
    TouchableOpacity,
    Linking,
} from 'react-native';
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useEmbeddedEthereumWallet } from '@privy-io/expo';
import { DesignSystem } from '../../constants/designSystem';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { SectionIcon } from '../SectionIcon';
import { CSVViewer } from '../CSVViewer';
import { smartContractService } from '../../services/SmartContractService';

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

interface PurchaseModalProps {
    visible: boolean;
    dataset: DatasetListing;
    onComplete: () => void;
    onCancel: () => void;
    userWallet?: string;
}

export function PurchaseModal({ visible, dataset, onComplete, onCancel, userWallet }: PurchaseModalProps) {
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState<'details' | 'confirm' | 'processing' | 'success' | 'error'>('details');
    const [error, setError] = useState<string | null>(null);
    const [transactionHash, setTransactionHash] = useState<string | null>(null);
    const [hasAccess, setHasAccess] = useState(false);
    const [checkingAccess, setCheckingAccess] = useState(true);
    const [showCSVViewer, setShowCSVViewer] = useState(false);
    const [downloadedFile, setDownloadedFile] = useState<any>(null);
    const [hasDownloaded, setHasDownloaded] = useState(false);

    // Get embedded wallet for contract interactions
    const { wallets: embeddedWallets } = useEmbeddedEthereumWallet();
    const embeddedWallet = embeddedWallets?.[0];

    const isOwnDataset = userWallet && dataset.wallet.toLowerCase() === userWallet.toLowerCase();
    const isFree = !dataset.price_wei || dataset.price_wei === '0';

    // Check if user already has access to this dataset
    useEffect(() => {
        if (visible && dataset.token_id && userWallet && embeddedWallet) {
            checkUserAccess();
        }
    }, [visible, dataset.token_id, userWallet, embeddedWallet]);

    // Set embedded wallet for smart contract service
    useEffect(() => {
        if (embeddedWallet) {
            smartContractService.setEmbeddedWallet(embeddedWallet);
        }
    }, [embeddedWallet]);

    const checkUserAccess = async () => {
        try {
            setCheckingAccess(true);

            if (!dataset.token_id || !userWallet) {
                setHasAccess(false);
                return;
            }

            // Check if user owns a license for this dataset
            const licenseBalance = await smartContractService.checkLicenseOwnership(dataset.token_id, userWallet);
            setHasAccess(licenseBalance > 0);

        } catch (err) {
            console.error('Failed to check access:', err);
            setHasAccess(false);
        } finally {
            setCheckingAccess(false);
        }
    };

    const handlePurchase = async () => {
        if (!dataset.token_id) {
            Alert.alert('Error', 'This dataset is not available for purchase');
            return;
        }

        if (!embeddedWallet) {
            Alert.alert('Error', 'Please connect your wallet first');
            return;
        }

        try {
            setLoading(true);
            setStep('processing');
            setError(null);

            // For free datasets, we still need to "purchase" with 0 value
            const priceWei = dataset.price_wei || '0';
            const amount = 1; // Purchase 1 license

            console.log('Purchasing license:', {
                tokenId: dataset.token_id,
                amount,
                priceWei,
                isFree
            });

            // Execute the actual blockchain transaction
            const transaction = await smartContractService.purchaseLicense(
                dataset.token_id,
                amount,
                priceWei,
                dataset.session_id // Pass sessionId for sync
            );

            console.log('Transaction successful:', transaction);

            // Record the purchase in the backend
            try {
                const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
                const purchaseResponse = await fetch(`${baseUrl}/api/marketplace/purchase`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        sessionId: dataset.session_id,
                        tokenId: dataset.token_id,
                        transactionHash: transaction.hash,
                        walletAddress: userWallet,
                        amount: amount,
                        priceWei: priceWei
                    })
                });

                const purchaseData = await purchaseResponse.json();

                if (!purchaseResponse.ok || !purchaseData.success) {
                    console.warn('⚠️ Failed to record purchase in backend:', purchaseData.error);
                    // Don't fail the whole transaction, just log the warning
                    // The blockchain transaction was successful, which is what matters
                } else {
                    console.log('✅ Purchase recorded in backend:', purchaseData.purchaseId);
                }
            } catch (recordError) {
                console.warn('⚠️ Error recording purchase in backend:', recordError);
                // Don't fail the whole transaction, just log the warning
            }

            setTransactionHash(transaction.hash);
            setStep('success');

        } catch (err) {
            console.error('Purchase failed:', err);
            let errorMessage = 'Purchase failed';

            if (err instanceof Error) {
                if (err.message.includes('insufficient funds')) {
                    errorMessage = 'Insufficient MNT balance to complete purchase';
                } else if (err.message.includes('user rejected') || err.message.includes('User rejected')) {
                    errorMessage = 'Transaction was cancelled';
                } else if (err.message.includes('execution reverted')) {
                    errorMessage = 'Transaction failed - dataset may be sold out or invalid';
                } else if (err.message.includes('intrinsic gas too low')) {
                    errorMessage = 'Transaction failed - insufficient gas. Please try again.';
                } else if (err.message.includes('Missing or invalid parameters')) {
                    errorMessage = 'Transaction failed - invalid parameters. Please try again.';
                } else {
                    errorMessage = err.message;
                }
            }

            setError(errorMessage);
            setStep('error');
        } finally {
            setLoading(false);
        }
    };

    const showSharingOptions = (downloadedFile: any) => {
        Alert.alert(
            'Dataset Downloaded! 📊',
            `File: ${downloadedFile.name}\nSize: ${(downloadedFile.size / 1024).toFixed(1)} KB\n\nHow would you like to view or share your dataset?`,
            [
                {
                    text: '👁️ View',
                    onPress: () => {
                        // Show CSV viewer
                        setDownloadedFile(downloadedFile);
                        setShowCSVViewer(true);
                    }
                },
                {
                    text: '📤 Share',
                    onPress: async () => {
                        try {
                            await Sharing.shareAsync(downloadedFile.uri, {
                                mimeType: 'text/csv',
                                dialogTitle: 'Share Dataset',
                                UTI: 'public.comma-separated-values-text'
                            });
                        } catch (error) {
                            console.log('Could not share file:', error);
                            Alert.alert('Info', 'File saved in app folder.');
                        }
                    }
                }
            ],
            { cancelable: true }
        );
    };

    const handleDownload = async () => {
        if (!dataset.session_id) {
            Alert.alert('Error', 'Dataset not available for download');
            return;
        }

        try {
            setLoading(true);

            // First, verify access with the API
            const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
            const accessUrl = `${baseUrl}/api/access/${dataset.session_id}?wallet=${userWallet}&format=json`;

            console.log('🔍 Checking access:', accessUrl);

            const accessResponse = await fetch(accessUrl);
            const accessData = await accessResponse.json();

            if (!accessResponse.ok || !accessData.authorized) {
                Alert.alert('Access Denied', accessData.message || 'You do not have access to this dataset');
                return;
            }

            console.log('✅ Access verified, starting download...');

            // Create download directory using new API
            const downloadDir = new Directory(Paths.document, 'downloads');
            try {
                downloadDir.create({ intermediates: true });
                console.log('📁 Downloads directory ready:', downloadDir.uri);
            } catch (error) {
                console.log('Directory creation note:', error);
            }

            // Check if file already exists
            const baseFilename = `kinetic_${dataset.hand}_${dataset.finger}_${dataset.session_id.slice(0, 8)}.csv`;
            const existingFile = new File(downloadDir, baseFilename);

            if (existingFile.exists && hasDownloaded) {
                console.log('📁 File already exists, showing options directly');
                // File already exists, show options directly
                const fileInfo = {
                    uri: existingFile.uri,
                    name: baseFilename,
                    size: existingFile.size
                };
                showSharingOptions(fileInfo);
                setLoading(false);
                return;
            }

            // Generate filename and download URL
            const downloadUrl = `${baseUrl}/api/access/${dataset.session_id}?wallet=${userWallet}`;

            console.log('📥 Starting download...');

            // Download with automatic override of existing files
            const downloadedFile = await File.downloadFileAsync(downloadUrl, downloadDir, {
                idempotent: true,  // Override existing files by default
                filename: baseFilename
            });

            console.log('✅ Download completed:', downloadedFile.uri);

            // Mark as downloaded
            setHasDownloaded(true);

            // Show custom sharing options instead of generic sharing
            showSharingOptions(downloadedFile);
        } catch (err) {
            console.error('❌ Download failed:', err);
            Alert.alert(
                'Download Failed',
                err instanceof Error ? err.message : 'Failed to download dataset. Please try again.',
                [
                    { text: 'Retry', onPress: handleDownload },
                    { text: 'Cancel', style: 'cancel' }
                ]
            );
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (step === 'success') {
            onComplete();
        } else {
            onCancel();
        }
        // Reset state
        setStep('details');
        setError(null);
        setTransactionHash(null);
        setLoading(false);
        setHasDownloaded(false);
    };

    const renderDetailsStep = () => (
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            <View style={styles.datasetHeader}>
                <Text style={styles.datasetTitle}>
                    {dataset.hand} {dataset.finger} Motion Data
                </Text>
                <Text style={styles.datasetSubtitle}>
                    {dataset.description}
                </Text>
            </View>

            <Card style={styles.specsCard}>
                <Text style={styles.specsTitle}>Dataset Specifications</Text>
                <View style={styles.specsList}>
                    <View style={styles.specRow}>
                        <Text style={styles.specLabel}>Duration:</Text>
                        <Text style={styles.specValue}>{dataset.duration_sec.toFixed(1)} seconds</Text>
                    </View>
                    <View style={styles.specRow}>
                        <Text style={styles.specLabel}>Sampling Rate:</Text>
                        <Text style={styles.specValue}>{dataset.sampling_hz} Hz</Text>
                    </View>
                    <View style={styles.specRow}>
                        <Text style={styles.specLabel}>Hand:</Text>
                        <Text style={styles.specValue}>{dataset.hand}</Text>
                    </View>
                    <View style={styles.specRow}>
                        <Text style={styles.specLabel}>Finger:</Text>
                        <Text style={styles.specValue}>{dataset.finger}</Text>
                    </View>
                    <View style={styles.specRow}>
                        <Text style={styles.specLabel}>Max Supply:</Text>
                        <Text style={styles.specValue}>{dataset.max_supply || 'Unlimited'}</Text>
                    </View>
                </View>
            </Card>

            <Card style={styles.priceCard}>
                <View style={styles.priceHeader}>
                    <Text style={styles.priceTitle}>License Price</Text>
                    <Text style={[styles.priceAmount, isFree && styles.freePriceAmount]}>
                        {isFree ? 'Free' : `${dataset.price_eth} MNT`}
                    </Text>
                </View>
                <Text style={styles.priceDescription}>
                    {isFree
                        ? 'This dataset is available for free download'
                        : 'One-time purchase for unlimited research use'
                    }
                </Text>
            </Card>

            {isOwnDataset && (
                <Card style={styles.ownDatasetCard}>
                    <SectionIcon name="checkmark-circle" color={DesignSystem.Colors.success} size={24} />
                    <Text style={styles.ownDatasetText}>
                        This is your dataset. You have full access to download and manage it.
                    </Text>
                </Card>
            )}

            {checkingAccess && (
                <Card style={styles.loadingCard}>
                    <ActivityIndicator size="small" color={DesignSystem.Colors.primary} />
                    <Text style={styles.loadingText}>Checking access...</Text>
                </Card>
            )}

            {!checkingAccess && hasAccess && !isOwnDataset && (
                <Card style={styles.accessCard}>
                    <SectionIcon name="checkmark-circle" color={DesignSystem.Colors.success} size={24} />
                    <Text style={styles.accessText}>
                        You already own this dataset and can download it immediately.
                    </Text>
                </Card>
            )}
        </ScrollView>
    );

    const renderProcessingStep = () => (
        <View style={styles.processingContainer}>
            <ActivityIndicator size="large" color={DesignSystem.Colors.primary} />
            <Text style={styles.processingTitle}>Processing Purchase</Text>
            <Text style={styles.processingSubtitle}>
                {isFree
                    ? 'Claiming your free dataset license...'
                    : `Sending ${dataset.price_eth} MNT to purchase license...`
                }
            </Text>
            <Text style={[styles.processingSubtitle, { marginTop: 8, fontSize: 12, opacity: 0.7 }]}>
                Please confirm the transaction in your wallet
            </Text>
        </View>
    );

    const renderSuccessStep = () => (
        <View style={styles.successContainer}>
            <SectionIcon name="checkmark-circle" color={DesignSystem.Colors.success} size={64} />
            <Text style={styles.successTitle}>Purchase Successful!</Text>
            <Text style={styles.successSubtitle}>
                You now have access to this dataset
            </Text>
            {transactionHash && (
                <TouchableOpacity
                    style={styles.transactionLink}
                    onPress={() => {
                        const explorerUrl = `${process.env.EXPO_PUBLIC_EXPLORER_URL || 'https://explorer.sepolia.mantle.xyz'}/tx/${transactionHash}`;
                        Linking.openURL(explorerUrl);
                    }}
                >
                    <Text style={styles.transactionLinkText}>
                        View Transaction
                    </Text>
                    <SectionIcon name="open-outline" color={DesignSystem.Colors.primary} size={16} />
                </TouchableOpacity>
            )}
        </View>
    );

    const renderErrorStep = () => (
        <View style={styles.errorContainer}>
            <SectionIcon name="close-circle" color={DesignSystem.Colors.destructive} size={64} />
            <Text style={styles.errorTitle}>Purchase Failed</Text>
            <Text style={styles.errorSubtitle}>
                {error || 'An unexpected error occurred'}
            </Text>
        </View>
    );

    const getFooterButtons = () => {
        switch (step) {
            case 'details':
                if (isOwnDataset || hasAccess) {
                    return (
                        <Button
                            title={hasDownloaded ? "Download Again" : "Download Dataset"}
                            onPress={handleDownload}
                            loading={loading}
                            icon="download-outline"
                            fullWidth
                        />
                    );
                }
                return (
                    <View style={styles.footerButtons}>
                        <Button
                            title="Cancel"
                            onPress={onCancel}
                            variant="secondary"
                            style={styles.cancelButton}
                        />
                        <Button
                            title={isFree ? "Get Free Dataset" : "Purchase License"}
                            onPress={handlePurchase}
                            loading={loading}
                            icon={isFree ? "download-outline" : "card-outline"}
                            style={styles.purchaseButton}
                        />
                    </View>
                );
            case 'success':
                return (
                    <View style={styles.footerButtons}>
                        <Button
                            title={hasDownloaded ? "Download Again" : "Download Now"}
                            onPress={handleDownload}
                            icon="download-outline"
                            style={styles.downloadButton}
                        />
                        <Button
                            title="Done"
                            onPress={handleClose}
                            variant="secondary"
                            style={styles.doneButton}
                        />
                    </View>
                );
            case 'error':
                return (
                    <View style={styles.footerButtons}>
                        <Button
                            title="Try Again"
                            onPress={() => setStep('details')}
                            variant="secondary"
                            style={styles.retryButton}
                        />
                        <Button
                            title="Close"
                            onPress={handleClose}
                            style={styles.closeErrorButton}
                        />
                    </View>
                );
            default:
                return null;
        }
    };

    return (
        <>
            <Modal
                visible={visible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={handleClose}
            >
                <View style={styles.container}>
                    <View style={styles.header}>
                        <TouchableOpacity
                            onPress={handleClose}
                            style={styles.closeButton}
                            disabled={step === 'processing'}
                        >
                            <SectionIcon name="close" color={DesignSystem.Colors.foreground} size={24} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>
                            {step === 'processing' ? 'Processing...' :
                                step === 'success' ? 'Success' :
                                    step === 'error' ? 'Error' : 'Dataset Details'}
                        </Text>
                        <View style={styles.headerSpacer} />
                    </View>

                    {step === 'details' && renderDetailsStep()}
                    {step === 'processing' && renderProcessingStep()}
                    {step === 'success' && renderSuccessStep()}
                    {step === 'error' && renderErrorStep()}

                    {step !== 'processing' && (
                        <View style={styles.footer}>
                            {getFooterButtons()}
                        </View>
                    )}
                </View>
            </Modal>

            {/* CSV Viewer Modal */}
            {downloadedFile && (
                <CSVViewer
                    visible={showCSVViewer}
                    fileUri={downloadedFile.uri}
                    fileName={downloadedFile.name}
                    onClose={() => setShowCSVViewer(false)}
                    onShare={() => {
                        setShowCSVViewer(false);
                        // Show sharing options again
                        setTimeout(() => showSharingOptions(downloadedFile), 300);
                    }}
                />
            )}
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: DesignSystem.Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderBottomWidth: 1,
        borderBottomColor: DesignSystem.Colors.border,
        paddingTop: DesignSystem.Layout.safeAreaTop,
    },
    closeButton: {
        padding: DesignSystem.Spacing.sm,
    },
    headerTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
    },
    headerSpacer: {
        width: 40,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: DesignSystem.Spacing.lg,
    },
    datasetHeader: {
        marginBottom: DesignSystem.Spacing.lg,
    },
    datasetTitle: {
        fontSize: DesignSystem.Typography.sizes['2xl'],
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.sm,
        textTransform: 'capitalize',
    },
    datasetSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        lineHeight: 22,
    },
    specsCard: {
        marginBottom: DesignSystem.Spacing.base,
    },
    specsTitle: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        marginBottom: DesignSystem.Spacing.base,
    },
    specsList: {
        gap: DesignSystem.Spacing.sm,
    },
    specRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    specLabel: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
    },
    specValue: {
        fontSize: DesignSystem.Typography.sizes.base,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
        textTransform: 'capitalize',
    },
    priceCard: {
        marginBottom: DesignSystem.Spacing.base,
        backgroundColor: DesignSystem.Colors.primary + '10',
        borderColor: DesignSystem.Colors.primary + '30',
    },
    priceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: DesignSystem.Spacing.sm,
    },
    priceTitle: {
        fontSize: DesignSystem.Typography.sizes.lg,
        fontWeight: DesignSystem.Typography.weights.semibold,
        color: DesignSystem.Colors.foreground,
    },
    priceAmount: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.primary,
    },
    freePriceAmount: {
        color: DesignSystem.Colors.success,
    },
    priceDescription: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.gray[400],
    },
    ownDatasetCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: DesignSystem.Colors.success + '10',
        borderColor: DesignSystem.Colors.success + '30',
    },
    ownDatasetText: {
        flex: 1,
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.success,
        marginLeft: DesignSystem.Spacing.base,
    },
    accessCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: DesignSystem.Colors.success + '10',
        borderColor: DesignSystem.Colors.success + '30',
    },
    accessText: {
        flex: 1,
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.success,
        marginLeft: DesignSystem.Spacing.base,
    },
    loadingCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        marginLeft: DesignSystem.Spacing.base,
    },
    processingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    processingTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.lg,
        marginBottom: DesignSystem.Spacing.sm,
    },
    processingSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
    },
    successContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    successTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.lg,
        marginBottom: DesignSystem.Spacing.sm,
    },
    successSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.gray[400],
        textAlign: 'center',
        marginBottom: DesignSystem.Spacing.lg,
    },
    transactionLink: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: DesignSystem.Spacing.base,
        paddingVertical: DesignSystem.Spacing.sm,
        borderRadius: DesignSystem.BorderRadius.md,
        borderWidth: 1,
        borderColor: DesignSystem.Colors.primary,
    },
    transactionLinkText: {
        fontSize: DesignSystem.Typography.sizes.sm,
        color: DesignSystem.Colors.primary,
        marginRight: DesignSystem.Spacing.sm,
    },
    errorContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: DesignSystem.Spacing['2xl'],
    },
    errorTitle: {
        fontSize: DesignSystem.Typography.sizes.xl,
        fontWeight: DesignSystem.Typography.weights.bold,
        color: DesignSystem.Colors.foreground,
        marginTop: DesignSystem.Spacing.lg,
        marginBottom: DesignSystem.Spacing.sm,
    },
    errorSubtitle: {
        fontSize: DesignSystem.Typography.sizes.base,
        color: DesignSystem.Colors.destructive,
        textAlign: 'center',
    },
    footer: {
        paddingHorizontal: DesignSystem.Spacing.lg,
        paddingVertical: DesignSystem.Spacing.base,
        borderTopWidth: 1,
        borderTopColor: DesignSystem.Colors.border,
    },
    footerButtons: {
        flexDirection: 'row',
        gap: DesignSystem.Spacing.base,
    },
    cancelButton: {
        flex: 1,
    },
    purchaseButton: {
        flex: 2,
    },
    downloadButton: {
        flex: 2,
    },
    doneButton: {
        flex: 1,
    },
    retryButton: {
        flex: 1,
    },
    closeErrorButton: {
        flex: 1,
    },
});