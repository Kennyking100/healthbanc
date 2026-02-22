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