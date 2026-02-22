import Toast from 'react-native-toast-message';

export const showToast = {
    success: (message: string) => {
        Toast.show({
            type: 'success',
            text1: message,
            position: 'top',
            visibilityTime: 3000,
            autoHide: true,
            topOffset: 50,
        });
    },
    error: (message: string) => {
        Toast.show({
            type: 'error',
            text1: message,
            position: 'top',
            visibilityTime: 3000,
            autoHide: true,
            topOffset: 50,
        });
    },
    info: (message: string) => {
        Toast.show({
            type: 'info',
            text1: message,
            position: 'top',
            visibilityTime: 3000,
            autoHide: true,
            topOffset: 50,
        });
    },
}; 