import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { SectionIcon } from './SectionIcon';
import { router } from 'expo-router';

// Colors from STYLE.md
const colors = {
    background: '#0a0a0f',
    foreground: '#ffffff',
    card: '#1a1a1f',
    cardForeground: '#ffffff',
    primary: '#9333ea',
    primaryForeground: '#ffffff',
    accent: '#06b6d4',
    destructive: '#ef4444',
    gray: {
        400: '#9ca3af',
        500: '#6b7280',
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

interface RecentSession {
    id: string;
    hand: 'left' | 'right';
    finger: string;
    recordedAt: Date;
    duration: number;
}

export default function HomeScreen() {
    const [greeting, setGreeting] = useState('Hi 👋');
    const [dailyGoal] = useState<DailyGoal>({
        target: 2,
        completed: 0,
        type: 'sessions'
    });
    const [recentSession] = useState<RecentSession | null>(null);

    // Rotating greetings from copywriting specifications
    const greetings = [
        'Hi 👋',
        'Welcome back ✨',
        'Good to see you again 🙂',
        'Ready to record today? 🎬'
    ];

    useEffect(() => {
        // Rotate greeting every 5 seconds
        const interval = setInterval(() => {
            setGreeting(prev => {
                const currentIndex = greetings.indexOf(prev);
                const nextIndex = (currentIndex + 1) % greetings.length;
                return greetings[nextIndex];
            });
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    const handleStartRecording = () => {
        router.push('/drawer/(tabs)/record');
    };

    const handleViewMovements = () => {
        router.push('/drawer/(tabs)/activity');
    };

    const handleConnectDevice = () => {
        // For now, just show an alert - this will be implemented in the recording flow
        console.log('Connect device pressed');
    };

    const getProgressPercentage = () => {
        return Math.min((dailyGoal.completed / dailyGoal.target) * 100, 100);
    };

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Header with Greeting */}
                <View style={styles.header}>
                    <Text style={styles.greeting}>{greeting}</Text>
                </View>

                {/* Daily Goal Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="flag-outline" color={colors.accent} />
                        <Text style={styles.cardTitle}>Today&apos;s Goal</Text>
                    </View>

                    <View style={styles.goalContent}>
                        <Text style={styles.goalTarget}>
                            {dailyGoal.target} recordings
                        </Text>
                        <Text style={styles.goalProgress}>
                            {dailyGoal.completed} / {dailyGoal.target} completed
                        </Text>

                        {/* Progress Bar */}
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
                            Consistency helps AI learn better 💫
                        </Text>
                    </View>
                </View>

                {/* Quick Actions */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="flash-outline" color={colors.purple[500]} />
                        <Text style={styles.cardTitle}>Quick Actions</Text>
                    </View>

                    <View style={styles.quickActionsGrid}>
                        <TouchableOpacity
                            style={styles.quickActionButton}
                            onPress={handleStartRecording}
                            activeOpacity={0.7}
                        >
                            <SectionIcon name="radio-button-on-outline" color={colors.primary} size={24} />
                            <Text style={styles.quickActionText}>Start Recording</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.quickActionButton}
                            onPress={handleViewMovements}
                            activeOpacity={0.7}
                        >
                            <SectionIcon name="library-outline" color={colors.accent} size={24} />
                            <Text style={styles.quickActionText}>My Movements</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.quickActionButton}
                            onPress={handleConnectDevice}
                            activeOpacity={0.7}
                        >
                            <SectionIcon name="bluetooth-outline" color={colors.purple[300]} size={24} />
                            <Text style={styles.quickActionText}>Connect Device</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Recent Activity */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="time-outline" color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Recent Activity</Text>
                    </View>

                    {recentSession ? (
                        <View style={styles.recentSessionContainer}>
                            <Text style={styles.recentSessionTitle}>Your latest session</Text>
                            <Text style={styles.recentSessionDetails}>
                                {recentSession.hand === 'left' ? 'Left' : 'Right'} hand — {recentSession.finger}
                            </Text>
                            <Text style={styles.recentSessionTime}>
                                Recorded {formatTimeAgo(recentSession.recordedAt)}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.emptyStateContainer}>
                            <Text style={styles.emptyStateText}>
                                You haven&apos;t recorded any movements yet —
                                your journey starts with your first session ✨
                            </Text>
                            <TouchableOpacity
                                style={styles.emptyStateButton}
                                onPress={handleStartRecording}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.emptyStateButtonText}>Start Recording</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Educational Content */}
                <View style={styles.card}>
                    <View style={styles.tipContainer}>
                        <Text style={styles.tipIcon}>💡</Text>
                        <Text style={styles.tipText}>
                            <Text style={styles.tipLabel}>Did you know? </Text>
                            Finger motion data is used for gesture-controlled AI.
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

function formatTimeAgo(date: Date): string {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 60) {
        return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
        const hours = Math.floor(diffInMinutes / 60);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
        const days = Math.floor(diffInMinutes / 1440);
        return `${days} day${days > 1 ? 's' : ''} ago`;
    }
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
        paddingTop: 20,
    },
    greeting: {
        fontSize: 28,
        fontWeight: '600',
        letterSpacing: -0.5,
        color: colors.foreground,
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
    quickActionsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    quickActionButton: {
        flex: 1,
        backgroundColor: colors.gray[800],
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    quickActionText: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.foreground,
        marginTop: 8,
        textAlign: 'center',
    },
    recentSessionContainer: {
        alignItems: 'center',
    },
    recentSessionTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    recentSessionDetails: {
        fontSize: 14,
        color: colors.gray[400],
        marginBottom: 2,
    },
    recentSessionTime: {
        fontSize: 12,
        color: colors.gray[500],
    },
    emptyStateContainer: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    emptyStateText: {
        fontSize: 14,
        color: colors.gray[400],
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 16,
    },
    emptyStateButton: {
        backgroundColor: colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
    },
    emptyStateButtonText: {
        color: colors.primaryForeground,
        fontSize: 14,
        fontWeight: '600',
    },
    tipContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    tipIcon: {
        fontSize: 20,
        marginTop: 2,
    },
    tipText: {
        flex: 1,
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
        fontStyle: 'italic',
    },
    tipLabel: {
        fontWeight: '500',
        color: colors.foreground,
    },
});