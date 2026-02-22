// WellnessGoalsFetcher.tsx
import React, { useEffect, useState } from 'react';
import { useGetWellnessGoals } from '@/hooks/usePersonalExperience'; // Import your custom hook
import { ActivityIndicator, View, Text } from 'react-native';

// WellnessGoalsFetcher Component
const WellnessGoalsFetcher = ({ children }) => {
    const { data, isLoading, error } = useGetWellnessGoals();
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    // Track when wellness goals data is loaded
    useEffect(() => {
        if (data || error) {
            setIsDataLoaded(true);
        }
    }, [data, error]);

    // Show loading spinner while fetching data
    if (isLoading || !isDataLoaded) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    // Handle error if fetching fails
    if (error) {
        console.error('Error fetching wellness goals:', error);
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Error fetching wellness data. Please try again later.</Text>
            </View>
        );
    }

    // Pass the fetched wellness goals data as context or props
    return (
        <>
            {children}
        </>
    );
};

export default WellnessGoalsFetcher;
