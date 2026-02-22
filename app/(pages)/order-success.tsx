import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function OrderSuccessScreen() {
    const router = useRouter();
    const { orderNumber } = useLocalSearchParams();

    return (
        <SafeAreaView style={styles.container}>
            <TouchableOpacity style={styles.close} onPress={() => router.replace('/(tabs)')}>
                <Ionicons name="close" size={28} color="#2563eb" />
            </TouchableOpacity>
            <View style={styles.content}>
                <View style={styles.iconCircle}>
                    <Ionicons name="checkmark" size={48} color="#22c55e" />
                </View>
                <Text style={styles.title}>Order Placed Successfully!</Text>
                <Text style={styles.subtitle}>
                    Your order has been confirmed! Thank you for your purchase.
                </Text>
                <View style={styles.orderBox}>
                    <Text style={styles.orderLabel}>Order Number</Text>
                    <Text style={styles.orderNumber}>{orderNumber}</Text>
                </View>
                <View style={{ flexDirection: 'column', gap: 12, width: '100%', marginTop: '30%' }}>
                    <TouchableOpacity style={styles.buttonOutline} onPress={() => router.replace('/(pages)/(shop)')}>
                        <Text style={styles.buttonOutlineText}>Continue Shopping</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.button} onPress={() => router.replace('/(tabs)')}>
                        <Text style={styles.buttonText}>Done</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    close: { position: 'absolute', top: 40, right: 24, zIndex: 10 },
    content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    iconCircle: {
        backgroundColor: '#e0fbe6',
        borderRadius: 60,
        width: 100,
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 32,
    },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12, color: '#222' },
    subtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
    orderBox: {
        backgroundColor: '#f3f4f6',
        borderRadius: 12,
        padding: 18,
        marginBottom: 32,
        alignItems: 'center',
        width: '100%',
    },
    orderLabel: { color: '#6b7280', fontSize: 15, marginBottom: 4 },
    orderNumber: { fontSize: 20, fontWeight: 'bold', color: '#222' },
    buttonOutline: {
        backgroundColor: '#fff',
        borderRadius: 24,
        paddingVertical: 18,
        alignItems: 'center',
        marginBottom: 12,
        width: '100%',
        shadowColor: '#2563eb',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.15,
        shadowRadius: 3.84,
        elevation: 5,
    },
    buttonOutlineText: { color: '#2563eb', fontSize: 16, fontWeight: 'bold' },
    button: {
        backgroundColor: '#2563eb',
        borderRadius: 24,
        paddingVertical: 14,
        alignItems: 'center',
        width: '100%',
    },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
}); 