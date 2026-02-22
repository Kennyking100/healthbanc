
import { createAsyncThunk } from "@reduxjs/toolkit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import config from "@/utils/config";
import authApiRoutes from "@/constants/authRoutes";

const API_BASE_URL = config.API_BASE_URL;

const storeTokens = async (accessToken: string, refreshToken: string, expiresIn: number) => {
    const expiryTime = Date.now() + expiresIn * 1000;
    await AsyncStorage.setItem("access_token", accessToken);
    await AsyncStorage.setItem("refresh_token", refreshToken);
    await AsyncStorage.setItem("expiry_time", expiryTime.toString());
    return expiryTime;
};

export const loginUser = createAsyncThunk(
    "auth/login",
    async (credentials: { email: string; password: string }, { rejectWithValue }) => {
        try {
            const response = await axios.post(`${API_BASE_URL}${authApiRoutes.login}`, credentials);
            const { user, accessToken, refreshToken, expiresIn } = response.data;
            const expiryTime = await storeTokens(accessToken, refreshToken, expiresIn);
            return { user, accessToken, refreshToken, expiryTime };
        } catch {
            return rejectWithValue("Login failed.");
        }
    }
);
export const getValidToken = createAsyncThunk("auth/refreshToken", async (_, { rejectWithValue }) => {
    try {
        const token = await AsyncStorage.getItem('access_token');
        const expiryTime = await AsyncStorage.getItem('expiry_time');

        // If no token or expiry time, return null (not valid)
        if (!token || !expiryTime) {
            return null;
        }

        const expiryDate = parseInt(expiryTime, 10);
        const currentDate = Date.now();

        // If the token is expired, return null (not valid)
        if (currentDate > expiryDate) {
            return null;
        }

        // If the token is still valid, return the token
        return token;
    } catch (error) {
        console.error('Error checking token validity:', error);
        return null;
    }
});
export const refreshToken = createAsyncThunk("auth/refreshToken", async (_, { rejectWithValue }) => {
    try {
        const storedRefreshToken = await AsyncStorage.getItem("refresh_token");
        if (!storedRefreshToken) return rejectWithValue("No refresh token found");

        const response = await axios.post(`${API_BASE_URL}${authApiRoutes.refreshToken}`, {
            refreshToken: storedRefreshToken,
        });

        const { accessToken, expiresIn } = response.data;
        const expiryTime = await storeTokens(accessToken, storedRefreshToken, expiresIn);

        return { accessToken, expiryTime };
    } catch {
        return rejectWithValue("Token refresh failed.");
    }
});

export const googleAuth = createAsyncThunk(
    "auth/googleAuth",
    async (credentials: any, { rejectWithValue }) => {
        try {
            const response = await axios.post(`${API_BASE_URL}${authApiRoutes.googleAuth}`, credentials);
            const { user, accessToken, refreshToken, expiresIn } = response.data;
            const expiryTime = await storeTokens(accessToken, refreshToken, expiresIn);
            return { user, accessToken, refreshToken, expiryTime };
        } catch {
            return rejectWithValue("Google login failed.");
        }
    }
);

export const signUp = createAsyncThunk(
    "auth/signUp",
    async (formData: any, { rejectWithValue }) => {
        try {
            await axios.post(`${API_BASE_URL}${authApiRoutes.signUp}`, formData);
            return true;
        } catch {
            return rejectWithValue("Sign up failed.");
        }
    }
);

export const confirmAccount = createAsyncThunk(
    "auth/confirmAccount",
    async (data: any, { rejectWithValue }) => {
        try {
            await axios.post(`${API_BASE_URL}${authApiRoutes.confirmAccount}`, data);
            return true;
        } catch {
            return rejectWithValue("Account confirmation failed.");
        }
    }
);

export const resendConfirmation = createAsyncThunk(
    "auth/resendConfirmation",
    async (data: any, { rejectWithValue }) => {
        try {
            await axios.post(`${API_BASE_URL}${authApiRoutes.resendConfirmation}`, data);
            return true;
        } catch {
            return rejectWithValue("Resend confirmation failed.");
        }
    }
);

export const forgotPassword = createAsyncThunk(
    "auth/forgotPassword",
    async (data: any, { rejectWithValue }) => {
        try {
            await axios.post(`${API_BASE_URL}${authApiRoutes.forgotPassword}`, data);
            return true;
        } catch {
            return rejectWithValue("Forgot password failed.");
        }
    }
);

export const resetPassword = createAsyncThunk(
    "auth/resetPassword",
    async (data: any, { rejectWithValue }) => {
        try {
            await axios.post(`${API_BASE_URL}${authApiRoutes.resetPassword}`, data);
            return true;
        } catch {
            return rejectWithValue("Reset password failed.");
        }
    }
);

export const logoutUser = createAsyncThunk("auth/logout", async (_, { dispatch }) => {
    await AsyncStorage.multiRemove(["access_token", "refresh_token", "expiry_time"]);
    dispatch({ type: "auth/logout" });
});
