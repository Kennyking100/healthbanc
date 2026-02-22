import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {
    AndroidImportance,
    TimestampTrigger,
    TriggerType,
    RepeatFrequency,
    AndroidVisibility,
    AndroidCategory,
    AuthorizationStatus,
    TriggerNotification,
    AndroidNotificationSetting,
    EventType,
    Event
} from '@notifee/react-native';
import { Platform, Alert, Linking, NativeModules, AppState, AppStateStatus } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import api from '@/utils/api';
import { formatTime } from '@/utils/format';

// Import or define alarm manager
const { AlarmManager } = NativeModules;

// API request types
interface SetReminderRequest {
    label: string;
    description?: string;
    time: string;
    reminderDate: string;
    frequency: number;
    shouldNotify: boolean;
}

interface EditReminderRequest {
    reminderId: string;
    label?: string;
    description?: string;
    time?: string;
    reminderDate?: string;
    frequency?: number;
    shouldNotify?: boolean;
}

// Custom error type for reminder operations
export class ReminderError extends Error {
    code: string;

    constructor(message: string, code: string) {
        super(message);
        this.name = 'ReminderError';
        this.code = code;
    }
}

// Centralized error message system for user-friendly error messages
export const ReminderErrorMessages = {
    // Authentication errors
    NO_USER_LOGGED_IN: 'Please log in to create reminders.',

    // Permission errors
    NOTIFICATION_PERMISSION_REQUIRED: 'Notification permissions are required to create reminders. Please enable notifications in Settings.',
    ALARM_PERMISSION_REQUIRED: 'Alarm permissions are required to set alarms. Please enable exact alarm permissions in Settings.',
    NOTIFICATION_PERMISSION_DENIED: 'Notifications are disabled. Please enable notifications for this app in Settings to receive reminders.',
    ALARM_PERMISSION_DENIED: 'Exact alarm permission is required. Please enable it in Settings and try again.',

    // Scheduling errors
    SCHEDULE_FAILED: 'We couldn\'t schedule your reminder. Please try again.',
    SCHEDULE_FAILED_ALARM: 'We couldn\'t schedule your alarm. Please check your alarm permissions and try again.',
    SCHEDULE_FAILED_NOTIFICATION: 'We couldn\'t schedule your reminder notification. Please check your notification permissions and try again.',
    NOTIFICATION_SCHEDULE_FAILED: 'We couldn\'t schedule your reminder notification. Please try again.',

    // Date/time errors
    PAST_ONE_TIME: 'The selected time is in the past. Please choose a future time for one-time reminders.',
    PAST_DATE: 'The selected date is in the past. Please choose a future date.',

    // Battery optimization
    BATTERY_OPTIMIZATION: 'Battery optimization may prevent reliable alarms. Please disable battery optimization for this app in Settings to ensure alarms work correctly.',

    // General errors
    REMINDER_NOT_FOUND: 'Reminder not found. It may have been deleted.',
    REMINDER_UPDATE_FAILED: 'Failed to update reminder. Please try again.',
    REMINDER_DELETE_FAILED: 'Failed to delete reminder. Please try again.',
    REMINDER_SAVE_FAILED: 'Failed to save reminder. Please check your connection and try again.',

    // Scheduling state errors
    REMINDER_SAVED_BUT_NOT_SCHEDULED_ALARM: 'Reminder saved, but alarm scheduling failed. Please check your alarm permissions in Settings and try scheduling again.',
    REMINDER_SAVED_BUT_NOT_SCHEDULED_NOTIFICATION: 'Reminder saved, but notification scheduling failed. Please check your notification permissions in Settings and try scheduling again.',

    // Validation errors
    VALIDATION_ERROR: 'Please check your input and try again.',
} as const;

export type ReminderErrorCode = keyof typeof ReminderErrorMessages;

/**
 * Gets a user-friendly error message for a given error code
 * Falls back to a generic message if code is not found
 */
export const getReminderErrorMessage = (code: string, context?: { isAlarm?: boolean }): string => {
    // Handle specific context-based messages
    if (code === 'SCHEDULE_FAILED') {
        return context?.isAlarm
            ? ReminderErrorMessages.SCHEDULE_FAILED_ALARM
            : ReminderErrorMessages.SCHEDULE_FAILED_NOTIFICATION;
    }

    // Return mapped message or fallback
    return ReminderErrorMessages[code as ReminderErrorCode] ||
        `An error occurred: ${code}. Please try again.`;
};

/**
 * Creates a ReminderError with a user-friendly message
 */
export const createReminderError = (code: string, context?: { isAlarm?: boolean }): ReminderError => {
    const message = getReminderErrorMessage(code, context);
    return new ReminderError(message, code);
};

// API endpoints
const REMINDER_ENDPOINTS = {
    SET_REMINDER: '/Reminder/SetReminder',
    EDIT_REMINDER: '/Reminder/Edit',
    DELETE_REMINDER: '/Reminder/Delete',
};

// API functions
const reminderApi = {
    setReminder: async (reminder: SetReminderRequest) => {
        const response = await api.post(REMINDER_ENDPOINTS.SET_REMINDER, reminder);
        return response.data;
    },

    editReminder: async ({ reminderId, reminder }: { reminderId: string; reminder: EditReminderRequest }) => {
        const response = await api.patch(REMINDER_ENDPOINTS.EDIT_REMINDER, {
            ...reminder,
            reminderId, // Put reminderId after spread to ensure it takes precedence
            shouldNotify: reminder?.shouldNotify ?? true
        });
        return response.data;
    },

    deleteReminder: async (reminderId: string) => {
        const response = await api.delete(REMINDER_ENDPOINTS.DELETE_REMINDER, {
            data: { reminderId }
        });
        return response.data;
    }
};

class SoundManager {
    private sounds: { [key: string]: Audio.Sound } = {};
    private currentPlayingSound: Audio.Sound | null = null;
    private soundInterval: NodeJS.Timeout | null = null;
    private fadeTimeout: NodeJS.Timeout | null = null;
    private initialized: boolean = false;
    private initializationPromise: Promise<boolean> | null = null;
    private isInitializing: boolean = false;
    private appStateSubscription: any = null;
    private lastUsedTime: { [key: string]: number } = {};
    private readonly SOUND_UNLOAD_TIMEOUT = 5 * 60 * 1000; // 5 minutes of inactivity before unloading
    private cleanupInterval: NodeJS.Timeout | null = null;

    constructor() {
        // Start initialization immediately but don't block constructor
        this.initializationPromise = this.initialize();
        // Set up app state listeners for cleanup
        this.setupAppStateListeners();
        // Set up periodic cleanup
        this.startCleanupInterval();
    }

    private async initialize(): Promise<boolean> {
        // Prevent multiple simultaneous initialization attempts
        if (this.isInitializing && this.initializationPromise) {
            return this.initializationPromise;
        }

        if (this.initialized) {
            return true;
        }

        this.isInitializing = true;

        try {
            await this.initializeSounds();
            this.initialized = true;
            this.isInitializing = false;
            console.log('SoundManager initialized successfully');
            return true;
        } catch (error) {
            console.error('Failed to initialize SoundManager:', error);
            this.isInitializing = false;
            return false;
        }
    }

    /**
     * Ensures SoundManager is initialized before use.
     * This method is safe to call multiple times and will wait for ongoing initialization.
     * @returns Promise that resolves to true if initialized successfully, false otherwise
     */
    private async ensureInitialized(): Promise<boolean> {
        if (this.initialized) {
            return true;
        }

        // If initialization is in progress, wait for it
        if (this.isInitializing && this.initializationPromise) {
            try {
                return await this.initializationPromise;
            } catch (error) {
                console.error('Error waiting for initialization:', error);
                // If waiting failed, try to initialize again
                this.initializationPromise = this.initialize();
                return await this.initializationPromise;
            }
        }

        // Start new initialization if not already in progress
        if (!this.initializationPromise) {
            this.initializationPromise = this.initialize();
        }

        try {
            return await this.initializationPromise;
        } catch (error) {
            console.error('Failed to ensure SoundManager initialization:', error);
            return false;
        }
    }
    // Sound file mappings - sounds will be loaded lazily when needed
    // Note: 'custom' is not included as it uses customSoundPath from the reminder
    // 'notification' is included for notification sounds but not part of AlarmTone
    private readonly soundFiles: Record<Exclude<AlarmTone, 'custom'> | 'notification', any> = {
        'default': require('@/assets/sounds/alarm.mp3'),
        'gentle': require('@/assets/sounds/mixkit-classic-alarm-995.wav'),
        'loud': require('@/assets/sounds/mixkit-morning-clock-alarm-1003.wav'),
        'notification': require('@/assets/sounds/mixkit-rooster-crowing-in-the-morning-2462.wav'),
        'alarm': require('@/assets/sounds/alarm.mp3')
    };

    private async initializeSounds() {
        console.log('Initializing sound system (lazy loading enabled)...');

        try {
            console.log('Setting audio mode...');
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
                interruptionModeIOS: 1, // DO_NOT_MIX
                interruptionModeAndroid: 1, // DO_NOT_MIX
            });

