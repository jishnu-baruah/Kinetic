# 📱 Kinetic Mobile App

React Native application for capturing real-time motion data from ESP32-C3 wearable sensors and contributing to the Kinetic Motion Intelligence Network.

## 🎯 Overview

The Kinetic mobile app is the primary data capture interface that enables users to:
- **Connect** to ESP32-C3 + MPU6050 wearable sensors via Bluetooth Low Energy
- **Record** structured motion sessions with real-time visualization
- **Contribute** motion data to build ethical AI training datasets
- **Earn** rewards through the Motion Points system
- **Own** their data through blockchain-based identity and provenance

## ✨ Key Features

### 🔗 BLE Sensor Integration
- **Real-time Streaming**: Live IMU data from ESP32-C3 devices
- **Robust Connection**: Automatic reconnection and error handling
- **Multi-sensor Support**: Connect multiple sensors simultaneously
- **Data Validation**: Real-time signal quality monitoring

### 🎬 Motion Recording
- **Structured Capture**: Specify hand, finger, and action type
- **Live Visualization**: Real-time accelerometer and gyroscope charts
- **Session Management**: Save, review, and organize recordings
- **Quality Metrics**: Signal strength and data completeness scoring

### 🔐 Wallet & Identity
- **Privy Integration**: Secure wallet creation and management
- **Data Ownership**: Blockchain-based attribution and provenance
- **Privacy First**: Anonymous contributions with verifiable ownership
- **Cross-platform Sync**: Seamless integration with web dashboard

### 🏆 Rewards System
- **Motion Points**: Earn points for consistent contributions
- **Daily Goals**: Gentle habit building with customizable targets
- **Streak Tracking**: Maintain contribution momentum
- **Achievement Badges**: Milestone recognition and gamification

### 🎨 Ethical UX Design
Following Kinetic's **calm • warm • ethical • empowering** principles:
- **No pressure**: Gentle encouragement without guilt or stress
- **Transparent**: Clear explanation of data usage and benefits
- **Contributor-first**: Users maintain control and ownership
- **Accessible**: Inclusive design for all users

## 🛠 Tech Stack

- **React Native** 0.81.5 with **Expo SDK** 54
- **TypeScript** for type safety and developer experience
- **Expo Router** for file-based navigation
- **react-native-ble-plx** for Bluetooth Low Energy communication
- **Privy** for wallet authentication and blockchain integration
- **Recharts** for real-time data visualization
- **EAS Build** for development and production builds

## 🔧 Hardware Requirements

### ESP32-C3 Sensor Setup
- **Microcontroller**: ESP32-C3 SuperMini (or compatible)
- **IMU Sensor**: MPU6050 6-axis accelerometer + gyroscope
- **Power**: 3.3V stable supply (battery or USB)
- **Form Factor**: Designed for finger-ring or wrist mounting

### Wiring Diagram
```
MPU6050    ESP32-C3 SuperMini
VCC    →   3.3V
GND    →   GND
SDA    →   GPIO 6 (I2C Data)
SCL    →   GPIO 5 (I2C Clock)
```

### Mobile Device Requirements
- **Android**: 6.0+ (API 23+) with Bluetooth 4.0+
- **iOS**: 13.0+ with Bluetooth 4.0+
- **Physical Device**: BLE not supported on simulators
- **Permissions**: Location (Android), Bluetooth access

## 🚀 Quick Start

### 1. Prerequisites
```bash
# Install Node.js 18+ and npm
# Install Expo CLI
npm install -g @expo/cli

# Install EAS CLI for builds
npm install -g @expo/eas-cli
```

### 2. Installation
```bash
# Clone and install dependencies
git clone https://github.com/yourusername/kinetic.git
cd kinetic/kineticV1
npm install

# Copy environment template
cp .env.example .env
```

### 3. Environment Configuration
Edit `.env` with your configuration:
```bash
# Privy Configuration
EXPO_PUBLIC_PRIVY_APP_ID=your_privy_app_id
EXPO_PUBLIC_PRIVY_CLIENT_ID=your_privy_client_id

# API Configuration
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
EXPO_PUBLIC_WEB_BASE_URL=http://localhost:3000

# Blockchain Configuration
EXPO_PUBLIC_CONTRACT_ADDRESS=deployed_contract_address
EXPO_PUBLIC_CHAIN_ID=5003  # Mantle Sepolia

# Development
EXPO_PUBLIC_DEBUG_MODE=true
```

