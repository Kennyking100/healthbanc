// Mock asset files BEFORE other mocks
jest.mock('@/assets/sounds/alarm.mp3', () => 'mock-alarm.mp3');
jest.mock('@/assets/sounds/mixkit-classic-alarm-995.wav', () => 'mock-gentle.wav');
jest.mock('@/assets/sounds/mixkit-morning-clock-alarm-1003.wav', () => 'mock-loud.wav');
jest.mock('@/assets/sounds/mixkit-rooster-crowing-in-the-morning-2462.wav', () => 'mock-notification.wav');

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
    getAllKeys: jest.fn(),
    multiGet: jest.fn(),
    multiSet: jest.fn(),
    multiRemove: jest.fn(),
}));

// Mock Notifee
jest.mock('@notifee/react-native', () => ({
    __esModule: true,
    default: {
        createTriggerNotification: jest.fn(),
        cancelNotification: jest.fn(),
        cancelTriggerNotification: jest.fn(),
        cancelAllNotifications: jest.fn(),
        cancelAllTriggerNotifications: jest.fn(),
        getTriggerNotifications: jest.fn(),
        getNotificationSettings: jest.fn(),
        requestPermission: jest.fn(),
        openAlarmPermissionSettings: jest.fn(),
        isBatteryOptimizationEnabled: jest.fn(),
        createChannel: jest.fn(),
        getChannels: jest.fn(),
        onForegroundEvent: jest.fn(),
    },
    AndroidImportance: {
        HIGH: 4,
        DEFAULT: 3,
    },
    AndroidVisibility: {
        PUBLIC: 1,
    },
    AndroidCategory: {
        ALARM: 'alarm',
    },
    AuthorizationStatus: {
        AUTHORIZED: 1,
        DENIED: 0,
        PROVISIONAL: 2,
    },
    AndroidNotificationSetting: {
        ENABLED: 1,
        DISABLED: 0,
    },
    TriggerType: {
        TIMESTAMP: 1,
    },
    RepeatFrequency: {
        HOURLY: 0,
        DAILY: 1,
        WEEKLY: 2,
    },
    EventType: {
        DELIVERED: 1,
        ACTION_PRESS: 2,
        DISMISSED: 3,
    },
}));

// Mock expo-av
jest.mock('expo-av', () => ({
    Audio: {
        Sound: {
            createAsync: jest.fn(),
        },
        setAudioModeAsync: jest.fn(),
    },
}));

// Mock React Native Platform
jest.mock('react-native', () => {
    return {
        Platform: {
            OS: 'ios',
            select: jest.fn((obj) => obj.ios || obj.default),
        },
        NativeModules: {
            AlarmManager: {
                scheduleAlarm: jest.fn(),
                cancelAlarm: jest.fn(),
                canScheduleExactAlarms: jest.fn(() => Promise.resolve(true)),
            },
        },
        Alert: {
            alert: jest.fn(),
        },
        Linking: {
            openSettings: jest.fn(() => Promise.resolve()),
            openURL: jest.fn(() => Promise.resolve()),
        },
        AppState: {
            currentState: 'active',
            addEventListener: jest.fn(() => ({
                remove: jest.fn(),
            })),
            removeEventListener: jest.fn(),
        },
    };
});

// Mock API
jest.mock('@/utils/api', () => ({
    __esModule: true,
    default: {
        post: jest.fn(),
        patch: jest.fn(),
        delete: jest.fn(),
    },
}));

// Mock format utility
jest.mock('@/utils/format', () => ({
    formatTime: jest.fn((date) => new Date(date).toISOString()),
}));

// Asset files are mocked via moduleNameMapper in jest.config.js

// Silence console warnings in tests
global.console = {
    ...console,
    warn: jest.fn(),
    error: jest.fn(),
};