            // Don't preload all sounds - they will be loaded on demand
            // This saves memory and improves startup time
            console.log('Sound system initialized (sounds will load on demand)');
        } catch (error) {
            console.error('Error initializing sound system:', error);
        }
    }

    private onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
        if (status.isLoaded) {
            console.log('Sound playback status:', {
                isPlaying: status.isPlaying,
                isLoaded: status.isLoaded,
                durationMillis: status.durationMillis,
                positionMillis: status.positionMillis,
                rate: status.rate,
                volume: status.volume,
            });
        }
    };

    async playAlarmSound(tone: AlarmTone = 'default', duration: number = 60): Promise<void> {
        console.log(`Attempting to play alarm sound: ${tone}`);

        const isInitialized = await this.ensureInitialized();
        if (!isInitialized) {
            console.error('SoundManager not initialized, cannot play sound');
            return;
        }
        await this.stopAllSounds();

        // Lazy load the sound if needed
        // Handle 'custom' tone by falling back to 'default' (custom sounds use customSoundPath)
        const soundKey: Exclude<AlarmTone, 'custom'> = (tone === 'custom' ? 'default' : tone) || 'default';
        const soundSource = this.soundFiles[soundKey] || this.soundFiles['default'];
        const sound = await this.loadSoundIfNeeded(soundKey, soundSource);

        if (!sound) {
            console.error(`Sound not found or failed to load for tone: ${tone}`);
            return;
        }

        this.currentPlayingSound = sound;

        try {
            console.log('Setting up sound playback...');
            await sound.setIsLoopingAsync(true);
            await sound.setVolumeAsync(1.0);
            await sound.setPositionAsync(0);

            console.log('Starting sound playback...');
            const playbackStatus = await sound.playAsync();
            console.log('Playback started:', playbackStatus);

            // Stop after duration
            if (duration > 0) {
                console.log(`Setting up auto-stop after ${duration} seconds`);
                this.soundInterval = setTimeout(() => {
                    this.fadeOutAndStop();
                }, duration * 1000);
            }
        } catch (error) {
            console.error('Failed to play alarm sound:', error);
            this.retryPlaySound(tone);
        }
    }

    private async retryPlaySound(tone: AlarmTone, retryCount: number = 0): Promise<void> {
        console.log(`Retrying sound playback (attempt ${retryCount + 1})`);
        if (retryCount >= 3) {
            console.error('Max retry attempts reached');
            return;
        }

        const timeoutId = setTimeout(async () => {
            // Lazy load the sound if needed
            // Handle 'custom' tone by falling back to 'default' (custom sounds use customSoundPath)
            const soundKey: Exclude<AlarmTone, 'custom'> = (tone === 'custom' ? 'default' : tone) || 'default';
            const soundSource = this.soundFiles[soundKey] || this.soundFiles['default'];
            const sound = await this.loadSoundIfNeeded(soundKey, soundSource);

            if (sound) {
                try {
                    console.log('Retrying sound playback...');
                    await sound.setPositionAsync(0);
                    const playbackStatus = await sound.playAsync();
                    console.log('Retry playback started:', playbackStatus);
                } catch (error) {
                    console.error('Retry playback failed:', error);
                    this.retryPlaySound(tone, retryCount + 1);
                }
            }
        }, 1000);

        // Store timeout ID for potential cleanup (though it will complete quickly)
        // In a production app, you might want to track these for cleanup
    }

    private async fadeOutAndStop(): Promise<void> {
        if (!this.currentPlayingSound) return;

        let volume = 1.0;
        const fadeStep = 0.1;
        const fadeInterval = 200;

        this.fadeTimeout = setInterval(async () => {
            volume -= fadeStep;
            if (volume <= 0) {
                volume = 0;
                await this.stopAllSounds();
                if (this.fadeTimeout) {
                    clearInterval(this.fadeTimeout);
                    this.fadeTimeout = null;
                }
            } else {
                try {
                    await this.currentPlayingSound?.setVolumeAsync(volume);
                } catch (error) {
                    console.error('Error fading out sound:', error);
                }
            }
        }, fadeInterval);
    }

    async stopAllSounds(): Promise<void> {
        console.log('Stopping all sounds...');
        if (this.currentPlayingSound) {
            try {
                console.log('Stopping current sound...');
                await this.currentPlayingSound.stopAsync();
                await this.currentPlayingSound.setIsLoopingAsync(false);
                console.log('Sound stopped successfully');
            } catch (error) {
                console.error('Error stopping sound:', error);
            }
            this.currentPlayingSound = null;
        }

        if (this.soundInterval) {
            clearTimeout(this.soundInterval);
            this.soundInterval = null;
        }

        if (this.fadeTimeout) {
            clearInterval(this.fadeTimeout);
            this.fadeTimeout = null;
        }
    }

    async playNotificationSound(): Promise<void> {
        console.log('Playing notification sound...');

        const isInitialized = await this.ensureInitialized();
        if (!isInitialized) {
            console.error('SoundManager not initialized, cannot play notification sound');
            return;
        }

        // Lazy load the notification sound if needed
        const sound = await this.loadSoundIfNeeded('notification', this.soundFiles['notification']);

        if (sound) {
            try {
                await sound.setIsLoopingAsync(false);
                await sound.setVolumeAsync(0.8);
                await sound.setPositionAsync(0);
                const playbackStatus = await sound.playAsync();
                console.log('Notification sound playback started:', playbackStatus);
            } catch (error) {
                console.error('Error playing notification sound:', error);
            }
        } else {
            console.error('Notification sound not found or failed to load');
        }
    }

    async release(): Promise<void> {
        console.log('Releasing sound resources...');
        await this.stopAllSounds();

        // Clear cleanup interval
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }

        // Unload all sounds
        for (const [key, sound] of Object.entries(this.sounds)) {
            try {
                console.log(`Unloading sound: ${key}`);
                await sound.unloadAsync();
                console.log(`Successfully unloaded sound: ${key}`);
            } catch (error) {
                console.error(`Error unloading sound ${key}:`, error);
            }
        }

        this.sounds = {};
        this.lastUsedTime = {};

        // Reset initialization state so it can be reinitialized if needed
        this.initialized = false;
        this.initializationPromise = null;
        this.isInitializing = false;
    }

    /**
     * Explicitly initialize the SoundManager.
     * Safe to call multiple times - will wait for ongoing initialization if in progress.
     * @returns Promise that resolves to true if initialized successfully
     */
    async initializeExplicit(): Promise<boolean> {
        return await this.ensureInitialized();
    }

    /**
     * Set up app state listeners to cleanup resources when app goes to background
     */
    private setupAppStateListeners(): void {
        this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'background' || nextAppState === 'inactive') {
                console.log('App going to background, cleaning up sound resources...');
                // Stop all sounds when app goes to background
                this.stopAllSounds().catch(error => {
                    console.error('Error stopping sounds on background:', error);
                });
                // Unload sounds that haven't been used recently to free memory
                this.unloadUnusedSounds().catch(error => {
                    console.error('Error unloading unused sounds:', error);
                });
            } else if (nextAppState === 'active') {
                console.log('App coming to foreground, sounds will be loaded on demand');
            }
        });
    }

    /**
     * Start periodic cleanup interval to unload unused sounds
     */
    private startCleanupInterval(): void {
        // Run cleanup every 2 minutes
        this.cleanupInterval = setInterval(() => {
            this.unloadUnusedSounds().catch(error => {
                console.error('Error in periodic cleanup:', error);
            });
        }, 2 * 60 * 1000);
    }

    /**
     * Unload sounds that haven't been used recently
     */
    private async unloadUnusedSounds(): Promise<void> {
        const now = Date.now();
        const soundsToUnload: string[] = [];

        for (const [key, lastUsed] of Object.entries(this.lastUsedTime)) {
            // Don't unload if currently playing
            if (this.currentPlayingSound === this.sounds[key]) {
                continue;
            }

            // Unload if not used in the timeout period
            if (now - lastUsed > this.SOUND_UNLOAD_TIMEOUT) {
                soundsToUnload.push(key);
            }
        }

        for (const key of soundsToUnload) {
            try {
                const sound = this.sounds[key];
                if (sound) {
                    console.log(`Unloading unused sound: ${key}`);
                    await sound.unloadAsync();
                    delete this.sounds[key];
                    delete this.lastUsedTime[key];
                    console.log(`Successfully unloaded sound: ${key}`);
                }
            } catch (error) {
                console.error(`Error unloading sound ${key}:`, error);
            }
        }
    }

    /**
     * Mark a sound as used (updates last used timestamp)
     */
    private markSoundAsUsed(key: string): void {
        this.lastUsedTime[key] = Date.now();
    }

    /**
     * Lazy load a sound if it's not already loaded
     */
    private async loadSoundIfNeeded(key: string, source: any): Promise<Audio.Sound | null> {
        // If sound is already loaded, mark as used and return it
        if (this.sounds[key]) {
            this.markSoundAsUsed(key);
            return this.sounds[key];
        }

        // Load the sound
        try {
            console.log(`Lazy loading sound: ${key}`);
            const { sound } = await Audio.Sound.createAsync(
                source,
                { shouldPlay: false },
                this.onPlaybackStatusUpdate
            );
            this.sounds[key] = sound;
            this.markSoundAsUsed(key);
            console.log(`Successfully loaded sound: ${key}`);
            return sound;
        } catch (error) {
            console.error(`Error loading sound ${key}:`, error);
            return null;
        }
    }

    /**
     * Cleanup all resources including listeners and intervals
     */
    async cleanup(): Promise<void> {
        console.log('Cleaning up SoundManager resources...');

        // Remove app state listener
        if (this.appStateSubscription) {
            this.appStateSubscription.remove();
            this.appStateSubscription = null;
        }

        // Clear cleanup interval
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }

        // Release all sounds
        await this.release();
    }
}

// Global sound manager instance
const soundManager = new SoundManager();

// Operation lock system to prevent race conditions
type OperationType = 'add' | 'update' | 'delete' | 'schedule';
const operationLocks = new Map<string, Promise<void>>();

/**
 * Acquires a lock for an operation on a specific reminder.
 * If a lock already exists, waits for it to complete before proceeding.
 * @param reminderId - The ID of the reminder (or 'add' for new reminders)
 * @param operationType - Type of operation being performed
 * @returns A function to release the lock
 */
const acquireLock = async (reminderId: string, operationType: OperationType): Promise<() => void> => {
    const lockKey = `${reminderId}_${operationType}`;

    // Wait for any existing lock to complete
    const existingLock = operationLocks.get(lockKey);
    if (existingLock) {
        await existingLock;
    }

    // Create a new lock promise
    let releaseLock: () => void;
    const lockPromise = new Promise<void>((resolve) => {
        releaseLock = resolve;
    });

    operationLocks.set(lockKey, lockPromise);

    return () => {
        releaseLock();
        operationLocks.delete(lockKey);
    };
};

/**
 * Checks if a reminder still exists in the store.
 * Used to prevent operations on deleted reminders.
 */
const reminderExists = (reminderId: string, currentUserId: string | null, getState: () => any): boolean => {
    if (!currentUserId) return false;
    const userReminders = getState().allReminders[currentUserId] || [];
    return userReminders.some((r: Reminder) => r.id === reminderId);
};

// Custom trigger type that includes allowWhileIdle
interface CustomTimestampTrigger extends Omit<TimestampTrigger, 'type'> {
    type: TriggerType.TIMESTAMP;
    allowWhileIdle?: boolean;
}

export type ReminderStatus = 'active' | 'inactive' | 'concluded';
export type AlarmTone = 'default' | 'gentle' | 'loud' | 'custom' | 'alarm';

// Extended recurrence types (notifee only supports HOURLY, DAILY, WEEKLY)
// We'll handle MONTHLY and YEARLY as custom recurrence types
export const CustomRepeatFrequency = {
    MONTHLY: 3,
    YEARLY: 4,
} as const;

export type ExtendedRepeatFrequency = RepeatFrequency | typeof CustomRepeatFrequency.MONTHLY | typeof CustomRepeatFrequency.YEARLY | 'none';

export interface Reminder {
    id: string;
    userId: string; // Add user association
    title: string;
    body?: string;
    date: string;
    timezone?: string; // Store timezone info
    recurrence: ExtendedRepeatFrequency;
    interval?: number;
    status: ReminderStatus;
    createdAt: string;
    updatedAt: string;
    enableNotifications?: boolean;
    setAlarm?: boolean;
    alarmTone?: AlarmTone;
    vibrate?: boolean;
    snoozeEnabled?: boolean;
    snoozeDuration?: number; // in minutes
    alarmDuration?: number; // how long alarm rings in seconds
    customSoundPath?: string;
    soundVolume?: number;
    fadeIn?: boolean;
    fadeOut?: boolean;
    continuousSound?: boolean;
    maxAlarmDuration?: number;
    notificationTitle?: string;
    notificationBody?: string;
    notificationSound?: string;
    // Scheduling error tracking
    schedulingError?: string;
    schedulingErrorCode?: string;
    lastSchedulingAttempt?: string;
    retryCount?: number;
}

export interface UserReminderData {
    [userId: string]: Reminder[];
}

interface ReminderStore {
    currentUserId: string | null;
    allReminders: UserReminderData;
    notificationPermissionStatus: AuthorizationStatus | null;
    batteryOptimized: boolean;
    alarmPermissionStatus: boolean;
    // New sound management state
    soundEnabled: boolean;
    globalVolume: number;
    currentlyPlayingAlarm: string | null;
    activeAlarms: Set<string>;

    // User management
    setCurrentUser: (userId: string) => void;
    getCurrentUserReminders: () => Reminder[];

    // Reminder operations
    addReminder: (params: AddReminderParams) => Promise<void>;
    updateReminder: (id: string, reminder: Partial<Reminder>) => Promise<void>;
    removeReminder: (id: string) => Promise<void>;

    // Notification management
    scheduleNotification: (reminder: Reminder) => Promise<boolean>;
    cancelNotification: (id: string) => Promise<void>;
    checkNotificationPermissions: (forceRefresh?: boolean) => Promise<boolean>;
    requestNotificationPermissions: () => Promise<boolean>;
    checkBatteryOptimization: () => Promise<void>;
    refreshPermissionStatuses: () => Promise<void>;

    // Alarm management
    scheduleAlarm: (reminder: Reminder) => Promise<boolean>;
    cancelAlarm: (id: string) => Promise<void>;
    checkAlarmPermissions: (forceRefresh?: boolean) => Promise<boolean>;
    requestAlarmPermissions: () => Promise<boolean>;
    snoozeAlarm: (id: string, snoozeMinutes?: number) => Promise<void>;

    startAlarmSound: (reminder: Reminder) => void;
    stopAlarmSound: (reminderId?: string) => void;
    setSoundEnabled: (enabled: boolean) => void;
    setGlobalVolume: (volume: number) => void;
    testAlarmSound: (tone: AlarmTone) => void;


    // Utility functions
    checkAndUpdateReminders: () => void;
    getActiveReminders: () => Reminder[];
    getNextReminder: () => Reminder | null;
    syncNotifications: () => Promise<void>;
    syncAlarms: () => Promise<void>;
    handleNotificationEvent: (event: Event) => Promise<void>;

    // Add a function to check all scheduled notifications
    checkScheduledNotifications: () => Promise<TriggerNotification[]>;
    // Preview next date (UX)
    computeNextReminderDate: (dateISO: string, recurrence: ExtendedRepeatFrequency, timezone?: string) => string | null;
    // Resync after reboot/time change/app foreground
    resyncSchedules: () => Promise<void>;
    // Retry scheduling for a reminder that previously failed
    retrySchedulingForReminder: (id: string) => Promise<boolean>;
}

export interface AddReminderParams {
    title: string;
    body?: string;
    date: string;
    recurrence: ExtendedRepeatFrequency;
    enableNotifications?: boolean;
    setAlarm?: boolean;
    alarmTone?: AlarmTone;
    vibrate?: boolean;
    snoozeEnabled?: boolean;
    snoozeDuration?: number;
    alarmDuration?: number;
    customSoundPath?: string;
    soundVolume?: number;
    fadeIn?: boolean;
    fadeOut?: boolean;
    continuousSound?: boolean;
    maxAlarmDuration?: number;
}

// Validation constants
const VALIDATION_LIMITS = {
    SNOOZE_DURATION_MIN: 1, // minutes
    SNOOZE_DURATION_MAX: 60, // minutes
    ALARM_DURATION_MIN: 1, // seconds
    ALARM_DURATION_MAX: 3600, // seconds (1 hour)
    MAX_ALARM_DURATION_MIN: 1, // seconds
    MAX_ALARM_DURATION_MAX: 7200, // seconds (2 hours)
    SOUND_VOLUME_MIN: 0,
    SOUND_VOLUME_MAX: 1,
    TITLE_MIN_LENGTH: 1,
    TITLE_MAX_LENGTH: 200,
    BODY_MAX_LENGTH: 1000,
} as const;

// Validation error messages
const VALIDATION_ERRORS = {
    INVALID_DATE: 'Please enter a valid date and time.',
    PAST_DATE_ONE_TIME: 'One-time reminders must be scheduled for a future date and time.',
    INVALID_TITLE: 'Reminder title is required and must be between 1 and 200 characters.',
    INVALID_BODY: 'Reminder description cannot exceed 1000 characters.',
    INVALID_RECURRENCE: 'Invalid recurrence type selected.',
    INVALID_SNOOZE_DURATION: `Snooze duration must be between ${VALIDATION_LIMITS.SNOOZE_DURATION_MIN} and ${VALIDATION_LIMITS.SNOOZE_DURATION_MAX} minutes.`,
    INVALID_ALARM_DURATION: `Alarm duration must be between ${VALIDATION_LIMITS.ALARM_DURATION_MIN} and ${VALIDATION_LIMITS.ALARM_DURATION_MAX} seconds.`,
    INVALID_MAX_ALARM_DURATION: `Maximum alarm duration must be between ${VALIDATION_LIMITS.MAX_ALARM_DURATION_MIN} and ${VALIDATION_LIMITS.MAX_ALARM_DURATION_MAX} seconds.`,
    INVALID_SOUND_VOLUME: `Sound volume must be between ${VALIDATION_LIMITS.SOUND_VOLUME_MIN} and ${VALIDATION_LIMITS.SOUND_VOLUME_MAX}.`,
    INVALID_ALARM_TONE: 'Invalid alarm tone selected.',
} as const;