### 4. Hardware Setup (Optional)
If you have ESP32-C3 hardware:
1. Wire MPU6050 to ESP32-C3 as shown above
2. Upload firmware from `/contracts/sketch.ino` using Arduino IDE
3. Power on the device - it should advertise as "Kinetic_IMU_Sensor"

### 5. Development Build
```bash
# Login to EAS
eas login

# Create development build
eas build --profile development --platform android
# or for iOS
eas build --profile development --platform ios

# Install the build on your physical device
# Start development server
npx expo start --dev-client
```

## 📁 Project Structure

```
kineticV1/
├── app/                      # Expo Router screens
│   ├── (tabs)/              # Tab navigation screens
│   │   ├── index.tsx        # Home/Dashboard
│   │   ├── record.tsx       # Motion recording
│   │   ├── movements.tsx    # Session history
│   │   ├── rewards.tsx      # Points and achievements
│   │   └── profile.tsx      # Settings and account
│   ├── drawer/              # Drawer navigation
│   │   ├── index.tsx        # Main drawer
│   │   └── data-archive.tsx # Data management
│   └── _layout.tsx          # Root layout
├── components/              # Reusable UI components
│   ├── ui/                  # Base UI components
│   ├── charts/              # Data visualization
│   ├── ble/                 # BLE-specific components
│   └── marketplace/         # Marketplace components
├── hooks/                   # Custom React hooks
│   ├── useBLE.ts           # Bluetooth Low Energy
│   ├── useWallet.ts        # Privy wallet integration
│   └── useMotionData.ts    # Motion data management
├── services/               # External service integrations
│   ├── SmartContractService.ts  # Blockchain interactions
│   ├── APIService.ts           # Backend API calls
│   └── StorageService.ts       # Local data persistence
├── types/                  # TypeScript type definitions
├── constants/              # App constants and configuration
├── utils/                  # Utility functions
└── assets/                 # Images, fonts, and static files
```

## 🔌 Core Services

### BLE Service (`hooks/useBLE.ts`)
```typescript
export const useBLE = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [device, setDevice] = useState<Device | null>(null);
  const [motionData, setMotionData] = useState<MotionData[]>([]);

  const scanForDevices = async () => { /* ... */ };
  const connectToDevice = async (device: Device) => { /* ... */ };
  const startDataStream = async () => { /* ... */ };
  
  return { isConnected, device, motionData, scanForDevices, connectToDevice };
};
```

### Smart Contract Service
```typescript
export class SmartContractService {
  async mintDatasetNFT(sessionData: SessionData): Promise<string>;
  async purchaseLicense(tokenId: string, licenseType: LicenseType): Promise<string>;
  async getContributorEarnings(address: string): Promise<number>;
}
```

### API Service
```typescript
export class APIService {
  async uploadSession(sessionData: SessionData): Promise<string>;
  async getMarketplaceDatasets(): Promise<Dataset[]>;
  async getUserSessions(userId: string): Promise<Session[]>;
}
```

## 🎨 Design System

### Color Palette
```typescript
export const Colors = {
  background: '#ffffff',
  foreground: '#252525',
  primary: '#343434',
  secondary: '#6b7280',
  accent: '#f59e0b',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
};
```

### Typography
```typescript
export const Typography = {
  h1: { fontSize: 32, fontWeight: '700' },
  h2: { fontSize: 24, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 14, fontWeight: '400' },
};
```

### Component Guidelines
- **Gentle interactions**: Soft haptic feedback, smooth animations
- **Clear hierarchy**: Obvious primary/secondary actions
- **Accessible**: Screen reader support, high contrast options
- **Consistent**: Unified spacing, typography, and color usage

## 📊 Data Flow

### Motion Capture Flow
1. **Device Discovery**: Scan for ESP32-C3 devices via BLE
2. **Connection**: Establish secure BLE connection
3. **Calibration**: Set baseline sensor readings
4. **Recording**: Stream IMU data with real-time visualization
5. **Metadata**: Add hand, finger, action type information
6. **Upload**: Send to backend with wallet attribution
7. **Minting**: Create NFT representing the dataset

### Data Format
```typescript
interface MotionDataPoint {
  timestamp: number;
  accelerometer: { x: number; y: number; z: number };
  gyroscope: { x: number; y: number; z: number };
}

interface SessionMetadata {
  hand: 'left' | 'right';
  finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky' | 'wrist';
  actionType: string;
  duration: number;
  sampleRate: number;
  qualityScore: number;
}
```

