import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SectionIcon } from '../../components/SectionIcon';

// Colors from design system
const colors = {
    background: '#0f0f14',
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
};

export default function DataTransparencyScreen() {
    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Data Transparency</Text>
                    <Text style={styles.subtitle}>
                        Complete transparency about how your data is used
                    </Text>
                </View>

                {/* What We Collect */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="analytics-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>What We Collect</Text>
                    </View>
                    <Text style={styles.cardText}>
                        • Finger motion data (accelerometer and gyroscope readings){'\n'}
                        • Session metadata (hand, finger, duration, quality){'\n'}
                        • Device information (sensor type, connection status){'\n'}
                        • Usage patterns (session frequency, app interactions)
                        {'\n\n'}
                        We do NOT collect:{'\n'}
                        • Personal identifying information{'\n'}
                        • Location data{'\n'}
                        • Biometric identifiers{'\n'}
                        • Audio or visual recordings
                    </Text>
                </View>

                {/* How It's Used */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="cog-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>How Your Data Is Used</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Your anonymized motion data contributes to:{'\n\n'}
                        • Training AI models for gesture recognition{'\n'}
                        • Developing assistive technologies{'\n'}
                        • Advancing human-computer interaction research{'\n'}
                        • Creating more accessible interfaces{'\n'}
                        • Supporting medical rehabilitation tools
                        {'\n\n'}
                        All data is anonymized before use and cannot be traced back to you.
                    </Text>
                </View>

                {/* Data Processing */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="shield-checkmark-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Data Processing & Storage</Text>
                    </View>
                    <Text style={styles.cardText}>
                        • Data is encrypted during transmission and storage{'\n'}
                        • Personal identifiers are removed before processing{'\n'}
                        • Data is stored securely with industry-standard protection{'\n'}
                        • Access is limited to authorized researchers and developers{'\n'}
                        • Regular security audits ensure data protection
                    </Text>
                </View>

                {/* Your Rights */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="person-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Your Rights & Control</Text>
                    </View>
                    <Text style={styles.cardText}>
                        You maintain full control over your data:{'\n\n'}
                        • View all data we&apos;ve collected about you{'\n'}
                        • Export your data in a readable format{'\n'}
                        • Delete specific sessions or all your data{'\n'}
                        • Opt out of data sharing at any time{'\n'}
                        • Request information about how your data is used
                        {'\n\n'}
                        These rights can be exercised through your profile settings or by contacting support.
                    </Text>
                </View>

                {/* Sharing & Partners */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="people-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Data Sharing</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We may share anonymized data with:{'\n\n'}
                        • Academic research institutions{'\n'}
                        • Healthcare technology developers{'\n'}
                        • Accessibility technology companies{'\n'}
                        • Open research initiatives
                        {'\n\n'}
                        All sharing agreements require:{'\n'}
                        • Ethical use commitments{'\n'}
                        • Data protection standards{'\n'}
                        • Transparency about usage{'\n'}
                        • Respect for contributor rights
                    </Text>
                </View>

                {/* Updates & Changes */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="refresh-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Updates & Changes</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We believe in complete transparency:{'\n\n'}
                        • You&apos;ll be notified of any changes to data usage{'\n'}
                        • New uses require your explicit consent{'\n'}
                        • You can review the history of policy changes{'\n'}
                        • Opt-out options are always available
                        {'\n\n'}
                        We will never use your data in ways you haven&apos;t agreed to.
                    </Text>
                </View>
            </ScrollView>
        </View>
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
        paddingBottom: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[400],
        lineHeight: 22,
    },
    card: {
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        marginHorizontal: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginLeft: 8,
    },
    cardText: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
});