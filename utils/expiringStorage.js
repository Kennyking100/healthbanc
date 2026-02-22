import AsyncStorage from '@react-native-async-storage/async-storage';

const EXPERTS_TTL = 2 * 60 * 1000; // 2 minutes in ms

export const expiringStorage = {
    async getItem(name) {
        const raw = await AsyncStorage.getItem(name);
        if (!raw) return null;
        try {
            const { value, timestamp } = JSON.parse(raw);
            if (Date.now() - timestamp > EXPERTS_TTL) {
                await AsyncStorage.removeItem(name);
                return null;
            }
            return value;
        } catch {
            return null;
        }
    },
    async setItem(name, value) {
        const data = JSON.stringify({ value, timestamp: Date.now() });
        await AsyncStorage.setItem(name, data);
    },
    async removeItem(name) {
        await AsyncStorage.removeItem(name);
    },
}; 