## 🧪 Testing

### Test Setup
```bash
# Install testing dependencies
npm install --save-dev jest @testing-library/react-native

# Run tests
npm test

# Run with coverage
npm run test:coverage
```

### Test Categories
- **Unit Tests**: Individual component and hook testing
- **Integration Tests**: BLE connection and data flow
- **E2E Tests**: Complete user workflows
- **Performance Tests**: Memory usage and battery optimization

### Mock Hardware Testing
For development without physical hardware:
```typescript
// Enable mock BLE data in development
const MOCK_BLE_DATA = __DEV__ && !process.env.EXPO_PUBLIC_USE_REAL_HARDWARE;
```

## 🚀 Build & Deployment

### Development Builds
```bash
# Android development build
eas build --profile development --platform android

# iOS development build  
eas build --profile development --platform ios
```

### Production Builds
```bash
# Android production build
eas build --profile production --platform android

# iOS production build
eas build --profile production --platform ios

# Submit to app stores
eas submit --platform android
eas submit --platform ios
```

### Build Profiles (`eas.json`)
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  }
}
```

## 🔧 Configuration

### BLE Configuration
```typescript
export const BLE_CONFIG = {
  serviceUUID: '12345678-1234-1234-1234-1234567890ab',
  characteristicUUID: 'abcd1234-5678-90ab-cdef-1234567890ab',
  deviceName: 'Kinetic_IMU_Sensor',
  scanTimeout: 10000,
  connectionTimeout: 5000,
};
```

### Privy Configuration
```typescript
export const PRIVY_CONFIG = {
  appId: process.env.EXPO_PUBLIC_PRIVY_APP_ID,
  clientId: process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID,
  supportedChains: [mantleSepoliaTestnet, mantleMainnet],
};
```

## 🐛 Troubleshooting

### Common Issues

**"No devices found during BLE scan"**
- Ensure ESP32-C3 is powered and running firmware
- Check Bluetooth is enabled on phone
- Grant location permissions (Android requirement)
- Try moving closer to the device

**"Connection failed or drops frequently"**
- Verify UUIDs match between app and firmware
- Check device battery level
- Ensure no other apps are connected to the device
- Restart both phone and ESP32-C3

**"App crashes on startup"**
- Use development build, not Expo Go
- Check all environment variables are set
- Verify Privy configuration is correct
- Check device logs for specific error messages

**"Wallet connection issues"**
- Verify Privy app ID and client ID
- Check network connectivity
- Ensure supported chain configuration
- Try clearing app data and reconnecting

### Debug Mode
Enable detailed logging:
```typescript
// In .env
EXPO_PUBLIC_DEBUG_MODE=true

// In code
if (__DEV__ && process.env.EXPO_PUBLIC_DEBUG_MODE) {
  console.log('Debug info:', data);
}
```

### Performance Monitoring
```bash
# Monitor app performance
npx expo install expo-dev-client
# Use Flipper for detailed debugging
```

## 📱 Platform-Specific Notes

### Android
- **Permissions**: Location required for BLE scanning on Android 6+
- **Background**: Limited BLE functionality when app is backgrounded
- **Battery**: Optimize for Doze mode and battery optimization
- **Targeting**: Android 13+ requires additional Bluetooth permissions

### iOS
- **Background**: BLE works in background with proper configuration
- **Privacy**: Bluetooth usage description required in Info.plist
- **App Store**: Review guidelines for health/fitness apps
- **TestFlight**: Use for beta testing with external users

## 🔄 Updates & Maintenance

### Over-the-Air Updates
```bash
# Publish OTA update
eas update --branch production --message "Bug fixes and improvements"
```

### Version Management
- **Semantic Versioning**: Major.Minor.Patch format
- **Build Numbers**: Auto-increment for each build
- **Release Notes**: Document changes for users

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native BLE PLX](https://github.com/dotintent/react-native-ble-plx)
- [Privy Documentation](https://docs.privy.io/)
- [ESP32-C3 Documentation](https://docs.espressif.com/projects/esp-idf/en/latest/esp32c3/)

## 🤝 Contributing

1. Follow React Native and Expo best practices
2. Maintain TypeScript type safety
3. Add tests for new features
4. Follow the established design system
5. Consider battery and performance impact
6. Test on both Android and iOS devices

---

**Capturing human motion for ethical AI** 📱🧠✨