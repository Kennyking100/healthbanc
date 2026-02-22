declare module 'expo-firebase-messaging' {
    export interface RemoteMessage {
        messageId?: string;
        notification?: {
            title?: string;
            body?: string;
        };
    }

    export enum AuthorizationStatus {
        AUTHORIZED = 1,
        PROVISIONAL = 2,
    }

    export function requestPermission(): Promise<AuthorizationStatus>;
    export function onMessage(callback: (message: RemoteMessage) => void): () => void;
    export function onNotificationOpenedApp(callback: (message: RemoteMessage) => void): () => void;
    export function getInitialNotification(): Promise<RemoteMessage | null>;
} 