import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

interface PaymentMethodSelectorProps {
    selected: string;
    onSelect: (method: string) => void;
    walletBalance: number;
    isLoadingWallet: boolean;
}

export default function PaymentMethodSelector({ selected, onSelect, walletBalance, isLoadingWallet }: PaymentMethodSelectorProps) {
    const methods = ['wallet', 'card', 'bank'];

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-NG', {
            style: 'currency',
            currency: 'NGN',
            minimumFractionDigits: 2,
        }).format(amount);
    };

    return (
        <View>
            <Text style={styles.label}>Payment Method</Text>
            {methods.map((method) => (
                <TouchableOpacity
                    key={method}
                    style={[styles.option, selected === method && styles.optionSelected]}
                    onPress={() => onSelect(method)}
                >
                    <View style={styles.row}>
                        <View style={[styles.radio, selected === method && styles.radioSelected]} />
                        <Text style={styles.optionTitle}>
                            {method === 'wallet' ? 'Wallet' : method === 'card' ? 'Card' : 'Bank Transfer'}
                        </Text>
                    </View>
                    {method === 'wallet' ? (
                        isLoadingWallet ? (
                            <ActivityIndicator size="small" color="#007AFF" />
                        ) : (
                            <Text style={styles.balance}>{formatCurrency(walletBalance)}</Text>
                        )
                    ) : (
                        <FontAwesome5 name="chevron-right" size={14} color="#888" />
                    )}
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
        color: '#000000',
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#F8F8F8',
        borderRadius: 8,
        marginBottom: 12,
    },
    optionSelected: {
        backgroundColor: '#007AFF10',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#007AFF',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioSelected: {
        backgroundColor: '#007AFF',
    },
    optionTitle: {
        fontSize: 16,
        color: '#000000',
    },
    balance: {
        fontSize: 14,
        color: '#007AFF',
        fontWeight: '500',
    },
});
