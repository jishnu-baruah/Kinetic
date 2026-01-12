import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    TextInput,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path, Line, Text as SvgText } from 'react-native-svg';
import { SectionIcon } from '../../components/SectionIcon';
import { MotionSession, IMUData } from '../../types';
import { SessionStorage } from '../../utils/storage';

// Colors from design system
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

export default function SessionDetailModal() {
    const params = useLocalSearchParams();
    const sessionId = params.sessionId as string;

    const [session, setSession] = useState<MotionSession | null>(null);
    const [notes, setNotes] = useState('');
    const [isEditingNotes, setIsEditingNotes] = useState(false);
    const [loading, setLoading] = useState(true);

    const loadSession = useCallback(async () => {
        try {
            const sessions = await SessionStorage.getSessions();
            const foundSession = sessions.find(s => s.id === sessionId);

            if (foundSession) {
                setSession(foundSession);
                setNotes(foundSession.notes || '');
            } else {
                Alert.alert('Session Not Found', 'The requested session could not be found.');
                router.dismiss();
            }
        } catch (error) {
            console.error('Error loading session:', error);
            Alert.alert('Error', 'Could not load session details.');
        } finally {
            setLoading(false);
        }
    }, [sessionId]);

    useEffect(() => {
        loadSession();
    }, [loadSession]);

    const saveNotes = async () => {
        if (!session) return;

        try {
            await SessionStorage.updateSession(session.id, { notes });
            setSession(prev => prev ? { ...prev, notes } : null);
            setIsEditingNotes(false);
        } catch (error) {
            console.error('Error saving notes:', error);
            Alert.alert('Error', 'Could not save notes.');
        }
    };

    const deleteSession = async () => {
        if (!session) return;

        Alert.alert(
            'Delete Session',
            'Are you sure you want to delete this session? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await SessionStorage.deleteSession(session.id);
                            router.dismiss();
                        } catch (error) {
                            console.error('Error deleting session:', error);
                            Alert.alert('Error', 'Could not delete session.');
                        }
                    },
                },
            ]
        );
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const formatDate = (date: Date): string => {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getQualityText = (quality: number): string => {
        const qualityTexts = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];
        return qualityTexts[quality - 1] || 'Unknown';
    };

    const getQualityColor = (quality: number): string => {
        if (quality >= 4) return colors.success;
        if (quality >= 3) return colors.warning;
        return colors.destructive;
    };

    const WaveformChart = ({ data, title, color }: { data: number[], title: string, color: string }) => {
        const chartWidth = Dimensions.get('window').width - 80;
        const chartHeight = 120;
        const padding = 20;

        if (data.length === 0) {
            return (
                <View style={[styles.chartContainer, { height: chartHeight + padding * 2 }]}>
                    <Text style={styles.chartTitle}>{title}</Text>
                    <View style={styles.noDataContainer}>
                        <Text style={styles.noDataText}>No data available</Text>
                    </View>
                </View>
            );
        }

        const maxValue = Math.max(...data.map(Math.abs));
        const minValue = -maxValue;
        const range = maxValue - minValue;

        const pathData = data.map((value, index) => {
            const x = (index / (data.length - 1)) * (chartWidth - padding * 2) + padding;
            const y = chartHeight - ((value - minValue) / range) * (chartHeight - padding * 2) + padding;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        }).join(' ');

        return (
            <View style={[styles.chartContainer, { height: chartHeight + padding * 2 }]}>
                <Text style={styles.chartTitle}>{title}</Text>
                <Svg width={chartWidth} height={chartHeight + padding * 2}>
                    {/* Grid lines */}
                    <Line
                        x1={padding}
                        y1={chartHeight / 2 + padding}
                        x2={chartWidth - padding}
                        y2={chartHeight / 2 + padding}
                        stroke={colors.gray[700]}
                        strokeWidth={1}
                        strokeDasharray="2,2"
                    />

                    {/* Waveform path */}
                    <Path
                        d={pathData}
                        stroke={color}
                        strokeWidth={2}
                        fill="none"
                    />

                    {/* Y-axis labels */}
                    <SvgText
                        x={padding - 5}
                        y={padding + 5}
                        fontSize="10"
                        fill={colors.gray[400]}
                        textAnchor="end"
                    >
                        {maxValue.toFixed(1)}
                    </SvgText>
                    <SvgText
                        x={padding - 5}
                        y={chartHeight / 2 + padding + 3}
                        fontSize="10"
                        fill={colors.gray[400]}
                        textAnchor="end"
                    >
                        0
                    </SvgText>
                    <SvgText
                        x={padding - 5}
                        y={chartHeight + padding - 5}
                        fontSize="10"
                        fill={colors.gray[400]}
                        textAnchor="end"
                    >
                        {minValue.toFixed(1)}
                    </SvgText>
                </Svg>
            </View>
        );
    };

    const calculateWaveformData = (data: IMUData[]) => {
        const accelerometerMagnitude = data.map(point =>
            Math.sqrt(
                point.accelerometer.x ** 2 +
                point.accelerometer.y ** 2 +
                point.accelerometer.z ** 2
            )
        );

        const gyroscopeMagnitude = data.map(point =>
            Math.sqrt(
                point.gyroscope.x ** 2 +
                point.gyroscope.y ** 2 +
                point.gyroscope.z ** 2
            )
        );

        // Sample data for visualization (take every nth point to avoid overcrowding)
        const sampleRate = Math.max(1, Math.floor(data.length / 100));
        const sampledAccel = accelerometerMagnitude.filter((_, index) => index % sampleRate === 0);
        const sampledGyro = gyroscopeMagnitude.filter((_, index) => index % sampleRate === 0);

        return {
            accelerometer: sampledAccel,
            gyroscope: sampledGyro,
        };
    };

    const calculateDataStats = (data: IMUData[]) => {
        if (data.length === 0) return { avgAccel: 0, avgGyro: 0, maxAccel: 0, maxGyro: 0 };

        let totalAccel = 0;
        let totalGyro = 0;
        let maxAccel = 0;
        let maxGyro = 0;

        data.forEach(point => {
            const accelMagnitude = Math.sqrt(
                point.accelerometer.x ** 2 +
                point.accelerometer.y ** 2 +
                point.accelerometer.z ** 2
            );
            const gyroMagnitude = Math.sqrt(
                point.gyroscope.x ** 2 +
                point.gyroscope.y ** 2 +
                point.gyroscope.z ** 2
            );

            totalAccel += accelMagnitude;
            totalGyro += gyroMagnitude;
            maxAccel = Math.max(maxAccel, accelMagnitude);
            maxGyro = Math.max(maxGyro, gyroMagnitude);
        });

        return {
            avgAccel: totalAccel / data.length,
            avgGyro: totalGyro / data.length,
            maxAccel,
            maxGyro,
        };
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading session...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!session) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>Session not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const dataStats = calculateDataStats(session.data);
    const waveformData = calculateWaveformData(session.data);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.dismiss()}>
                    <SectionIcon name="arrow-back-outline" color={colors.gray[400]} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Session Details</Text>
                <TouchableOpacity style={styles.deleteButton} onPress={deleteSession}>
                    <SectionIcon name="trash-outline" color={colors.destructive} size={24} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
                {/* Session Overview */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="analytics-outline" color={colors.accent} size={24} />
                        <Text style={styles.cardTitle}>Session Overview</Text>
                    </View>

                    <View style={styles.overviewGrid}>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Hand & Finger</Text>
                            <Text style={styles.overviewValue}>
                                {session.hand} {session.finger}
                            </Text>
                        </View>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Duration</Text>
                            <Text style={styles.overviewValue}>{formatTime(session.duration)}</Text>
                        </View>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Quality</Text>
                            <View style={styles.qualityContainer}>
                                <Text style={[styles.overviewValue, { color: getQualityColor(session.quality) }]}>
                                    {getQualityText(session.quality)}
                                </Text>
                                <View style={styles.starsContainer}>
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <SectionIcon
                                            key={star}
                                            name={star <= session.quality ? "star" : "star-outline"}
                                            color={star <= session.quality ? colors.warning : colors.gray[600]}
                                            size={14}
                                        />
                                    ))}
                                </View>
                            </View>
                        </View>
                        <View style={styles.overviewItem}>
                            <Text style={styles.overviewLabel}>Points Earned</Text>
                            <Text style={[styles.overviewValue, { color: colors.success }]}>
                                +{session.pointsEarned}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.dateContainer}>
                        <SectionIcon name="time-outline" color={colors.gray[400]} size={16} />
                        <Text style={styles.dateText}>{formatDate(session.recordedAt)}</Text>
                    </View>
                </View>

                {/* Motion Waveforms */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="pulse-outline" color={colors.accent} size={24} />
                        <Text style={styles.cardTitle}>Motion Waveforms</Text>
                    </View>

                    <WaveformChart
                        data={waveformData.accelerometer}
                        title="Accelerometer (g)"
                        color={colors.accent}
                    />

                    <WaveformChart
                        data={waveformData.gyroscope}
                        title="Gyroscope (°/s)"
                        color={colors.purple[500]}
                    />
                </View>

                {/* Data Statistics */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="bar-chart-outline" color={colors.purple[500]} size={24} />
                        <Text style={styles.cardTitle}>Data Statistics</Text>
                    </View>

                    <View style={styles.statsGrid}>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Data Points</Text>
                            <Text style={styles.statValue}>{session.data.length}</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Avg Acceleration</Text>
                            <Text style={styles.statValue}>{dataStats.avgAccel.toFixed(2)} g</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Max Acceleration</Text>
                            <Text style={styles.statValue}>{dataStats.maxAccel.toFixed(2)} g</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statLabel}>Avg Gyroscope</Text>
                            <Text style={styles.statValue}>{dataStats.avgGyro.toFixed(2)} °/s</Text>
                        </View>
                    </View>
                </View>

                {/* Notes Section */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="document-text-outline" color={colors.gray[400]} size={24} />
                        <Text style={styles.cardTitle}>Notes</Text>
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => setIsEditingNotes(!isEditingNotes)}
                        >
                            <SectionIcon
                                name={isEditingNotes ? "checkmark-outline" : "create-outline"}
                                color={colors.primary}
                                size={20}
                            />
                        </TouchableOpacity>
                    </View>

                    {isEditingNotes ? (
                        <View style={styles.notesEditContainer}>
                            <TextInput
                                style={styles.notesInput}
                                value={notes}
                                onChangeText={setNotes}
                                placeholder="Add notes about this session..."
                                placeholderTextColor={colors.gray[500]}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                            />
                            <View style={styles.notesActions}>
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={() => {
                                        setNotes(session.notes || '');
                                        setIsEditingNotes(false);
                                    }}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.saveButton} onPress={saveNotes}>
                                    <Text style={styles.saveButtonText}>Save</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.notesDisplay}>
                            {notes ? (
                                <Text style={styles.notesText}>{notes}</Text>
                            ) : (
                                <Text style={styles.notesPlaceholder}>
                                    No notes added. Tap the edit button to add notes.
                                </Text>
                            )}
                        </View>
                    )}
                </View>

                {/* Session Tags (if any) */}
                {session.tags && session.tags.length > 0 && (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <SectionIcon name="pricetag-outline" color={colors.accent} size={24} />
                            <Text style={styles.cardTitle}>Tags</Text>
                        </View>
                        <View style={styles.tagsContainer}>
                            {session.tags.map((tag, index) => (
                                <View key={index} style={styles.tag}>
                                    <Text style={styles.tagText}>{tag}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray[700],
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
    },
    deleteButton: {
        padding: 8,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: colors.gray[400],
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 16,
        color: colors.destructive,
    },
    card: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        marginHorizontal: 20,
        marginTop: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
        flex: 1,
    },
    editButton: {
        padding: 4,
    },
    overviewGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    overviewItem: {
        flex: 1,
        minWidth: '45%',
    },
    overviewLabel: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 4,
    },
    overviewValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        textTransform: 'capitalize',
    },
    qualityContainer: {
        flexDirection: 'column',
        gap: 4,
    },
    starsContainer: {
        flexDirection: 'row',
        gap: 2,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
    },
    dateText: {
        fontSize: 14,
        color: colors.gray[400],
        marginLeft: 8,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    statItem: {
        flex: 1,
        minWidth: '45%',
    },
    statLabel: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 4,
    },
    statValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
    },
    notesEditContainer: {
        gap: 12,
    },
    notesInput: {
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        padding: 12,
        color: colors.foreground,
        fontSize: 16,
        minHeight: 100,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    notesActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
    },
    cancelButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
        backgroundColor: colors.gray[700],
    },
    cancelButtonText: {
        color: colors.foreground,
        fontSize: 14,
        fontWeight: '500',
    },
    saveButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
        backgroundColor: colors.primary,
    },
    saveButtonText: {
        color: colors.primaryForeground,
        fontSize: 14,
        fontWeight: '500',
    },
    notesDisplay: {
        minHeight: 60,
    },
    notesText: {
        fontSize: 16,
        color: colors.foreground,
        lineHeight: 24,
    },
    notesPlaceholder: {
        fontSize: 16,
        color: colors.gray[500],
        fontStyle: 'italic',
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tag: {
        backgroundColor: colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    tagText: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.primaryForeground,
    },
    chartContainer: {
        marginBottom: 16,
    },
    chartTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    noDataContainer: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.gray[800],
        borderRadius: 8,
    },
    noDataText: {
        fontSize: 14,
        color: colors.gray[500],
        fontStyle: 'italic',
    },
});