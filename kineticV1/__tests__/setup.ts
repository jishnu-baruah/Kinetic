/**
 * Jest setup file for React Native testing
 */

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
    clear: jest.fn(() => Promise.resolve()),
    getAllKeys: jest.fn(() => Promise.resolve([])),
    multiGet: jest.fn(() => Promise.resolve([])),
    multiSet: jest.fn(() => Promise.resolve()),
    multiRemove: jest.fn(() => Promise.resolve()),
}));

// Mock React Native modules that aren't available in Jest
jest.mock('react-native', () => ({
    Platform: {
        OS: 'ios',
        select: jest.fn((obj) => obj.ios || obj.default),
    },
    Dimensions: {
        get: jest.fn(() => ({ width: 375, height: 812 })),
    },
    Alert: {
        alert: jest.fn(),
    },
}));

// Mock Expo modules
jest.mock('expo-constants', () => ({
    default: {
        expoConfig: {
            extra: {
                API_URL: 'http://localhost:3000',
            },
        },
    },
}));

// Mock console methods to reduce noise in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
    console.error = jest.fn();
    console.warn = jest.fn();
});

afterAll(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
});