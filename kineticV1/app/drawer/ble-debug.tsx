import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BLEScreen from '../../components/BLEScreen';

// Colors from design system
const colors = {
    background: '#0a0a0f',
};

export default function BLEDebugScreen() {
    return (
        <SafeAreaView style={styles.container}>
            <BLEScreen />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
});