import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { router } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import { DrawerActions } from '@react-navigation/native';
import HeaderBalanceDisplay from '../../components/ui/HeaderBalanceDisplay';

// Header components for drawer screens
function DrawerScreenHeader({ title }: { title: string }) {
    const navigation = useNavigation();

    return (
        <View style={styles.headerContainer}>
            <View style={styles.headerLeft}>
                <TouchableOpacity
                    onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                    style={styles.menuButton}
                    activeOpacity={0.7}
                >
                    <Ionicons name="menu" size={24} color="#ffffff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{title}</Text>
            </View>
            <HeaderBalanceDisplay compact />
        </View>
    );
}

function CustomDrawerContent(props: any) {
    const drawerSections = [
        {
            title: 'Core',
            items: [
                { label: 'Activity', icon: 'pulse-outline', route: '/drawer/(tabs)/activity' },
                { label: 'Marketplace', icon: 'storefront-outline', route: '/drawer/(tabs)/marketplace' },
                { label: 'Record', icon: 'radio-button-off-outline', route: '/drawer/(tabs)/record' },
                { label: 'Rewards', icon: 'star-outline', route: '/drawer/(tabs)/rewards' },
                { label: 'Profile', icon: 'person-outline', route: '/drawer/(tabs)/profile' },
            ]
        },
        {
            title: 'Data & Exports',
            items: [
                { label: 'Data Archive', icon: 'archive-outline', route: '/drawer/data-archive' },
                { label: 'Export Data', icon: 'download-outline', route: '/drawer/export-data' },
            ]
        },
        {
            title: 'Privacy & Trust',
            items: [
                { label: 'Privacy Controls', icon: 'shield-outline', route: '/drawer/privacy-controls' },
                { label: 'Data Transparency', icon: 'eye-outline', route: '/drawer/data-transparency' },
            ]
        },
        {
            title: 'Learn',
            items: [
                { label: 'About Motion AI', icon: 'information-circle-outline', route: '/drawer/about-motion-ai' },
                { label: 'How It Works', icon: 'help-circle-outline', route: '/drawer/how-it-works' },
            ]
        },
        {
            title: 'Support',
            items: [
                { label: 'Help & FAQ', icon: 'help-outline', route: '/drawer/help-faq' },
                { label: 'Contact Support', icon: 'mail-outline', route: '/drawer/contact-support' },
            ]
        },
        {
            title: 'System',
            items: [
                { label: 'BLE Debug', icon: 'bluetooth-outline', route: '/drawer/ble-debug' },
                { label: 'Settings', icon: 'settings-outline', route: '/drawer/settings' },
                { label: 'About App', icon: 'information-outline', route: '/drawer/about-app' },
            ]
        }
    ];

    return (
        <DrawerContentScrollView {...props} style={styles.drawerContent}>
            <View style={styles.drawerHeader}>
                <View style={styles.drawerHeaderTop}>
                    <View>
                        <Text style={styles.drawerTitle}>Kinetic</Text>
                        <Text style={styles.drawerSubtitle}>Motion Data Collection</Text>
                    </View>
                    <HeaderBalanceDisplay />
                </View>
            </View>

            {drawerSections.map((section, sectionIndex) => (
                <View key={sectionIndex} style={styles.section}>
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                    {section.items.map((item, itemIndex) => (
                        <DrawerItem
                            key={itemIndex}
                            label={item.label}
                            icon={({ color, size }) => (
                                <Ionicons name={item.icon as any} size={size} color={color} />
                            )}
                            onPress={() => {
                                console.log('Navigating to:', item.route);
                                router.push(item.route as any);
                            }}
                            labelStyle={styles.drawerItemLabel}
                            style={styles.drawerItem}
                            activeTintColor="#9333ea"
                            inactiveTintColor="#9ca3af"
                        />
                    ))}
                </View>
            ))}
        </DrawerContentScrollView>
    );
}

export default function DrawerLayout() {
    return (
        <Drawer
            drawerContent={CustomDrawerContent}
            screenOptions={{
                headerShown: true,
                header: ({ options }) => (
                    <DrawerScreenHeader title={options.title || 'Kinetic'} />
                ),
                drawerStyle: {
                    backgroundColor: '#1a1a1f',
                    width: 280,
                },
                drawerActiveTintColor: '#9333ea',
                drawerInactiveTintColor: '#9ca3af',
            }}
        >
            <Drawer.Screen name="(tabs)" options={{ title: 'Main', drawerItemStyle: { display: 'none' }, headerShown: false }} />
            <Drawer.Screen name="ble-debug" options={{ title: 'BLE Debug' }} />
            <Drawer.Screen name="data-archive" options={{ title: 'Data Archive' }} />
            <Drawer.Screen name="export-data" options={{ title: 'Export Data' }} />
            <Drawer.Screen name="privacy-controls" options={{ title: 'Privacy Controls' }} />
            <Drawer.Screen name="data-transparency" options={{ title: 'Data Transparency' }} />
            <Drawer.Screen name="about-motion-ai" options={{ title: 'About Motion AI' }} />
            <Drawer.Screen name="how-it-works" options={{ title: 'How It Works' }} />
            <Drawer.Screen name="help-faq" options={{ title: 'Help & FAQ' }} />
            <Drawer.Screen name="contact-support" options={{ title: 'Contact Support' }} />
            <Drawer.Screen name="settings" options={{ title: 'Settings' }} />
            <Drawer.Screen name="about-app" options={{ title: 'About App' }} />
        </Drawer>
    );
}

const styles = StyleSheet.create({
    drawerContent: {
        backgroundColor: '#1a1a1f',
    },
    drawerHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
        marginBottom: 10,
    },
    drawerHeaderTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    drawerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ffffff',
    },
    drawerSubtitle: {
        fontSize: 14,
        color: '#9ca3af',
        marginTop: 4,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: 1,
        paddingHorizontal: 20,
        paddingVertical: 8,
    },
    drawerItem: {
        marginHorizontal: 10,
        borderRadius: 8,
    },
    drawerItemLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    // Header styles
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1a1a1f',
        paddingTop: 44, // Status bar height
        paddingBottom: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    menuButton: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#ffffff',
    },
});