# Kinetic App Navigation Setup

This document outlines the enhanced navigation structure and core interfaces that have been implemented for the Kinetic app.

## Navigation Structure

### Primary Navigation (Bottom Tabs)
- **Home**: Dashboard with daily goals and recent activity
- **Record**: Motion data recording interface
- **My Movements**: Session history and statistics
- **Rewards**: Points, streaks, and badges
- **Profile**: Identity management and settings (includes wallet functionality)

### Secondary Navigation (Drawer Menu)
Organized into logical sections:

#### Core
- Home, Record, My Movements, Rewards, Profile (mirrors main tabs)

#### Data & Exports
- Data Archive
- Export Data

#### Privacy & Trust
- Privacy Controls
- Data Transparency

#### Learn
- About Motion AI
- How It Works

#### Support
- Help & FAQ
- Contact Support

#### System
- Settings
- About App

### Modal Navigation
- Recording Flow: Multi-step recording process
- Session Detail: Detailed session information
- Device Setup: BLE device connection and setup

## TypeScript Interfaces

### Core Data Models
- `User`: User identity and preferences
- `MotionSession`: Recorded motion data sessions
- `IMUData`: Sensor data structure (backward compatible)
- `GamificationData`: Points, streaks, badges
- `DeviceStatus`: BLE device connection status

### Component Props
- Navigation component props for tabs and drawer
- Screen component props for all major screens
- UI component props for reusable elements

### Context Types
- `AppState`: Global application state
- `ThemeContextType`: Design system and theming

## Context Providers

### AppProvider
Global state management using React Context and useReducer:
- User data management
- Session storage and manipulation
- Gamification data
- Error handling

### KineticThemeProvider
Design system management:
- Dark theme colors (based on STYLE.md)
- Typography scale
- Spacing system

## Data Persistence

### AsyncStorage Integration
- `SessionStorage`: Motion session data persistence
- `GamificationStorage`: Points, streaks, badges storage
- `PreferencesStorage`: User preferences and settings
- `StorageUtils`: Data export and management utilities

## File Structure

```
app/
├── _layout.tsx (Root with providers)
├── (tabs)/ (Primary navigation)
│   ├── _layout.tsx
│   ├── index.tsx (Home)
│   ├── record.tsx
│   ├── movements.tsx
│   ├── rewards.tsx
│   └── profile.tsx
├── drawer/ (Secondary navigation)
│   ├── _layout.tsx
│   └── [drawer screens]
└── modals/ (Modal screens)
    ├── _layout.tsx
    └── [modal screens]

contexts/
├── AppContext.tsx (Global state)
└── ThemeContext.tsx (Design system)

types/
└── index.ts (All TypeScript interfaces)

utils/
└── storage.ts (Data persistence utilities)
```

## Requirements Addressed

- **Requirement 1.1**: Bottom tab bar with exactly 5 tabs ✅
- **Requirement 2.1**: Drawer menu accessible via hamburger icon ✅
- **Requirement 8.1**: Consistent design system implementation ✅

## Next Steps

The navigation structure and core interfaces are now in place. Future tasks will implement:
1. Home screen dashboard functionality
2. Recording flow with BLE integration
3. Session history and management
4. Gamification system
5. Profile and settings screens
6. Visual design system consistency
7. Data integration and state management

## Backward Compatibility

All existing BLE functionality has been preserved:
- IMUData interface extended to support existing timestamp formats
- BLE constants and enums re-exported from new types system
- Existing components can continue to work without modification