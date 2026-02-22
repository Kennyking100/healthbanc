import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';

export default function SelectAddressScreen() {
    const router = useRouter();

    // Mock data - replace with actual data from your state management
    const addresses = [
        {
            id: '1',
            name: 'John Doe',
            address: '48A, Ayorinde close, Admiralty way, Lekki Phase 1, Lagos',
            isDefault: true,
        },
        {
            id: '2',
            name: 'John Doe',
            address: 'Samuel bloyd street, empress estate IKORODU',
        },
    ];

    const handleSelectAddress = (addressId: string) => {
        // Handle address selection and navigate back
        router.back();
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="chevron-left" size={24} color="black" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Select delivery address</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content}>
                {addresses.map((addr) => (
                    <Pressable
                        key={addr.id}
                        style={styles.addressCard}
                        onPress={() => handleSelectAddress(addr.id)}
                    >
                        <View style={styles.radioButton}>
                            <View style={styles.radioInner} />
                        </View>
                        <View style={styles.addressInfo}>
                            <Text style={styles.addressName}>{addr.name}</Text>
                            <Text style={styles.addressText}>{addr.address}</Text>
                            {addr.isDefault && (
                                <Text style={styles.defaultTag}>Default address</Text>
                            )}
                        </View>
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => router.push(`/edit-address?id=${addr.id}`)}
                        >
                            <Feather name="edit-2" size={20} color="#007AFF" />
                        </TouchableOpacity>
                    </Pressable>
                ))}

                <TouchableOpacity
                    style={styles.addAddressButton}
                    onPress={() => router.push('/add-address')}
                >
                    <Text style={styles.addAddressText}>Add New Address</Text>
                </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity style={styles.selectButton}>
                <Text style={styles.selectButtonText}>Select Address</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000000',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    addressCard: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#F8F8F8',
        borderRadius: 12,
        marginBottom: 16,
        alignItems: 'flex-start',
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#007AFF',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#007AFF',
    },
    addressInfo: {
        flex: 1,
    },
    addressName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000000',
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#666666',
        marginBottom: 4,
        lineHeight: 20,
    },
    defaultTag: {
        fontSize: 12,
        color: '#4CAF50',
        marginTop: 4,
    },
    editButton: {
        padding: 8,
        marginLeft: 12,
    },
    addAddressButton: {
        alignItems: 'center',
        paddingVertical: 16,
    },
    addAddressText: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '500',
    },
    selectButton: {
        margin: 16,
        padding: 16,
        backgroundColor: '#007AFF',
        borderRadius: 8,
        alignItems: 'center',
    },
    selectButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
}); 