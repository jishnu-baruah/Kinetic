# 🧠 Kinetic — Motion Intelligence Network

**Capture your finger movements to help build the future of AI — while staying in control of your data.**

Kinetic is an end-to-end ecosystem for capturing, structuring, and monetizing real human motion data using low-power wearables, mobile-first UX, and on-chain provenance. This repository contains the complete Kinetic platform: mobile app, web dashboard, and smart contracts.

## 🌍 Product Vision

Modern AI systems — especially robotics, embodied AI, XR, and healthcare — depend on high-quality human motion data. Today, that data is fragmented, poorly labeled, unverified, and disconnected from the people who produce it.

**Kinetic fixes this by creating a full motion intelligence pipeline:**
```
Wearable → Phone → Dataset → Marketplace
```

- Humans capture motion directly from their bodies
- Data is structured and labeled at capture time  
- Sessions are uploaded, minted, and licensed
- Buyers download clean CSV datasets for real-world use

## ✨ Key Features

### 🎬 Motion Capture (Mobile App)
- **Real-time BLE Streaming**: Connects to ESP32-C3 IMU wearables via Bluetooth Low Energy
- **Live IMU Visualization**: Real-time accelerometer and gyroscope charts
- **Structured Recording**: Users specify hand, finger placement, and action type
- **Wallet Integration**: Privy-powered identity and ownership
- **Gentle UX**: Calm, ethical, contributor-first design

### 🌐 Web Dashboard
- **Dataset Marketplace**: Browse and license motion datasets
- **Contributor Portal**: View earnings, manage data ownership
- **Real-time Analytics**: Track contributions and rewards
- **Blockchain Integration**: On-chain dataset minting and licensing

### ⛓️ Smart Contracts
- **Dataset NFTs**: Each recording session becomes a tradeable asset
- **Licensing System**: Automated royalty distribution to contributors
- **Provenance Tracking**: Full chain of custody for motion data

## 🏗️ Architecture

### Mobile App (`kineticV1/`)
React Native + Expo app with:
- **BLE Integration**: ESP32-C3 + MPU6050 sensor connectivity
- **Wallet Auth**: Privy integration for secure identity
- **Motion Recording**: Structured data capture with metadata
- **Real-time Visualization**: Live IMU data streaming

### Web Frontend (`web/`)
Next.js dashboard featuring:
- **Dataset Marketplace**: Browse and purchase motion datasets
- **Contributor Dashboard**: Earnings, analytics, data management
- **Supabase Backend**: PostgreSQL database with real-time subscriptions
- **Blockchain Integration**: Smart contract interactions via ethers.js

### Smart Contracts (`contracts/`)
Hardhat-based contracts for:
- **Dataset NFTs**: ERC-721 tokens representing motion recordings
- **Licensing System**: Automated royalty distribution
- **Marketplace**: Decentralized dataset trading

## 🎨 Design Philosophy

Kinetic follows a **calm • warm • ethical • empowering • minimal** design approach:

- **Your data. Your control.** ✨ Contributors maintain ownership and can delete data anytime
- **Gentle habits** 🌱 No pressure, no alarms — just consistent contribution
- **Transparent rewards** ⭐ Clear point system and milestone badges
- **Privacy first** 🔐 Anonymous data with secure wallet identity

*"We believe ethical AI starts with informed contributors"*

## 🛠 Tech Stack

### Mobile App
- **React Native** 0.81.5 + **Expo SDK** 54
- **TypeScript** with comprehensive type safety
- **react-native-ble-plx** for Bluetooth Low Energy
- **Privy** for wallet authentication
- **EAS Build** for development builds

### Web Dashboard  
- **Next.js** 16.1.0 with React 19.2.0
- **Supabase** for database and real-time subscriptions
- **Tailwind CSS** + **Radix UI** for components
- **ethers.js** for blockchain interactions
- **Recharts** for data visualization

### Smart Contracts
- **Hardhat** development environment
- **Solidity** smart contracts
- **OpenZeppelin** for secure contract patterns
- **Mantle Network** deployment

## 🔧 Hardware Requirements

