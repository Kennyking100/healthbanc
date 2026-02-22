import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { Alert } from 'react-native';
import api from '@/utils/api';
import * as FileSystem from 'expo-file-system';

export interface UploadResponse {
    imageUrl: string;
    // Add other fields as needed
}

export interface UploadImageParams {
    uri: string;
    name: string;
    type: string;
    size?: number;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

export const useBase64ImageUpload = (): UseMutationResult<UploadResponse, Error, UploadImageParams, unknown> => {
    const uploadBase64Image = async (file: UploadImageParams): Promise<UploadResponse> => {
        console.log('file...........', file.size);

        console.log('file.size...........', file.type);
        // Validate file size/type
        if (file.size && file.size > MAX_FILE_SIZE) {
            throw new Error('File size exceeds 5MB limit');
        }
        if (!ALLOWED_TYPES.includes(file.type)) {
            throw new Error('Only JPEG and PNG files are allowed');
        }
        // Read file as base64
        const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
        console.log('base64...........', base64);
        // Prepare payload
        const payload = {
            base64Image: base64,
            fileName: file.name,
        };
        // Make the request
        const { data: responseData } = await api.post('/Image/Create', payload, {
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                // Add Authorization header if needed
            },
        });
        // console.log('responseData', responseData);
        if (!responseData?.data.url) {
            throw new Error(responseData?.message || 'Failed to upload image');
        }
        return { imageUrl: responseData.data.url };
    };
    return useMutation<UploadResponse, Error, UploadImageParams>({
        mutationFn: uploadBase64Image,
        onError: (error: any) => {
            Alert.alert('Upload ', error.message || 'Image upload failed!');
        },
    });
}; 