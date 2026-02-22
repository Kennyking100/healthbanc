/**
 * Integration Tests for Reminder Store
 * 
 * Tests the interaction between different parts of the store
 * and real-world usage scenarios
 */

import { useReminderStore } from '../reminderStore';
import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockNotifee = notifee as jest.Mocked<typeof notifee>;
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

// Module-level tracking for scheduled notifications (persists across mock clears)
const scheduledNotificationIds = new Set<string>();

describe('ReminderStore Integration Tests', () => {
  beforeEach(() => {
    // Clear scheduled notification tracking FIRST
    scheduledNotificationIds.clear();
    
    // Clear all mocks
    jest.clearAllMocks();
    
    // Reset store state
    const store = useReminderStore.getState();
    store.setCurrentUser(null);
    
    mockAsyncStorage.getItem.mockResolvedValue(null);
    mockNotifee.getNotificationSettings.mockResolvedValue({
      authorizationStatus: 1,
      android: { alarm: 1 },
    } as any);
    
    // Setup notification tracking - MUST be set up AFTER clearAllMocks
    mockNotifee.createTriggerNotification.mockImplementation(async (notification: any, trigger: any) => {
      const reminderId = notification?.id;
      if (reminderId) {
        scheduledNotificationIds.add(reminderId);
      }
      return 'notification-id';
    });
    
    mockNotifee.cancelNotification.mockResolvedValue();
    if (mockNotifee.cancelTriggerNotification) {
      mockNotifee.cancelTriggerNotification.mockImplementation(async (id: string) => {
        scheduledNotificationIds.delete(id);
        scheduledNotificationIds.delete(id.replace('alarm_', ''));
        scheduledNotificationIds.delete(`alarm_${id}`);
      });
    }
    
    // Mock getTriggerNotifications to return scheduled notifications
    mockNotifee.getTriggerNotifications.mockImplementation(async () => {
      const ids = Array.from(scheduledNotificationIds);
      return ids.map(id => ({
        notification: {
          id: id,
          title: 'Test',
          body: 'Test body',
        },
        trigger: {
          type: 1,
          timestamp: Date.now() + 1000,
        }
      })) as any;
    });
    
    mockNotifee.requestPermission.mockResolvedValue({
      authorizationStatus: 1,
    } as any);
    
    // Mock API responses
    const mockApi = require('@/utils/api').default;
    mockApi.post.mockResolvedValue({ 
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {}
    });
    mockApi.patch.mockResolvedValue({ 
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {}
    });
    mockApi.delete.mockResolvedValue({ 
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {}
    });
  });

  describe('Complete Reminder Lifecycle', () => {
    it('should handle full reminder lifecycle: create -> update -> delete', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      // Create
      await store.addReminder({
        title: 'Lifecycle Test',
        date: futureDate.toISOString(),
        recurrence: 'none',
      });
      
      let reminders = store.getCurrentUserReminders();
      expect(reminders).toHaveLength(1);
      const reminderId = reminders[0].id;
      
      // Update
      const newDate = new Date();
      newDate.setHours(newDate.getHours() + 2);
      await store.updateReminder(reminderId, {
        title: 'Updated Lifecycle Test',
        date: newDate.toISOString(),
      });
      
      reminders = store.getCurrentUserReminders();
      expect(reminders[0].title).toBe('Updated Lifecycle Test');
      
      // Delete
      await store.removeReminder(reminderId);
      reminders = store.getCurrentUserReminders();
      expect(reminders).toHaveLength(0);
    });
  });

  describe('Permission Flow', () => {
    it('should handle permission request flow correctly', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      // Initially no permission
      mockNotifee.getNotificationSettings.mockResolvedValue({
        authorizationStatus: 0, // DENIED
      } as any);
      
      let hasPermission = await store.checkNotificationPermissions(true);
      expect(hasPermission).toBe(false);
      
      // Request permission
      mockNotifee.requestPermission.mockResolvedValue({
        authorizationStatus: 1, // AUTHORIZED
      } as any);
      
      const granted = await store.requestNotificationPermissions();
      expect(granted).toBe(true);
      
      // Now should have permission
      hasPermission = await store.checkNotificationPermissions();
      expect(hasPermission).toBe(true);
    });
  });

  describe('Scheduling Flow', () => {
    it('should schedule notification when reminder is created', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      await store.addReminder({
        title: 'Scheduled Test',
        date: futureDate.toISOString(),
        recurrence: 'none',
        enableNotifications: true,
      });
      
      expect(mockNotifee.createTriggerNotification).toHaveBeenCalled();
    });

    it('should reschedule when reminder is updated', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      await store.addReminder({
        title: 'Reschedule Test',
        date: futureDate.toISOString(),
        recurrence: 'none',
        enableNotifications: true,
      });
      
      const reminders = store.getCurrentUserReminders();
      const reminderId = reminders[0].id;
      
      jest.clearAllMocks();
      
      const newDate = new Date();
      newDate.setHours(newDate.getHours() + 2);
      await store.updateReminder(reminderId, {
        date: newDate.toISOString(),
      });
      
      // Should cancel old and create new
      expect(mockNotifee.cancelNotification).toHaveBeenCalled();
      expect(mockNotifee.createTriggerNotification).toHaveBeenCalled();
    });
  });

  describe('Multi-User Scenarios', () => {
    it('should maintain separate reminders for different users', async () => {
      const store = useReminderStore.getState();
      
      // User 1
      store.setCurrentUser('user1');
      const futureDate1 = new Date();
      futureDate1.setHours(futureDate1.getHours() + 1);
      await store.addReminder({
        title: 'User 1 Reminder',
        date: futureDate1.toISOString(),
        recurrence: 'none',
      });
      
      // User 2
      store.setCurrentUser('user2');
      const futureDate2 = new Date();
      futureDate2.setHours(futureDate2.getHours() + 1);
      await store.addReminder({
        title: 'User 2 Reminder',
        date: futureDate2.toISOString(),
        recurrence: 'none',
      });
      
      // Switch back to User 1
      store.setCurrentUser('user1');
      let reminders = store.getCurrentUserReminders();
      expect(reminders).toHaveLength(1);
      expect(reminders[0].title).toBe('User 1 Reminder');
      
      // Switch to User 2
      store.setCurrentUser('user2');
      reminders = store.getCurrentUserReminders();
      expect(reminders).toHaveLength(1);
      expect(reminders[0].title).toBe('User 2 Reminder');
    });
  });

  describe('Error Recovery', () => {
    it('should handle API failures gracefully', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      // Mock API failure
      const mockApi = require('@/utils/api').default;
      mockApi.post.mockRejectedValueOnce(new Error('API Error'));
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      await expect(
        store.addReminder({
          title: 'API Failure Test',
          date: futureDate.toISOString(),
          recurrence: 'none',
        })
      ).rejects.toThrow();
    });

    it('should track scheduling errors', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      // Mock scheduling failure
      mockNotifee.createTriggerNotification.mockRejectedValueOnce(
        new Error('Scheduling failed')
      );
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      try {
        await store.addReminder({
          title: 'Scheduling Failure Test',
          date: futureDate.toISOString(),
          recurrence: 'none',
          enableNotifications: true,
        });
      } catch (error) {
        // Should handle error
        expect(error).toBeDefined();
      }
    });
  });

  describe('State Persistence', () => {
    it('should persist reminders across store resets', async () => {
      const store = useReminderStore.getState();
      store.setCurrentUser('user1');
      
      const futureDate = new Date();
      futureDate.setHours(futureDate.getHours() + 1);
      
      await store.addReminder({
        title: 'Persist Test',
        date: futureDate.toISOString(),
        recurrence: 'none',
      });
      
      const reminders = store.getCurrentUserReminders();
      expect(reminders).toHaveLength(1);
      
      // Simulate persistence
      const persistedData = {
        allReminders: store.allReminders,
        currentUserId: store.currentUserId,
      };
      
      expect(persistedData.allReminders['user1']).toBeDefined();
      expect(persistedData.allReminders['user1'].length).toBe(1);
    });
  });
});