/**
 * Validates a date string and ensures it's a valid ISO date
 */
const validateDate = (dateString: string, isOneTime: boolean): { valid: boolean; error?: string } => {
    if (!dateString || typeof dateString !== 'string') {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_DATE };
    }

    const date = new Date(dateString);

    // Check if date is valid
    if (isNaN(date.getTime())) {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_DATE };
    }

    // For one-time reminders, ensure date is in the future
    if (isOneTime) {
        const now = new Date();
        if (date.getTime() <= now.getTime()) {
            return { valid: false, error: VALIDATION_ERRORS.PAST_DATE_ONE_TIME };
        }
    }

    return { valid: true };
};

/**
 * Validates reminder title
 */
const validateTitle = (title: string): { valid: boolean; error?: string } => {
    if (!title || typeof title !== 'string') {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_TITLE };
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < VALIDATION_LIMITS.TITLE_MIN_LENGTH ||
        trimmedTitle.length > VALIDATION_LIMITS.TITLE_MAX_LENGTH) {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_TITLE };
    }

    return { valid: true };
};

/**
 * Validates reminder body/description
 */
const validateBody = (body?: string): { valid: boolean; error?: string } => {
    if (!body) {
        return { valid: true }; // Body is optional
    }

    if (typeof body !== 'string') {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_BODY };
    }

    if (body.length > VALIDATION_LIMITS.BODY_MAX_LENGTH) {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_BODY };
    }

    return { valid: true };
};

/**
 * Validates recurrence type
 */
const validateRecurrence = (recurrence: ExtendedRepeatFrequency): { valid: boolean; error?: string } => {
    const validRecurrences: (ExtendedRepeatFrequency | number)[] = [
        'none',
        RepeatFrequency.HOURLY,
        RepeatFrequency.DAILY,
        RepeatFrequency.WEEKLY,
        CustomRepeatFrequency.MONTHLY,
        CustomRepeatFrequency.YEARLY,
        0, 1, 2, 3, 4, // Numeric equivalents
    ];

    if (!validRecurrences.includes(recurrence)) {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_RECURRENCE };
    }

    return { valid: true };
};

/**
 * Validates numeric range
 */
const validateNumericRange = (
    value: number | undefined,
    min: number,
    max: number,
    errorMessage: string
): { valid: boolean; error?: string; normalizedValue?: number } => {
    if (value === undefined || value === null) {
        return { valid: true }; // Optional values are valid if undefined
    }

    if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
        return { valid: false, error: errorMessage };
    }

    // Clamp value to valid range
    const normalizedValue = Math.max(min, Math.min(max, value));

    if (normalizedValue !== value) {
        return { valid: false, error: errorMessage, normalizedValue };
    }

    return { valid: true, normalizedValue };
};

/**
 * Validates alarm tone
 */
const validateAlarmTone = (tone?: AlarmTone): { valid: boolean; error?: string } => {
    if (!tone) {
        return { valid: true }; // Optional, defaults handled elsewhere
    }

    const validTones: AlarmTone[] = ['default', 'gentle', 'loud', 'custom', 'alarm'];
    if (!validTones.includes(tone)) {
        return { valid: false, error: VALIDATION_ERRORS.INVALID_ALARM_TONE };
    }

    return { valid: true };
};

/**
 * Comprehensive validation for reminder parameters
 */
const validateReminderParams = (params: Partial<AddReminderParams>): {
    valid: boolean;
    errors: string[];
    normalizedParams?: Partial<AddReminderParams>;
} => {
    const errors: string[] = [];
    const normalizedParams: Partial<AddReminderParams> = { ...params };

    // Validate title
    if (params.title !== undefined) {
        const titleValidation = validateTitle(params.title);
        if (!titleValidation.valid) {
            errors.push(titleValidation.error!);
        } else {
            normalizedParams.title = params.title.trim();
        }
    }

    // Validate body
    if (params.body !== undefined) {
        const bodyValidation = validateBody(params.body);
        if (!bodyValidation.valid) {
            errors.push(bodyValidation.error!);
        }
    }

    // Validate date
    if (params.date !== undefined) {
        const isOneTime = params.recurrence === 'none' || params.recurrence === undefined;
        const dateValidation = validateDate(params.date, isOneTime);
        if (!dateValidation.valid) {
            errors.push(dateValidation.error!);
        }
    }

    // Validate recurrence
    if (params.recurrence !== undefined) {
        const recurrenceValidation = validateRecurrence(params.recurrence);
        if (!recurrenceValidation.valid) {
            errors.push(recurrenceValidation.error!);
        }
    }

    // Validate snooze duration
    if (params.snoozeDuration !== undefined) {
        const snoozeValidation = validateNumericRange(
            params.snoozeDuration,
            VALIDATION_LIMITS.SNOOZE_DURATION_MIN,
            VALIDATION_LIMITS.SNOOZE_DURATION_MAX,
            VALIDATION_ERRORS.INVALID_SNOOZE_DURATION
        );
        if (!snoozeValidation.valid) {
            errors.push(snoozeValidation.error!);
            if (snoozeValidation.normalizedValue !== undefined) {
                normalizedParams.snoozeDuration = snoozeValidation.normalizedValue;
            }
        }
    }

    // Validate alarm duration
    if (params.alarmDuration !== undefined) {
        const alarmDurationValidation = validateNumericRange(
            params.alarmDuration,
            VALIDATION_LIMITS.ALARM_DURATION_MIN,
            VALIDATION_LIMITS.ALARM_DURATION_MAX,
            VALIDATION_ERRORS.INVALID_ALARM_DURATION
        );
        if (!alarmDurationValidation.valid) {
            errors.push(alarmDurationValidation.error!);
            if (alarmDurationValidation.normalizedValue !== undefined) {
                normalizedParams.alarmDuration = alarmDurationValidation.normalizedValue;
            }
        }
    }

    // Validate max alarm duration
    if (params.maxAlarmDuration !== undefined) {
        const maxAlarmDurationValidation = validateNumericRange(
            params.maxAlarmDuration,
            VALIDATION_LIMITS.MAX_ALARM_DURATION_MIN,
            VALIDATION_LIMITS.MAX_ALARM_DURATION_MAX,
            VALIDATION_ERRORS.INVALID_MAX_ALARM_DURATION
        );
        if (!maxAlarmDurationValidation.valid) {
            errors.push(maxAlarmDurationValidation.error!);
            if (maxAlarmDurationValidation.normalizedValue !== undefined) {
                normalizedParams.maxAlarmDuration = maxAlarmDurationValidation.normalizedValue;
            }
        }
    }

    // Validate sound volume
    if (params.soundVolume !== undefined) {
        const volumeValidation = validateNumericRange(
            params.soundVolume,
            VALIDATION_LIMITS.SOUND_VOLUME_MIN,
            VALIDATION_LIMITS.SOUND_VOLUME_MAX,
            VALIDATION_ERRORS.INVALID_SOUND_VOLUME
        );
        if (!volumeValidation.valid) {
            errors.push(volumeValidation.error!);
            if (volumeValidation.normalizedValue !== undefined) {
                normalizedParams.soundVolume = volumeValidation.normalizedValue;
            }
        }
    }

    // Validate alarm tone
    if (params.alarmTone !== undefined) {
        const toneValidation = validateAlarmTone(params.alarmTone);
        if (!toneValidation.valid) {
            errors.push(toneValidation.error!);
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        normalizedParams: errors.length === 0 ? normalizedParams : undefined,
    };
};

/**
 * Helper function to get current timestamp as ISO string
 * Centralizes date creation to avoid duplication
 */
const getCurrentTimestamp = (): string => {
    return new Date().toISOString();
};

/**
 * Helper function to update reminder's updatedAt timestamp
 * Centralizes reminder update pattern
 */
const withUpdatedTimestamp = <T extends { updatedAt?: string }>(obj: T): T => {
    return { ...obj, updatedAt: getCurrentTimestamp() };
};

/**
 * Helper function to ensure notification permissions are granted
 * Centralizes the check + request pattern
 */
const ensureNotificationPermissions = async (
    checkFn: () => Promise<boolean>,
    requestFn: () => Promise<boolean>,
    errorCode: string = 'NOTIFICATION_PERMISSION_REQUIRED'
): Promise<void> => {
    const hasPermission = await checkFn();
    if (!hasPermission) {
        const granted = await requestFn();
        if (!granted) {
            throw createReminderError(errorCode);
        }
    }
};

/**
 * Helper function to ensure alarm permissions are granted (throws on failure)
 * Centralizes the check + request pattern for cases where failure should throw
 */
const ensureAlarmPermissionsOrThrow = async (
    checkFn: () => Promise<boolean>,
    requestFn: () => Promise<boolean>,
    errorCode: string = 'ALARM_PERMISSION_REQUIRED'
): Promise<void> => {
    const hasPermission = await checkFn();
    if (!hasPermission) {
        const granted = await requestFn();
        if (!granted) {
            throw createReminderError(errorCode);
        }
    }
};

/**
 * Helper function to ensure alarm permissions are granted (returns boolean)
 * Centralizes the check + request pattern for cases where failure should return false
 */
const ensureAlarmPermissions = async (
    checkFn: () => Promise<boolean>,
    requestFn: () => Promise<boolean>,
    errorCode: string = 'ALARM_PERMISSION_REQUIRED'
): Promise<boolean> => {
    const hasPermission = await checkFn();
    if (!hasPermission) {
        const granted = await requestFn();
        if (!granted) {
            return false;
        }
    }
    return true;
};

/**
 * Helper function to format validation errors into user-friendly message
 * Centralizes error message formatting
 */
const formatValidationErrors = (errors: string[]): string => {
    if (errors.length === 0) {
        return '';
    }
    if (errors.length === 1) {
        return errors[0];
    }
    return `Please fix the following issues:\n${errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}`;
};

const getSoundFileName = (tone: AlarmTone, platform?: 'ios' | 'android'): string => {
    const extension = platform === 'ios' ? '.wav' : '';
    switch (tone) {
        case 'loud': return `alarm_loud${extension}`;
        case 'gentle': return `alarm_gentle${extension}`;
        default: return `alarm_default${extension}`;
    }
};

// Helper function to retry scheduling with exponential backoff
const retryScheduling = async (
    reminder: Reminder,
    scheduleFn: (reminder: Reminder) => Promise<boolean>,
    maxRetries: number = 3
): Promise<{ success: boolean; error?: string; errorCode?: string }> => {
    let lastError: string | undefined;
    let lastErrorCode: string | undefined;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const success = await scheduleFn(reminder);
            if (success) {
                return { success: true };
            }
            // Use user-friendly error message
            lastErrorCode = reminder.setAlarm ? 'SCHEDULE_FAILED_ALARM' : 'SCHEDULE_FAILED_NOTIFICATION';
            lastError = getReminderErrorMessage(lastErrorCode, { isAlarm: reminder.setAlarm });
        } catch (error) {
            const err = error as Error;
            // If it's already a ReminderError, use its message and code
            if (error instanceof ReminderError) {
                lastError = err.message;
                lastErrorCode = error.code;
            } else {
                // For other errors, provide a user-friendly message
                lastErrorCode = reminder.setAlarm ? 'SCHEDULE_FAILED_ALARM' : 'SCHEDULE_FAILED_NOTIFICATION';
                lastError = getReminderErrorMessage(lastErrorCode, { isAlarm: reminder.setAlarm });
            }

            // Don't retry on certain errors (like permission denied)
            if (lastErrorCode === 'ALARM_PERMISSION_DENIED' ||
                lastErrorCode === 'ALARM_PERMISSION_REQUIRED' ||
                lastErrorCode === 'NOTIFICATION_PERMISSION_DENIED' ||
                lastErrorCode === 'NOTIFICATION_PERMISSION_REQUIRED') {
                break;
            }
        }

        // Exponential backoff: wait 1s, 2s, 4s
        if (attempt < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
    }

    return { success: false, error: lastError, errorCode: lastErrorCode };
};

// Timezone-aware date utilities
/**
 * Gets the current timezone of the device
 */
const getCurrentTimezone = (): string => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
};

/**
 * Converts a date to a specific timezone while preserving the local time components
 * This ensures "8am" stays "8am" even when timezone changes
 */
const preserveLocalTimeInTimezone = (date: Date, timezone: string): Date => {
    // Get the local time components
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const milliseconds = date.getMilliseconds();

    // Create a date string in the target timezone
    const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;

    // Parse as if it's in the target timezone
    // Note: JavaScript Date doesn't support timezone directly, so we use a workaround
    // For proper timezone handling, we'd need a library like date-fns-tz, but for now
    // we'll work with UTC offsets

    // Create date in UTC that represents the same moment
    const utcDate = new Date(date.toISOString());

    // Get timezone offset for the target timezone (simplified - assumes same offset as current)
    // In a production app, you'd use a proper timezone library
    return new Date(utcDate);
};

/**
 * Adds time to a date while preserving timezone context
 * Handles DST transitions properly
 */
