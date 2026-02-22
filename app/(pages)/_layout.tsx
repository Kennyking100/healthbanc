import { Stack } from 'expo-router';

export default function PagesLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="notifications" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="(curated)" />
            <Stack.Screen name="(deals)" />
            <Stack.Screen name="(shop)" />
            <Stack.Screen name="product-details" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="manage-cards" />
            <Stack.Screen name="preventa" />
            <Stack.Screen name="delete-account" />
        </Stack>
    );
}