import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useCartOperations } from '@/context/CartContext';

export default function OrderSummary() {
    const { total } = useCartOperations();
    const deliveryFee = total > 0 ? 2000 : 0; // ₦2,000 delivery fee if there are items
    const finalTotal = total + deliveryFee;

    return (
        <View style={styles.wrapper}>
            <View style={styles.row}>
                <Text style={styles.text}>Subtotal:</Text>
                <Text style={styles.text}>₦{total.toLocaleString()}</Text>
            </View>
            <View style={styles.row}>
                <Text style={styles.text}>Delivery Fee:</Text>
                <Text style={styles.text}>₦{deliveryFee.toLocaleString()}</Text>
            </View>
            <View style={[styles.row, styles.totalRow]}>
                <Text style={styles.total}>Total:</Text>
                <Text style={styles.total}>₦{finalTotal.toLocaleString()}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        padding: 20,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginTop: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    text: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        color: '#333',
    },
    totalRow: {
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
        paddingTop: 12,
        marginTop: 4,
    },
    total: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        color: '#333',
    },
});
