import { Stack } from 'expo-router';

export default function CuratedLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="product-details" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="CuratedForYou" />

        </Stack>
    );
}