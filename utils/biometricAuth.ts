import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encryptData, decryptData } from './crypto';

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';
const ENCRYPTED_CREDENTIALS_KEY = 'encrypted_credentials';

interface StoredCredentials {
    email: string;
    password: string;
}

export const isBiometricAvailable = async (): Promise<boolean> => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return compatible && enrolled;
};

export const authenticateWithBiometrics = async (): Promise<boolean> => {
    try {
        const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Authenticate to login',
            fallbackLabel: 'Use passcode',
            cancelLabel: 'Cancel',
            disableDeviceFallback: false,
        });
        return result.success;
    } catch (error) {
        console.error('Biometric authentication error:', error);
        return false;
    }
};

export const enableBiometricLogin = async (email: string, password: string): Promise<boolean> => {
    try {
        const isAvailable = await isBiometricAvailable();
        if (!isAvailable) {
            throw new Error('Biometric authentication is not available');
        }

        const credentials: StoredCredentials = { email, password };
        const encryptedCredentials = await encryptData(JSON.stringify(credentials));

        await AsyncStorage.multiSet([
            [BIOMETRIC_ENABLED_KEY, 'true'],
            [ENCRYPTED_CREDENTIALS_KEY, encryptedCredentials]
        ]);

        return true;
    } catch (error) {
        console.error('Error enabling biometric login:', error);
        return false;
    }
};

export const disableBiometricLogin = async (): Promise<boolean> => {
    try {
        await AsyncStorage.multiRemove([
            BIOMETRIC_ENABLED_KEY,
            ENCRYPTED_CREDENTIALS_KEY
        ]);
        return true;
    } catch (error) {
        console.error('Error disabling biometric login:', error);
        return false;
    }
};

export const isBiometricEnabled = async (): Promise<boolean> => {
    try {
        const enabled = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
        return enabled === 'true';
    } catch (error) {
        console.error('Error checking biometric status:', error);
        return false;
    }
};

export const getStoredCredentials = async (): Promise<StoredCredentials | null> => {
    try {
        const encryptedCredentials = await AsyncStorage.getItem(ENCRYPTED_CREDENTIALS_KEY);
        if (!encryptedCredentials) return null;

        const decryptedData = await decryptData(encryptedCredentials);
        return JSON.parse(decryptedData) as StoredCredentials;
    } catch (error) {
        console.error('Error retrieving stored credentials:', error);
        return null;
    }
}; 