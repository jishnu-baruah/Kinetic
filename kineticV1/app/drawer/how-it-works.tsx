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

interface Step {
    number: number;
    title: string;
    description: string;
    icon: string;
    color: string;
}

export default function HowItWorksScreen() {
    const steps: Step[] = [
        {
            number: 1,
            title: 'Wear the Ring',
            description: 'Put on your finger-ring sensor on any finger. The lightweight device captures precise motion data using built-in sensors.',
            icon: 'radio-outline',
            color: colors.accent
        },
        {
            number: 2,
            title: 'Connect & Calibrate',
            description: 'The app automatically connects to your ring via Bluetooth. A quick calibration ensures accurate motion tracking.',
            icon: 'bluetooth-outline',
            color: colors.primary
        },
        {
            number: 3,
            title: 'Record Natural Movements',
            description: 'Move your finger naturally while the app records motion data. Each session captures unique gesture patterns.',
            icon: 'hand-left-outline',
            color: colors.accent
        },
        {
            number: 4,
            title: 'Data Processing',
            description: 'Your motion data is anonymized and processed locally before being prepared for AI training datasets.',
            icon: 'hardware-chip-outline',
            color: colors.primary
        },
        {
            number: 5,
            title: 'AI Training',
            description: 'Researchers use your anonymized data to train AI models that understand human gestures and movements.',
            icon: 'school-outline',
            color: colors.accent
        },
        {
            number: 6,
            title: 'Real-World Impact',
            description: 'The trained AI powers assistive technologies, natural interfaces, and accessibility tools that help people worldwide.',
            icon: 'globe-outline',
            color: colors.primary
        }
    ];

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>How It Works</Text>
                    <Text style={styles.subtitle}>
                        From your finger movements to AI that helps the world
                    </Text>
                </View>

                {/* Overview */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="information-circle-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>The Process</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Kinetic transforms your natural finger movements into valuable training data for AI systems.
                        Here&apos;s how your simple gestures contribute to building more accessible and intuitive technology.
                    </Text>
                </View>

                {/* Steps */}
                <View style={styles.stepsContainer}>
                    {steps.map((step, index) => (
                        <View key={step.number} style={styles.stepCard}>
                            <View style={styles.stepHeader}>
                                <View style={[styles.stepIcon, { backgroundColor: step.color + '20' }]}>
                                    <Ionicons name={step.icon as any} size={24} color={step.color} />
                                </View>
                                <View style={styles.stepNumber}>
                                    <Text style={styles.stepNumberText}>{step.number}</Text>
                                </View>
                            </View>
                            <View style={styles.stepContent}>
                                <Text style={styles.stepTitle}>{step.title}</Text>
                                <Text style={styles.stepDescription}>{step.description}</Text>
                            </View>
                            {index < steps.length - 1 && <View style={styles.stepConnector} />}
                        </View>
                    ))}
                </View>

                {/* Technical Details */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="settings-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Technical Details</Text>
                    </View>
                    <View style={styles.techSection}>
                        <Text style={styles.techSectionTitle}>Data Capture</Text>
                        <Text style={styles.techText}>
                            • 6-axis IMU sensor (accelerometer + gyroscope){'\n'}
                            • 100Hz sampling rate for precise motion tracking{'\n'}
                            • Real-time Bluetooth Low Energy transmission{'\n'}
                            • Automatic noise filtering and calibration
                        </Text>
                    </View>
                    <View style={styles.techSection}>
                        <Text style={styles.techSectionTitle}>Privacy Protection</Text>
                        <Text style={styles.techText}>
                            • All personal identifiers removed before processing{'\n'}
                            • Data encrypted during transmission and storage{'\n'}
                            • No biometric or identifying information captured{'\n'}
                            • Full user control over data sharing and deletion
                        </Text>
                    </View>
                    <View style={styles.techSection}>
                        <Text style={styles.techSectionTitle}>AI Training</Text>
                        <Text style={styles.techText}>
                            • Machine learning models trained on gesture patterns{'\n'}
                            • Federated learning preserves individual privacy{'\n'}
                            • Models deployed for accessibility and interface applications{'\n'}
                            • Continuous improvement through diverse motion data
                        </Text>
                    </View>
                </View>

                {/* Benefits */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="heart-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Why This Matters</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Your participation helps create AI systems that understand human movement naturally.
                        This enables assistive technologies for people with disabilities, more intuitive
                        computer interfaces, and advances in rehabilitation medicine. Every gesture you
                        record contributes to making technology more accessible and human-centered.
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
    stepsContainer: {
        marginHorizontal: 20,
        marginBottom: 16,
    },
    stepCard: {
        position: 'relative',
        backgroundColor: colors.card,
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginBottom: 16,
    },
    stepHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    stepIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    stepNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 'auto',
    },
    stepNumberText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primaryForeground,
    },
    stepContent: {
        marginLeft: 60,
    },
    stepTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    stepDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
    stepConnector: {
        position: 'absolute',
        left: 43,
        bottom: -16,
        width: 2,
        height: 16,
        backgroundColor: colors.gray[700],
    },
    techSection: {
        marginBottom: 16,
    },
    techSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 8,
    },
    techText: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
    },
});