const addTimePreservingTimezone = (date: Date, milliseconds: number, timezone?: string): Date => {
    const result = new Date(date.getTime() + milliseconds);
    // DST transitions are handled automatically by JavaScript Date
    return result;
};

/**
 * Validates that a date is in the future, accounting for timezone
 */
const isDateInFuture = (date: Date, bufferMs: number = 0): boolean => {
    const now = new Date();
    return date.getTime() > (now.getTime() + bufferMs);
};

// Helper function to add months to a date, handling month length differences and DST
const addMonths = (date: Date, months: number, timezone?: string): Date => {
    const result = new Date(date);
    const dayOfMonth = result.getDate();
    const originalHours = result.getHours();
    const originalMinutes = result.getMinutes();
    const originalSeconds = result.getSeconds();
    const originalMilliseconds = result.getMilliseconds();

    result.setMonth(result.getMonth() + months);

    // Handle cases where the target month has fewer days (e.g., Jan 31 -> Feb 28/29)
    const targetMonthDays = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    if (dayOfMonth > targetMonthDays) {
        result.setDate(targetMonthDays);
    }

    // Restore time components to handle DST transitions
    result.setHours(originalHours, originalMinutes, originalSeconds, originalMilliseconds);

    return result;
};

// Helper function to add years to a date, handling leap years and DST
const addYears = (date: Date, years: number, timezone?: string): Date => {
    const result = new Date(date);
    const dayOfMonth = result.getDate();
    const month = result.getMonth();
    const originalHours = result.getHours();
    const originalMinutes = result.getMinutes();
    const originalSeconds = result.getSeconds();
    const originalMilliseconds = result.getMilliseconds();

    result.setFullYear(result.getFullYear() + years);

    // Handle leap year edge case: Feb 29 -> Feb 28 in non-leap year
    if (month === 1 && dayOfMonth === 29) {
        const isLeapYear = (year: number) =>
            (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        if (!isLeapYear(result.getFullYear())) {
            result.setDate(28);
        }
    }

    // Restore time components to handle DST transitions
    result.setHours(originalHours, originalMinutes, originalSeconds, originalMilliseconds);

    return result;
};

// Alarm helper functions
/**
 * Ensures a date is in the future, rolling forward for recurring reminders.
 * Handles timezone changes and DST transitions properly.
 * @param baseDate - The base date to check/roll forward
 * @param recurrence - The recurrence type
 * @param timezone - Optional timezone string (defaults to device timezone)
 * @param minBufferMs - Minimum buffer in milliseconds to ensure date is sufficiently in future (default: 0)
 * @returns Future date or null if one-time reminder is in the past
 */
const ensureFutureDate = (
    baseDate: Date,
    recurrence: ExtendedRepeatFrequency | number | undefined,
    timezone?: string,
    minBufferMs: number = 0
): Date | null => {
    const now = new Date();
    const targetTimezone = timezone || getCurrentTimezone();

    // One-time reminder: must be in the future (with buffer)
    if (recurrence === 'none' || recurrence === undefined) {
        if (baseDate.getTime() > (now.getTime() + minBufferMs)) {
            return baseDate;
        }
        // Past one-time reminder
        return null;
    }

    // Map numeric/enum to appropriate handling
    const rec = typeof recurrence === 'number' ? recurrence : (recurrence as number);

    // Preserve original time components for timezone-aware operations
    const originalHours = baseDate.getHours();
    const originalMinutes = baseDate.getMinutes();
    const originalSeconds = baseDate.getSeconds();
    const originalMilliseconds = baseDate.getMilliseconds();

    // Handle standard notifee recurrence types (hourly, daily, weekly)
    if (rec === RepeatFrequency.HOURLY || rec === 0) {
        let candidate = new Date(baseDate);
        // Ensure at least minBufferMs in the future
        while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
            candidate = addTimePreservingTimezone(candidate, 60 * 60 * 1000, targetTimezone); // 1 hour
        }
        return candidate;
    }

    if (rec === RepeatFrequency.DAILY || rec === 1) {
        let candidate = new Date(baseDate);
        // Ensure at least minBufferMs in the future
        while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
            candidate = addTimePreservingTimezone(candidate, 24 * 60 * 60 * 1000, targetTimezone); // 1 day
            // Restore time to handle DST transitions
            candidate.setHours(originalHours, originalMinutes, originalSeconds, originalMilliseconds);
        }
        return candidate;
    }

    if (rec === RepeatFrequency.WEEKLY || rec === 2) {
        let candidate = new Date(baseDate);
        // Ensure at least minBufferMs in the future
        while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
            candidate = addTimePreservingTimezone(candidate, 7 * 24 * 60 * 60 * 1000, targetTimezone); // 1 week
            // Restore time to handle DST transitions
            candidate.setHours(originalHours, originalMinutes, originalSeconds, originalMilliseconds);
        }
        return candidate;
    }

    // Handle custom monthly recurrence
    if (rec === CustomRepeatFrequency.MONTHLY || rec === 3) {
        let candidate = new Date(baseDate);
        // Ensure at least minBufferMs in the future
        while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
            candidate = addMonths(candidate, 1, targetTimezone);
            // Time components are preserved in addMonths
        }
        return candidate;
    }

    // Handle custom yearly recurrence
    if (rec === CustomRepeatFrequency.YEARLY || rec === 4) {
        let candidate = new Date(baseDate);
        // Ensure at least minBufferMs in the future
        while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
            candidate = addYears(candidate, 1, targetTimezone);
            // Time components are preserved in addYears
        }
        return candidate;
    }

    // Default fallback to weekly
    let candidate = new Date(baseDate);
    while (candidate.getTime() <= (now.getTime() + minBufferMs)) {
        candidate = addTimePreservingTimezone(candidate, 7 * 24 * 60 * 60 * 1000, targetTimezone); // 1 week
        candidate.setHours(originalHours, originalMinutes, originalSeconds, originalMilliseconds);
    }
    return candidate;
};
const scheduleDeviceAlarm = async (reminder: Reminder): Promise<boolean> => {
    try {
        console.log('[Alarms] scheduleDeviceAlarm:start', {
            id: reminder.id,
            date: reminder.date,
            setAlarm: reminder.setAlarm,
            tone: reminder.alarmTone,
            platform: Platform.OS,
        });
        if (Platform.OS === 'android') {
            // Android alarm scheduling
            // Ensure timestamp is in the future (roll forward for recurring)
            const originalTs = new Date(reminder.date);
            const reminderTimezone = reminder.timezone || getCurrentTimezone();
            const MIN_SCHEDULE_BUFFER_MS = 1000; // Minimum 1 second in the future

            // Use timezone-aware date calculation to handle DST transitions
            const futureDate = ensureFutureDate(originalTs, reminder.recurrence, reminderTimezone, MIN_SCHEDULE_BUFFER_MS);
            if (!futureDate) {
                console.log('[Alarms] scheduleDeviceAlarm:past-one-time -> not scheduling', { id: reminder.id, originalISO: originalTs.toISOString() });
                return false;
            }

            const alarmData = {
                id: reminder.id,
                title: reminder.title,
                body: reminder.body || 'Alarm',
                timestamp: futureDate.getTime(),
                tone: reminder.alarmTone || 'default',
                vibrate: reminder.vibrate !== false,
                snoozeEnabled: reminder.snoozeEnabled !== false,
                snoozeDuration: reminder.snoozeDuration || 5,
                alarmDuration: reminder.alarmDuration || 60,
                recurring: reminder.recurrence !== 'none',
                recurrenceType: reminder.recurrence,
                customSoundPath: reminder.customSoundPath,
                soundVolume: reminder.soundVolume || 1.0,
                continuousSound: reminder.continuousSound !== false,
                maxAlarmDuration: reminder.maxAlarmDuration || 300,
                launchActivity: 'default', // Launch the app when alarm triggers
                showDismiss: true,
                showSnooze: reminder.snoozeEnabled !== false,
                snoozeInterval: reminder.snoozeDuration || 5,
                repeating: reminder.recurrence !== 'none',
                active: reminder.status === 'active'
            };

            if (AlarmManager && AlarmManager.setAlarm) {
                console.log('[Alarms] Using native AlarmManager.setAlarm', alarmData);
                await AlarmManager.setAlarm(alarmData);
                console.log('[Alarms] AlarmManager.setAlarm:success', { id: reminder.id });
                return true;
            } else {
                console.log('[Alarms] AlarmManager.setAlarm not available → fallback to notification');
                return await scheduleAlarmLikeNotification(reminder);
            }
        } else if (Platform.OS === 'ios') {
            // iOS doesn't allow third-party apps to set system alarms
            // Use critical alerts or high-priority notifications
            const ok = await scheduleAlarmLikeNotification(reminder);
            console.log('[Alarms] iOS schedule result', { id: reminder.id, ok });
            return ok;
        }
        return false;
    } catch (error) {
        console.error('[Alarms] Error in scheduleDeviceAlarm', { id: reminder?.id, date: reminder?.date, error });
        return false;
    }
};

const scheduleAlarmLikeNotification = async (reminder: Reminder): Promise<boolean> => {
    try {
        console.log('[Alarms] scheduleAlarmLikeNotification:start', { id: reminder.id, date: reminder.date, tone: reminder.alarmTone, platform: Platform.OS });

        // Get or create the alarms channel (idempotent)
        const channelId = await getOrCreateChannelId('alarms');

        const date = new Date(reminder.date);
        const reminderTimezone = reminder.timezone || getCurrentTimezone();
        const now = new Date();

        // For alarms, we use a 30-second prewarm buffer to ensure the alarm system is ready
        // However, we need to ensure this doesn't cause issues with reminders set very close together
        const PREWARM_BUFFER_MS = 30000; // 30 seconds
        const MIN_SCHEDULE_BUFFER_MS = 5000; // Minimum 5 seconds in the future to avoid scheduling issues

        // Calculate the target trigger time (with prewarm for alarms)
        const targetTriggerTime = date.getTime() - PREWARM_BUFFER_MS;

        // Ensure the date is in the future with proper buffer
        // Pass timezone and buffer to handle DST and edge cases
        const finalTrigger = ensureFutureDate(
            new Date(targetTriggerTime),
            reminder.recurrence,
            reminderTimezone,
            MIN_SCHEDULE_BUFFER_MS
        );

        if (!finalTrigger) {
            console.log('[Alarms] scheduleAlarmLikeNotification:past-one-time -> not scheduling', { id: reminder.id, originalISO: date.toISOString() });
            return false;
        }

        // Adjust final trigger to account for prewarm (add back the 30 seconds)
        // This ensures the alarm fires at the correct time
        const adjustedTrigger = new Date(finalTrigger.getTime() + PREWARM_BUFFER_MS);

        console.log('[Alarms] scheduleAlarmLikeNotification:trigger', {
            id: reminder.id,
            triggerISO: adjustedTrigger.toISOString(),
            originalISO: date.toISOString(),
            timezone: reminderTimezone,
            prewarmBuffer: PREWARM_BUFFER_MS
        });

        // Notifee only supports HOURLY, DAILY, WEEKLY natively
        // For MONTHLY and YEARLY, we schedule as one-time and handle rescheduling separately
        const isCustomRecurrence = reminder.recurrence === CustomRepeatFrequency.MONTHLY ||
            reminder.recurrence === CustomRepeatFrequency.YEARLY;

        const trigger: CustomTimestampTrigger = {
            type: TriggerType.TIMESTAMP,
            timestamp: adjustedTrigger.getTime(), // Use adjusted trigger time (with prewarm accounted for)
            alarmManager: Platform.OS === 'android',
            // Only set repeatFrequency for native notifee recurrence types
            repeatFrequency: (reminder.recurrence === 'none' || isCustomRecurrence)
                ? undefined
                : (reminder.recurrence as RepeatFrequency),
            allowWhileIdle: true
        };

        await notifee.createTriggerNotification(
            {
                id: `alarm_${reminder.id}`,
                title: `🚨 ${reminder.title}`,
                body: reminder.body || 'ALARM - Time for your reminder!',
                data: {
                    userId: reminder.userId,
                    reminderId: reminder.id,
                    isAlarm: 'true',
                    alarmTone: reminder.alarmTone || 'default',
                    alarmDuration: String(reminder.alarmDuration || 60),
                    continuousSound: String(reminder.continuousSound !== false),
                },
                ios: {
                    foregroundPresentationOptions: {
                        alert: true,
                        badge: true,
                        sound: true,
                    },
                    sound: reminder.customSoundPath || getSoundFileName(reminder.alarmTone || 'default', 'ios'),
                    threadId: 'alarms',
                    interruptionLevel: 'critical',
                    criticalVolume: reminder.soundVolume || 1.0,
                },
                android: {
                    channelId,
                    importance: AndroidImportance.HIGH,
                    pressAction: {
                        id: 'default',
                        launchActivity: 'default',
                    },
                    actions: [
                        ...(reminder.snoozeEnabled !== false ? [{
                            title: `⏰ Snooze ${reminder.snoozeDuration || 5}min`,
                            pressAction: {
                                id: 'snooze_alarm',
                            },
                        }] : []),
                        {
                            title: '🛑 Stop',
                            pressAction: {
                                id: 'stop_alarm',
                            },
                        }
                    ],
                    visibility: AndroidVisibility.PUBLIC,
                    category: AndroidCategory.ALARM,
                    fullScreenAction: {
                        id: 'default',
                        launchActivity: 'default',
                    },
                    ongoing: true,
                    autoCancel: false,
                    timeoutAfter: (reminder.maxAlarmDuration || 300) * 1000,
                    sound: reminder.customSoundPath || getSoundFileName(reminder.alarmTone || 'default', 'android'),
                    vibrationPattern: reminder.vibrate !== false ? [300, 1000, 300, 1000, 300, 1000] : undefined,
                    lights: ['#FF0000', 300, 1000],
                },
            },
            trigger
        );

        console.log('[Alarms] scheduleAlarmLikeNotification:success', { id: reminder.id });
        return true;
    } catch (error) {
        console.error('[Alarms] Error scheduling alarm-like notification', { id: reminder?.id, date: reminder?.date, error });
        return false;
    }
};

