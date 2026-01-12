import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function DeviceSetupModal() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Device Setup</Text>
            <Text style={styles.subtitle}>Device connection and setup will be handled here</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0f14',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: '#9ca3af',
        textAlign: 'center',
    },
});