import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
    TextInput,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useBLEContext } from '../../../contexts/BLEContext';
import { SectionIcon } from '../../../components/SectionIcon';
import { SessionMetadata, DeviceStatus, ActionType } from '../../../types';
import { COMMON_ACTION_TYPES, DEFAULT_ACTION_TYPE, createCustomActionType } from '../../../constants/ActionTypes';
import { phoneSensorService } from '../../../services/PhoneSensorService';

// Colors from design system - updated to match STYLE.md
const colors = {
    background: '#0a0a0f',
    foreground: '#ffffff',
    card: '#1a1a1f',
    cardForeground: '#ffffff',
    primary: '#9333ea',
    primaryForeground: '#ffffff',
    accent: '#06b6d4',
    destructive: '#ef4444',
    success: '#10b981',
    warning: '#f59e0b',
    gray: {
        400: '#9ca3af',
        500: '#6b7280',
        600: '#4b5563',
        700: '#374151',
        800: '#1f2937',
    },
    purple: {
        300: '#c084fc',
        500: '#a855f7',
        600: '#9333ea',
        700: '#7c3aed',
    }
};

export default function RecordScreen() {
    const bleHook = useBLEContext();
    const {
        requestPermissions,
        scanForPeripherals,
        connectToDevice,
        disconnectFromDevice,
        allDevices,
        connectedDevice,
        isScanning,
        isReady,
        hasError,
    } = bleHook;

    const [permissionsGranted, setPermissionsGranted] = useState(false);
    const [sessionMetadata, setSessionMetadata] = useState<SessionMetadata>({
        hand: 'right',
        finger: 'index',
        actionType: DEFAULT_ACTION_TYPE,
        dataSource: 'ring', // Default to ring
    });
    const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({
        connected: false,
    });
    const [showActionTypeModal, setShowActionTypeModal] = useState(false);
    const [customActionName, setCustomActionName] = useState('');
    const [customActionDescription, setCustomActionDescription] = useState('');
    const [phoneSensorAvailable, setPhoneSensorAvailable] = useState(false);

    // Request permissions on mount
    useEffect(() => {
        const initPermissions = async () => {
            try {
                const granted = await requestPermissions();
                setPermissionsGranted(granted);
                if (!granted) {
                    Alert.alert(
                        'Permissions Required',
                        'Bluetooth and location permissions are required for motion recording.'
                    );
                }
            } catch (error) {
                console.error('Permission request failed:', error);
            }
        };

        const checkPhoneSensors = async () => {
            try {
                const available = await phoneSensorService.requestPermissions();
                setPhoneSensorAvailable(available);
            } catch (error) {
                console.error('Phone sensor check failed:', error);
                setPhoneSensorAvailable(false);
            }
        };

        initPermissions();
        checkPhoneSensors();
    }, [requestPermissions]);

    // Update device status when connection changes
    useEffect(() => {
        setDeviceStatus({
            connected: !!connectedDevice,
            deviceId: connectedDevice?.id,
            deviceName: connectedDevice?.name || connectedDevice?.localName || 'Unknown Device',
            lastSeen: connectedDevice ? new Date() : undefined,
        });
    }, [connectedDevice]);

    const handleDeviceConnection = async (device: any) => {
        try {
            await connectToDevice(device);
        } catch (error) {
            Alert.alert('Connection Failed', 'Could not connect to device. Please try again.');
            console.error('Device connection failed:', error);
        }
    };

    const handleStartScan = async () => {
        try {
            if (!isReady) {
                Alert.alert('Not Ready', 'BLE is not ready yet. Please wait and try again.');
                return;
            }

            if (!permissionsGranted) {
                Alert.alert('Permissions Required', 'Please grant Bluetooth and location permissions.');
                return;
            }

            scanForPeripherals();
        } catch (error: any) {
            console.error('Scan failed:', error);
            Alert.alert('Scan Failed', error.message || 'Unknown error occurred');
        }
    };

    const handleDisconnect = async () => {
        try {
            disconnectFromDevice();
        } catch (error) {
            console.error('Disconnect failed:', error);
        }
    };

    const handleStartRecording = () => {
        if (sessionMetadata.dataSource === 'ring' && !connectedDevice) {
            Alert.alert('Device Required', 'Please connect to a ring device before starting recording.');
            return;
        }

        if (sessionMetadata.dataSource === 'phone' && !phoneSensorAvailable) {
            Alert.alert('Sensors Unavailable', 'Phone sensors are not available on this device.');
            return;
        }

        // Navigate to recording flow modal with metadata including action type and data source
        const deviceInfo = sessionMetadata.dataSource === 'phone'
            ? phoneSensorService.getDeviceInfo()
            : { id: connectedDevice?.id || '', name: connectedDevice?.name || 'Unknown Device' };

        router.push({
            pathname: '/modals/recording-flow',
            params: {
                hand: sessionMetadata.hand,
                finger: sessionMetadata.finger,
                deviceId: deviceInfo.id,
                deviceName: deviceInfo.name,
                actionTypeId: sessionMetadata.actionType?.id || DEFAULT_ACTION_TYPE.id,
                actionTypeName: sessionMetadata.actionType?.name || DEFAULT_ACTION_TYPE.name,
                actionTypeDescription: sessionMetadata.actionType?.description || DEFAULT_ACTION_TYPE.description,
                actionTypeCategory: sessionMetadata.actionType?.category || DEFAULT_ACTION_TYPE.category,
                dataSource: sessionMetadata.dataSource || 'ring',
            },
        });
    };

    const handleActionTypeSelect = (actionType: ActionType) => {
        setSessionMetadata(prev => ({ ...prev, actionType }));
        setShowActionTypeModal(false);
    };

    const handleCreateCustomAction = () => {
        if (!customActionName.trim()) {
            Alert.alert('Name Required', 'Please enter a name for your custom action.');
            return;
        }

        const customAction = createCustomActionType(
            customActionName.trim(),
            customActionDescription.trim() || `Custom action: ${customActionName.trim()}`
        );

        setSessionMetadata(prev => ({ ...prev, actionType: customAction }));
        setShowActionTypeModal(false);
        setCustomActionName('');
        setCustomActionDescription('');
    };

    const getStatusColor = () => {
        if (hasError) return colors.destructive;
        if (connectedDevice) return colors.success;
        if (isScanning) return colors.warning;
        return colors.gray[500];
    };

    const getStatusText = () => {
        if (hasError) return 'Error - BLE not available';
        if (connectedDevice) return '✓ Connected';
        if (isScanning) return 'Searching for device…';
        if (!isReady) return 'Initializing...';
        return 'Not connected';
    };

    const getStatusIcon = () => {
        if (hasError) return 'alert-circle-outline';
        if (connectedDevice) return 'checkmark-circle-outline';
        if (isScanning) return 'search-outline';
        return 'radio-outline';
    };

    if (hasError) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.errorContainer}>
                    <SectionIcon name="alert-circle-outline" color={colors.destructive} size={48} />
                    <Text style={styles.errorTitle}>BLE Not Available</Text>
                    <Text style={styles.errorDescription}>
                        Bluetooth Low Energy is not available on this device or simulator.
                        Please run on a physical device with BLE support.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <SectionIcon name="radio-outline" color={colors.accent} size={32} />
                    <Text style={styles.title}>Recording Setup</Text>
                    <Text style={styles.subtitle}>Choose your data source and setup</Text>
                </View>

                {/* Data Source Selection Card */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <SectionIcon name="hardware-chip-outline" color={colors.purple[500]} />
                        <Text style={styles.cardTitle}>Data Source</Text>
                    </View>

                    <View style={styles.optionRow}>
                        <TouchableOpacity
                            style={[
                                styles.dataSourceButton,
                                sessionMetadata.dataSource === 'ring' && styles.dataSourceButtonSelected
                            ]}
                            onPress={() => setSessionMetadata(prev => ({ ...prev, dataSource: 'ring' }))}
                        >
                            <SectionIcon
                                name="radio-outline"
                                color={sessionMetadata.dataSource === 'ring' ? colors.primaryForeground : colors.gray[400]}
                                size={24}
                            />
                            <View style={styles.dataSourceText}>
                                <Text style={[
                                    styles.dataSourceName,
                                    sessionMetadata.dataSource === 'ring' && styles.dataSourceNameSelected
                                ]}>
                                    Ring Device
                                </Text>
                                <Text style={styles.dataSourceDescription}>
                                    ESP32-C3 + MPU6050 sensor
                                </Text>
                            </View>
                            {!permissionsGranted && (
                                <SectionIcon name="alert-circle-outline" color={colors.warning} size={16} />
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.dataSourceButton,
                                sessionMetadata.dataSource === 'phone' && styles.dataSourceButtonSelected,
                                !phoneSensorAvailable && styles.dataSourceButtonDisabled
                            ]}
                            onPress={() => phoneSensorAvailable && setSessionMetadata(prev => ({ ...prev, dataSource: 'phone' }))}
                            disabled={!phoneSensorAvailable}
                        >
                            <SectionIcon
                                name="phone-portrait-outline"
                                color={sessionMetadata.dataSource === 'phone' ? colors.primaryForeground :
                                    phoneSensorAvailable ? colors.gray[400] : colors.gray[600]}
                                size={24}
                            />
                            <View style={styles.dataSourceText}>
                                <Text style={[
                                    styles.dataSourceName,
                                    sessionMetadata.dataSource === 'phone' && styles.dataSourceNameSelected,
                                    !phoneSensorAvailable && styles.dataSourceNameDisabled
                                ]}>
                                    Phone IMU
                                </Text>
                                <Text style={[
                                    styles.dataSourceDescription,
                                    !phoneSensorAvailable && styles.dataSourceDescriptionDisabled
                                ]}>
                                    Built-in accelerometer & gyroscope
                                </Text>
                            </View>
                            {!phoneSensorAvailable && (
                                <SectionIcon name="close-circle-outline" color={colors.destructive} size={16} />
                            )}
                        </TouchableOpacity>
                    </View>

                    {sessionMetadata.dataSource === 'phone' && (
                        <View style={styles.phoneInstructions}>
                            <SectionIcon name="information-circle-outline" color={colors.accent} size={16} />
                            <Text style={styles.phoneInstructionsText}>
                                Hold your phone in the hand you're recording. The phone's sensors will capture motion data.
                            </Text>
                        </View>
                    )}
                </View>

                {/* Device Connection Card - Only show for ring data source */}
                {sessionMetadata.dataSource === 'ring' && (
                    <View style={styles.card}>
                        <View style={styles.sectionHeader}>
                            <SectionIcon name="bluetooth-outline" color={colors.accent} />
                            <Text style={styles.cardTitle}>Device Connection</Text>
                        </View>

                        <View style={styles.statusContainer}>
                            <View style={styles.statusPill}>
                                <SectionIcon name={getStatusIcon()} color={getStatusColor()} size={16} />
                                <Text style={[styles.statusText, { color: getStatusColor() }]}>
                                    {getStatusText()}
                                </Text>
                            </View>
                            {(isScanning || !isReady) && (
                                <ActivityIndicator size="small" color={colors.primary} />
                            )}
                        </View>

                        {connectedDevice && (
                            <View style={styles.deviceInfo}>
                                <Text style={styles.deviceInfoLabel}>Device:</Text>
                                <Text style={styles.deviceInfoValue}>
                                    {connectedDevice.name || connectedDevice.localName || 'Unknown Device'}
                                </Text>
                            </View>
                        )}

                        {/* Device List */}
                        {allDevices.length > 0 && !connectedDevice && (
                            <View style={styles.deviceList}>
                                <Text style={styles.deviceListTitle}>Available Devices</Text>
                                {allDevices.map((device) => (
                                    <TouchableOpacity
                                        key={device.id}
                                        style={styles.deviceItem}
                                        onPress={() => handleDeviceConnection(device)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.deviceHeader}>
                                            <SectionIcon name="radio-outline" color={colors.accent} size={16} />
                                            <Text style={styles.deviceName}>
                                                {device.name || device.localName || 'Unknown Device'}
                                            </Text>
                                        </View>
                                        <Text style={styles.deviceId}>
                                            {device.id.slice(-8)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {/* Connection Button */}
                        <TouchableOpacity
                            style={[
                                styles.button,
                                connectedDevice ? styles.destructiveButton : styles.primaryButton,
                                (isScanning || !isReady) && styles.disabledButton
                            ]}
                            onPress={connectedDevice ? handleDisconnect : handleStartScan}
                            disabled={isScanning || !isReady}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.buttonText}>
                                {connectedDevice ? 'Disconnect' :
                                    isScanning ? 'Scanning...' :
                                        !isReady ? 'Initializing...' : 'Scan for Device'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Metadata Selection Card */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <SectionIcon name="hand-left-outline" color={colors.purple[500]} />
                        <Text style={styles.cardTitle}>Recording Setup</Text>
                    </View>

                    {/* Hand Selection */}
                    <View style={styles.metadataSection}>
                        <Text style={styles.metadataLabel}>Hand</Text>
                        <View style={styles.optionRow}>
                            <TouchableOpacity
                                style={[
                                    styles.optionButton,
                                    sessionMetadata.hand === 'left' && styles.optionButtonSelected
                                ]}
                                onPress={() => setSessionMetadata(prev => ({ ...prev, hand: 'left' }))}
                            >
                                <SectionIcon
                                    name="hand-left-outline"
                                    color={sessionMetadata.hand === 'left' ? colors.primaryForeground : colors.gray[400]}
                                    size={20}
                                />
                                <Text style={[
                                    styles.optionText,
                                    sessionMetadata.hand === 'left' && styles.optionTextSelected
                                ]}>
                                    Left
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.optionButton,
                                    sessionMetadata.hand === 'right' && styles.optionButtonSelected
                                ]}
                                onPress={() => setSessionMetadata(prev => ({ ...prev, hand: 'right' }))}
                            >
                                <SectionIcon
                                    name="hand-right-outline"
                                    color={sessionMetadata.hand === 'right' ? colors.primaryForeground : colors.gray[400]}
                                    size={20}
                                />
                                <Text style={[
                                    styles.optionText,
                                    sessionMetadata.hand === 'right' && styles.optionTextSelected
                                ]}>
                                    Right
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Finger Selection */}
                    <View style={styles.metadataSection}>
                        <Text style={styles.metadataLabel}>Finger</Text>
                        <View style={styles.fingerGrid}>
                            {[
                                { key: 'thumb', label: 'Thumb', icon: 'thumbs-up' as const },
                                { key: 'index', label: 'Index', icon: 'finger-print' as const },
                                { key: 'middle', label: 'Middle', icon: 'finger-print' as const },
                                { key: 'ring', label: 'Ring', icon: 'finger-print' as const },
                                { key: 'pinky', label: 'Pinky', icon: 'finger-print' as const },
                            ].map((finger) => (
                                <TouchableOpacity
                                    key={finger.key}
                                    style={[
                                        styles.fingerButton,
                                        sessionMetadata.finger === finger.key && styles.fingerButtonSelected
                                    ]}
                                    onPress={() => setSessionMetadata(prev => ({ ...prev, finger: finger.key as any }))}
                                >
                                    <SectionIcon
                                        name={finger.icon}
                                        color={sessionMetadata.finger === finger.key ? colors.primaryForeground : colors.gray[400]}
                                        size={16}
                                    />
                                    <Text style={[
                                        styles.fingerText,
                                        sessionMetadata.finger === finger.key && styles.fingerTextSelected
                                    ]}>
                                        {finger.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Action Type Selection */}
                    <View style={styles.metadataSection}>
                        <Text style={styles.metadataLabel}>Action Type</Text>
                        <TouchableOpacity
                            style={styles.actionTypeSelector}
                            onPress={() => setShowActionTypeModal(true)}
                        >
                            <View style={styles.actionTypeContent}>
                                <SectionIcon
                                    name={sessionMetadata.actionType?.icon as any || 'help-outline'}
                                    color={colors.accent}
                                    size={20}
                                />
                                <View style={styles.actionTypeText}>
                                    <Text style={styles.actionTypeName}>
                                        {sessionMetadata.actionType?.name || 'Select Action'}
                                    </Text>
                                    <Text style={styles.actionTypeDescription}>
                                        {sessionMetadata.actionType?.description || 'Choose what motion you\'ll perform'}
                                    </Text>
                                </View>
                            </View>
                            <SectionIcon name="chevron-forward-outline" color={colors.gray[400]} size={16} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Start Recording Button */}
                <TouchableOpacity
                    style={[
                        styles.startButton,
                        ((sessionMetadata.dataSource === 'ring' && !connectedDevice) ||
                            (sessionMetadata.dataSource === 'phone' && !phoneSensorAvailable)) && styles.disabledButton
                    ]}
                    onPress={handleStartRecording}
                    disabled={(sessionMetadata.dataSource === 'ring' && !connectedDevice) ||
                        (sessionMetadata.dataSource === 'phone' && !phoneSensorAvailable)}
                    activeOpacity={0.7}
                >
                    <SectionIcon name="play-circle-outline" color={colors.primaryForeground} size={24} />
                    <Text style={styles.startButtonText}>Start Recording</Text>
                </TouchableOpacity>

                {/* Help Text */}
                <View style={styles.helpContainer}>
                    <Text style={styles.helpText}>
                        Move naturally — we&apos;re capturing your motion.
                    </Text>
                </View>
            </ScrollView>

            {/* Action Type Selection Modal */}
            <Modal
                visible={showActionTypeModal}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowActionTypeModal(false)}
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity
                            onPress={() => setShowActionTypeModal(false)}
                            style={styles.modalCloseButton}
                        >
                            <SectionIcon name="close-outline" color={colors.gray[400]} size={24} />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>Select Action Type</Text>
                        <View style={styles.modalHeaderSpacer} />
                    </View>

                    <ScrollView style={styles.modalContent}>
                        {/* Common Actions */}
                        <View style={styles.modalSection}>
                            <Text style={styles.modalSectionTitle}>Common Actions</Text>
                            {COMMON_ACTION_TYPES.map((actionType) => (
                                <TouchableOpacity
                                    key={actionType.id}
                                    style={[
                                        styles.actionTypeItem,
                                        sessionMetadata.actionType?.id === actionType.id && styles.actionTypeItemSelected
                                    ]}
                                    onPress={() => handleActionTypeSelect(actionType)}
                                >
                                    <SectionIcon
                                        name={actionType.icon as any}
                                        color={sessionMetadata.actionType?.id === actionType.id ? colors.primary : colors.accent}
                                        size={24}
                                    />
                                    <View style={styles.actionTypeItemText}>
                                        <Text style={[
                                            styles.actionTypeItemName,
                                            sessionMetadata.actionType?.id === actionType.id && styles.actionTypeItemNameSelected
                                        ]}>
                                            {actionType.name}
                                        </Text>
                                        <Text style={styles.actionTypeItemDescription}>
                                            {actionType.description}
                                        </Text>
                                    </View>
                                    {sessionMetadata.actionType?.id === actionType.id && (
                                        <SectionIcon name="checkmark-circle" color={colors.primary} size={20} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Default/Legacy Option */}
                        <View style={styles.modalSection}>
                            <Text style={styles.modalSectionTitle}>Other</Text>
                            <TouchableOpacity
                                style={[
                                    styles.actionTypeItem,
                                    sessionMetadata.actionType?.id === DEFAULT_ACTION_TYPE.id && styles.actionTypeItemSelected
                                ]}
                                onPress={() => handleActionTypeSelect(DEFAULT_ACTION_TYPE)}
                            >
                                <SectionIcon
                                    name={DEFAULT_ACTION_TYPE.icon as any}
                                    color={sessionMetadata.actionType?.id === DEFAULT_ACTION_TYPE.id ? colors.primary : colors.gray[400]}
                                    size={24}
                                />
                                <View style={styles.actionTypeItemText}>
                                    <Text style={[
                                        styles.actionTypeItemName,
                                        sessionMetadata.actionType?.id === DEFAULT_ACTION_TYPE.id && styles.actionTypeItemNameSelected
                                    ]}>
                                        {DEFAULT_ACTION_TYPE.name}
                                    </Text>
                                    <Text style={styles.actionTypeItemDescription}>
                                        {DEFAULT_ACTION_TYPE.description}
                                    </Text>
                                </View>
                                {sessionMetadata.actionType?.id === DEFAULT_ACTION_TYPE.id && (
                                    <SectionIcon name="checkmark-circle" color={colors.primary} size={20} />
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Custom Action Creation */}
                        <View style={styles.modalSection}>
                            <Text style={styles.modalSectionTitle}>Create Custom Action</Text>
                            <View style={styles.customActionForm}>
                                <TextInput
                                    style={styles.customActionInput}
                                    placeholder="Action name (e.g., 'Wave', 'Point')"
                                    placeholderTextColor={colors.gray[500]}
                                    value={customActionName}
                                    onChangeText={setCustomActionName}
                                />
                                <TextInput
                                    style={[styles.customActionInput, styles.customActionInputMultiline]}
                                    placeholder="Description (optional)"
                                    placeholderTextColor={colors.gray[500]}
                                    value={customActionDescription}
                                    onChangeText={setCustomActionDescription}
                                    multiline
                                    numberOfLines={2}
                                />
                                <TouchableOpacity
                                    style={[
                                        styles.createCustomButton,
                                        !customActionName.trim() && styles.createCustomButtonDisabled
                                    ]}
                                    onPress={handleCreateCustomAction}
                                    disabled={!customActionName.trim()}
                                >
                                    <SectionIcon name="add-outline" color={colors.primaryForeground} size={16} />
                                    <Text style={styles.createCustomButtonText}>Create Custom Action</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 20,
    },
    header: {
        padding: 20,
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: '600',
        letterSpacing: -0.5,
        color: colors.foreground,
        marginTop: 16,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
    },
    card: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        marginHorizontal: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    statusContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: colors.gray[800],
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    statusText: {
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 6,
    },
    deviceInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    deviceInfoLabel: {
        fontSize: 14,
        color: colors.gray[400],
        marginRight: 8,
    },
    deviceInfoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
    },
    deviceList: {
        marginBottom: 16,
    },
    deviceListTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    deviceItem: {
        backgroundColor: colors.gray[800],
        padding: 16,
        borderRadius: 8,
        marginVertical: 4,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    deviceHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    deviceName: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
        marginLeft: 8,
    },
    deviceId: {
        fontSize: 12,
        color: colors.gray[400],
        fontFamily: 'monospace',
    },
    button: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
    },
    primaryButton: {
        backgroundColor: colors.primary,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    destructiveButton: {
        backgroundColor: colors.destructive,
    },
    disabledButton: {
        backgroundColor: colors.gray[600],
        opacity: 0.6,
    },
    buttonText: {
        color: colors.primaryForeground,
        fontSize: 16,
        fontWeight: '600',
    },
    metadataSection: {
        marginBottom: 20,
    },
    metadataLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    optionRow: {
        flexDirection: 'row',
        gap: 12,
    },
    optionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    optionButtonSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    optionText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.gray[400],
        marginLeft: 8,
    },
    optionTextSelected: {
        color: colors.primaryForeground,
    },
    fingerGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    fingerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: colors.gray[800],
        borderRadius: 6,
        borderWidth: 1,
        borderColor: colors.gray[700],
        minWidth: '30%',
    },
    fingerButtonSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    fingerText: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.gray[400],
        marginLeft: 6,
    },
    fingerTextSelected: {
        color: colors.primaryForeground,
    },
    startButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        marginHorizontal: 20,
        marginBottom: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    startButtonText: {
        color: colors.primaryForeground,
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 8,
    },
    helpContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    helpText: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    errorTitle: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.destructive,
        marginTop: 16,
        marginBottom: 16,
        textAlign: 'center',
    },
    errorDescription: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 24,
    },
    // Action Type Selection Styles
    actionTypeSelector: {
        backgroundColor: colors.gray[800],
        padding: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    actionTypeContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    actionTypeText: {
        marginLeft: 12,
        flex: 1,
    },
    actionTypeName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 2,
    },
    actionTypeDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 18,
    },
    // Modal Styles
    modalContainer: {
        flex: 1,
        backgroundColor: colors.background,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[700],
        backgroundColor: colors.card,
    },
    modalCloseButton: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: colors.gray[800],
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
    },
    modalHeaderSpacer: {
        width: 40, // Same width as close button for centering
    },
    modalContent: {
        flex: 1,
        padding: 20,
    },
    modalSection: {
        marginBottom: 32,
    },
    modalSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 16,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        color: colors.gray[400],
        fontSize: 12,
    },
    actionTypeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginBottom: 8,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    actionTypeItemSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.gray[800],
        shadowColor: colors.primary,
        shadowOpacity: 0.1,
    },
    actionTypeItemText: {
        flex: 1,
        marginLeft: 12,
    },
    actionTypeItemName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 2,
    },
    actionTypeItemNameSelected: {
        color: colors.primary,
    },
    actionTypeItemDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 18,
    },
    customActionForm: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    customActionInput: {
        backgroundColor: colors.gray[800],
        borderWidth: 1,
        borderColor: colors.gray[700],
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: colors.foreground,
        marginBottom: 12,
    },
    customActionInputMultiline: {
        height: 80,
        textAlignVertical: 'top',
    },
    createCustomButton: {
        backgroundColor: colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    createCustomButtonDisabled: {
        backgroundColor: colors.gray[600],
        opacity: 0.6,
    },
    createCustomButtonText: {
        color: colors.primaryForeground,
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 6,
    },
    // Data Source Selection Styles
    dataSourceButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 16,
        backgroundColor: colors.gray[800],
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginHorizontal: 4,
    },
    dataSourceButtonSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    dataSourceButtonDisabled: {
        backgroundColor: colors.gray[700],
        borderColor: colors.gray[600],
        opacity: 0.5,
    },
    dataSourceText: {
        marginLeft: 12,
        flex: 1,
    },
    dataSourceName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 2,
    },
    dataSourceNameSelected: {
        color: colors.primaryForeground,
    },
    dataSourceNameDisabled: {
        color: colors.gray[500],
    },
    dataSourceDescription: {
        fontSize: 12,
        color: colors.gray[400],
        lineHeight: 16,
    },
    dataSourceDescriptionDisabled: {
        color: colors.gray[600],
    },
    phoneInstructions: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: colors.gray[800],
        padding: 12,
        borderRadius: 8,
        marginTop: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    phoneInstructionsText: {
        fontSize: 14,
        color: colors.gray[300],
        lineHeight: 18,
        marginLeft: 8,
        flex: 1,
    },
});