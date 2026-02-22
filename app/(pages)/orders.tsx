import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, FlatList, Image, ActivityIndicator } from 'react-native';
import Header from '@/components/ui/header';
import { useTheme } from '@/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { format, parse, parseISO } from 'date-fns';
import { useAllTransactions, Transaction } from '@/hooks/useOrders';
import { useRouter } from 'expo-router';

const PLACEHOLDER_IMAGE = require('@/assets/images/dietician.png');

interface OrderCardProps {
    order: Transaction;
    onPress: () => void;
}

const OrderCard = ({ order, onPress }: OrderCardProps) => {
    const { theme } = useTheme();
    const colors = theme.colors;
    const productName = order.plan || `Order #${order.purchaseId}`;
    const image = PLACEHOLDER_IMAGE;

    // Parse the date format from API: "16/06/2025 02:38 PM"
    let formattedDate = '';
    let time = '';

    try {
        const parsedDate = parseISO(order.dateOfTransaction);
        console.log("Parsed Date", order.dateOfTransaction)
        formattedDate = format(parsedDate, 'MMM dd, yyyy');
        time = format(parsedDate, 'hh:mm a');
    } catch (error) {
        formattedDate = order.createdAt;
        time = '';
    }

    return (
        <View style={[styles.orderCard, { backgroundColor: colors.white, shadowColor: colors.textSecondary }]}>
            {/* <Image source={image} style={styles.productImage} /> */}
            <View style={styles.orderInfo}>
                <Text style={[styles.productName, { color: colors.text }]}>
                    Amount: {order.amount?.toLocaleString('en-NG', { style: 'currency', currency: 'NGN' }) || '₦0.00'}
                </Text>
                <View style={styles.dateTimeContainer}>
                    <Ionicons name="calendar-outline" style={{ marginBottom: 5, marginRight: 3 }} size={14} color={colors.textSecondary} />
                    <Text style={[styles.dateTimeText, { color: colors.textSecondary, marginBottom: 5 }]}>
                        {order.dateOfTransaction} {time}
                    </Text>
                </View>
                {/* <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Sold by: {order.vendor}</Text> */}
            </View>
            <View style={styles.orderDetails}>
                <Text style={[styles.orderId, { color: colors.textSecondary }]}>Order #{order.transactionId}</Text>
                <Text style={{ color: order.isSuccessful ? 'green' : 'red', fontSize: 13, marginBottom: 5 }}>{order.status}</Text>
                <TouchableOpacity onPress={onPress}>
                    <Text style={[styles.viewOrderLink, { color: colors.primary }]}>View order</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

export default function OrdersScreen() {
    const [selectedTab, setSelectedTab] = useState('All');
    const { theme } = useTheme();
    const colors = theme.colors;
    const { data, isLoading, isError, refetch } = useAllTransactions();

    console.log("Data", data)
    const transactions = data || [];
    const router = useRouter();
    // const tabs = ['All', 'Ongoing', 'Completed'];
    const tabs = ['All'];

    // Filter by status if needed in the future
    const filteredOrders = transactions.filter(order => {
        if (selectedTab === 'All') return true;
        return order.status === selectedTab;
    });

    console.log("Filtered Orders", filteredOrders)
    const handleViewOrder = (order: Transaction) => {
        router.push({ pathname: './order-details', params: { order: JSON.stringify(order) } });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="My Orders" />
            <View style={{ backgroundColor: colors.background, flex: 1, paddingTop: 20 }}>
                {isLoading ? (
                    <View style={styles.emptyState}>
                        <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                ) : isError ? (
                    <View style={styles.emptyState}>
                        <Text style={[styles.emptyStateTitle, { color: colors.text }]}>Failed to load orders</Text>
                        <TouchableOpacity onPress={() => refetch()}>
                            <Text style={[styles.viewOrderLink, { color: colors.primary }]}>Tap to retry</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <FlatList
                        data={filteredOrders}
                        keyExtractor={(item, index) => `${item.purchaseId}-${index}`}
                        renderItem={({ item }) => <OrderCard order={item} onPress={() => handleViewOrder(item)} />}
                        contentContainerStyle={styles.orderList}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No Orders Yet</Text>
                                <Text style={[styles.emptyStateSubtitle, { color: colors.textSecondary }]}>Your {selectedTab.toLowerCase()} orders will appear here.</Text>
                            </View>
                        }
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabContainer: {
        flexDirection: 'row',
        borderRadius: 8,
        marginHorizontal: 24,
        marginTop: 16,
        marginBottom: 16,
        padding: 4,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: 6,
        width: '30%'
    },
    tabText: {
        fontSize: 15,
        fontFamily: 'Poppins-Medium',
    },
    orderList: {
        paddingHorizontal: 24,
    },
    orderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        marginBottom: 16,
        padding: 12,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    productImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
    },
    orderInfo: {
        flex: 1,
        marginLeft: 12,
    },
    productName: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
        marginBottom: 4,
    },
    dateTimeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateTimeText: {
        fontSize: 11,
        fontFamily: 'Poppins-Regular',
        marginLeft: 6,
    },
    orderDetails: {
        alignItems: 'flex-end',
    },
    orderId: {
        fontSize: 11,
        fontFamily: 'Poppins-Regular',
        marginBottom: 4,
    },
    viewOrderLink: {
        fontSize: 11,
        fontFamily: 'Poppins-Medium',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyStateTitle: {
        fontSize: 20,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    emptyStateSubtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
    },
}); 