const cancelDeviceAlarm = async (id: string): Promise<void> => {
    try {
        console.log('[Alarms] cancelDeviceAlarm:start', { id, platform: Platform.OS });
        if (Platform.OS === 'android' && AlarmManager && AlarmManager.cancelAlarm) {
            await AlarmManager.cancelAlarm(id);
        }
        // Also cancel the alarm notification
        await notifee.cancelTriggerNotification(`alarm_${id}`);
        console.log('[Alarms] cancelDeviceAlarm:success', { id });
    } catch (error) {
        console.error('[Alarms] Error canceling device alarm', { id, error });
    }
};

/**
 * Check if a notification is already scheduled for a reminder
 */
const isNotificationScheduled = async (reminderId: string): Promise<boolean> => {
    try {
        const scheduledNotifications = await notifee.getTriggerNotifications();
        return scheduledNotifications.some(n => n.notification.id === reminderId);
    } catch (error) {
        console.error('Error checking scheduled notifications:', error);
        return false;
    }
};

/**
 * Check if an alarm is already scheduled for a reminder
 */
const isAlarmScheduled = async (reminderId: string): Promise<boolean> => {
    try {
        // Check alarm notification (alarms are scheduled as notifications with alarm_ prefix)
        const scheduledNotifications = await notifee.getTriggerNotifications();
        const alarmNotificationId = `alarm_${reminderId}`;
        return scheduledNotifications.some(n => n.notification.id === alarmNotificationId);
    } catch (error) {
        console.error('Error checking scheduled alarms:', error);
        return false;
    }
};

/**
 * Cancel any existing schedules for a reminder before scheduling new ones
 * This prevents duplicate notifications/alarms
 */
const cancelExistingSchedules = async (reminderId: string, isAlarm: boolean): Promise<void> => {
    try {
        console.log('[Scheduling] Canceling existing schedules before rescheduling', { reminderId, isAlarm });

        // Always cancel notification (reminders use regular notifications)
        await notifee.cancelTriggerNotification(reminderId);

        // Cancel alarm notification if it's an alarm
        if (isAlarm) {
            await notifee.cancelTriggerNotification(`alarm_${reminderId}`);

            // Also cancel native alarm if available
            if (Platform.OS === 'android' && AlarmManager && AlarmManager.cancelAlarm) {
                try {
                    await AlarmManager.cancelAlarm(reminderId);
                } catch (error) {
                    // Ignore errors if alarm doesn't exist
                    console.log('[Scheduling] Native alarm may not exist:', reminderId);
                }
            }
        }

        console.log('[Scheduling] Existing schedules canceled', { reminderId });
    } catch (error) {
        console.error('[Scheduling] Error canceling existing schedules:', error);
        // Don't throw - we'll still try to schedule
    }
};

