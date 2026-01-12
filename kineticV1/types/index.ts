// Core Data Types

export interface User {
    id: string;
    walletAddress: string;
    alias?: string;
    createdAt: Date;
    preferences: UserPreferences;
    // Privy compatibility
    wallet?: {
        address: string;
        chainType?: string;
        connectorType?: string;
    };
    linked_accounts?: Array<{
        type: string;
        address?: string;
        email?: string;
    }>;
}

export interface UserPreferences {
    dailyGoalTarget: number;
    notifications: NotificationSettings;
    theme: 'light' | 'dark' | 'system';
    dataSharing: DataSharingSettings;
}

export interface NotificationSettings {
    dailyReminders: boolean;
    streakReminders: boolean;
    goalAchievements: boolean;
    newFeatures: boolean;
}

export interface DataSharingSettings {
    allowAnonymousSharing: boolean;
    allowResearchUse: boolean;
    allowCommercialUse: boolean;
}

export interface MotionSession {
    id: string;
    userId: string;
    hand: 'left' | 'right';
    finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
    position?: 'proximal' | 'middle' | 'distal';
    duration: number; // seconds
    quality: number; // 1-5 stars
    pointsEarned: number;
    recordedAt: Date;
    data: IMUData[];
    notes?: string;
    tags?: string[];
    actionType?: ActionType; // New field for action type selection
    dataSource?: 'ring' | 'phone'; // New field for data source
}

export interface ActionType {
    id: string;
    name: string;
    description: string;
    category: 'common' | 'custom' | 'legacy';
    icon: string;
}

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface IMUData {
    timestamp: number | string; // Allow both number and string for backward compatibility
    accelerometer: {
        x: number;
        y: number;
        z: number;
    };
    gyroscope: {
        x: number;
        y: number;
        z: number;
    };
    // Extended properties for compatibility with existing BLE implementation
    raw?: {
        ax: number;
        ay: number;
        az: number;
        gx: number;
        gy: number;
        gz: number;
    };
    rawData?: string;
    isStale?: boolean;
    lastUpdateTime?: number;
}

export interface GamificationData {
    totalPoints: number;
    currentStreak: number;
    longestStreak: number;
    lastActivityDate: Date;
    badges: Badge[];
    goals: Goal[];
}

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlockedAt?: Date;
    progress?: number;
    maxProgress?: number;
}

export interface Goal {
    id: string;
    type: 'daily' | 'weekly' | 'milestone';
    target: number;
    current: number;
    description: string;
    pointsReward: number;
    completedAt?: Date;
}

export interface UserStats {
    totalSessions: number;
    totalMinutes: number;
    currentStreak: number;
    longestStreak: number;
}

export interface DailyGoal {
    target: number;
    completed: number;
    type: 'sessions' | 'minutes';
}

// Device Integration Types

export interface DeviceStatus {
    connected: boolean;
    deviceId?: string;
    deviceName?: string;
    batteryLevel?: number;
    signalStrength?: number;
    lastSeen?: Date;
}

export interface BLEService {
    connect: (deviceId: string) => Promise<boolean>;
    disconnect: () => Promise<void>;
    startRecording: () => Promise<void>;
    stopRecording: () => Promise<IMUData[]>;
    getDeviceStatus: () => DeviceStatus;
    onDataReceived: (callback: (data: IMUData) => void) => void;
}

// Navigation Types

export interface TabConfig {
    name: string;
    title: string;
    icon: {
        focused: string;
        unfocused: string;
    };
    component: React.ComponentType;
}

export interface DrawerSection {
    title: string;
    items: DrawerItem[];
}

export interface DrawerItem {
    label: string;
    icon: string;
    route: string;
    badge?: number;
}

// Component Props Types

export interface TabNavigatorProps {
    initialRouteName?: string;
    screenOptions?: any; // Will be typed more specifically when implementing
}

export interface DrawerNavigatorProps {
    drawerContent?: React.ComponentType;
    screenOptions?: any; // Will be typed more specifically when implementing
}

export interface HomeScreenProps {
    user: User;
    dailyGoal: DailyGoal;
    recentActivity: MotionSession[];
}

export interface RecordingFlowProps {
    onSessionComplete: (session: MotionSession) => void;
    onCancel: () => void;
}

export interface RecordingFlowState {
    step: 'device' | 'metadata' | 'calibration' | 'recording' | 'save';
    deviceStatus: DeviceStatus;
    sessionMetadata: SessionMetadata;
    recordingData: IMUData[];
}

export interface SessionMetadata {
    hand: 'left' | 'right';
    finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
    position?: 'proximal' | 'middle' | 'distal';
    tags?: string[];
    actionType?: ActionType; // New field for action type selection
    dataSource?: 'ring' | 'phone'; // New field for data source selection
}

export interface MovementsScreenProps {
    sessions: MotionSession[];
    stats: UserStats;
    onSessionSelect: (session: MotionSession) => void;
}

export interface RewardsScreenProps {
    points: number;
    streak: StreakData;
    badges: Badge[];
    goals: Goal[];
}

export interface StreakData {
    current: number;
    longest: number;
    lastActivityDate: Date;
}

// UI Component Props Types

export interface StatusCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: string;
    color?: 'primary' | 'accent' | 'success' | 'warning';
    onPress?: () => void;
}

export interface ProgressRingProps {
    progress: number; // 0-1
    size: number;
    strokeWidth: number;
    color: string;
    backgroundColor?: string;
    children?: React.ReactNode;
}

export interface SessionCardProps {
    session: MotionSession;
    onPress: () => void;
    showDetails?: boolean;
}

// Connection status enum
export enum ConnectionStatus {
    DISCONNECTED = 'disconnected',
    CONNECTING = 'connecting',
    CONNECTED = 'connected',
    ERROR = 'error'
}

// Theme types
export interface ThemeColors {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    success: string;
    warning: string;
    error: string;
}

export interface Theme {
    colors: ThemeColors;
    spacing: {
        xs: number;
        sm: number;
        md: number;
        lg: number;
        xl: number;
    };
    typography: {
        h1: any;
        h2: any;
        h3: any;
        body: any;
        caption: any;
    };
}