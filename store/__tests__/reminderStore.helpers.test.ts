/**
 * Helper Functions Tests
 * 
 * Tests for validation, date utilities, and helper functions
 */

import {
    ReminderErrorMessages,
    getReminderErrorMessage,
    CustomRepeatFrequency
} from '../reminderStore';

describe('Reminder Store Helpers', () => {
    describe('Error Messages', () => {
        it('should have all error codes defined', () => {
            const requiredCodes = [
                'NO_USER_LOGGED_IN',
                'NOTIFICATION_PERMISSION_REQUIRED',
                'ALARM_PERMISSION_REQUIRED',
                'SCHEDULE_FAILED',
                'VALIDATION_ERROR',
            ];

            requiredCodes.forEach(code => {
                expect(ReminderErrorMessages[code as keyof typeof ReminderErrorMessages]).toBeDefined();
            });
        });

        it('should return user-friendly error messages', () => {
            const message = getReminderErrorMessage('NO_USER_LOGGED_IN');
            expect(message).toBeTruthy();
            expect(typeof message).toBe('string');
            expect(message.length).toBeGreaterThan(0);
        });

        it('should handle context-aware error messages', () => {
            const alarmMessage = getReminderErrorMessage('SCHEDULE_FAILED', { isAlarm: true });
            const notificationMessage = getReminderErrorMessage('SCHEDULE_FAILED', { isAlarm: false });

            expect(alarmMessage).toBeTruthy();
            expect(notificationMessage).toBeTruthy();
            expect(alarmMessage).not.toBe(notificationMessage);
        });

        it('should return fallback message for unknown codes', () => {
            const message = getReminderErrorMessage('UNKNOWN_CODE');
            expect(message).toBeTruthy();
            expect(typeof message).toBe('string');
        });
    });

    describe('Custom Repeat Frequency', () => {
        it('should have MONTHLY and YEARLY constants', () => {
            expect(CustomRepeatFrequency.MONTHLY).toBe(3);
            expect(CustomRepeatFrequency.YEARLY).toBe(4);
        });

        it('should be usable as recurrence values', () => {
            const monthly = CustomRepeatFrequency.MONTHLY;
            const yearly = CustomRepeatFrequency.YEARLY;

            expect(typeof monthly).toBe('number');
            expect(typeof yearly).toBe('number');
            expect(monthly).toBeGreaterThan(2);
            expect(yearly).toBeGreaterThan(monthly);
        });
    });
});

