import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { useLogger } from '@/context/LogtailProvider';

const instance = axios.create({
    baseURL: process.env.EXPO_PUBLIC_API_BASE_URL,
    timeout: 100000,

});

console.log('Base URL:', process.env.EXPO_PUBLIC_API_BASE_URL);

// Request interceptor for adding the token
instance.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem('access_token');
        const expiry = await AsyncStorage.getItem('expiry_time');
        const now = Date.now();
        console.log('Token:', token);
        if (token && expiry && now < parseInt(expiry)) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Add API version headers for all requests
        config.headers['accept'] = 'text/plain; x-api-version=1.0';
        config.headers['Content-Type'] = 'application/json; x-api-version=1.0';

        // For DELETE requests, ensure we have an empty object as data if not provided
        if (config.method?.toLowerCase() === 'delete' && !config.data) {
            config.data = {};
        }

        // Log the request body
        // console.log('Request Body:', config.data);

        return config;
    },
    (error) => {
        // const { log } = useLogger();
        // log('API Request Error', 'error', { error });
        return Promise.reject(error);
    }
);

// Response interceptor to capture errors and full response
instance.interceptors.response.use(
    (response) => {
        // Successful response logging


        return response;
    },
    (error) => {
        // const { log } = useLogger();
        // Error response handling
        if (error.response) {
            // log('API Response Error', 'error', {
            //     url: error.config?.url,
            //     method: error.config?.method?.toUpperCase(),
            //     status: error.response.status,
            //     data: error.response.data,
            //     headers: error.response.headers,
            // });

            const message = error.response.data.message || 'An error occurred';
            const status = error.response.status;

            return Promise.reject({
                message,
                status,
                data: error.response.data,
                headers: error.response.headers,
            });
        } else if (error.request) {
            console.error('❌ No response received:', error.request);

            return Promise.reject({
                message: 'No response received from the server',
                request: error.request,
            });
        } else {
            console.error('❌ Request setup error:', error.message);

            return Promise.reject({
                message: error.message,
                stack: error.stack,
            });
        }
    }
);


export default instance;
