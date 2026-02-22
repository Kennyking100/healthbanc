import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from '@/utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { string } from 'zod';
import { UserProfile } from '@/types/profile';
import { useLogger } from '@/context/LogtailProvider';

// Login
export const useLogin = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { email: string; password: string }) => {
            log('Login attempt', 'info', {
                email: payload.email,
                hasPassword: !!payload.password,
                timestamp: new Date().toISOString()
            });

            const res = await axios.post('/Identity/Login', payload);
            const result = res.data;

            if (result.code !== '00' || !result.data?.token || !result.data?.refreshToken) {
                log('Invalid login response', 'error', {
                    response: result,
                    timestamp: new Date().toISOString()
                });
                throw new Error('Invalid login response');
            }

            const { token, refreshToken, expiryTime } = result.data;

            await AsyncStorage.multiSet([
                ['access_token', token],
                ['refresh_token', refreshToken],
                ['expiry_time', new Date(expiryTime).getTime().toString()],
            ]);

            // Fetch profile data after successful login
            const profileRes = await axios.get('/Customer/GetProfile');
            const profileData = profileRes.data.data as UserProfile;

            log('Login successful', 'info', {
                email: payload.email,
                profile: {
                    email: profileData.email,
                    firstName: profileData.firstName,
                    lastName: profileData.lastName
                },
                timestamp: new Date().toISOString()
            });

            return { ...result.data, profile: profileData };
        },

        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || 'Login failed. Please try again.';
            log('Login error', 'error', {
                error: errorMessage,
                details: error,
                responseData: error.response?.data,
                timestamp: new Date().toISOString()
            });
        },
    });
};

// Check User Wellness Goals
export const useCheckUserWellnessGoals = () => {
    const { log } = useLogger();
    return useMutation({
        mutationFn: async () => {
            const { data } = await axios.get('/Identity/CheckUserWellnessGoals');
            console.log('check user wellness goals data', data);
            return data;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || 'Check user wellness goals failed. Please try again.';
            log('Check user wellness goals error', 'error', {
                error: errorMessage,
                details: error,
                responseData: error.response?.data,
                timestamp: new Date().toISOString()
            });
        }
    });
};
// Logout
export const useLogout = () => {
    const { log } = useLogger();
    return useMutation({
        mutationFn: async () => {
            await AsyncStorage.clear();
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.description || 'Logout failed. Please try again.';
            log('Logout error', 'error', {
                error: errorMessage,
                details: error,
                responseData: error.response?.data,
                timestamp: new Date().toISOString()
            });
        }
    });
};

