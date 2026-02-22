const { apiUrl, appEnv, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env || {};
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL; // Fallback to a default URL if not provided
const config = {
    API_BASE_URL,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
};

export default config;