- ESP32-C3 SuperMini (or compatible ESP32-C3 board)
- MPU6050 6-axis IMU sensor
- Physical Android/iOS device (BLE doesn't work on simulators)

For detailed hardware specifications, 3D printable files, and assembly instructions, see the [hardware documentation](./hardware/README.md).

### Hardware Gallery
<div align="center">

![Kinetic Hardware Overview](hardware/Screenshot%202026-01-13%20030526.png)
*Kinetic wearable motion capture device*

![Component Wiring](hardware/Screenshot%202026-01-13%20030657.png)
*ESP32-C3 and MPU6050 sensor configuration*

</div>

### Wiring (ESP32-C3 SuperMini)
```
MPU6050    ESP32-C3
VCC    →   3.3V
GND    →   GND
SDA    →   GPIO 6
SCL    →   GPIO 5
```

## 🚀 Quick Start

### 1. Clone and Install
```bash
git clone https://github.com/yourusername/kinetic.git
cd kinetic
npm install

# Install mobile app dependencies
cd kineticV1
npm install

# Install frontend dependencies  
cd ../web
npm install

# Install contract dependencies
cd ../contracts
npm install
```

### 2. Set Up Environment Variables

**Mobile App** (`kineticV1/.env`):
```bash
EXPO_PUBLIC_PRIVY_APP_ID=your_privy_app_id
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
```

**Web Dashboard** (`web/.env.local`):
```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
PRIVATE_KEY=your_wallet_private_key
CONTRACT_ADDRESS=your_deployed_contract_address
```

### 3. Hardware Setup (Optional)
For real motion capture, set up ESP32-C3 + MPU6050:

**Wiring:**
```
MPU6050    ESP32-C3
VCC    →   3.3V
GND    →   GND  
SDA    →   GPIO 6
SCL    →   GPIO 5
```

Upload `contracts/sketch.ino` using Arduino IDE.

### 4. Run the Platform

**Start Web Dashboard:**
```bash
cd web
npm run dev
```

**Start Mobile App:**
```bash
cd kineticV1
# Create development build (first time)
eas build --profile development --platform android

# Start dev server
npx expo start --dev-client
```

**Deploy Contracts:**
```bash
cd contracts
npx hardhat run scripts/deploy.js --network mantle
```

## 📊 Data Flow

### Motion Capture Process
1. **Connect**: Pair ESP32-C3 ring sensor via BLE
2. **Configure**: Select hand (left/right) and finger placement  
3. **Record**: Capture motion with real-time visualization
4. **Structure**: Add metadata (action type, notes)
5. **Upload**: Store in Supabase with wallet attribution
6. **Mint**: Create NFT representing the dataset
7. **License**: Make available in marketplace

### Data Format
IMU data streams as CSV over BLE:
```
ax,ay,az,gx,gy,gz,timestamp
```

**Converted Units:**
- **Accelerometer**: g-force (±2g range)
- **Gyroscope**: degrees/second (±250°/s range)
- **Timestamp**: milliseconds since recording start

### Marketplace Integration
- Each recording session becomes a purchasable dataset
- Contributors earn Motion Points for consistent recording
- Buyers download clean CSV files with full provenance
- Smart contracts handle automated royalty distribution

## 🔍 BLE Configuration

- **Service UUID**: `12345678-1234-1234-1234-1234567890ab`
- **Characteristic UUID**: `abcd1234-5678-90ab-cdef-1234567890ab`
- **Device Name**: `Kinetic_IMU_Sensor`

## 🎨 Design System

Kinetic uses a **calm, ethical, human-centered** design language:

### Colors (OKLCH → Hex)
- **Background**: `#ffffff` (Pure white)
- **Foreground**: `#252525` (Dark gray)  
- **Primary**: `#343434` (Darker gray)
- **Chart Palette**: Amber, Blue, Indigo, Lime, Orange

### Voice & Tone
- **Warm & friendly**: "Welcome back ✨" 
- **No pressure**: "No stress. No alarms. No push."
- **Empowering**: "Your data. Your control. 🌿"
- **Ethical**: "We believe ethical AI starts with informed contributors 💙"

### Key Principles
- Use short lines, avoid jargon
- Encourage gently, never command
- Assume users are thoughtful & smart
- Focus on contribution, not extraction

## 📱 Platform Support

### Android
- Requires Android 6.0+ (API 23+)
- Location permissions needed for BLE scanning
- Different permissions for Android 12+ vs earlier versions

### iOS
- Requires iOS 13.0+
- Bluetooth permissions handled automatically
- Background BLE works for limited time

## 🏗️ Project Structure

```
kinetic/
├── kineticV1/                 # React Native mobile app
│   ├── app/                   # Expo Router screens
│   ├── components/            # Reusable UI components
│   ├── hooks/                 # Custom hooks (BLE, wallet)
│   ├── services/              # API and blockchain services
│   └── types/                 # TypeScript definitions
├── web/                       # Next.js web dashboard
│   ├── app/                   # App Router pages & API routes
│   ├── components/            # UI components
│   ├── database/              # Supabase migrations
│   ├── lib/                   # Utilities and configurations
│   └── types/                 # Shared type definitions
├── contracts/                 # Smart contracts
│   ├── contracts/             # Solidity contracts
│   ├── scripts/               # Deployment scripts
│   ├── test/                  # Contract tests
│   └── sketch.ino             # ESP32-C3 firmware
├── hardware/                  # Hardware design files
│   ├── kinetic.step           # 3D CAD model (STEP format)
│   ├── kinetic.stl            # 3D printable STL file
│   ├── kinetic Drawing v1.pdf # Technical drawings
│   └── README.md              # Hardware documentation
└── DesignDocs/               # Specifications and copywriting
```

### Key Components

**Mobile App:**
- `useBLE.ts`: BLE lifecycle & streaming
- `SmartContractService.ts`: Blockchain interactions
- `DatasetCard.tsx`: Marketplace UI components

**Web Dashboard:**
- `app/api/`: Next.js API routes for data management
- `database/`: Supabase schema and migrations
- `lib/supabase.ts`: Database client configuration

**Contracts:**
- `KineticDatasetLicenses.sol`: Main NFT contract
- `deploy.js`: Deployment automation

## 🐛 Troubleshooting

### Mobile App Issues

**"No devices found"**
- Ensure ESP32-C3 is powered and running BLE firmware
- Check location permissions are granted (Android)
- Verify Bluetooth is enabled
- Try moving closer to the device

**"Connection failed"**  
- Verify UUIDs match between app and Arduino code
- Restart both phone and ESP32-C3 device
- Ensure device isn't connected to another app
- Check BLE service is advertising correctly

**"App crashes on connect"**
- Use development build (not Expo Go)
- Verify all Bluetooth permissions are granted
- Check that New Architecture is disabled in Expo config

### Web Dashboard Issues

**"Database connection failed"**
- Verify Supabase URL and anon key in `.env.local`
- Check network connectivity
- Ensure Supabase project is active

**"Smart contract errors"**
- Verify contract address and network configuration
- Check wallet has sufficient gas
- Ensure private key is correctly formatted

### Hardware Issues

**"No BLE signal"**
- Check ESP32-C3 power supply (3.3V stable)
- Verify MPU6050 wiring connections
- Upload latest firmware from `contracts/sketch.ino`
- Check serial monitor for error messages

### Debug Mode
Enable detailed logging:
- Mobile: Modify `hooks/useBLE.ts` console.log statements
- Web Dashboard: Set `NODE_ENV=development` for verbose API logs
- Contracts: Use `npx hardhat node` for local blockchain testing

## 🌟 Why Kinetic Matters

**The Problem**: Modern AI systems need high-quality human motion data, but today's data is fragmented, poorly labeled, and disconnected from the humans who create it.

**Our Solution**: A complete motion intelligence pipeline that:
- ✨ **Empowers contributors** with data ownership and transparent rewards
- 🔬 **Serves researchers** with clean, structured, verifiable datasets  
- 🤖 **Enables AI builders** to create better embodied intelligence
- 🌍 **Builds ethical infrastructure** for the future of human-AI collaboration

### Use Cases
- **Robotics Training**: Hand manipulation and dexterous control
- **Embodied AI**: Natural gesture recognition and response
- **XR Interfaces**: Intuitive finger-based interactions
- **Biomechanics Research**: Movement analysis and rehabilitation
- **Human-Machine Interfaces**: Next-generation control systems

### Impact
*"Turn human motion into verifiable, usable intelligence — owned by the humans who generate it."*

Real humans. Real motion. Real intelligence.

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

We welcome contributions to:
- **BLE stability** and connection management
- **Data visualization** and real-time charts  
- **Smart contract** security and optimization
- **UX improvements** following our design principles
- **Hardware integration** and sensor support

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 🙏 Acknowledgments

Built with ❤️ for the Kinetic ecosystem and the future of ethical AI.

Special thanks to:
- **Contributors** who share their motion data to advance AI research
- **Open source community** for the incredible tools that make this possible
- **Researchers and developers** building the next generation of embodied intelligence

---

**Ready to contribute your motion to the future of AI?** 

[Get Started](#-quick-start) • [Join Community](https://discord.gg/kinetic) • [Documentation](./docs/)