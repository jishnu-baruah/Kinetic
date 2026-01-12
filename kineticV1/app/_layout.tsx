import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PrivyProvider } from '@privy-io/expo';
import { PrivyElements } from '@privy-io/expo/ui';
import Constants from 'expo-constants';
import { defineChain } from 'viem';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AppProvider } from '@/contexts/AppContext';
import { KineticThemeProvider } from '@/contexts/ThemeContext';
import { BLEProvider } from '@/contexts/BLEContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { MANTLE_SEPOLIA_CONFIG } from '@/constants/NetworkConfig';

// Define Mantle Sepolia testnet using centralized config
const mantleSepolia = defineChain({
  id: MANTLE_SEPOLIA_CONFIG.chainId,
  name: MANTLE_SEPOLIA_CONFIG.name,
  network: 'mantle-sepolia',
  nativeCurrency: MANTLE_SEPOLIA_CONFIG.nativeCurrency,
  rpcUrls: {
    default: {
      http: [MANTLE_SEPOLIA_CONFIG.rpcUrl]
    },
    public: {
      http: [MANTLE_SEPOLIA_CONFIG.rpcUrl]
    }
  },
  blockExplorers: {
    default: {
      name: 'Mantle Sepolia Explorer',
      url: MANTLE_SEPOLIA_CONFIG.explorerUrl
    }
  },
  testnet: MANTLE_SEPOLIA_CONFIG.isTestnet
});

export const unstable_settings = {
  anchor: 'drawer',
  initialRouteName: 'drawer',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <KineticThemeProvider>
      <AppProvider>
        <BLEProvider>
          <PrivyProvider
            appId={Constants.expoConfig?.extra?.privyAppId}
            clientId={Constants.expoConfig?.extra?.privyClientId}
            supportedChains={[mantleSepolia]}
          >
            <PrivyElements key="privy-elements" />
            <WalletProvider>
              <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                <Stack>
                  <Stack.Screen name="drawer" options={{ headerShown: false }} />
                  <Stack.Screen name="modals" options={{ headerShown: false }} />
                  <Stack.Screen name="onboarding" options={{ headerShown: false }} />
                  <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
                </Stack>
                <StatusBar style="auto" />
              </ThemeProvider>
            </WalletProvider>
          </PrivyProvider>
        </BLEProvider>
      </AppProvider>
    </KineticThemeProvider>
  );
}
