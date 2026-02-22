import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const CREDENTIALS_KEY = 'user_credentials';
const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';

export interface UserCredentials {
    email: string;
    password?: string; // Only for email auth
    authType: 'email' | 'google';
    googleUserInfo?: {
        firstName: string;
        lastName: string;
    };
}

export const BiometricAuth = {
    async isBiometricAvailable(): Promise<boolean> {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        return compatible && enrolled;
    },

    async getBiometricType(): Promise<string> {
        try {
            const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

            if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
                return 'Face ID';
            } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
                return 'Touch ID';
            } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
                return 'Iris';
            } else {
                return 'Biometric';
            }
        } catch (error) {
            console.error('Error getting biometric type:', error);
            return 'Biometric';
        }
    },

    async authenticate(): Promise<boolean> {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Authenticate to continue',
                fallbackLabel: 'Use passcode',
            });
            return result.success;
        } catch (error) {
            console.error('Biometric authentication error:', error);
            return false;
        }
    },

    async saveCredentials(credentials: UserCredentials): Promise<void> {
        try {
            const jsonValue = JSON.stringify(credentials);
            await SecureStore.setItemAsync(CREDENTIALS_KEY, jsonValue);
            await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
        } catch (error) {
            console.error('Error saving credentials:', error);
            throw error;
        }
    },

    async getCredentials(): Promise<UserCredentials | null> {
        try {
            const jsonValue = await SecureStore.getItemAsync(CREDENTIALS_KEY);
            return jsonValue ? JSON.parse(jsonValue) : null;
        } catch (error) {
            console.error('Error getting credentials:', error);
            return null;
        }
    },

    async removeCredentials(): Promise<void> {
        try {
            await SecureStore.deleteItemAsync(CREDENTIALS_KEY);
            await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
        } catch (error) {
            console.error('Error removing credentials:', error);
            throw error;
        }
    },

    async isBiometricEnabled(): Promise<boolean> {
        try {
            const enabled = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
            return enabled === 'true';
        } catch (error) {
            console.error('Error checking biometric status:', error);
            return false;
        }
    },

    // Helper method to save Google credentials
    async saveGoogleCredentials(email: string, firstName: string, lastName: string): Promise<void> {
        const credentials: UserCredentials = {
            email,
            authType: 'google',
            googleUserInfo: {
                firstName,
                lastName
            }
        };
        await this.saveCredentials(credentials);
    },

    // Helper method to save email credentials
    async saveEmailCredentials(email: string, password: string): Promise<void> {
        const credentials: UserCredentials = {
            email,
            password,
            authType: 'email'
        };
        await this.saveCredentials(credentials);
    }
}; 