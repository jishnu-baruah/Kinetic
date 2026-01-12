import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Alert,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SectionIcon } from '../../../components/SectionIcon';
import { MotionSession, UserStats } from '../../../types';
import { SessionStorage } from '../../../utils/storage';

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

interface DailyGoal {
    target: number;
    completed: number;
    type: 'sessions' | 'minutes';
}

export default function ActivityScreen() {
    const [greeting, setGreeting] = useState('Hi 👋');
    const [sessions, setSessions] = useState<MotionSession[]>([]);
    const [stats, setStats] = useState<UserStats>({
        totalSessions: 0,
        totalMinutes: 0,
        currentStreak: 0,
        longestStreak: 0,
    });
    const [dailyGoal, setDailyGoal] = useState<DailyGoal>({
        target: 2,
        completed: 0,
        type: 'sessions'
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedSessions, setSelectedSessions] = useState<Set<string>>(new Set());
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [showAllSessions, setShowAllSessions] = useState(false);

    // Rotating greetings
    const greetings = [
        'Hi 👋',
        'Welcome back ✨',
        'Good to see you again 🙂',
        'Ready to record today? 🎬'
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setGreeting(prev => {
                const currentIndex = greetings.indexOf(prev);
                const nextIndex = (currentIndex + 1) % greetings.length;
                return greetings[nextIndex];
            });
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    const loadSessions = useCallback(async () => {
        try {
            const loadedSessions = await SessionStorage.getSessions();
            const sortedSessions = [...loadedSessions].sort((a, b) =>
                b.recordedAt.getTime() - a.recordedAt.getTime()
            );
            setSessions(sortedSessions);
            calculateStats(sortedSessions);
            updateDailyGoal(sortedSessions);
        } catch (error) {
            console.error('Error loading sessions:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadSessions();
        }, [loadSessions])
    );

    const calculateStats = (sessionList: MotionSession[]) => {
        const totalSessions = sessionList.length;
        const totalMinutes = Math.round(
            sessionList.reduce((sum, session) => sum + session.duration, 0) / 60
        );

        // Calculate current streak
        let currentStreak = 0;
        let longestStreak = 0;

        if (sessionList.length > 0) {
            const sessionsByDate = new Map<string, MotionSession[]>();
            sessionList.forEach(session => {
                const dateKey = session.recordedAt.toDateString();
                if (!sessionsByDate.has(dateKey)) {
                    sessionsByDate.set(dateKey, []);
                }
                sessionsByDate.get(dateKey)!.push(session);
            });

            const dates = Array.from(sessionsByDate.keys()).sort((a, b) =>
                new Date(b).getTime() - new Date(a).getTime()
            );

            let tempStreak = 0;
            let previousDate: Date | null = null;

            for (const dateStr of dates) {
                const currentDate = new Date(dateStr);

                if (previousDate === null) {
                    tempStreak = 1;
                    currentStreak = 1;
                } else {
                    const daysDiff = Math.floor(
                        (previousDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
                    );

                    if (daysDiff === 1) {
                        tempStreak++;
                        if (previousDate.toDateString() === new Date().toDateString() ||
                            dates.indexOf(dateStr) === 0) {
                            currentStreak = tempStreak;
                        }
                    } else {
                        longestStreak = Math.max(longestStreak, tempStreak);
                        tempStreak = 1;
                        if (dates.indexOf(dateStr) === 0) {
                            currentStreak = 1;
                        }
                    }
                }

                previousDate = currentDate;
            }

            longestStreak = Math.max(longestStreak, tempStreak);

            // Check if current streak is still active
            const lastSessionDate = new Date(dates[0]);
            const today = new Date();
            const daysSinceLastSession = Math.floor(
                (today.getTime() - lastSessionDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            if (daysSinceLastSession > 1) {
                currentStreak = 0;
            }
        }

        setStats({
            totalSessions,
            totalMinutes,
            currentStreak,
            longestStreak,
        });
    };

    const updateDailyGoal = (sessionList: MotionSession[]) => {
        const today = new Date().toDateString();
        const todaySessions = sessionList.filter(session =>
            session.recordedAt.toDateString() === today
        );

        setDailyGoal(prev => ({
            ...prev,
            completed: todaySessions.length
        }));
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadSessions();
    };

    const handleStartRecording = () => {
        router.push('/drawer/(tabs)/record');
    };

    const handleSessionPress = (session: MotionSession) => {
        if (isSelectionMode) {
            toggleSessionSelection(session.id);
        } else {
            router.push({
                pathname: '/modals/session-detail',
                params: { sessionId: session.id },
            });
        }
    };

    const toggleSessionSelection = (sessionId: string) => {
        const newSelection = new Set(selectedSessions);
        if (newSelection.has(sessionId)) {
            newSelection.delete(sessionId);
        } else {
            newSelection.add(sessionId);
        }
        setSelectedSessions(newSelection);
    };

    const enterSelectionMode = () => {
        setIsSelectionMode(true);
        setSelectedSessions(new Set());
    };

    const exitSelectionMode = () => {
        setIsSelectionMode(false);
        setSelectedSessions(new Set());
    };

    const deleteSelectedSessions = () => {
        if (selectedSessions.size === 0) return;

        Alert.alert(
            'Delete Sessions',
            `Are you sure you want to delete ${selectedSessions.size} session${selectedSessions.size > 1 ? 's' : ''}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            for (const sessionId of selectedSessions) {
                                await SessionStorage.deleteSession(sessionId);
                            }
                            await loadSessions();
                            exitSelectionMode();
                        } catch (error) {
                            console.error('Error deleting sessions:', error);
                            Alert.alert('Error', 'Could not delete sessions.');
                        }
                    },
                },
            ]
        );
    };

    const getProgressPercentage = () => {
        return Math.min((dailyGoal.completed / dailyGoal.target) * 100, 100);
    };

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const formatDate = (date: Date): string => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
            });
        }
    };

    const getRecentSession = (): MotionSession | null => {
        return sessions.length > 0 ? sessions[0] : null;
    };

    const getDisplaySessions = () => {
        if (showAllSessions) return sessions;
        return sessions.slice(0, 3); // Show only first 3 sessions initially
    };

    const renderSessionCard = (session: MotionSession, isCompact: boolean = false) => {
        const isSelected = selectedSessions.has(session.id);

        return (
            <TouchableOpacity
                key={session.id}
                style={[
                    isCompact ? styles.compactSessionCard : styles.sessionCard,
                    isSelected && styles.sessionCardSelected
                ]}
                onPress={() => handleSessionPress(session)}
                onLongPress={() => {
                    if (!isSelectionMode && !isCompact) {
                        enterSelectionMode();
                        toggleSessionSelection(session.id);
                    }
                }}
                activeOpacity={0.7}
            >
                {isSelectionMode && !isCompact && (
                    <View style={styles.selectionIndicator}>
                        <SectionIcon
                            name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                            color={isSelected ? colors.primary : colors.gray[500]}
                            size={24}
                        />
                    </View>
                )}

                <View style={[
                    isCompact ? styles.compactSessionContent : styles.sessionContent,
                    isSelectionMode && !isCompact && styles.sessionContentWithSelection
                ]}>
                    <View style={styles.sessionHeader}>
                        <View style={styles.sessionInfo}>
                            <Text style={[
                                styles.sessionTitle,
                                isCompact && styles.compactSessionTitle
                            ]}>
                                {session.hand} {session.finger}
                            </Text>
                            <Text style={[
                                styles.sessionDate,
                                isCompact && styles.compactSessionDate
                            ]}>
                                {formatDate(session.recordedAt)} • {formatTime(session.duration)}
                            </Text>
                        </View>
                        <View style={styles.sessionMeta}>
                            <View style={styles.qualityContainer}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <SectionIcon
                                        key={star}
                                        name={star <= session.quality ? "star" : "star-outline"}
                                        color={star <= session.quality ? colors.warning : colors.gray[600]}
                                        size={isCompact ? 10 : 12}
                                    />
                                ))}
                            </View>
                            <Text style={[styles.pointsText, { color: colors.success }]}>
                                +{session.pointsEarned}
                            </Text>
                        </View>
                    </View>

                    {!isCompact && (
                        <View style={styles.sessionStats}>
                            <View style={styles.statItem}>
                                <SectionIcon name="pulse-outline" color={colors.accent} size={16} />
                                <Text style={styles.statText}>{session.data.length} points</Text>
                            </View>
                            <View style={styles.statItem}>
                                <SectionIcon name="time-outline" color={colors.gray[400]} size={16} />
                                <Text style={styles.statText}>
                                    {session.recordedAt.toLocaleTimeString('en-US', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </Text>
                            </View>
                        </View>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading activity...</Text>
                </View>
            </View>
        );
    }

    const recentSession = getRecentSession();

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.content}
                contentContainerStyle={styles.contentContainer}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                    />
                }
            >
                {/* Header with Greeting */}
                <View style={styles.header}>
                    <Text style={styles.greeting}>{greeting}</Text>
                    {!isSelectionMode && (
                        <TouchableOpacity
                            style={styles.recordButton}
                            onPress={handleStartRecording}
                        >
                            <SectionIcon name="add-outline" color={colors.primaryForeground} size={20} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Daily Goal Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="flag-outline" color={colors.accent} />
                        <Text style={styles.cardTitle}>Today's Goal</Text>
                    </View>

                    <View style={styles.goalContent}>
                        <Text style={styles.goalTarget}>
                            {dailyGoal.target} recordings
                        </Text>
                        <Text style={styles.goalProgress}>
                            {dailyGoal.completed} / {dailyGoal.target} completed
                        </Text>

                        <View style={styles.progressBarContainer}>
                            <View style={styles.progressBarBackground}>
                                <View
                                    style={[
                                        styles.progressBarFill,
                                        { width: `${getProgressPercentage()}%` }
                                    ]}
                                />
                            </View>
                        </View>

                        <Text style={styles.goalSubtext}>
                            {dailyGoal.completed >= dailyGoal.target
                                ? '🎉 Goal completed! Great work!'
                                : 'Consistency helps AI learn better 💫'
                            }
                        </Text>
                    </View>
                </View>

                {/* Quick Stats */}
                <View style={styles.statsContainer}>
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <SectionIcon name="analytics-outline" color={colors.accent} size={20} />
                            <Text style={styles.statValue}>{stats.totalSessions}</Text>
                            <Text style={styles.statLabel}>Total Sessions</Text>
                        </View>
                        <View style={styles.statCard}>
                            <SectionIcon name="time-outline" color={colors.purple[500]} size={20} />
                            <Text style={styles.statValue}>{stats.totalMinutes}m</Text>
                            <Text style={styles.statLabel}>Total Time</Text>
                        </View>
                        <View style={styles.statCard}>
                            <SectionIcon name="flame-outline" color={colors.warning} size={20} />
                            <Text style={styles.statValue}>{stats.currentStreak}</Text>
                            <Text style={styles.statLabel}>Current Streak</Text>
                        </View>
                    </View>
                </View>

                {/* Recent Activity */}
                {recentSession && (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <SectionIcon name="time-outline" color={colors.gray[400]} />
                            <Text style={styles.cardTitle}>Latest Session</Text>
                        </View>
                        {renderSessionCard(recentSession, true)}
                    </View>
                )}

                {/* Sessions List */}
                {sessions.length > 0 && (
                    <View style={styles.sessionsSection}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>
                                {showAllSessions ? 'All Sessions' : 'Recent Sessions'}
                            </Text>
                            {!isSelectionMode && (
                                <View style={styles.sectionActions}>
                                    <TouchableOpacity
                                        style={styles.selectButton}
                                        onPress={enterSelectionMode}
                                    >
                                        <SectionIcon name="checkmark-circle-outline" color={colors.gray[400]} size={18} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>

                        {isSelectionMode && (
                            <View style={styles.selectionHeader}>
                                <TouchableOpacity style={styles.cancelButton} onPress={exitSelectionMode}>
                                    <SectionIcon name="close-outline" color={colors.gray[400]} size={18} />
                                    <Text style={styles.cancelText}>Cancel</Text>
                                </TouchableOpacity>
                                <Text style={styles.selectionCount}>
                                    {selectedSessions.size} selected
                                </Text>
                                <TouchableOpacity
                                    style={[styles.deleteButton, { opacity: selectedSessions.size > 0 ? 1 : 0.5 }]}
                                    onPress={deleteSelectedSessions}
                                    disabled={selectedSessions.size === 0}
                                >
                                    <SectionIcon name="trash-outline" color={colors.destructive} size={18} />
                                </TouchableOpacity>
                            </View>
                        )}

                        {getDisplaySessions().map(session => renderSessionCard(session))}

                        {!showAllSessions && sessions.length > 3 && (
                            <TouchableOpacity
                                style={styles.showMoreButton}
                                onPress={() => setShowAllSessions(true)}
                            >
                                <Text style={styles.showMoreText}>
                                    Show all {sessions.length} sessions
                                </Text>
                                <SectionIcon name="chevron-down-outline" color={colors.primary} size={16} />
                            </TouchableOpacity>
                        )}

                        {showAllSessions && (
                            <TouchableOpacity
                                style={styles.showMoreButton}
                                onPress={() => setShowAllSessions(false)}
                            >
                                <Text style={styles.showMoreText}>Show less</Text>
                                <SectionIcon name="chevron-up-outline" color={colors.primary} size={16} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {/* Empty State */}
                {sessions.length === 0 && (
                    <View style={styles.emptyContainer}>
                        <SectionIcon name="analytics-outline" color={colors.gray[500]} size={64} />
                        <Text style={styles.emptyTitle}>No Sessions Yet</Text>
                        <Text style={styles.emptySubtitle}>
                            You haven't recorded any movements yet —
                            your journey starts with your first session ✨
                        </Text>
                        <TouchableOpacity
                            style={styles.emptyButton}
                            onPress={handleStartRecording}
                        >
                            <SectionIcon name="add-circle-outline" color={colors.primaryForeground} size={20} />
                            <Text style={styles.emptyButtonText}>Start Recording</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 16,
    },
    greeting: {
        fontSize: 28,
        fontWeight: '600',
        letterSpacing: -0.5,
        color: colors.foreground,
    },
    recordButton: {
        backgroundColor: colors.primary,
        padding: 8,
        borderRadius: 8,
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
    },
    goalContent: {
        alignItems: 'center',
    },
    goalTarget: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 4,
    },
    goalProgress: {
        fontSize: 16,
        color: colors.gray[400],
        marginBottom: 16,
    },
    progressBarContainer: {
        width: '100%',
        marginBottom: 12,
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: colors.gray[800],
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: colors.accent,
        borderRadius: 4,
    },
    goalSubtext: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        fontStyle: 'italic',
    },
    statsContainer: {
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 8,
    },
    statCard: {
        flex: 1,
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.gray[700],
        minHeight: 80,
        justifyContent: 'center',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.foreground,
        marginTop: 4,
        marginBottom: 2,
    },
    statLabel: {
        fontSize: 11,
        color: colors.gray[400],
        textAlign: 'center',
        fontWeight: '500',
    },
    sessionsSection: {
        paddingHorizontal: 20,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
    },
    sectionActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    selectButton: {
        padding: 4,
    },
    selectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingVertical: 8,
    },
    cancelButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    cancelText: {
        fontSize: 14,
        color: colors.gray[400],
    },
    selectionCount: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.foreground,
    },
    deleteButton: {
        padding: 4,
    },
    sessionCard: {
        backgroundColor: colors.card,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    compactSessionCard: {
        backgroundColor: colors.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        padding: 16,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    sessionCardSelected: {
        borderColor: colors.primary,
        backgroundColor: colors.gray[800],
    },
    selectionIndicator: {
        paddingLeft: 16,
        paddingRight: 8,
    },
    sessionContent: {
        flex: 1,
        padding: 16,
    },
    compactSessionContent: {
        flex: 1,
    },
    sessionContentWithSelection: {
        paddingLeft: 8,
    },
    sessionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    sessionInfo: {
        flex: 1,
    },
    sessionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        textTransform: 'capitalize',
        marginBottom: 4,
    },
    compactSessionTitle: {
        fontSize: 14,
    },
    sessionDate: {
        fontSize: 14,
        color: colors.gray[400],
    },
    compactSessionDate: {
        fontSize: 12,
    },
    sessionMeta: {
        alignItems: 'flex-end',
        gap: 4,
    },
    qualityContainer: {
        flexDirection: 'row',
        gap: 2,
    },
    pointsText: {
        fontSize: 14,
        fontWeight: '600',
    },
    sessionStats: {
        flexDirection: 'row',
        gap: 16,
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 12,
        color: colors.gray[400],
    },
    showMoreButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        marginTop: 8,
        gap: 4,
    },
    showMoreText: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '500',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 24,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 24,
    },
    emptyButton: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    emptyButtonText: {
        color: colors.primaryForeground,
        fontSize: 16,
        fontWeight: '600',
    },
});