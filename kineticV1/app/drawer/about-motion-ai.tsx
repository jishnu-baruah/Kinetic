import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

// Colors from STYLE.md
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

export default function AboutMotionAIScreen() {
    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>About Motion AI</Text>
                    <Text style={styles.subtitle}>
                        Your movements help AI learn 🤖
                    </Text>
                </View>

                {/* What is Motion AI */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="bulb-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>What This App Does</Text>
                    </View>
                    <View style={styles.benefitsList}>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>• You wear a small finger-ring sensor</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>• The app records motion data</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>• Researchers & developers use it to train AI</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>• You earn rewards for contributing</Text>
                        </View>
                    </View>
                </View>

                {/* How Your Data Helps */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="hand-left-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>How Your Data Helps</Text>
                    </View>
                    <View style={styles.benefitsList}>
                        <View style={styles.benefitItem}>
                            <Ionicons name="accessibility-outline" size={20} color={colors.accent} />
                            <Text style={styles.benefitText}>
                                <Text style={styles.benefitTitle}>Assistive Technology:</Text> Help create
                                gesture-controlled devices for people with mobility challenges
                            </Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Ionicons name="game-controller-outline" size={20} color={colors.accent} />
                            <Text style={styles.benefitText}>
                                <Text style={styles.benefitTitle}>Natural Interfaces:</Text> Enable more
                                intuitive control of computers, VR, and smart devices
                            </Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Ionicons name="medical-outline" size={20} color={colors.accent} />
                            <Text style={styles.benefitText}>
                                <Text style={styles.benefitTitle}>Health Monitoring:</Text> Advance research
                                in movement analysis for rehabilitation and wellness
                            </Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Ionicons name="school-outline" size={20} color={colors.accent} />
                            <Text style={styles.benefitText}>
                                <Text style={styles.benefitTitle}>Research:</Text> Support academic studies
                                in human-computer interaction and biomechanics
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Privacy & Ethics */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="shield-checkmark-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Your data. Your control. 🌿</Text>
                    </View>
                    <View style={styles.benefitsList}>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>✔ Your identity stays private</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>✔ You choose what to record</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>✔ You can delete your data anytime</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>✔ We explain how it&apos;s used</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <Text style={styles.benefitText}>✔ You remain the owner</Text>
                        </View>
                    </View>
                </View>

                {/* The Technology */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="hardware-chip-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>The Technology</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Your finger-ring sensor captures precise motion data using:
                        {'\n\n'}
                        • <Text style={styles.techTerm}>Accelerometer:</Text> Measures acceleration and tilt{'\n'}
                        • <Text style={styles.techTerm}>Gyroscope:</Text> Tracks rotation and orientation{'\n'}
                        • <Text style={styles.techTerm}>High-frequency sampling:</Text> Captures subtle movements{'\n'}
                        • <Text style={styles.techTerm}>Bluetooth transmission:</Text> Secure, real-time data transfer
                    </Text>
                </View>

                {/* Impact */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="globe-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Your Impact</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Every recording session contributes to a growing dataset that helps researchers
                        and developers create more accessible, intuitive technology. Your participation
                        directly supports the development of AI systems that understand and respond to
                        natural human movement.
                    </Text>
                </View>

                {/* Future Vision */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="rocket-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Future Vision</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Imagine a world where technology responds naturally to your gestures - where
                        people with disabilities can control their environment with simple hand movements,
                        where virtual reality feels truly immersive, and where computers understand
                        human intent through motion. Your contributions help make this future possible.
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
    benefitsList: {
        gap: 16,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    benefitText: {
        flex: 1,
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
    benefitTitle: {
        fontWeight: '600',
        color: colors.foreground,
    },
    techTerm: {
        fontWeight: '500',
        color: colors.foreground,
    },
});