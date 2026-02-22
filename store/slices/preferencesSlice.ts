import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Preferences {
    theme: 'light' | 'dark';
    notifications: boolean;
    language: string;
    units: 'metric' | 'imperial';
    wellnessGoals: string[];
    activityLevel: string;
    profession: string;
}

const initialState: Preferences = {
    theme: 'light',
    notifications: true,
    language: 'en',
    units: 'metric',
    wellnessGoals: [],
    activityLevel: '',
    profession: '',
};

const preferencesSlice = createSlice({
    name: 'preferences',
    initialState,
    reducers: {
        setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
            state.theme = action.payload;
        },
        toggleNotifications: (state) => {
            state.notifications = !state.notifications;
        },
        setLanguage: (state, action: PayloadAction<string>) => {
            state.language = action.payload;
        },
        setUnits: (state, action: PayloadAction<'metric' | 'imperial'>) => {
            state.units = action.payload;
        },
        setWellnessGoals: (state, action: PayloadAction<string[]>) => {
            state.wellnessGoals = action.payload;
        },
        setActivityLevel: (state, action: PayloadAction<string>) => {
            state.activityLevel = action.payload;
        },
        setProfession: (state, action: PayloadAction<string>) => {
            state.profession = action.payload;
        },
        resetPreferences: () => initialState,
    },
});

export const {
    setTheme,
    toggleNotifications,
    setLanguage,
    setUnits,
    setWellnessGoals,
    setActivityLevel,
    setProfession,
    resetPreferences,
} = preferencesSlice.actions;

export default preferencesSlice.reducer;