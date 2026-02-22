import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { Alert } from 'react-native';
import api from '@/utils/api';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { useBase64ImageUpload } from './useBase64ImageUpload';
import { useSaveImageUrl } from './useSaveImageUrl';
import { useCallback } from 'react';
import { useLogger } from '@/context/LogtailProvider';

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

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB (legacy upper bound)
const TARGET_MAX_BYTES = 2 * 1024 * 1024; // 2MB requirement
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

const uploadImage = async (file: UploadImageParams): Promise<UploadResponse> => {
    if (file.size && file.size > MAX_FILE_SIZE) {
        throw new Error('File size exceeds 5MB limit');
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error('Only JPEG and PNG files are allowed');
    }

    const formData = new FormData();
    formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.type,
    } as any);

    // Get the API instance

    // Create a custom instance for file upload
    const uploadInstance = api;

    // Make the request using the custom instance
    const { data: responseData } = await uploadInstance.post(
        '/Customer/UpdateProfileImage',
        formData,
        {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'multipart/form-data',
            },
        }
    );

    if (!responseData?.data?.imageUrl) {
        throw new Error(responseData?.message || 'Failed to upload image');
    }

    return { imageUrl: responseData.data.imageUrl };


};

/**
 * Compress image to be under TARGET_MAX_BYTES.
 * - Converts to JPEG
 * - Gradually reduces quality and dimensions until below threshold
 */
const compressImageToTarget = async (
    file: UploadImageParams,
    targetBytes: number = TARGET_MAX_BYTES
): Promise<UploadImageParams> => {
    try {
        // Early exit: if size known and already small
        if (file.size && file.size <= targetBytes && file.type === 'image/jpeg') {
            return file;
        }

        // Start with a reasonable max dimension and quality
        let quality = 0.9; // 90%
        let maxWidth = 1920;
        let maxHeight = 1920;
        let currentUri = file.uri;
        let attempts = 0;

        while (attempts < 8) {
            const manipResult = await ImageManipulator.manipulateAsync(
                currentUri,
                [{ resize: { width: maxWidth, height: maxHeight } }],
                { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
            );

            const info = await FileSystem.getInfoAsync(manipResult.uri, { size: true });
            const currentSize = (info as any)?.size as number | undefined;

            if (currentSize && currentSize <= targetBytes) {
                return {
                    uri: manipResult.uri,
                    name: (file.name?.replace(/\.(png|jpg|jpeg)$/i, '') || 'image') + '.jpg',
                    type: 'image/jpeg',
                    size: currentSize,
                };
            }

            // Adjust quality first, then dimensions
            if (quality > 0.3) {
                quality = Math.max(0.3, quality - 0.15);
            } else {
                maxWidth = Math.floor(maxWidth * 0.85);
                maxHeight = Math.floor(maxHeight * 0.85);
            }

            currentUri = manipResult.uri;
            attempts += 1;
        }

        // Final info and return even if still larger, to avoid infinite loops
        const finalInfo = await FileSystem.getInfoAsync(currentUri, { size: true });
        const finalSize = (finalInfo as any)?.size as number | undefined;
        return {
            uri: currentUri,
            name: (file.name?.replace(/\.(png|jpg|jpeg)$/i, '') || 'image') + '.jpg',
            type: 'image/jpeg',
            size: finalSize,
        };
    } catch (e) {
        // If compression fails, fall back to original
        return file;
    }
};

export const useImageUpload = (): UseMutationResult<UploadResponse, Error, UploadImageParams, unknown> => {
    const { log } = useLogger();
    const base64Upload = useBase64ImageUpload();
    const saveImageUrl = useSaveImageUrl();

    const mutateAsync = useCallback(async (file: UploadImageParams) => {
        log('Starting image upload process', 'info', {
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            timestamp: new Date().toISOString()
        });

        // Ensure allowed type by converting PNGs to JPEG during compression step
        const preparedFile = await compressImageToTarget(file, TARGET_MAX_BYTES);

        // If after compression it still exceeds the target, block with error
        if (preparedFile.size && preparedFile.size > TARGET_MAX_BYTES) {
            const sizeMb = (preparedFile.size / (1024 * 1024)).toFixed(2);
            throw new Error(`Image is ${sizeMb}MB after compression. Please choose a smaller image (< 2MB).`);
        }

        // Log final size (compute from file system if undefined)
        let finalSize = preparedFile.size;
        if (!finalSize) {
            const info = await FileSystem.getInfoAsync(preparedFile.uri, { size: true });
            finalSize = (info as any)?.size as number | undefined;
        }
        if (finalSize) {
            const finalMb = (finalSize / (1024 * 1024)).toFixed(2);
            console.log('finalMb...........', finalMb);
            console.log('preparedFile...........', preparedFile);
            log('Prepared image size before upload', 'info', {
                fileName: preparedFile.name,
                bytes: finalSize,
                megabytes: finalMb,
                timestamp: new Date().toISOString()
            });
        }

        // Step 1: Upload image as base64
        const uploadResult = await base64Upload.mutateAsync(preparedFile);
        console.log('uploadResult...........', uploadResult);
        log('Base64 upload completed', 'info', {
            result: uploadResult,
            timestamp: new Date().toISOString()
        });

        // Step 2: Save the image URL
        const saveResult = await saveImageUrl.mutateAsync({ image: uploadResult.imageUrl });
        log('Image URL saved successfully', 'info', {
            result: saveResult,
            imageUrl: uploadResult.imageUrl,
            timestamp: new Date().toISOString()
        });

        return { imageUrl: uploadResult.imageUrl, ...saveResult };
    }, [base64Upload, saveImageUrl, log]);

    return useMutation<UploadResponse, Error, UploadImageParams>({
        mutationFn: mutateAsync,
        onError: (error: any) => {
            console.log('error........... image upload', error);
            log('Image upload failed', 'error', {
                error: error.message,
                details: error,
                responseData: error.response?.data,
                timestamp: new Date().toISOString()
            });
            Alert.alert('Upload ', error.message || 'Image upload failed!');
        },
    });
};

// export const useBase64ImageUpload = (): UseMutationResult<UploadResponse, Error, UploadImageParams, unknown> => {
//     const uploadBase64Image = async (file: UploadImageParams): Promise<UploadResponse> => {
//         // Validate file size/type
//         if (file.size && file.size > MAX_FILE_SIZE) {
//             throw new Error('File size exceeds 5MB limit');
//         }
//         if (!ALLOWED_TYPES.includes(file.type)) {
//             throw new Error('Only JPEG and PNG files are allowed');
//         }
//         // Read file as base64
//         const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
//         // Prepare payload
//         const payload = {
//             base64Image: base64,
//             fileName: file.name,
//         };
//         // Make the request
//         const { data: responseData } = await api.post('/Image/Create', payload, {
//             headers: {
//                 Accept: 'application/json',
//                 'Content-Type': 'application/json',
//                 // Add Authorization header if needed
//             },
//         });
//         if (!responseData?.imageUrl) {
//             throw new Error(responseData?.message || 'Failed to upload image');
//         }
//         return { imageUrl: responseData.imageUrl };
//     };
//     return useMutation<UploadResponse, Error, UploadImageParams>({
//         mutationFn: uploadBase64Image,
//         onError: (error: any) => {
//             Alert.alert('Upload Error', error.message || 'Image upload failed!');
//         },
//     });
// }; 