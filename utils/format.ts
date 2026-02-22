import { format } from 'date-fns';

export const formatCurrency = (amount: number): string => {
    try {
        return new Intl.NumberFormat('en-NG', {
            style: 'currency',
            currency: 'NGN',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch (error) {
        console.warn('Error formatting currency:', error);
        return '₦0.00';
    }
};

/**
 * Format time as "8:30 AM" format
 * @param date - Date object or ISO string
 * @returns Formatted time string (e.g., "8:30 AM", "2:30 PM")
 */
export const formatTime = (date: Date | string): string => {
    try {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return format(dateObj, 'h:mm a');
    } catch (error) {
        console.warn('Error formatting time:', error);
        return '12:00 AM';
    }
};

/**
 * Format time with AM/PM as "8:30 AM" format
 * @param date - Date object or ISO string
 * @returns Formatted time string (e.g., "8:30 AM", "2:30 PM")
 */
export const formatTimeWithAMPM = (date: Date | string): string => {
    try {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return format(dateObj, 'h:mm a');
    } catch (error) {
        console.warn('Error formatting time with AM/PM:', error);
        return '12:00 AM';
    }
}; 