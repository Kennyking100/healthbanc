import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface UserProfile {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    dateOfBirth: string;
    gender: string;
    profileImage?: string;
}

interface UserState {
    profile: UserProfile | null;
    loading: boolean;
    error: string | null;
}

const initialState: UserState = {
    profile: null,
    loading: false,
    error: null,
};

export const fetchUserProfile = createAsyncThunk(
    'user/fetchProfile',
    async (userId: string) => {
        // Implement your API call here
        const response = await fetch(`YOUR_API_URL/users/${userId}`);
        const data = await response.json();
        return data;
    }
);

export const updateUserProfile = createAsyncThunk(
    'user/updateProfile',
    async (profileData: Partial<UserProfile>) => {
        // Implement your API call here
        const response = await fetch('YOUR_API_URL/users/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(profileData),
        });
        const data = await response.json();
        return data;
    }
);

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setProfile: (state, action: PayloadAction<UserProfile>) => {
            state.profile = action.payload;
        },
        clearProfile: (state) => {
            state.profile = null;
        },
        updateProfileField: (
            state,
            action: PayloadAction<Partial<UserProfile>>
        ) => {
            if (state.profile) {
                state.profile = { ...state.profile, ...action.payload };
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUserProfile.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchUserProfile.fulfilled, (state, action) => {
                state.loading = false;
                state.profile = action.payload;
            })
            .addCase(fetchUserProfile.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || 'Failed to fetch profile';
            })
            .addCase(updateUserProfile.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateUserProfile.fulfilled, (state, action) => {
                state.loading = false;
                state.profile = action.payload;
            })
            .addCase(updateUserProfile.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || 'Failed to update profile';
            });
    },
});

export const { setProfile, clearProfile, updateProfileField } = userSlice.actions;
export default userSlice.reducer;