export const useReminderStore = create<ReminderStore>()(
    persist(
        (set, get) => ({
            currentUserId: null,
            allReminders: {},
            notificationPermissionStatus: null,
            batteryOptimized: false,
            alarmPermissionStatus: false,
            soundEnabled: true,
            globalVolume: 1.0,
            currentlyPlayingAlarm: null,
            activeAlarms: new Set(),

            setCurrentUser: (userId: string) => {
                set({ currentUserId: userId });
                // Initialize user's reminder array if it doesn't exist
                set((state) => {
                    if (!state.allReminders[userId]) {
                        return {
                            allReminders: {
                                ...state.allReminders,
                                [userId]: []
                            }
                        };
                    }
                    return state;
                });
                get().checkAndUpdateReminders();
            },

            getCurrentUserReminders: () => {
                const { currentUserId, allReminders } = get();
                if (!currentUserId) return [];
                return allReminders[currentUserId] || [];
            },

            // Compute next trigger date for preview (without prewarm buffer)
            computeNextReminderDate: (dateISO: string, recurrence: ExtendedRepeatFrequency, timezone?: string) => {
                try {
                    const base = new Date(dateISO);
                    // Use timezone-aware calculation, no buffer for preview
                    const next = ensureFutureDate(base, recurrence, timezone, 0);
                    return next ? next.toISOString() : null;
                } catch {
                    return null;
                }
            },

            getActiveReminders: () => {
                const now = new Date().getTime();
                return get().getCurrentUserReminders().filter(reminder => {
                    const reminderDate = new Date(reminder.date).getTime();
                    return reminder.status === 'active' &&
                        (reminderDate > now || reminder.recurrence !== 'none');
                });
            },

            getNextReminder: () => {
                const now = new Date().getTime();
                const activeReminders = get().getCurrentUserReminders()
                    .filter(reminder => reminder.status === 'active')
                    .map(reminder => ({
                        ...reminder,
                        timestamp: new Date(reminder.date).getTime()
                    }))
                    .filter(reminder => reminder.timestamp > now)
                    .sort((a, b) => a.timestamp - b.timestamp);

                return activeReminders[0] || null;
            },

            checkAndUpdateReminders: () => {
                const { currentUserId } = get();
                if (!currentUserId) return;

                const now = new Date().getTime();
                set((state) => {
                    const userReminders = state.allReminders[currentUserId] || [];
                    const updatedReminders = userReminders.map(reminder => {
                        const reminderDate = new Date(reminder.date).getTime();
                        if (reminderDate < now && reminder.recurrence === 'none' && reminder.status === 'active') {
                            return withUpdatedTimestamp({
                                ...reminder,
                                status: 'concluded' as ReminderStatus
                            });
                        }
                        return reminder;
                    });

                    return {
                        allReminders: {
                            ...state.allReminders,
                            [currentUserId]: updatedReminders
                        }
                    };
                });
            },
            // Sound management methods
            startAlarmSound: async (reminder: Reminder) => {
                console.log('Starting alarm sound for reminder:', reminder);
                const { soundEnabled, globalVolume } = get();
                if (!soundEnabled) return;

                const volume = (reminder.soundVolume || 1.0) * globalVolume;
                const duration = reminder.continuousSound ?
                    (reminder.maxAlarmDuration || 300) :
                    (reminder.alarmDuration || 60);

                // Stop any currently playing alarm
                await soundManager.stopAllSounds();

                // Start the new alarm sound
                await soundManager.playAlarmSound(reminder.alarmTone || 'alarm', duration);

                set({
                    currentlyPlayingAlarm: reminder.id,
                    activeAlarms: new Set([...get().activeAlarms, reminder.id])
                });
            },

            stopAlarmSound: async (reminderId?: string) => {
                await soundManager.stopAllSounds();

                if (reminderId) {
                    set((state) => {
                        const newActiveAlarms = new Set(state.activeAlarms);
                        newActiveAlarms.delete(reminderId);
                        return {
                            currentlyPlayingAlarm: state.currentlyPlayingAlarm === reminderId ? null : state.currentlyPlayingAlarm,
                            activeAlarms: newActiveAlarms
                        };
                    });
                } else {
                    set({
                        currentlyPlayingAlarm: null,
                        activeAlarms: new Set()
                    });
                }
            },

            setSoundEnabled: (enabled: boolean) => {
                set({ soundEnabled: enabled });
                if (!enabled) {
                    soundManager.stopAllSounds();
                }
            },

            setGlobalVolume: (volume: number) => {
                // Validate volume range
                if (typeof volume !== 'number' || isNaN(volume) || !isFinite(volume)) {
                    console.warn('Invalid volume value:', volume);
                    return;
                }
                // Clamp to valid range [0, 1]
                const validatedVolume = Math.max(0, Math.min(1, volume));
                set({ globalVolume: validatedVolume });
            },

            testAlarmSound: async (tone: AlarmTone) => {
                console.log('Testing alarm sound...');
                try {
                    // First ensure audio is initialized
                    await Audio.setAudioModeAsync({
                        playsInSilentModeIOS: true,
                        staysActiveInBackground: true,
                        shouldDuckAndroid: true,
                        playThroughEarpieceAndroid: false,
                    });

                    // Stop any currently playing sounds
                    await soundManager.stopAllSounds();

                    // Play the test sound for 3 seconds
                    await soundManager.playAlarmSound(tone, 3);

                    console.log('Test sound playback initiated');
                } catch (error) {
                    console.error('Error testing alarm sound:', error);
                }
            },
            checkNotificationPermissions: async (forceRefresh = false) => {
                try {
                    const { notificationPermissionStatus } = get();

                    // Return cached status if available and not forcing refresh
                    if (!forceRefresh && notificationPermissionStatus !== null) {
                        const isAuthorized = notificationPermissionStatus === AuthorizationStatus.AUTHORIZED ||
                            notificationPermissionStatus === AuthorizationStatus.PROVISIONAL;

                        // Still verify with native API in background (but return cached value immediately)
                        // This ensures we catch permission changes without blocking the caller
                        notifee.getNotificationSettings().then(settings => {
                            const newStatus = settings.authorizationStatus;
                            if (newStatus !== notificationPermissionStatus) {
                                set({ notificationPermissionStatus: newStatus });
                            }
                        }).catch(err => {
                            console.error('Background permission check failed:', err);
                        });

                        return isAuthorized;
                    }

                    // Force refresh: call native API and update cache
                    const settings = await notifee.getNotificationSettings();
                    const status = settings.authorizationStatus;
                    set({ notificationPermissionStatus: status });

                    return status === AuthorizationStatus.AUTHORIZED ||
                        status === AuthorizationStatus.PROVISIONAL;
                } catch (error) {
                    console.error('Error checking notification permissions:', error);
                    // Return cached status on error if available
                    const { notificationPermissionStatus } = get();
                    if (notificationPermissionStatus !== null) {
                        return notificationPermissionStatus === AuthorizationStatus.AUTHORIZED ||
                            notificationPermissionStatus === AuthorizationStatus.PROVISIONAL;
                    }
                    return false;
                }
            },
            // Enhanced notification event handler
            handleNotificationEvent: async (event: Event) => {
                console.log('Handling notification event:', event);
                const { type, detail } = event;

                switch (type) {
                    case EventType.DELIVERED:
                        console.log('Notification delivered:', detail);
                        const deliveredReminderIdRaw = detail.notification?.data?.reminderId;
                        // Ensure reminderId is a string (notification data can be string | number | object)
                        const deliveredReminderId = typeof deliveredReminderIdRaw === 'string'
                            ? deliveredReminderIdRaw
                            : deliveredReminderIdRaw ? String(deliveredReminderIdRaw) : undefined;

                        if (deliveredReminderId) {
                            const userReminders = get().getCurrentUserReminders();
                            const reminder = userReminders.find(r => r.id === deliveredReminderId);

                            if (reminder) {
                                // Handle alarm sound if it's an alarm
                                if (detail.notification?.data?.isAlarm === 'true' && reminder.setAlarm) {
                                    console.log('Starting alarm sound for reminder:', deliveredReminderId);
                                    await get().startAlarmSound(reminder);
                                }

                                // Reschedule monthly/yearly reminders (notifee doesn't support these natively)
                                const isMonthly = reminder.recurrence === CustomRepeatFrequency.MONTHLY;
                                const isYearly = reminder.recurrence === CustomRepeatFrequency.YEARLY;

                                if ((isMonthly || isYearly) && reminder.status === 'active') {
                                    console.log('Rescheduling custom recurrence reminder:', deliveredReminderId, reminder.recurrence);

                                    // Calculate next occurrence with timezone awareness
                                    const reminderTimezone = reminder.timezone || getCurrentTimezone();
                                    const nextDate = ensureFutureDate(
                                        new Date(reminder.date),
                                        reminder.recurrence,
                                        reminderTimezone,
                                        0
                                    );

                                    if (nextDate) {
                                        // Update reminder date to next occurrence
                                        const updatedReminder: Reminder = withUpdatedTimestamp({
                                            ...reminder,
                                            date: nextDate.toISOString(),
                                            schedulingError: undefined,
                                            schedulingErrorCode: undefined,
                                            retryCount: 0
                                        });

                                        // Update state
                                        const { currentUserId } = get();
                                        if (currentUserId) {
                                            set((state) => {
                                                const newReminders = (state.allReminders[currentUserId] || []).map((r) =>
                                                    r.id === deliveredReminderId ? updatedReminder : r
                                                );
                                                return {
                                                    allReminders: {
                                                        ...state.allReminders,
                                                        [currentUserId]: newReminders
                                                    }
                                                };
                                            });

                                            // Reschedule the next occurrence
                                            if (updatedReminder.setAlarm) {
                                                await get().scheduleAlarm(updatedReminder);
                                            } else if (updatedReminder.enableNotifications) {
                                                await get().scheduleNotification(updatedReminder);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        break;

                    case EventType.ACTION_PRESS:
                        console.log('Notification action pressed:', detail);
                        const actionId = detail.pressAction?.id;
                        const reminderIdRaw = detail.notification?.data?.reminderId;
                        // Ensure reminderId is a string (notification data can be string | number | object)
                        const reminderId = typeof reminderIdRaw === 'string' ? reminderIdRaw : String(reminderIdRaw || '');

                        if (actionId === 'stop_alarm' && reminderId) {
                            console.log('Stopping alarm for reminder:', reminderId);
                            await get().stopAlarmSound(reminderId);
                            await get().cancelAlarm(reminderId);
                        } else if (actionId === 'snooze_alarm' && reminderId) {
                            console.log('Snoozing alarm for reminder:', reminderId);
                            await get().stopAlarmSound(reminderId);
                            await get().snoozeAlarm(reminderId);
                        }
                        break;

                    case EventType.DISMISSED:
                        console.log('Notification dismissed:', detail);
                        const dismissedReminderIdRaw = detail.notification?.data?.reminderId;
                        // Ensure reminderId is a string (notification data can be string | number | object)
                        const dismissedReminderId = typeof dismissedReminderIdRaw === 'string'
                            ? dismissedReminderIdRaw
                            : dismissedReminderIdRaw ? String(dismissedReminderIdRaw) : undefined;
                        if (dismissedReminderId) {
                            console.log('Stopping sound for dismissed reminder:', dismissedReminderId);
                            await get().stopAlarmSound(dismissedReminderId);
                        }
                        break;

                    default:
                        console.log('Unhandled notification event type:', type);
                }
            },

            requestNotificationPermissions: async () => {
                try {
                    if (Platform.OS === 'ios') {
                        const settings = await notifee.requestPermission({
                            sound: true,
                            alert: true,
                            badge: true,
                            criticalAlert: true, // Request critical alert for alarms
                            provisional: true,
                        });

                        set({ notificationPermissionStatus: settings.authorizationStatus });

                        if (settings.authorizationStatus === AuthorizationStatus.DENIED) {
                            Alert.alert(
                                'Notifications Disabled',
                                'Please enable notifications in Settings to receive reminders and alarms.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    { text: 'Settings', onPress: () => Linking.openSettings() }
                                ]
                            );
                            return false;
                        }

                        return settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
                            settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
                    } else {
                        // Android: Check and cache notification permission status
                        const settings = await notifee.getNotificationSettings();
                        const status = settings.authorizationStatus;
                        set({ notificationPermissionStatus: status });

                        const hasPermission = status === AuthorizationStatus.AUTHORIZED ||
                            status === AuthorizationStatus.PROVISIONAL;

                        if (!hasPermission) {
                            // On Android, permissions are usually granted by default
                            // But we should still check and cache the status
                            console.warn('Android notification permissions not granted');
                        }

                        await get().checkBatteryOptimization();
                        return hasPermission;
                    }
                } catch (error) {
                    console.error('Error requesting notification permissions:', error);
                    return false;
                }
            },

            checkBatteryOptimization: async () => {
                if (Platform.OS === 'android') {
                    try {
                        const batteryOptimizationEnabled = await notifee.isBatteryOptimizationEnabled();
                        set({ batteryOptimized: batteryOptimizationEnabled });

                        if (batteryOptimizationEnabled) {
                            Alert.alert(
                                'Battery Optimization Detected',
                                'For reliable alarms and notifications, please disable battery optimization for this app.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Settings',
                                        onPress: () => notifee.openBatteryOptimizationSettings()
                                    }
                                ]
                            );
                        }
                    } catch (error) {
                        console.error('Error checking battery optimization:', error);
                    }
                }
            },

            checkAlarmPermissions: async (forceRefresh = false) => {
                try {
                    const { alarmPermissionStatus } = get();

                    // Return cached status if available and not forcing refresh
                    if (!forceRefresh && alarmPermissionStatus !== null && typeof alarmPermissionStatus === 'boolean') {
                        // Still verify with native API in background (but return cached value immediately)
                        // This ensures we catch permission changes without blocking the caller
                        if (Platform.OS === 'android') {
                            Promise.resolve().then(async () => {
                                try {
                                    let newStatus = false;
                                    if (AlarmManager && AlarmManager.canScheduleExactAlarms) {
                                        newStatus = await AlarmManager.canScheduleExactAlarms();
                                    } else {
                                        const settings = await notifee.getNotificationSettings();
                                        newStatus = settings.android?.alarm === AndroidNotificationSetting.ENABLED;
                                    }
                                    if (newStatus !== alarmPermissionStatus) {
                                        set({ alarmPermissionStatus: newStatus });
                                    }
                                } catch (err) {
                                    console.error('Background alarm permission check failed:', err);
                                }
                            });
                        }

                        return alarmPermissionStatus;
                    }

                    // Force refresh: call native API and update cache
                    if (Platform.OS === 'android') {
                        // Check if we have alarm permissions
                        if (AlarmManager && AlarmManager.canScheduleExactAlarms) {
                            const canSchedule = await AlarmManager.canScheduleExactAlarms();
                            set({ alarmPermissionStatus: canSchedule });
                            return canSchedule;
                        }
                        const settings = await notifee.getNotificationSettings();
                        const hasAlarmPermission = settings.android?.alarm === AndroidNotificationSetting.ENABLED;
                        set({ alarmPermissionStatus: hasAlarmPermission });
                        return hasAlarmPermission;
                    }
                    // iOS or fallback - always true, cache it
                    set({ alarmPermissionStatus: true });
                    return true;
                } catch (error) {
                    console.error('Error checking alarm permissions:', error);
                    // Return cached status on error if available
                    const { alarmPermissionStatus } = get();
                    if (alarmPermissionStatus !== null && typeof alarmPermissionStatus === 'boolean') {
                        return alarmPermissionStatus;
                    }
                    return false;
                }
            },

            requestAlarmPermissions: async () => {
                try {
                    if (Platform.OS === 'android') {
                        const settings = await notifee.getNotificationSettings();
                        const hasPermission = settings.android?.alarm === AndroidNotificationSetting.ENABLED;

                        // Update cached status
                        set({ alarmPermissionStatus: hasPermission });

                        if (!hasPermission) {
                            Alert.alert(
                                'Exact Alarm Permission Required',
                                'This app needs permission to schedule exact alarms for reliable reminders. Without this permission, your reminders may be delayed.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Open Settings',
                                        onPress: async () => {
                                            await notifee.openAlarmPermissionSettings();
                                        }
                                    }
                                ]
                            );
                            return false;
                        }
                        return true;
                    }
                    // iOS or fallback - always true, cache it
                    set({ alarmPermissionStatus: true });
                    return true;
                } catch (error) {
                    console.error('Error requesting alarm permissions:', error);
                    return false;
                }
            },

            refreshPermissionStatuses: async () => {
                // Force refresh all permission statuses
                console.log('Refreshing permission statuses...');
                try {
                    await get().checkNotificationPermissions(true);
                    await get().checkAlarmPermissions(true);
                    if (Platform.OS === 'android') {
                        await get().checkBatteryOptimization();
                    }
                    console.log('Permission statuses refreshed');
                } catch (error) {
                    console.error('Error refreshing permission statuses:', error);
                }
            },

            scheduleAlarm: async (reminder: Reminder) => {
                // Cancel any existing schedules first to prevent duplicates
                await cancelExistingSchedules(reminder.id, true);

                // Ensure alarm permissions are granted (using centralized helper)
                const hasPermission = await ensureAlarmPermissions(
                    () => get().checkAlarmPermissions(),
                    () => get().requestAlarmPermissions(),
                    'ALARM_PERMISSION_REQUIRED'
                );

                if (!hasPermission) {
                    return false;
                }

                return await scheduleDeviceAlarm(reminder);
            },

            cancelAlarm: async (id: string) => {
                await cancelDeviceAlarm(id);
            },

            snoozeAlarm: async (id: string, snoozeMinutes?: number) => {
                const userReminders = get().getCurrentUserReminders();
                const reminder = userReminders.find(r => r.id === id);
                if (!reminder) return;

                // Validate snooze duration
                const snoozeDuration = snoozeMinutes || reminder.snoozeDuration || 5;
                const snoozeValidation = validateNumericRange(
                    snoozeDuration,
                    VALIDATION_LIMITS.SNOOZE_DURATION_MIN,
                    VALIDATION_LIMITS.SNOOZE_DURATION_MAX,
                    VALIDATION_ERRORS.INVALID_SNOOZE_DURATION
                );

                if (!snoozeValidation.valid) {
                    throw new ReminderError(
                        snoozeValidation.error || VALIDATION_ERRORS.INVALID_SNOOZE_DURATION,
                        'VALIDATION_ERROR'
                    );
                }

                const validatedSnoozeDuration = snoozeValidation.normalizedValue || snoozeDuration;

                // Cancel current alarm
                await get().cancelAlarm(id);

                // Create new reminder for snooze time
                const snoozeTime = new Date();
                snoozeTime.setMinutes(snoozeTime.getMinutes() + validatedSnoozeDuration);

                const snoozedReminder: Reminder = withUpdatedTimestamp({
                    ...reminder,
                    id: `${id}_snooze_${Date.now()}`,
                    date: snoozeTime.toISOString(),
                    recurrence: 'none', // Snooze is one-time
                });

                // Schedule the snoozed alarm
                if (reminder.setAlarm) {
                    await get().scheduleAlarm(snoozedReminder);
                } else {
                    await get().scheduleNotification(snoozedReminder);
                }
            },

            addReminder: async (params: AddReminderParams) => {
                const { currentUserId } = get();
                if (!currentUserId) {
                    throw createReminderError('NO_USER_LOGGED_IN');
                }

                // Validate all input parameters
                const validation = validateReminderParams(params);
                if (!validation.valid) {
                    // Log detailed validation errors for debugging
                    console.error('[addReminder] Validation failed:', {
                        inputParams: {
                            title: params.title,
                            body: params.body,
                            date: params.date,
                            recurrence: params.recurrence,
                            enableNotifications: params.enableNotifications,
                            setAlarm: params.setAlarm,
                            alarmTone: params.alarmTone,
                            snoozeDuration: params.snoozeDuration,
                            alarmDuration: params.alarmDuration,
                            soundVolume: params.soundVolume,
                            maxAlarmDuration: params.maxAlarmDuration,
                        },
                        validationErrors: validation.errors,
                        errorCount: validation.errors.length,
                    });

                    // Combine all validation errors into a user-friendly message
                    const errorMessage = validation.errors.length === 1
                        ? validation.errors[0]
                        : `Please fix the following issues:\n${validation.errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}`;

                    console.error('[addReminder] Throwing validation error:', {
                        errorMessage,
                        errorCode: 'VALIDATION_ERROR',
                        individualErrors: validation.errors,
                    });

                    throw new ReminderError(errorMessage, 'VALIDATION_ERROR');
                }

                // Use validated/normalized parameters
                const validatedParams = validation.normalizedParams || params;
                const {
                    title,
                    body,
                    date,
                    recurrence: recurrenceParam,
                    enableNotifications = true,
                    setAlarm = false,
                    alarmTone = 'alarm',
                    vibrate = true,
                    snoozeEnabled = true,
                    snoozeDuration = 5,
                    alarmDuration = 60,
                    customSoundPath,
                    soundVolume = 1.0,
                    fadeIn = false,
                    fadeOut = true,
                    continuousSound = true,
                    maxAlarmDuration = 300
                } = validatedParams;

                // Ensure required fields are defined (TypeScript needs explicit checks)
                // These are validated above, but TypeScript doesn't know that
                // Note: recurrenceParam can be 0 (HOURLY), so check for undefined/null explicitly
                if (!title || !date || recurrenceParam === undefined || recurrenceParam === null) {
                    console.error('[addReminder] Required fields check failed:', {
                        hasTitle: !!title,
                        hasDate: !!date,
                        recurrenceParam,
                        recurrenceType: typeof recurrenceParam,
                    });
                    throw createReminderError('VALIDATION_ERROR');
                }

                const recurrence: ExtendedRepeatFrequency = recurrenceParam;

                // Ensure permissions are granted (using centralized helpers)
                if (enableNotifications) {
                    await ensureNotificationPermissions(
                        () => get().checkNotificationPermissions(),
                        () => get().requestNotificationPermissions(),
                        'NOTIFICATION_PERMISSION_REQUIRED'
                    );
                }

                if (setAlarm) {
                    await ensureAlarmPermissionsOrThrow(
                        () => get().checkAlarmPermissions(),
                        () => get().requestAlarmPermissions(),
                        'ALARM_PERMISSION_REQUIRED'
                    );
                }

                const id = `${currentUserId}_${Date.now()}`;
                const now = getCurrentTimestamp();

                const newReminder: Reminder = {
                    id,
                    userId: currentUserId,
                    title,
                    body,
                    date,
                    recurrence,
                    status: 'active',
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    createdAt: now,
                    updatedAt: now,
                    enableNotifications,
                    setAlarm,
                    alarmTone,
                    vibrate,
                    snoozeEnabled,
                    snoozeDuration,
                    alarmDuration,
                    customSoundPath,
                    soundVolume,
                    fadeIn,
                    fadeOut,
                    continuousSound,
                    maxAlarmDuration,
                };
                const apiParams = {
                    label: newReminder.title,
                    description: newReminder.body,
                    time: formatTime(newReminder.date),
                    reminderDate: newReminder.date,
                    frequency: newReminder.recurrence === 'none' ? 0 : newReminder.recurrence,
                    shouldNotify: newReminder.enableNotifications ?? true
                }

                // Acquire lock for this reminder operation
                const releaseLock = await acquireLock(id, 'add');

                try {
                    // Use the reminder API
                    await reminderApi.setReminder(apiParams);

                    // Schedule either alarm or notification to avoid duplicates
                    let schedulingSuccess = true;
                    let schedulingError: string | undefined;
                    let schedulingErrorCode: string | undefined;

                    if (setAlarm) {
                        const result = await retryScheduling(
                            newReminder,
                            (reminder) => get().scheduleAlarm(reminder),
                            3
                        );
                        schedulingSuccess = result.success;
                        schedulingError = result.error;
                        schedulingErrorCode = result.errorCode;
                    } else if (enableNotifications) {
                        const result = await retryScheduling(
                            newReminder,
                            (reminder) => get().scheduleNotification(reminder),
                            3
                        );
                        schedulingSuccess = result.success;
                        schedulingError = result.error;
                        schedulingErrorCode = result.errorCode;
                    }

                    // Add reminder to state with scheduling status
                    const reminderToSave: Reminder = {
                        ...newReminder,
                        schedulingError: schedulingSuccess ? undefined : (schedulingError || 'Failed to schedule reminder'),
                        schedulingErrorCode: schedulingSuccess ? undefined : schedulingErrorCode,
                        lastSchedulingAttempt: getCurrentTimestamp(),
                        retryCount: schedulingSuccess ? 0 : 1
                    };

                    set((state) => ({
                        allReminders: {
                            ...state.allReminders,
                            [currentUserId]: [...(state.allReminders[currentUserId] || []), reminderToSave]
                        }
                    }));

                    get().checkAndUpdateReminders();

                    // Release lock before throwing error (if any)
                    releaseLock();

                    // If scheduling failed, throw error so UI can inform user
                    // But reminder is still saved so user can retry later
                    if (!schedulingSuccess) {
                        const errorCode = schedulingErrorCode || 'SCHEDULE_FAILED';
                        const errorMessage = schedulingError || getReminderErrorMessage(
                            setAlarm ? 'REMINDER_SAVED_BUT_NOT_SCHEDULED_ALARM' : 'REMINDER_SAVED_BUT_NOT_SCHEDULED_NOTIFICATION'
                        );
                        throw new ReminderError(errorMessage, errorCode);
                    }
                } catch (error) {
                    // Always release lock on error
                    releaseLock();

                    // Enhanced error logging with full context
                    console.error('[addReminder] Error adding reminder:', {
                        error: error instanceof Error ? {
                            name: error.name,
                            message: error.message,
                            code: error instanceof ReminderError ? error.code : undefined,
                            stack: error.stack,
                        } : error,
                        inputParams: {
                            title: params.title,
                            body: params.body,
                            date: params.date,
                            recurrence: params.recurrence,
                            enableNotifications: params.enableNotifications,
                            setAlarm: params.setAlarm,
                        },
                        currentUserId,
                        timestamp: new Date().toISOString(),
                    });

                    // If it's a validation error, log the specific validation issues
                    if (error instanceof ReminderError && error.code === 'VALIDATION_ERROR') {
                        const validation = validateReminderParams(params);
                        console.error('[addReminder] Validation details:', {
                            valid: validation.valid,
                            errors: validation.errors,
                            normalizedParams: validation.normalizedParams,
                        });
                    }

                    // If it's already a ReminderError, rethrow it
                    if (error instanceof ReminderError) {
                        throw error;
                    }

                    // If API call failed, we haven't saved locally, so throw error
                    // If scheduling failed, reminder is already saved, so throw ReminderError
                    throw error;
                }
            },

            updateReminder: async (id, reminderUpdate) => {
                const { currentUserId } = get();
                if (!currentUserId) {
                    console.error('No current user found for updateReminder');
                    return;
                }

                // Acquire lock for this reminder operation
                const releaseLock = await acquireLock(id, 'update');

                try {
                    // Check if reminder still exists (might have been deleted)
                    if (!reminderExists(id, currentUserId, get)) {
                        releaseLock();
                        console.warn('Reminder was deleted before update could complete:', id);
                        return;
                    }

                    console.log('Updating reminder:', { id, update: reminderUpdate });
                    const userReminders = get().getCurrentUserReminders();
                    const currentReminder = userReminders.find((r) => r.id === id);
                    if (!currentReminder) {
                        releaseLock();
                        console.error('Reminder not found for update:', id);
                        return;
                    }

                    // Validate update parameters
                    const validation = validateReminderParams(reminderUpdate);
                    if (!validation.valid) {
                        releaseLock();
                        // Format validation errors using centralized helper
                        const errorMessage = formatValidationErrors(validation.errors);
                        throw new ReminderError(errorMessage, 'VALIDATION_ERROR');
                    }

                    // Merge validated/normalized parameters with current reminder (using centralized helper)
                    const validatedUpdate = validation.normalizedParams || reminderUpdate;
                    const updatedReminder = withUpdatedTimestamp({
                        ...currentReminder,
                        ...validatedUpdate
                    });
                    // Schedule either alarm or notification to avoid duplicates
                    if (updatedReminder.status === 'active') {
                        // Cancel existing schedules BEFORE scheduling new ones to prevent duplicates
                        console.log('[Alarms] updateReminder:cancel-existing-before-reschedule', { id });
                        await cancelExistingSchedules(id, currentReminder.setAlarm || false);

                        if (updatedReminder.setAlarm) {
                            console.log('[Alarms] updateReminder:reschedule:start', { id, date: updatedReminder.date, tone: updatedReminder.alarmTone });
                            const result = await retryScheduling(
                                updatedReminder,
                                (reminder) => get().scheduleAlarm(reminder),
                                3
                            );
                            const alarmScheduled = result.success;
                            console.log('[Alarms] updateReminder:reschedule:result', { id, ok: alarmScheduled });
                            if (!alarmScheduled) {
                                // Update reminder with error state before throwing
                                const now = new Date();
                                const dt = new Date(updatedReminder.date);

                                // Determine error code based on the issue
                                let errorCode: string = result.errorCode || 'SCHEDULE_FAILED_ALARM';
                                if ((updatedReminder.recurrence === 'none' || updatedReminder.recurrence === undefined) && dt.getTime() <= now.getTime()) {
                                    errorCode = 'PAST_ONE_TIME';
                                } else {
                                    const hasAlarmPerm = await get().checkAlarmPermissions();
                                    if (!hasAlarmPerm) {
                                        errorCode = 'ALARM_PERMISSION_DENIED';
                                    } else if (Platform.OS === 'android') {
                                        try {
                                            const isOpt = await notifee.isBatteryOptimizationEnabled();
                                            if (isOpt) {
                                                errorCode = 'BATTERY_OPTIMIZATION';
                                            }
                                        } catch { }
                                    }
                                }

                                const errorMessage = result.error || getReminderErrorMessage(errorCode, { isAlarm: true });
                                updatedReminder.schedulingError = errorMessage;
                                updatedReminder.schedulingErrorCode = errorCode;
                                updatedReminder.lastSchedulingAttempt = getCurrentTimestamp();
                                updatedReminder.retryCount = (updatedReminder.retryCount || 0) + 1;

                                console.error('[Alarms] updateReminder:reschedule:failed', { id, errorCode, errorMessage });
                                throw createReminderError(errorCode, { isAlarm: true });
                            }
                            // Clear scheduling errors on success
                            // Note: cancelExistingSchedules was already called before scheduling
                            updatedReminder.schedulingError = undefined;
                            updatedReminder.schedulingErrorCode = undefined;
                            updatedReminder.retryCount = 0;
                        } else if (updatedReminder.enableNotifications) {
                            console.log('[Alarms] updateReminder:rescheduleNotification:start', { id, date: updatedReminder.date });
                            const result = await retryScheduling(
                                updatedReminder,
                                (reminder) => get().scheduleNotification(reminder),
                                3
                            );
                            const notificationScheduled = result.success;
                            console.log('[Alarms] updateReminder:rescheduleNotification:result', { id, ok: notificationScheduled });
                            if (!notificationScheduled) {
                                // Update reminder with error state before throwing
                                const now = new Date();
                                const dt = new Date(updatedReminder.date);

                                // Determine error code based on the issue
                                let errorCode: string = result.errorCode || 'NOTIFICATION_SCHEDULE_FAILED';
                                if ((updatedReminder.recurrence === 'none' || updatedReminder.recurrence === undefined) && dt.getTime() <= now.getTime()) {
                                    errorCode = 'PAST_ONE_TIME';
                                } else {
                                    const hasNotifPerm = await get().checkNotificationPermissions?.();
                                    if (hasNotifPerm === false) {
                                        errorCode = 'NOTIFICATION_PERMISSION_DENIED';
                                    }
                                }

                                const errorMessage = result.error || getReminderErrorMessage(errorCode, { isAlarm: false });
                                updatedReminder.schedulingError = errorMessage;
                                updatedReminder.schedulingErrorCode = errorCode;
                                updatedReminder.lastSchedulingAttempt = getCurrentTimestamp();
                                updatedReminder.retryCount = (updatedReminder.retryCount || 0) + 1;

                                console.error('[Alarms] updateReminder:rescheduleNotification:failed', { id, errorCode, errorMessage });
                                throw createReminderError(errorCode, { isAlarm: false });
                            }
                            // Clear scheduling errors on success
                            // Note: cancelExistingSchedules was already called before scheduling
                            updatedReminder.schedulingError = undefined;
                            updatedReminder.schedulingErrorCode = undefined;
                            updatedReminder.retryCount = 0;
                        }
                    }
                    // If updated status is inactive → cancel any existing
                    if (updatedReminder.status !== 'active') {
                        console.log('[Alarms] updateReminder:inactive → cancel schedules', { id });
                        await get().cancelNotification(id);
                        if (currentReminder.setAlarm) {
                            await get().cancelAlarm(id);
                        }
                    }

                    set((state) => {
                        const newReminders = (state.allReminders[currentUserId] || []).map((r) =>
                            r.id === id ? updatedReminder : r
                        );
                        return {
                            allReminders: {
                                ...state.allReminders,
                                [currentUserId]: newReminders
                            }
                        };
                    });

                    get().checkAndUpdateReminders();
                    console.log('Successfully updated reminder:', id);
                    releaseLock();
                } catch (err) {
                    releaseLock();
                    console.error("Error during updateReminder:", err);
                    throw err;
                }
            },

            removeReminder: async (id) => {
                const { currentUserId } = get();
                if (!currentUserId) return;

                // Acquire lock for this reminder operation
                const releaseLock = await acquireLock(id, 'delete');

                try {
                    // Check if reminder still exists (might have been deleted already)
                    if (!reminderExists(id, currentUserId, get)) {
                        releaseLock();
                        console.warn('Reminder was already deleted:', id);
                        return;
                    }

                    const userReminders = get().getCurrentUserReminders();
                    const reminder = userReminders.find(r => r.id === id);

                    // Cancel notification and alarm
                    await get().cancelNotification(id);
                    if (reminder?.setAlarm) {
                        await get().cancelAlarm(id);
                    }

                    // Double-check reminder still exists before removing (prevent race condition)
                    if (!reminderExists(id, currentUserId, get)) {
                        releaseLock();
                        console.warn('Reminder was deleted during removal operation:', id);
                        return;
                    }

                    set((state) => ({
                        allReminders: {
                            ...state.allReminders,
                            [currentUserId]: (state.allReminders[currentUserId] || []).filter((r) => r.id !== id)
                        }
                    }));

                    get().checkAndUpdateReminders();
                    releaseLock();
                } catch (error) {
                    releaseLock();
                    console.error('Error removing reminder:', error);
                    throw error;
                }
            },

            scheduleNotification: async (reminder) => {
                try {
                    console.log('Scheduling notification for reminder:', reminder.id);

                    // Cancel any existing schedules first to prevent duplicates
                    await cancelExistingSchedules(reminder.id, false);

                    // Ensure channels are created first (idempotent)
                    const channelId = await getOrCreateChannelId('reminders');

                    // Check permissions
                    const settings = await notifee.getNotificationSettings();
                    if (settings.authorizationStatus !== AuthorizationStatus.AUTHORIZED) {
                        console.log('Notification permission not granted');
                        return false;
                    }

                    const date = new Date(reminder.date);
                    const reminderTimezone = reminder.timezone || getCurrentTimezone();
                    const now = new Date();
                    const MIN_SCHEDULE_BUFFER_MS = 1000; // Minimum 1 second in the future

                    // Roll forward for recurring reminders; enforce future for one-time
                    // Pass timezone to handle DST transitions properly
                    const next = ensureFutureDate(date, reminder.recurrence, reminderTimezone, MIN_SCHEDULE_BUFFER_MS);
                    if (!next && (reminder.recurrence === 'none' || reminder.recurrence === undefined)) {
                        console.warn('Cannot schedule notification for past one-time reminder');
                        return false;
                    }
                    const triggerAt = next ? next.getTime() : Math.max(date.getTime(), now.getTime() + MIN_SCHEDULE_BUFFER_MS);

                    // Notifee only supports HOURLY, DAILY, WEEKLY natively
                    // For MONTHLY and YEARLY, we schedule as one-time and handle rescheduling separately
                    const isCustomRecurrence = reminder.recurrence === CustomRepeatFrequency.MONTHLY ||
                        reminder.recurrence === CustomRepeatFrequency.YEARLY;

                    // Create trigger with better validation
                    const trigger: CustomTimestampTrigger = {
                        type: TriggerType.TIMESTAMP,
                        timestamp: triggerAt, // Ensure future or rolled-forward time
                        alarmManager: Platform.OS === 'android',
                        // Only set repeatFrequency for native notifee recurrence types
                        repeatFrequency: (reminder.recurrence === 'none' || isCustomRecurrence)
                            ? undefined
                            : (reminder.recurrence as RepeatFrequency),
                        allowWhileIdle: true
                    };

                    const notification = {
                        id: reminder.id,
                        title: reminder.title,
                        body: reminder.body || 'Time for your reminder!',
                        data: {
                            userId: reminder.userId,
                            reminderId: reminder.id,
                            type: 'reminder',
                        },
                        android: {
                            channelId,
                            importance: AndroidImportance.HIGH,
                        },
                    };

                    await notifee.createTriggerNotification(notification, trigger);

                    // Verify scheduling
                    const scheduledNotifications = await notifee.getTriggerNotifications();
                    const isScheduled = scheduledNotifications.some(n => n.notification.id === reminder.id);

                    if (!isScheduled) {
                        console.error('Failed to verify notification scheduling');
                        return false;
                    }

                    console.log('Successfully scheduled notification');
                    return true;
                } catch (error) {
                    console.error('Error scheduling notification:', error);
                    return false;
                }
            },
            cancelNotification: async (id) => {
                try {
                    await notifee.cancelTriggerNotification(id);
                } catch (error) {
                    console.error('Error canceling notification:', error);
                }
            },

            syncNotifications: async () => {
                const userReminders = get().getCurrentUserReminders();
                const activeReminders = userReminders.filter(r => r.status === 'active');

                try {
                    await notifee.cancelAllNotifications();

                    for (const reminder of activeReminders) {
                        await get().scheduleNotification(reminder);
                    }
                } catch (error) {
                    console.error('Error syncing notifications:', error);
                }
            },

            syncAlarms: async () => {
                const userReminders = get().getCurrentUserReminders();
                const activeAlarms = userReminders.filter(r => r.status === 'active' && r.setAlarm);

                try {
                    // Cancel all existing alarms
                    for (const reminder of userReminders) {
                        if (reminder.setAlarm) {
                            await get().cancelAlarm(reminder.id);
                        }
                    }

                    // Reschedule active alarms
                    for (const reminder of activeAlarms) {
                        await get().scheduleAlarm(reminder);
                    }
                } catch (error) {
                    console.error('Error syncing alarms:', error);
                }
            },

            // Add a function to check all scheduled notifications
            checkScheduledNotifications: async () => {
                try {
                    const notifications = await notifee.getTriggerNotifications();
                    console.log('Currently scheduled notifications:', notifications);
                    return notifications;
                } catch (error) {
                    console.error('Error checking scheduled notifications:', error);
                    return [];
                }
            },
            // Resync schedules after app restart/time change
            resyncSchedules: async () => {
                try {
                    const { currentUserId } = get();
                    if (!currentUserId) return;
                    const reminders = get().getCurrentUserReminders();

                    for (const r of reminders) {
                        if (r.status !== 'active') continue;
                        const base = new Date(r.date);
                        const reminderTimezone = r.timezone || getCurrentTimezone();
                        const MIN_SCHEDULE_BUFFER_MS = 1000;
                        // Use timezone-aware date calculation for resync
                        const next = ensureFutureDate(base, r.recurrence, reminderTimezone, MIN_SCHEDULE_BUFFER_MS);

                        // One-time past → conclude and cancel
                        if (!next && (r.recurrence === 'none' || r.recurrence === undefined)) {
                            console.log('[Resync] conclude past one-time', { id: r.id });
                            await get().cancelNotification(r.id);
                            if (r.setAlarm) await get().cancelAlarm(r.id);
                            set((state) => {
                                const arr = (state.allReminders[currentUserId] || []).map((x) =>
                                    x.id === r.id ? withUpdatedTimestamp({ ...x, status: 'concluded' }) : x
                                );
                                return { allReminders: { ...state.allReminders, [currentUserId]: arr } } as any;
                            });
                            continue;
                        }

                        if (next) {
                            const updated: Reminder = withUpdatedTimestamp({ ...r, date: next.toISOString() });
                            let ok = false;
                            if (updated.setAlarm) ok = await get().scheduleAlarm(updated);
                            else if (updated.enableNotifications) ok = await get().scheduleNotification(updated);

                            if (ok) {
                                await get().cancelNotification(r.id);
                                if (r.setAlarm) await get().cancelAlarm(r.id);
                                set((state) => {
                                    const arr = (state.allReminders[currentUserId] || []).map((x) => x.id === r.id ? updated : x);
                                    return { allReminders: { ...state.allReminders, [currentUserId]: arr } } as any;
                                });
                                console.log('[Resync] scheduled next', { id: r.id, next: updated.date });
                            } else {
                                console.warn('[Resync] failed to schedule', { id: r.id, date: updated.date });
                            }
                        }
                    }
                } catch (error) {
                    console.error('[Resync] error', error);
                }
            },
            // Retry scheduling for a reminder that previously failed
            retrySchedulingForReminder: async (id: string) => {
                const { currentUserId } = get();
                if (!currentUserId) {
                    console.error('No current user found for retrySchedulingForReminder');
                    throw createReminderError('NO_USER_LOGGED_IN');
                }

                const userReminders = get().getCurrentUserReminders();
                const reminder = userReminders.find((r) => r.id === id);
                if (!reminder) {
                    console.error('Reminder not found for retry:', id);
                    throw createReminderError('REMINDER_NOT_FOUND');
                }

                if (reminder.status !== 'active') {
                    console.log('Reminder is not active, cannot retry scheduling:', id);
                    return false;
                }

                try {
                    let result: { success: boolean; error?: string; errorCode?: string };

                    if (reminder.setAlarm) {
                        result = await retryScheduling(
                            reminder,
                            (r) => get().scheduleAlarm(r),
                            3
                        );
                    } else if (reminder.enableNotifications) {
                        result = await retryScheduling(
                            reminder,
                            (r) => get().scheduleNotification(r),
                            3
                        );
                    } else {
                        console.log('Reminder has no scheduling enabled:', id);
                        return false;
                    }

                    // Update reminder with scheduling status
                    const updatedReminder: Reminder = withUpdatedTimestamp({
                        ...reminder,
                        schedulingError: result.success ? undefined : (result.error || 'Failed to schedule'),
                        schedulingErrorCode: result.success ? undefined : result.errorCode,
                        lastSchedulingAttempt: getCurrentTimestamp(),
                        retryCount: result.success ? 0 : (reminder.retryCount || 0) + 1
                    });

                    set((state) => {
                        const newReminders = (state.allReminders[currentUserId] || []).map((r) =>
                            r.id === id ? updatedReminder : r
                        );
                        return {
                            allReminders: {
                                ...state.allReminders,
                                [currentUserId]: newReminders
                            }
                        };
                    });

                    if (result.success) {
                        console.log('Successfully retried scheduling for reminder:', id);
                    } else {
                        console.warn('Retry scheduling failed for reminder:', id, result.error);
                    }

                    return result.success;
                } catch (error) {
                    console.error('Error retrying scheduling for reminder:', id, error);
                    return false;
                }
            },
        }),
        {
            name: 'reminder-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                allReminders: state.allReminders,
                currentUserId: state.currentUserId,
                notificationPermissionStatus: state.notificationPermissionStatus,
                alarmPermissionStatus: state.alarmPermissionStatus,
                batteryOptimized: state.batteryOptimized,
            }),
        }
    )
);

