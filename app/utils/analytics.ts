import analytics from '@react-native-firebase/analytics';

export const trackConversion = async (eventName: string, parameters?: any) => {
    try {
        await analytics().logEvent(eventName, parameters);
        console.log(`Conversion tracked: ${eventName}`);
    } catch (error) {
        console.error('Analytics tracking error:', error);
    }
};

export const trackAppInstall = async () => {
    await analytics().logEvent('app_install', {
        platform: 'ios',
        timestamp: new Date().toISOString()
    });
};

export const trackRegistration = async (method: string) => {
    await analytics().logEvent('registration_complete', {
        method: method,
        timestamp: new Date().toISOString()
    });
};

export const trackPurchase = async (value: number, currency: string) => {
    await analytics().logEvent('purchase', {
        value: value,
        currency: currency,
        timestamp: new Date().toISOString()
    });
};