// Google Auth
export const useGoogleAuth = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { idToken: string }) => {
            log('Google auth attempt', 'info', { hasIdToken: !!payload.idToken });

            const requestPayload = {
                ...payload,
                registerOnMobile: true
            };

            const { data } = await axios.post('/Identity/GoogleAuth', requestPayload);
            console.log('google auth server response', data)

            const { token, refreshToken, expiryTime, fullName, username, roles } = data.data;

            // Store items in AsyncStorage
            await AsyncStorage.multiSet([
                ['access_token', token],
                ['refresh_token', refreshToken],
                ['expiry_time', String(new Date(expiryTime).getTime())],
                ['user_full_name', fullName],
                ['user_email', username],
                ['user_roles', JSON.stringify(roles)]
            ]);

            const profileRes = await axios.get('/Customer/GetProfile');
            const profileData = profileRes.data.data as UserProfile;

            log('Google auth successful', 'info', { profile: profileData });

            return { ...data, profile: profileData };
        },
        onError: (error: any) => {
            const errorMessage = error?.message || 'Google authentication failed.';
            console.log('google auth error', error)
            log('Google auth error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Apple Auth
export const useAppleAuth = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: {
            identityToken: string,
            rawNonce: string,
        }) => {
            log('Apple auth attempt', 'info', { email: payload.identityToken });

            const requestPayload = {
                ...payload,
                registerOnMobile: true
            };

            const { data } = await axios.post('/Identity/AppleAuth', requestPayload);
            console.log('apple auth server response', data)
            const { token, refreshToken, expiryTime, fullName, username, roles } = data.data;

            await AsyncStorage.multiSet([
                ['access_token', token],
                ['refresh_token', refreshToken],
                ['expiry_time', String(new Date(expiryTime).getTime())],
                ['user_full_name', fullName],
                ['user_email', username],
                ['user_roles', JSON.stringify(roles)]
            ]);

            const profileRes = await axios.get('/Customer/GetProfile');
            const profileData = profileRes.data.data as UserProfile;

            log('Apple auth successful', 'info', {
                email: payload.identityToken,
                profile: profileData
            });

            return { ...data, profile: profileData };
        },
        onError: (error: any) => {
            console.log('apple auth error', error)
            const errorMessage = error?.message || 'Apple authentication failed.';
            log('Apple auth error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Refresh Token
export const useTokenRefresh = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async () => {
            const refreshToken = await AsyncStorage.getItem('refresh_token');
            const token = await AsyncStorage.getItem('access_token');

            log('Token refresh attempt', 'info', {
                hasRefreshToken: !!refreshToken,
                hasToken: !!token
            });

            const { data } = await axios.post('/Identity/RefreshToken', {
                refreshToken,
                token,
            });

            if (data.code !== '00' || !data.data?.token || !data.data?.expiryTime) {
                log('Invalid refresh token response', 'error', { response: data });
                throw new Error('Invalid refresh token response');
            }

            const { token: newToken, refreshToken: newRefreshToken, expiryTime } = data.data;

            await AsyncStorage.multiSet([
                ['access_token', newToken],
                ['refresh_token', newRefreshToken],
                ['expiry_time', new Date(expiryTime).getTime().toString()],
            ]);

            log('Token refresh successful', 'info', {
                newExpiryTime: expiryTime
            });

            return data.data;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Token refresh failed.';
            log('Token refresh error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Reset Password
export const useResetPassword = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { email: string }) => {
            log('Password reset attempt', 'info', { email: payload.email });
            const response = await axios.post('/Identity/ForgotPassword', payload);
            log('Password reset email sent', 'info', { email: payload.email });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Password reset failed.';
            log('Password reset error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Confirm Reset
export const useConfirmReset = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { token: string; newPassword: string }) => {
            log('Confirming password reset', 'info');
            const response = await axios.post('/Identity/ResetPassword', payload);
            log('Password reset confirmed', 'info');
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Reset password confirmation failed.';
            log('Password reset confirmation error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Confirm Account
export const useConfirmAccount = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Confirming account', 'info');
            const res = await axios.patch('/Identity/ConfirmAccount', payload);
            const result = res.data;

            if (result.code !== '00' || !result.data?.token || !result.data?.refreshToken) {
                log('Invalid account confirmation response', 'error', { response: result });
                throw new Error('Invalid response');
            }

            const { token, refreshToken, expiryTime } = result.data;

            await AsyncStorage.multiSet([
                ['access_token', token],
                ['refresh_token', refreshToken],
                ['expiry_time', new Date(expiryTime).getTime().toString()],
            ]);

            log('Account confirmed successfully', 'info');
            return result.data;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Account confirmation failed.';
            log('Account confirmation error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Resend Confirmation Email
export const useResendConfirmation = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Resending confirmation email', 'info', { email: payload.email });
            const response = await axios.post('/Identity/ResendConfirmationEmail', payload);
            log('Confirmation email resent', 'info', { email: payload.email });
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Resend confirmation failed.';
            log('Resend confirmation error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Sign Up
export const useSignUp = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: any) => {
            log('Sign up attempt', 'info', { email: payload.email });

            const requestPayload = {
                ...payload,
                registerOnMobile: true
            };

            const { data } = await axios.post('/Identity/RegisterUser', requestPayload);
            log('Sign up successful', 'info', { email: payload.email });
            return data;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
            console.log('Sign up error', error);
            log('Sign up error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Change Password
export const useChangePassword = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { currentPassword: string, newPassword: string }) => {
            log('Changing password', 'info');
            const response = await axios.post('/Identity/ChangePassword', payload);
            log('Password changed successfully', 'info');
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Password change failed.';
            log('Password change error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Profile Query
export const useProfile = () => {
    const { log } = useLogger();

    return useQuery({
        queryKey: ['profile'],
        queryFn: async () => {
            try {
                const { data } = await axios.get('/User/Profile');
                log('Profile fetched successfully', 'info', { data });
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || 'Unable to fetch profile data.';
                log('Profile fetch error', 'error', {
                    error: errorMessage,
                    details: error
                });
                throw error;
            }
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
};

// Verify Password Change
export const useVerifyPasswordChange = () => {
    const { log } = useLogger();

    return useMutation({
        mutationFn: async (payload: { otpCode: string }) => {
            log('Verifying password change', 'info');
            const response = await axios.patch('/Identity/PasswordChange', payload);
            log('Password change verified successfully', 'info');
            return response;
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || 'Password change verification failed.';
            log('Password change verification error', 'error', {
                error: errorMessage,
                details: error
            });
        }
    });
};

// Check Delete Status
export const useCheckDeleteStatus = () => {
    const { log } = useLogger();

    return useQuery({
        queryKey: ['identity', 'delete-status'],
        queryFn: async () => {
            try {
                const { data } = await axios.get('/Identity/CheckDeleteStatus');
                log('Checked delete status', 'info', { data });
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || 'Unable to check delete status.';
                log('Check delete status error', 'error', {
                    error: errorMessage,
                    details: error
                });
                throw error;
            }
        },
        staleTime: 60 * 10, // 1 minute
        gcTime: 5 * 60 * 1000,
        retry: 1,
    });
};
