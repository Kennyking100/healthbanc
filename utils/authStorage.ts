import AsyncStorage from '@react-native-async-storage/async-storage';

export const storeAuthTokens = async (accessToken, refreshToken, expiresIn) => {
    const expiryTime = Date.now() + expiresIn * 1000;
    await AsyncStorage.setItem("access_token", accessToken);
    await AsyncStorage.setItem("refresh_token", refreshToken);
    await AsyncStorage.setItem("expiry_time", expiryTime.toString());
    return expiryTime;
};
