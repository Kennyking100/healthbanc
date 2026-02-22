import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import userReducer from './slices/userSlice';
import preferencesReducer from './slices/preferencesSlice';
import healthReducer from './slices/healthSlice';

export const rootReducer = combineReducers({
    auth: authReducer,
    user: userReducer,
    preferences: preferencesReducer,
    health: healthReducer,
});