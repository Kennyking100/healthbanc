import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import Header from '@/components/ui/header';
import { useLocalSearchParams } from 'expo-router';

const PLACEHOLDER_IMAGE = require('@/assets/images/dietician.png');

// Mock data for demonstration
// const order = {
//   id: '1232',
//   date: 'Thursday May 22,2025',
//   vendor: 'Sofresh',
//   itemsTotal: 15000,
//   deliveryFee: 15000,
//   discount: 1,
//   totalAmount: 30000,
//   products: [
//     {
//       name: 'Fitness Trainers',
//       price: 15000,
//       quantity: 1,
//       image: PLACEHOLDER_IMAGE,
//     },
//     {
//       name: 'Fitness Trainers',
//       price: 15000,
//       quantity: 1,
//       image: PLACEHOLDER_IMAGE,
//     },
//   ],
//   address: {
//     name: 'John Doe',
//     address: '48A, Ayorinde close, Admiralty way, Lekki Phase 1, Lagos',
//     phone: '08140192982',
//   },
//   payment: {
//     method: 'Delivery',
//     subtotal: 24110,
//     vat: 2100,
//     deliveryFee: 5100,
//     total: 24110,
//     itemsCount: 4,
//   },
// };

export default function SubDetailsScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const { sub } = useLocalSearchParams();
    const orderData = JSON.parse(sub as string);
    console.log('order', orderData);
    return (
        <>
            <Header title="Order History" />
            <ScrollView style={{ flex: 1, backgroundColor: colors.white }}>
                <View style={styles.section}>
                    <View style={styles.row}>
                        <Text style={styles.label}>Order ID</Text>
                        <Text style={styles.value}>#{orderData.purchaseId}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Order Date</Text>
                        <Text style={[styles.value, styles.bold]}>{orderData.createdAt}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Sold by</Text>
                        <Text style={styles.value}>{orderData.vendor}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Items Total</Text>
                        <Text style={styles.value}>₦{orderData.amount.toLocaleString()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Delivery fee</Text>
                        <Text style={styles.value}>₦{orderData?.payment?.deliveryFee.toLocaleString()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Discount</Text>
                        <Text style={styles.value}>{orderData?.payment?.discount}%</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={[styles.label, styles.bold]}>Total Amount</Text>
                        <Text style={[styles.value, styles.bold]}>₦{orderData?.amount.toLocaleString()}</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    {/* {orderData?.products.map((product: any, idx: any) => (
          <View key={idx} style={styles.productRow}>
            <Image source={product.image} style={styles.productImage} />
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.productPrice}>₦{product.price.toLocaleString()}</Text>
              <Text style={styles.productQty}>Quantity : {product.quantity}</Text>
            </View>
            <TouchableOpacity style={styles.buyAgainBtn}>
              <Text style={styles.buyAgainText}>Buy Again</Text>
            </TouchableOpacity>
          </View>
        ))} */}
                </View>

                <Text style={styles.sectionTitle}>Delivery Address</Text>
                <View style={styles.section}>
                    <Text style={styles.bold}>{orderData?.address?.name}</Text>
                    <Text>{orderData?.address?.address}</Text>
                    <Text>{orderData?.address?.phone}</Text>
                </View>

                <Text style={styles.sectionTitle}>Payment method <Text style={styles.value}>{orderData?.payment?.method}</Text></Text>
                <View style={styles.section}>
                    <View style={styles.row}>
                        <Text>Subtotal ({orderData?.payment?.itemsCount} items)</Text>
                        <Text>₦{orderData?.amount?.toLocaleString()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text>VAT</Text>
                        <Text>₦{orderData?.payment?.vat?.toLocaleString()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text>Delivery Fee</Text>
                        <Text>₦{orderData?.payment?.deliveryFee?.toLocaleString()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.bold}>Total:</Text>
                        <Text style={styles.bold}>₦{orderData?.amount?.toLocaleString()}</Text>
                    </View>
                </View>
            </ScrollView>
        </>
    );
}

const styles = StyleSheet.create({
    section: {
        backgroundColor: '#F7F8FA',
        borderRadius: 16,
        margin: 16,
        padding: 16,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    label: {
        color: '#888',
        fontSize: 15,
    },
    value: {
        color: '#222',
        fontSize: 15,
    },
    bold: {
        fontWeight: 'bold',
    },
    sectionTitle: {
        marginLeft: 16,
        marginTop: 16,
        marginBottom: 4,
        fontWeight: 'bold',
        fontSize: 16,
    },
    productRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 8,
    },
    productImage: {
        width: 48,
        height: 48,
        borderRadius: 8,
        marginRight: 12,
    },
    productName: {
        fontWeight: 'bold',
        fontSize: 15,
    },
    productPrice: {
        color: '#222',
        fontSize: 14,
    },
    productQty: {
        color: '#888',
        fontSize: 13,
    },
    buyAgainBtn: {
        backgroundColor: '#0057FF',
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 14,
        marginLeft: 8,
    },
    buyAgainText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
