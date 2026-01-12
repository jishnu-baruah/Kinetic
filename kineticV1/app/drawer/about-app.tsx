import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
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

export default function AboutAppScreen() {
    const handleOpenWebsite = () => {
        Linking.openURL('https://kinetic.app').catch(() => {
            Alert.alert('Error', 'Could not open website');
        });
    };

    const handleOpenGitHub = () => {
        Linking.openURL('https://github.com/kinetic-app').catch(() => {
            Alert.alert('Error', 'Could not open GitHub');
        });
    };

    const handleOpenPrivacy = () => {
        Linking.openURL('https://kinetic.app/privacy').catch(() => {
            Alert.alert('Error', 'Could not open privacy policy');
        });
    };

    const handleOpenTerms = () => {
        Linking.openURL('https://kinetic.app/terms').catch(() => {
            Alert.alert('Error', 'Could not open terms of service');
        });
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <SectionIcon name="information-circle-outline" color={colors.accent} size={32} />
                    <Text style={styles.title}>About Kinetic</Text>
                    <Text style={styles.subtitle}>
                        Building ethical AI through human contribution
                    </Text>
                </View>

                {/* App Info */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="phone-portrait-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>App Information</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Version:</Text>
                        <Text style={styles.infoValue}>1.0.0</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Build:</Text>
                        <Text style={styles.infoValue}>2024.12.001</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Platform:</Text>
                        <Text style={styles.infoValue}>React Native</Text>
                    </View>
                </View>

                {/* Mission */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="heart-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Our Mission</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We believe ethical AI starts with informed contributors. Kinetic empowers people
                        to contribute their motion data transparently, helping build AI systems that
                        understand human movement naturally.
                        {'\n\n'}
                        Every gesture you record helps create more accessible technology, assistive
                        devices, and intuitive interfaces that benefit everyone.
                    </Text>
                </View>

                {/* Ethical Promise */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="shield-checkmark-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Our Ethical Promise</Text>
                    </View>
                    <Text style={styles.cardText}>
                        We are committed to:{'\n\n'}
                        • Complete transparency about data use{'\n'}
                        • Respect for contributor privacy{'\n'}
                        • Fair compensation when possible{'\n'}
                        • Open research collaboration{'\n'}
                        • Human-centered AI development
                        {'\n\n'}
                        We believe ethical AI starts with informed contributors 💙
                    </Text>
                </View>

                {/* Team */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="people-outline" size={24} color={colors.accent} />
                        <Text style={styles.cardTitle}>Team</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Kinetic is built by a team of researchers, developers, and ethicists
                        passionate about responsible AI development. We work with academic
                        institutions, healthcare organizations, and accessibility advocates
                        to ensure our technology serves humanity.
                    </Text>
                </View>

                {/* Open Source */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="code-outline" size={24} color={colors.gray[400]} />
                        <Text style={styles.cardTitle}>Open Source</Text>
                    </View>
                    <Text style={styles.cardText}>
                        Kinetic is built with transparency in mind. Our core algorithms and
                        data processing methods are open source, allowing the community to
                        verify our ethical commitments and contribute to improvements.
                    </Text>
                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={handleOpenGitHub}
                        activeOpacity={0.7}
                    >
                        <SectionIcon name="logo-github" size={20} color={colors.accent} />
                        <Text style={styles.linkText}>View on GitHub</Text>
                    </TouchableOpacity>
                </View>

                {/* Links */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <SectionIcon name="link-outline" size={24} color={colors.primary} />
                        <Text style={styles.cardTitle}>Links</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={handleOpenWebsite}
                        activeOpacity={0.7}
                    >
                        <SectionIcon name="globe-outline" size={20} color={colors.accent} />
                        <Text style={styles.linkText}>Visit Website</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={handleOpenPrivacy}
                        activeOpacity={0.7}
                    >
                        <SectionIcon name="shield-outline" size={20} color={colors.accent} />
                        <Text style={styles.linkText}>Privacy Policy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.linkButton}
                        onPress={handleOpenTerms}
                        activeOpacity={0.7}
                    >
                        <SectionIcon name="document-text-outline" size={20} color={colors.accent} />
                        <Text style={styles.linkText}>Terms of Service</Text>
                    </TouchableOpacity>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Made with care 💙
                    </Text>
                    <Text style={styles.footerSubtext}>
                        © 2024 Kinetic. Building ethical AI together.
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
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: '600',
        color: colors.foreground,
        marginTop: 16,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[400],
        textAlign: 'center',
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
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    infoLabel: {
        fontSize: 14,
        color: colors.gray[400],
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.foreground,
    },
    linkButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: colors.gray[800],
        borderRadius: 8,
        marginTop: 8,
        borderWidth: 1,
        borderColor: colors.gray[700],
    },
    linkText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.accent,
        marginLeft: 8,
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 20,
    },
    footerText: {
        fontSize: 16,
        color: colors.gray[400],
        marginBottom: 4,
    },
    footerSubtext: {
        fontSize: 12,
        color: colors.gray[500],
        textAlign: 'center',
    },
});