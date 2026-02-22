import React from 'react';
import {
    View, ScrollView, Text, StyleSheet, TouchableOpacity, Alert,
    SafeAreaView, Image,
} from 'react-native';
import { useForm, Controller, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import AddressSelector from '@/components/AddressSelector';
import PhoneInput from '@/components/PhoneInput';
import NotesInput from '@/components/NotesInput';
import PaymentMethodSelector from '@/components/PaymentMethodSelector';
import OrderSummary from '@/components/OrderSummary';
import { usePlaceOrder } from '@/hooks/usePlaceOrder';
import Header from '@/components/ui/header';
import { useCartOperations, CartItem } from '@/context/CartContext';
import { useWalletBalance } from '@/hooks/useWallet';
import { router } from 'expo-router';
import Loader from '@/components/Loader';
import { useTheme } from '@/context/ThemeContext';

type OrderFormData = {
    address: string;
    phone: string;
    payment: string;
    notes: string;
}

// Validation schema
const schema = yup.object().shape({
    address: yup.string().required('Please select an address'),
    phone: yup.string().required('Phone number is required'),
    payment: yup.string().required('Select a payment method'),
    notes: yup.string().optional(),
});

export default function CheckoutScreen() {
    const { control, handleSubmit, setValue } = useForm<OrderFormData>({
        defaultValues: {
            address: '',
            phone: '',
            payment: '',
            notes: '',
        },
        resolver: yupResolver(schema) as any,
    });

    const { mutate: placeOrder, isPending } = usePlaceOrder();
    const { items, total, clearCart } = useCartOperations();
    const { data: walletData, isLoading: isLoadingWallet } = useWalletBalance();
    const { theme } = useTheme();
    const colors = theme.colors;

    const onSubmit: SubmitHandler<OrderFormData> = (data) => {
        if (items.length === 0) {
            Alert.alert('Empty Cart', 'Your cart is empty');
            return;
        }

        // Check if wallet has sufficient balance when paying with wallet
        if (data.payment === 'wallet') {
            const walletBalance = walletData?.balance || 0;
            const orderTotal = total + (total > 0 ? 2000 : 0); // Including delivery fee
            if (walletBalance < orderTotal) {
                Alert.alert('Wallet Balance', 'Insufficient wallet balance');
                return;
            }
        }

        const orderData = {
            cartId: 0, // You'll need to get this from your cart context or API
            note: data.notes || '',
            paymentType: data.payment === 'wallet' ? 1 : 0 as 0 | 1, // 1 for wallet, 0 for card
        };

        placeOrder(orderData, {
            onSuccess: (response) => {
                Alert.alert(
                    'Success',
                    'Order placed successfully!',
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                // clearCart();
                                router.replace('/');
                            },
                        },
                    ]
                );
            },
            onError: (error) => {
                Alert.alert('Checkout', error?.message || 'Something went wrong.');
            },
        });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Header title="Checkout" />
            <ScrollView style={[styles.scrollView, { backgroundColor: colors.background }]}>
                {/* Address Selection */}
                <Controller
                    control={control}
                    name="address"
                    render={({ field: { value, onChange } }) => (
                        <AddressSelector
                            selected={value}
                            onSelect={onChange}
                        />
                    )}
                />

                {/* Phone Input */}
                <Controller
                    control={control}
                    name="phone"
                    render={({ field: { value, onChange } }) => (
                        <PhoneInput
                            value={value}
                            onChange={onChange}
                        />
                    )}
                />

                {/* Order Items */}
                <View style={[styles.section, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Order Items ({items.length})</Text>
                    {items.map((item: CartItem) => (
                        <View key={item.id} style={styles.orderItem}>
                            <Image source={item.image} style={styles.itemImage} />
                            <View style={styles.itemInfo}>
                                <Text style={[styles.itemTitle, { color: colors.text }]}>{item.name}</Text>
                                <Text style={[styles.itemPrice, { color: colors.text }]}>₦{item.price.toLocaleString()}</Text>
                                <Text style={[styles.itemQuantity, { color: colors.textSecondary }]}>Qty: {item.quantity}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* Notes Input */}
                <Controller
                    control={control}
                    name="notes"
                    render={({ field: { value, onChange } }) => (
                        <NotesInput
                            value={value}
                            onChange={onChange}
                        />
                    )}
                />

                {/* Payment Method */}
                <Controller
                    control={control}
                    name="payment"
                    render={({ field: { value, onChange } }) => (
                        <PaymentMethodSelector
                            selected={value}
                            onSelect={onChange}
                            walletBalance={walletData?.balance || 0}
                            isLoadingWallet={isLoadingWallet}
                        />
                    )}
                />

                {/* Order Summary */}
                <OrderSummary />
            </ScrollView>

            <View style={[styles.footer, { backgroundColor: colors.surface }]}>
                <TouchableOpacity
                    style={[
                        styles.button,
                        { backgroundColor: colors.primary },
                        items.length === 0 && { opacity: 0.5 }
                    ]}
                    onPress={handleSubmit(onSubmit)}
                    disabled={isPending || items.length === 0}
                >
                    <Text style={[styles.buttonText, { color: colors.white }]}>
                        {isPending ? 'Placing Order...' : 'Place Order'}
                    </Text>
                </TouchableOpacity>
            </View>

            <Loader isVisible={isPending || isLoadingWallet} message="Processing..." />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // backgroundColor: '#FFFFFF', // replaced by theme
    },
    scrollView: {
        flex: 1,
        // backgroundColor: '#FFFFFF', // replaced by theme
    },
    section: {
        padding: 16,
        borderBottomWidth: 1,
        // borderBottomColor: '#E5E5EA', // replaced by theme
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
        // color: '#333', // replaced by theme
    },
    orderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    itemImage: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 12,
    },
    itemInfo: {
        flex: 1,
    },
    itemTitle: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 4,
        // color: '#333', // replaced by theme
    },
    itemPrice: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 2,
        // color: '#333', // replaced by theme
    },
    itemQuantity: {
        fontSize: 14,
        // color: '#666', // replaced by theme
    },
    footer: {
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    button: {
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        // backgroundColor: '#007AFF', // replaced by theme
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
        // color: '#FFFFFF', // replaced by theme
    },
});
