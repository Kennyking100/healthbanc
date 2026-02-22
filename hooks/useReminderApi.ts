import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/utils/api';
import { Reminder } from '@/store/reminderStore';

// API endpoints
const REMINDER_ENDPOINTS = {
    SET_REMINDER: '/Reminder/SetReminder',
    EDIT_REMINDER: '/Reminder/Edit',
    DELETE_REMINDER: '/Reminder/Delete',
};

// API functions
const reminderApi = {
    setReminder: async (reminder: Reminder) => {
        const response = await api.post(REMINDER_ENDPOINTS.SET_REMINDER, reminder);
        return response.data;
    },

    editReminder: async ({ reminderId, reminder }: { reminderId: string; reminder: Partial<Reminder> }) => {
        const response = await api.patch(REMINDER_ENDPOINTS.EDIT_REMINDER, {
            reminderId,
            ...reminder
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

export const useReminderApi = () => {
    const queryClient = useQueryClient();

    const setReminderMutation = useMutation({
        mutationFn: reminderApi.setReminder,
        onSuccess: () => {
            // Invalidate and refetch reminders
            queryClient.invalidateQueries({ queryKey: ['reminders'] });
        },
        onError: (error: any) => {
            console.error('Error setting reminder:', error);
            throw error;
        }
    });

    const editReminderMutation = useMutation({
        mutationFn: reminderApi.editReminder,
        onSuccess: () => {
            // Invalidate and refetch reminders
            queryClient.invalidateQueries({ queryKey: ['reminders'] });
        },
        onError: (error: any) => {
            console.error('Error editing reminder:', error);
            throw error;
        }
    });

    const deleteReminderMutation = useMutation({
        mutationFn: reminderApi.deleteReminder,
        onSuccess: () => {
            // Invalidate and refetch reminders
            queryClient.invalidateQueries({ queryKey: ['reminders'] });
        },
        onError: (error: any) => {
            console.error('Error deleting reminder:', error);
            throw error;
        }
    });

    return {
        setReminder: setReminderMutation.mutateAsync,
        editReminder: editReminderMutation.mutateAsync,
        deleteReminder: deleteReminderMutation.mutateAsync,
        isLoading: {
            set: setReminderMutation.isPending,
            edit: editReminderMutation.isPending,
            delete: deleteReminderMutation.isPending
        },
        error: {
            set: setReminderMutation.error,
            edit: editReminderMutation.error,
            delete: deleteReminderMutation.error
        }
    };
}; 