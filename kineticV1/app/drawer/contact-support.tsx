import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Linking } from 'react-native';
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

interface SupportOption {
    id: string;
    title: string;
    description: string;
    icon: string;
    action: () => void;
    color: string;
}

export default function ContactSupportScreen() {
    const [message, setMessage] = useState('');
    const [email, setEmail] = useState('');

    const handleEmailSupport = () => {
        const subject = 'Kinetic App Support Request';
        const body = `Hi Kinetic Support Team,\n\n${message}\n\nBest regards`;
        const mailtoUrl = `mailto:support@kinetic.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        Linking.openURL(mailtoUrl).catch(() => {
            Alert.alert('Email Not Available', 'Please send your message to support@kinetic.app');
        });
    };

    const handleSubmitFeedback = () => {
        if (!message.trim()) {
            Alert.alert('Message Required', 'Please enter your message before submitting.');
            return;
        }

        Alert.alert(
            'Feedback Submitted',
            'Thank you for your feedback! We&apos;ll get back to you within 24 hours.',
            [{ text: 'OK', onPress: () => { setMessage(''); setEmail(''); } }]
        );
    };

    const supportOptions: SupportOption[] = [
        {
            id: 'email',
            title: 'Email Support',
            description: 'Get help via email - we respond within 24 hours',
            icon: 'mail-outline',
            color: colors.accent,
            action: handleEmailSupport
        },
        {
            id: 'faq',
            title: 'Check FAQ',
            description: 'Find quick answers to common questions',
            icon: 'help-circle-outline',
            color: colors.primary,
            action: () => Alert.alert('FAQ', 'Navigate to Help & FAQ from the drawer menu.')
        },
        {
            id: 'community',
            title: 'Community Forum',
            description: 'Connect with other contributors and get peer support',
            icon: 'people-outline',
            color: colors.accent,
            action: () => Alert.alert('Coming Soon', 'Community forum will be available in a future update.')
        }
    ];

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Contact Support</Text>
                    <Text style={styles.subtitle}>
                        We&apos;re here to help with any questions or issues
                    </Text>
                </View>

                {/* Support Options */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Get Help</Text>
                    {supportOptions.map((option) => (
                        <TouchableOpacity
                            key={option.id}
                            style={styles.optionCard}
                            onPress={option.action}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.optionIcon, { backgroundColor: option.color + '20' }]}>
                                <Ionicons name={option.icon as any} size={24} color={option.color} />
                            </View>
                            <View style={styles.optionInfo}>
                                <Text style={styles.optionTitle}>{option.title}</Text>
                                <Text style={styles.optionDescription}>{option.description}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Contact Form */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="chatbubble-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Send us a Message</Text>
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Email (optional)</Text>
                        <TextInput
                            style={styles.input}
                            value={email}
                            onChangeText={setEmail}
                            placeholder="your.email@example.com"
                            placeholderTextColor={colors.gray[500]}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Message</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            value={message}
                            onChangeText={setMessage}
                            placeholder="Describe your issue or question..."
                            placeholderTextColor={colors.gray[500]}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.submitButton}
                        onPress={handleSubmitFeedback}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.submitButtonText}>Send Message</Text>
                    </TouchableOpacity>
                </View>

                {/* Response Time */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="time-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Response Times</Text>
                    </View>
                    <View style={styles.responseInfo}>
                        <View style={styles.responseRow}>
                            <Text style={styles.responseType}>General Questions:</Text>
                            <Text style={styles.responseTime}>Within 24 hours</Text>
                        </View>
                        <View style={styles.responseRow}>
                            <Text style={styles.responseType}>Technical Issues:</Text>
                            <Text style={styles.responseTime}>Within 12 hours</Text>
                        </View>
                        <View style={styles.responseRow}>
                            <Text style={styles.responseType}>Privacy Concerns:</Text>
                            <Text style={styles.responseTime}>Within 6 hours</Text>
                        </View>
                    </View>
                </View>

                {/* Emergency Contact */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="warning-outline" size={24} color={colors.destructive} />
                        <Text style={styles.cardTitle}>Urgent Issues</Text>
                    </View>
                    <Text style={styles.cardText}>
                        For urgent privacy or security concerns, contact us immediately at:{'\n\n'}
                        <Text style={styles.emergencyContact}>urgent@kinetic.app</Text>
                        {'\n\n'}
                        We monitor this address 24/7 and will respond within 2 hours.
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
    section: {
        marginHorizontal: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    optionCard: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    optionIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    optionInfo: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 4,
    },
    optionDescription: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 18,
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
        marginBottom: 16,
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
    formGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
        marginBottom: 8,
    },
    input: {
        backgroundColor: colors.gray[800],
        borderWidth: 1,
        borderColor: colors.gray[700],
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: colors.foreground,
    },
    textArea: {
        height: 100,
        paddingTop: 12,
    },
    submitButton: {
        backgroundColor: colors.primary,
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primaryForeground,
    },
    responseInfo: {
        gap: 8,
    },
    responseRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    responseType: {
        fontSize: 14,
        color: colors.gray[400],
    },
    responseTime: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
    },
    emergencyContact: {
        fontWeight: '600',
        color: colors.accent,
    },
});