// Add this near the top of the file, after imports
let notificationListener: (() => void) | null = null;

// Add this function to set up notification listeners
const setupNotificationListeners = () => {
    // Remove existing listeners by setting up new ones
    if (notificationListener) {
        notificationListener();
    }
    notificationListener = notifee.onForegroundEvent(async (event) => {
        console.log('Foreground notification event:', event);
        await useReminderStore.getState().handleNotificationEvent(event);
    });

    notifee.onBackgroundEvent(async (event) => {
        console.log('Background notification event:', event);
        await useReminderStore.getState().handleNotificationEvent(event);
    });
};
// Channel creation state to prevent race conditions
let channelCreationPromise: Promise<void> | null = null;
let channelsCreated = false;

/**
 * Creates notification channels for Android.
 * This function is idempotent and safe to call multiple times.
 * Uses a promise lock to prevent concurrent creation attempts.
 */
const createNotificationChannels = async (): Promise<void> => {
    // iOS doesn't use channels
    if (Platform.OS !== 'android') {
        return;
    }

    // If channels are already created, return immediately
    if (channelsCreated) {
        return;
    }

    // If creation is in progress, wait for it
    if (channelCreationPromise) {
        await channelCreationPromise;
        return;
    }

    // Start channel creation
    channelCreationPromise = (async () => {
        try {
            console.log('Creating notification channels...');

            // Get existing channels
            const existingChannels = await notifee.getChannels();
            const existingChannelIds = new Set(existingChannels.map(ch => ch.id));

            // Create reminders channel if it doesn't exist
            if (!existingChannelIds.has('reminders')) {
                await notifee.createChannel({
                    id: 'reminders',
                    name: 'Reminders',
                    importance: AndroidImportance.HIGH,
                    sound: 'default',
                    vibration: true,
                    vibrationPattern: [300, 500],
                    lights: true,
                    lightColor: '#FF0000',
                    badge: true,
                });
                console.log('Created reminders notification channel');
            } else {
                console.log('Reminders channel already exists');
            }

            // Create alarms channel if it doesn't exist
            if (!existingChannelIds.has('alarms')) {
                await notifee.createChannel({
                    id: 'alarms',
                    name: 'Alarms',
                    importance: AndroidImportance.HIGH,
                    sound: 'alarm_default',
                    vibration: true,
                    vibrationPattern: [300, 1000, 300, 1000],
                    lights: true,
                    lightColor: '#FF0000',
                    badge: true,
                });
                console.log('Created alarms notification channel');
            } else {
                console.log('Alarms channel already exists');
            }

            channelsCreated = true;
            console.log('Notification channels ready');
        } catch (error) {
            console.error('Error creating notification channels:', error);
            // Reset state on error so we can retry
            channelsCreated = false;
            throw error;
        } finally {
            // Clear the promise so we can recreate if needed
            channelCreationPromise = null;
        }
    })();

    await channelCreationPromise;
};

