import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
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

interface FAQItem {
    id: string;
    question: string;
    answer: string;
    category: string;
}

export default function HelpFAQScreen() {
    const [expandedItems, setExpandedItems] = useState<string[]>([]);

    const faqItems: FAQItem[] = [
        {
            id: '1',
            category: 'Getting Started',
            question: 'How do I connect my finger-ring sensor?',
            answer: 'Turn on your ring sensor and open the Record tab in the app. The app will automatically scan for nearby devices. Make sure Bluetooth is enabled on your phone and the ring is within 10 feet.'
        },
        {
            id: '2',
            category: 'Getting Started',
            question: 'What if my device won&apos;t connect?',
            answer: 'Try these steps: 1) Make sure the ring is charged and turned on, 2) Check that Bluetooth is enabled, 3) Move closer to the device, 4) Restart the app, 5) Try turning Bluetooth off and on again.'
        },
        {
            id: '3',
            category: 'Recording',
            question: 'How long should I record for?',
            answer: 'Most sessions are 10-30 seconds long. Quality matters more than quantity - natural, varied movements are most valuable for AI training.'
        },
        {
            id: '4',
            category: 'Recording',
            question: 'Which finger should I use?',
            answer: 'Any finger works! Different fingers provide different types of motion data. Try recording with different fingers to contribute diverse movement patterns.'
        },
        {
            id: '5',
            category: 'Recording',
            question: 'What movements should I make?',
            answer: 'Move naturally! Everyday gestures like pointing, tapping, writing motions, or simple finger exercises all contribute valuable data. Avoid forced or repetitive movements.'
        },
        {
            id: '6',
            category: 'Privacy',
            question: 'Is my data really anonymous?',
            answer: 'Yes. All personal identifiers are removed before your data is used for AI training. The motion data cannot be traced back to you or used to identify you.'
        },
        {
            id: '7',
            category: 'Privacy',
            question: 'Can I delete my data?',
            answer: 'Absolutely. You can delete individual sessions, all your data, or your entire account at any time from the Privacy Controls screen.'
        },
        {
            id: '8',
            category: 'Rewards',
            question: 'How do I earn points?',
            answer: 'You earn 10 points for each completed recording session, plus bonus points for high-quality recordings and maintaining daily streaks.'
        },
        {
            id: '9',
            category: 'Rewards',
            question: 'What are badges for?',
            answer: 'Badges recognize your contributions and milestones. They\'re a way to celebrate your participation in building ethical AI technology.'
        },
        {
            id: '10',
            category: 'Technical',
            question: 'Why is the app using my battery?',
            answer: 'The app uses Bluetooth to communicate with your ring sensor. This is normal and optimized for efficiency. Close the app when not recording to save battery.'
        },
        {
            id: '11',
            category: 'Technical',
            question: 'What data does the ring sensor collect?',
            answer: 'The ring captures motion data (acceleration and rotation) at 100Hz. It does not record audio, video, location, or any biometric information.'
        }
    ];

    const categories = Array.from(new Set(faqItems.map(item => item.category)));

    const toggleExpanded = (id: string) => {
        setExpandedItems(prev =>
            prev.includes(id)
                ? prev.filter(item => item !== id)
                : [...prev, id]
        );
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Help & FAQ</Text>
                    <Text style={styles.subtitle}>
                        Common questions and helpful information
                    </Text>
                </View>

                {/* Quick Help */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="flash-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Quick Help</Text>
                    </View>
                    <Text style={styles.cardText}>
                        New to Kinetic? Start by connecting your ring sensor in the Record tab,
                        then try a short recording session. Check out &quot;How It Works&quot; to understand
                        how your contributions help build ethical AI.
                    </Text>
                </View>

                {/* FAQ by Category */}
                {categories.map(category => (
                    <View key={category} style={styles.categorySection}>
                        <Text style={styles.categoryTitle}>{category}</Text>
                        {faqItems
                            .filter(item => item.category === category)
                            .map(item => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={styles.faqItem}
                                    onPress={() => toggleExpanded(item.id)}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.faqHeader}>
                                        <Text style={styles.faqQuestion}>{item.question}</Text>
                                        <Ionicons
                                            name={expandedItems.includes(item.id) ? 'chevron-up' : 'chevron-down'}
                                            size={20}
                                            color={colors.gray[400]}
                                        />
                                    </View>
                                    {expandedItems.includes(item.id) && (
                                        <Text style={styles.faqAnswer}>{item.answer}</Text>
                                    )}
                                </TouchableOpacity>
                            ))
                        }
                    </View>
                ))}

                {/* Contact Support */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="mail-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Still Need Help?</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Can&apos;t find what you&apos;re looking for? Our support team is here to help.
                        Contact us through the &quot;Contact Support&quot; option in the menu.
                    </Text>
                </View>

                {/* Troubleshooting */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="build-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Troubleshooting Tips</Text>
                    </View>
                    <Text style={styles.cardText}>
                        • Restart the app if you experience connection issues{'\n'}
                        • Ensure your ring sensor is charged{'\n'}
                        • Keep your phone close to the ring during recording{'\n'}
                        • Check that Bluetooth permissions are enabled{'\n'}
                        • Update the app to the latest version for best performance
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
    categorySection: {
        marginHorizontal: 20,
        marginBottom: 16,
    },
    categoryTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.foreground,
        marginBottom: 12,
    },
    faqItem: {
        backgroundColor: colors.card,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.gray[700],
        marginBottom: 8,
    },
    faqHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    faqQuestion: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.foreground,
        flex: 1,
        marginRight: 12,
    },
    faqAnswer: {
        fontSize: 14,
        color: colors.gray[400],
        lineHeight: 20,
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: colors.gray[700],
    },
});