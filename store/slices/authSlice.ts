import { createSlice } from '@reduxjs/toolkit';
import {
    loginUser,
    logoutUser,
    refreshToken,
    signUp,
    googleAuth,
    forgotPassword,
    resetPassword,
    confirmAccount,
    resendConfirmation,
} from '../actions/authActions';

const initialState: {
    user: any;
    accessToken: string | null;
    refreshToken: string | null;
    expiryTime: number | null;
    isAuthenticated: boolean;
    loading: boolean;
    error: any;
    actionStatus: {
        signUp: string | null;
        googleAuth: string | null;
        forgotPassword: string | null;
        resetPassword: string | null;
        confirmAccount: string | null;
        resendConfirmation: string | null;
    };
} = {
    user: null,
    accessToken: null,
    refreshToken: null,
    expiryTime: null,
    isAuthenticated: false,
    loading: false,
    error: null,
    actionStatus: {
        signUp: null,
        googleAuth: null,
        forgotPassword: null,
        resetPassword: null,
        confirmAccount: null,
        resendConfirmation: null,
    },
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        resetActionStatus: (state) => {
            const keys: (keyof typeof state.actionStatus)[] = [
                'signUp',
                'googleAuth',
                'forgotPassword',
                'resetPassword',
                'confirmAccount',
                'resendConfirmation',
            ];
            keys.forEach((key) => {
                state.actionStatus[key] = null;
            });
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        // Login
        builder
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                const { user, accessToken, refreshToken, expiryTime } = action.payload;
                state.user = user;
                state.accessToken = accessToken;
                state.refreshToken = refreshToken;
                state.expiryTime = expiryTime;
                state.isAuthenticated = true;
                state.loading = false;
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });

        // Refresh Token
        builder
            .addCase(refreshToken.fulfilled, (state, action) => {
                const { accessToken, expiryTime } = action.payload;
                state.accessToken = accessToken;
                state.expiryTime = expiryTime;
            })
            .addCase(refreshToken.rejected, (state, action) => {
                state.error = action.payload;
            });

        // Logout
        builder.addCase(logoutUser.fulfilled, (state) => {
            return { ...initialState };
        });

        // SignUp
        builder
            .addCase(signUp.pending, (state) => {
                state.actionStatus.signUp = 'pending';
                state.error = null;
            })
            .addCase(signUp.fulfilled, (state) => {
                state.actionStatus.signUp = 'success';
            })
            .addCase(signUp.rejected, (state, action) => {
                state.actionStatus.signUp = 'error';
                state.error = action.payload;
            });

        // GoogleAuth
        builder
            .addCase(googleAuth.pending, (state) => {
                state.actionStatus.googleAuth = 'pending';
                state.error = null;
            })
            .addCase(googleAuth.fulfilled, (state, action) => {
                const { user, accessToken, refreshToken, expiryTime } = action.payload;
                state.user = user;
                state.accessToken = accessToken;
                state.refreshToken = refreshToken;
                state.expiryTime = expiryTime;
                state.isAuthenticated = true;
                state.actionStatus.googleAuth = 'success';
            })
            .addCase(googleAuth.rejected, (state, action) => {
                state.actionStatus.googleAuth = 'error';
                state.error = action.payload;
            });

        // Forgot Password
        builder
            .addCase(forgotPassword.pending, (state) => {
                state.actionStatus.forgotPassword = 'pending';
                state.error = null;
            })
            .addCase(forgotPassword.fulfilled, (state) => {
                state.actionStatus.forgotPassword = 'success';
            })
            .addCase(forgotPassword.rejected, (state, action) => {
                state.actionStatus.forgotPassword = 'error';
                state.error = action.payload;
            });

        // Reset Password
        builder
            .addCase(resetPassword.pending, (state) => {
                state.actionStatus.resetPassword = 'pending';
                state.error = null;
            })
            .addCase(resetPassword.fulfilled, (state) => {
                state.actionStatus.resetPassword = 'success';
            })
            .addCase(resetPassword.rejected, (state, action) => {
                state.actionStatus.resetPassword = 'error';
                state.error = action.payload;
            });

        // Confirm Account
        builder
            .addCase(confirmAccount.pending, (state) => {
                state.actionStatus.confirmAccount = 'pending';
                state.error = null;
            })
            .addCase(confirmAccount.fulfilled, (state) => {
                state.actionStatus.confirmAccount = 'success';
            })
            .addCase(confirmAccount.rejected, (state, action) => {
                state.actionStatus.confirmAccount = 'error';
                state.error = action.payload;
            });

        // Resend Confirmation
        builder
            .addCase(resendConfirmation.pending, (state) => {
                state.actionStatus.resendConfirmation = 'pending';
                state.error = null;
            })
            .addCase(resendConfirmation.fulfilled, (state) => {
                state.actionStatus.resendConfirmation = 'success';
            })
            .addCase(resendConfirmation.rejected, (state, action) => {
                state.actionStatus.resendConfirmation = 'error';
                state.error = action.payload;
            });
    },
});

export const { resetActionStatus } = authSlice.actions;
export default authSlice.reducer;