/**
 * Gets or creates a notification channel ID.
 * For alarms, this ensures the alarms channel exists.
 * For notifications, this ensures the reminders channel exists.
 */
const getOrCreateChannelId = async (channelType: 'reminders' | 'alarms'): Promise<string> => {
    if (Platform.OS !== 'android') {
        return channelType; // iOS doesn't use channels
    }

    // Ensure channels are created
    await createNotificationChannels();

    return channelType;
};
// Modify the configureNotifications function
export const configureNotifications = async () => {
    try {
        console.log('Configuring notifications...');
        const store = useReminderStore.getState();

        // Set up notification listeners
        setupNotificationListeners();

        // Check cached permission status first (fast path - uses persisted state)
        const cachedNotificationPermission = await store.checkNotificationPermissions(false);
        console.log('Cached notification permission status:', cachedNotificationPermission);

        // Only request permissions if not already granted
        if (!cachedNotificationPermission) {
            const hasPermission = await store.requestNotificationPermissions();
            console.log('Notification permission status after request:', hasPermission);

            if (!hasPermission) {
                console.error('Notification permissions not granted');
                return false;
            }
        }

        // Create notification channels for Android (idempotent - safe to call multiple times)
        await createNotificationChannels();

        if (Platform.OS === 'android') {
            await store.checkBatteryOptimization();
        }

        // Check cached alarm permission status (fast path - uses persisted state)
        const alarmPermission = await store.checkAlarmPermissions(false);
        console.log('Cached alarm permission status:', alarmPermission);

        // Refresh permissions in background to catch any changes
        // This doesn't block the initialization and ensures we stay up-to-date
        store.refreshPermissionStatuses().catch(err => {
            console.error('Background permission refresh failed:', err);
        });

        return true;
    } catch (error) {
        console.error('Error configuring notifications:', error);
        return false;
    }
};

// Helper function to initialize user session with alarm support
export const initializeUserSession = async (userId: string) => {
    const store = useReminderStore.getState();
    store.setCurrentUser(userId);

    // Configure notifications and alarms
    await configureNotifications();

    // Sync both notifications and alarms
    await store.syncNotifications();
    await store.syncAlarms();
};

// Cleanup function for user logout
export const cleanupUserSession = async () => {
    try {
        const store = useReminderStore.getState();

        // Cancel all notifications and alarms for the current user
        await notifee.cancelAllNotifications();

        const userReminders = store.getCurrentUserReminders();
        for (const reminder of userReminders) {
            if (reminder.setAlarm) {
                await cancelDeviceAlarm(reminder.id);
            }
        }

        // Release sound resources (includes cleanup of listeners and intervals)
        await soundManager.cleanup();

        // Clear current user
        useReminderStore.setState({ currentUserId: null });
    } catch (error) {
        console.error('Error during cleanup:', error);
    }
};

// Export cleanup function for app lifecycle management
export const cleanupReminderStore = async () => {
    try {
        console.log('Cleaning up reminder store resources...');
        await soundManager.cleanup();
        console.log('Reminder store cleanup completed');
    } catch (error) {
        console.error('Error during reminder store cleanup:', error);
    }
};

// Utility function to handle alarm interactions
export const handleAlarmAction = async (action: string, reminderId: string) => {
    const store = useReminderStore.getState();

    switch (action) {
        case 'snooze':
            await store.snoozeAlarm(reminderId);
            break;
        case 'dismiss':
            await store.cancelAlarm(reminderId);
            break;
        default:
            break;
    }
};