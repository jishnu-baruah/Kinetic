import { Stack } from 'expo-router';

export default function ModalsLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                presentation: 'modal',
            }}
        >
            <Stack.Screen name="recording-flow" options={{ title: 'Record Motion Data' }} />
            <Stack.Screen name="session-detail" options={{ title: 'Session Details' }} />
            <Stack.Screen name="device-setup" options={{ title: 'Device Setup' }} />
        </Stack>
    );
}