import React, { useState, useMemo } from 'react';
import {
    View, ScrollView, Text, StyleSheet, TouchableOpacity, Alert,
    SafeAreaView, Image, Pressable, ActivityIndicator, TextInput, Modal
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import AddressSelector from '@/components/AddressSelector';
import PhoneInput from '@/components/PhoneInput';
import NotesInput from '@/components/NotesInput';
import PaymentMethodSelector from '@/components/PaymentMethodSelector';
import OrderSummary from '@/components/OrderSummary';
import { usePlaceOrder } from '@/hooks/usePlaceOrder';
import { useVerifyCodeHook, usePayWithWalletHook, usePaymentCallbackHook, useGetCard, useGetChargesHook, useResendOtpHook, useUpgradeBvnHook } from '@/hooks/usePayment';
import Header from '@/components/ui/header';
import { useCartOperations, CartItem } from '@/context/CartContext';
import { useWalletBalance } from '@/hooks/useWallet';
import { useUserDataStore } from '@/store/userDataStore';
import VerificationCodeModal from '../components/VerificationCodeModal';
import { PaystackModal } from '@/components/PaystackModal';
import { useTheme } from '@/context/ThemeContext';
import Loader from '@/components/Loader';
import AddAddressModal from '@/components/AddAddressModal';

interface FormData {
    address: string;
    payment: string;
    notes: string;
}

interface Address {
    id: string;
    name: string;
    address: string;
    phone: string;
    isDefault?: boolean;
}

interface VerifyCodeResponse {
    code: string;
    data: {
        orderNumber: string;
    };
    description?: string;
}

interface VerifyCodePayload {
    transactionId: string;
    otp: string;
}

// Validation schema
const schema = yup.object().shape({
    address: yup.string().required('Please select an address'),
    payment: yup.string().required('Select a payment method'),
    notes: yup.string().optional().default(undefined),
});

type PaymentMethod = {
    id: string;
    label: string;
    icon: 'credit-card' | 'repeat';
    disabled?: boolean;
};

const PAYMENT_METHODS: PaymentMethod[] = [
    { id: 'wallet', label: 'Wallet', icon: 'credit-card', disabled: false },
    { id: 'card', label: 'Card', icon: 'credit-card', disabled: false },
    // { id: 'transfer', label: 'Transfer', icon: 'repeat', disabled: true },
];

export default function CheckoutScreen() {
    const router = useRouter();
    const { theme, isDark } = useTheme();
    const { control, handleSubmit, watch, setValue } = useForm<FormData>({
        defaultValues: {
            address: '1',
            payment: 'wallet',
            notes: '',
        },
        resolver: yupResolver(schema) as any,
    });

    const selectedPayment = watch('payment');
    const { items, total, clearCart, updateCartItems, cartId } = useCartOperations();
    const { data: walletData, isLoading: isLoadingWallet, refetch: refetchWallet } = useWalletBalance();
    const { mutate: placeOrder, isPending: isPlacingOrder } = usePlaceOrder();
    const [stampDuty, setStampDuty] = useState<number>(0);
    const [vat, setVat] = useState<number>(0);
    const { mutate: verifyCode, isPending: isVerifyingCode, isSuccess: isVerified } = useVerifyCodeHook();
    const { mutate: payWithWallet } = usePayWithWalletHook();
    const { mutate: paymentCallback } = usePaymentCallbackHook();
    const { mutate: resendOtp, isPending: isResendingOtp } = useResendOtpHook();
    const profile = useUserDataStore(state => state.profile);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [showAddressModal, setShowAddressModal] = useState(false);
    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
    const [showBvnModal, setShowBvnModal] = useState(false);
    const [bvn, setBvn] = useState('');
    const [isSummaryExpanded, setIsSummaryExpanded] = useState(true);
    const [expandedVendors, setExpandedVendors] = useState<Set<string>>(new Set());
    const { mutateAsync: upgradeBvn, isPending: isUpgrading } = useUpgradeBvnHook();

    // Helper function to check if an option is delivery-related
    const isDeliveryOption = (optionName?: string) => {
        if (!optionName) return false;
        const name = optionName.toLowerCase();
        return name.includes('delivery') || name.includes('shipping') || name.includes('transport');
    };

    const {
        perItemDeliveryChargesByVendor,
        deliveryFeesByVendor,
        vendorRawTotals,
        vendorItemCounts,
    } = useMemo(() => {
        const perItemDeliveryChargesMap: Record<string, number> = {};
        const deliveryFeesMap: Record<string, number> = {};
        const vendorTotalsMap: Record<string, number> = {};
        const vendorCountsMap: Record<string, number> = {};
        const seenVendorOptions: Record<string, Set<string>> = {};

        for (const item of items) {
            const vendorKey = item.vendor || 'Others';

            if (!perItemDeliveryChargesMap[vendorKey]) {
                perItemDeliveryChargesMap[vendorKey] = 0;
            }
            if (!deliveryFeesMap[vendorKey]) {
                deliveryFeesMap[vendorKey] = 0;
            }
            if (!vendorTotalsMap[vendorKey]) {
                vendorTotalsMap[vendorKey] = 0;
            }
            if (!vendorCountsMap[vendorKey]) {
                vendorCountsMap[vendorKey] = 0;
            }
            if (!seenVendorOptions[vendorKey]) {
                seenVendorOptions[vendorKey] = new Set();
            }

            const deliveryOptions = Array.isArray(item.selectedOptions)
                ? item.selectedOptions.filter(option => isDeliveryOption(option.name))
                : [];

            const deliveryChargePerItem = deliveryOptions.reduce((sum, option) => sum + (option.amount || 0), 0);

            perItemDeliveryChargesMap[vendorKey] += deliveryChargePerItem * item.quantity;
            vendorTotalsMap[vendorKey] += item.price * item.quantity;
            vendorCountsMap[vendorKey] += item.quantity;

            for (const option of deliveryOptions) {
                const optionKey = `${option.id ?? option.name}-${option.amount ?? 0}`;
                if (!seenVendorOptions[vendorKey].has(optionKey)) {
                    deliveryFeesMap[vendorKey] += option.amount || 0;
                    seenVendorOptions[vendorKey].add(optionKey);
                }
            }
        }

        return {
            perItemDeliveryChargesByVendor: perItemDeliveryChargesMap,
            deliveryFeesByVendor: deliveryFeesMap,
            vendorRawTotals: vendorTotalsMap,
            vendorItemCounts: vendorCountsMap,
        };
    }, [items]);

    const perItemDeliveryCharges = useMemo(() => {
        return Object.values(perItemDeliveryChargesByVendor).reduce((sum, charge) => sum + charge, 0);
    }, [perItemDeliveryChargesByVendor]);

    const deliveryFeeFromItems = useMemo(() => {
        return Object.values(deliveryFeesByVendor).reduce((sum, fee) => sum + fee, 0);
    }, [deliveryFeesByVendor]);

    const itemsSubtotal = useMemo(() => {
        console.log('total', total);
        console.log('perItemDeliveryCharges', perItemDeliveryCharges);
        const subtotal = total;
        return subtotal > 0 ? subtotal : 0;
    }, [total, perItemDeliveryCharges]);

    const computedItemTotal = useMemo(() => {
        return itemsSubtotal + deliveryFeeFromItems;
    }, [itemsSubtotal, deliveryFeeFromItems]);

    // Group items by vendor
    const itemsByVendor = useMemo(() => {
        const groups: Record<string, CartItem[]> = {};
        for (const item of items) {
            const key = item.vendor || 'Others';
            if (!groups[key]) groups[key] = [];
            groups[key].push(item);
        }
        return groups;
    }, [items]);

    // Initialize all vendors as expanded by default
    React.useEffect(() => {
        if (Object.keys(itemsByVendor).length > 0) {
            const allVendors = new Set(Object.keys(itemsByVendor));
            setExpandedVendors(allVendors);
        }
    }, [itemsByVendor]);

    const toggleVendor = (vendor: string) => {
        setExpandedVendors(prev => {
            const newSet = new Set(prev);
            if (newSet.has(vendor)) {
                newSet.delete(vendor);
            } else {
                newSet.add(vendor);
            }
            return newSet;
        });
    };

    const vendorSubtotal = (vendor: string) => {
        const rawTotal = vendorRawTotals[vendor] || 0;
        const perItemDelivery = perItemDeliveryChargesByVendor[vendor] || 0;
        const vendorDeliveryFee = deliveryFeesByVendor[vendor] || 0;
        const subtotal = rawTotal;
        return subtotal > 0 ? subtotal : 0;
    };

    // const vat = total * 0.075; // 7.5% VAT
    // const vat = 0; // 7.5% VAT

    // Dynamic transaction fee for wallet using Payment/GetCharges
    const { mutateAsync: getCharges, isPending: isChargesLoading } = useGetChargesHook();
    console.log('isChargesLoading', isChargesLoading);
    console.log('selectedPayment', selectedPayment);
    console.log('total', total);
    const [paymentCharge, setPaymentCharge] = useState<number>(0);
    const [chargesError, setChargesError] = useState<string | null>(null);

    // Fetch charges only when wallet is selected
    React.useEffect(() => {
        const fetchCharges = async () => {
            if (selectedPayment !== 'wallet') {
                setPaymentCharge(0);
                setChargesError(null);
                // return;
            }
            try {
                setChargesError(null);
                const res = await getCharges({ type: 1, cartId: cartId || 0, expertTransactionId: 0 });
                console.log('res', res.data);
                setPaymentCharge(res?.data?.charge || 0);
                setStampDuty(res?.data?.stampDutyCharge || 0);
                setVat(res?.data?.vat || 0);
            } catch (e: any) {
                setPaymentCharge(0);
                setChargesError(e?.response?.data?.description || e?.message || 'Failed to fetch charges');
            }
        };
        fetchCharges();
    }, [selectedPayment]);

    // Final total includes dynamic wallet charge only for wallet payments
    const finalTotal = computedItemTotal + vat + (selectedPayment === 'wallet' ? (isChargesLoading ? 0 : paymentCharge) : 0);
    const walletBalance = walletData?.balance || 0;
    const remainingBalance = walletBalance - finalTotal;
    const [loading, setLoading] = useState(false);
    const [transactionId, setTransactionId] = useState('');
    const [showPaystack, setShowPaystack] = useState(false);
    const [paystackReference, setPaystackReference] = useState(0);
    const [amount, setAmount] = useState(0);
    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.colors.background,
            paddingBottom: 0,
        },
        content: {
            flex: 1,
            // padding: theme.spacing.md,
        },
        section: {
            marginBottom: theme.spacing.lg,
            backgroundColor: theme.colors.surface,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.md * 1.5,
            // borderWidth: 1,
            // borderColor: theme.colors.border,
        },
        sectionHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: theme.spacing.md,
        },
        sectionTitle: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: theme.spacing.md,
        },
        changeLink: {
            color: theme.colors.primary,
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
        },
        addressList: {
            gap: theme.spacing.md,
        },
        addressCard: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: theme.spacing.md,
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            borderWidth: 1,
            borderColor: theme.colors.border,
        },
        radioButton: {
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: 2,
            borderColor: theme.colors.primary,
            marginRight: theme.spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'flex-start',
        },
        radioInner: {
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: theme.colors.primary,
        },
        addressInfo: {
            flex: 1,
        },
        addressName: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: 4,
        },
        addressText: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            marginBottom: 4,
        },
        addressPhone: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
        },
        defaultTag: {
            fontSize: 12,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.primary,
            marginTop: 4,
        },
        orderItem: {
            marginBottom: theme.spacing.md,
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            padding: theme.spacing.md,
        },
        itemMainContent: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        itemImage: {
            width: 60,
            height: 60,
            borderRadius: theme.borderRadius.md,
            marginRight: theme.spacing.md,
        },
        itemInfo: {
            flex: 1,
        },
        itemTitle: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: 4,
            textTransform: 'capitalize'
        },
        itemPrice: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.primary,
            marginBottom: 4,
        },
        itemQuantity: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
        },
        notesInput: {
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            padding: theme.spacing.md,
            minHeight: 100,
            justifyContent: 'center',
            alignItems: 'center',
        },
        notesPlaceholder: {
            color: theme.colors.textSecondary,
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
        },
        paymentMethods: {
            flexDirection: 'row',
            gap: theme.spacing.md,
            backgroundColor: theme.colors.grayLighter,
            padding: theme.spacing.md / 2,
            borderRadius: theme.borderRadius.md,
        },
        paymentMethod: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            padding: theme.spacing.md / 2,
            borderRadius: theme.borderRadius.md,
            borderColor: theme.colors.border,
        },
        paymentMethodSelected: {
            backgroundColor: theme.colors.white,
            borderColor: theme.colors.border,
            paddingHorizontal: 15



        },
        paymentMethodDisabled: {
            opacity: 0.5,
        },
        paymentMethodText: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.text,
        },
        paymentMethodTextSelected: {
            color: theme.colors.text,
        },
        paymentMethodTextDisabled: {
            color: theme.colors.textSecondary,
        },
        balanceRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: theme.spacing.sm,
        },
        balanceLabel: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
        },
        balanceAmount: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        remainingLabel: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
        },
        remainingAmount: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        negativeBalance: {
            color: theme.colors.error,
        },
        topUpButton: {
            backgroundColor: theme.colors.surface,
            borderRadius: theme.borderRadius.md,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            alignItems: 'center',
            marginTop: theme.spacing.md,
        },
        topUpText: {
            color: theme.colors.primary,
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
        },
        summaryRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: theme.spacing.sm,
        },
        summaryLabel: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
        },
        summaryAmount: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.text,
        },
        totalRow: {
            marginTop: theme.spacing.md,
            paddingVertical: theme.spacing.md,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
        },
        totalLabel: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        totalAmount: {
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.primary,
        },
        button: {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.borderRadius.full,
            paddingVertical: theme.spacing.md / 1.2,
            alignItems: 'center',
            marginTop: theme.spacing.md,
        },
        buttonDisabled: {
            opacity: 0.5,
        },
        buttonText: {
            color: theme.colors.staticWhite,
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        },
        autoRenewCheckbox: {
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 8,
        },
        checkbox: {
            width: 20,
            height: 20,
            borderWidth: 2,
            borderRadius: 4,
            marginRight: 8,
            alignItems: 'center',
            justifyContent: 'center',
        },
        autoRenewText: {
            fontSize: 12,
            fontWeight: '500',
        },
        expandButton: {
            alignSelf: 'center',
            padding: theme.spacing.sm,
            // marginTop: theme.spacing.sm,
        },
        itemDetails: {
            marginTop: theme.spacing.md,
            paddingTop: theme.spacing.md,
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
        },
        detailRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: theme.spacing.sm,
        },
        detailLabel: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            textTransform: 'capitalize'
        },
        detailValue: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.text,
        },
    });

    const { data: cardData } = useGetCard("getcards");
    const hasCard = Array.isArray(cardData?.data?.data) && cardData.data.data.length > 0;
    const hasAutoRenew = items.some(item => item.autoRenew);


    const onSubmit = (data: FormData) => {
        if (items.length === 0) {
            Alert.alert('Empty Cart', 'Your cart is empty');
            return;
        }

        if (data.payment === 'wallet' && walletData?.isLocked) {
            Alert.alert('Wallet Locked', 'Please update your BVN to use your wallet.');
            setShowBvnModal(true);
            return;
        }

        // Check if wallet has sufficient balance when paying with wallet
        if (data.payment === 'wallet' && remainingBalance < 0) {
            Alert.alert('Wallet Balance', 'Insufficient wallet balance');
            return;
        }

        const orderData = {
            cartId: parseInt(cartId?.toString() || '0', 10), // You'll need to get this from your cart context or API
            note: data.notes || '',
            paymentType: data.payment === 'wallet' ? 1 : 0 as 0 | 1, // 1 for wallet, 0 for card
        };
        console.log('orderData', orderData)
        placeOrder(orderData, {
            onSuccess: (response) => {
                console.log('response', response);
                setTransactionId(response.data?.transactionId || '');
                if (response.data?.requiresOtp === false) {
                    // Go directly to Paystack payment
                    console.log('response.data.transactionId', response);

                    const initializepayment = verifyCode({ transactionId: response.data.transactionId.toString() }, {
                        onSuccess: (response) => {
                            console.log('response verify', response);
                            setPaystackReference(response.data.data.reference);
                            setShowPaystack(true);

                        },
                        onError: (error) => {
                            console.log('error initializepayment', error);
                        }
                    });
                } else {
                    setIsModalVisible(true); // Show code modal
                }
            },
            onError: (error) => {
                console.log('error ceckout', error);
                Alert.alert('Checkout', error?.data.description || 'Something went wrong.');
            },
        });
    };

    // Mock data - replace with actual data from your state management
    const addresses = [
        {
            id: '1',
            name: profile?.fullName || '',
            address: profile?.deliveryAddress || profile?.address || '',
            phone: profile?.phoneNumber || '',
            isDefault: !profile?.deliveryAddress,
        },
        ...(profile?.deliveryAddress ? [{
            id: '2',
            name: profile?.fullName || '',
            address: profile?.address || '',
            phone: profile?.phoneNumber || '',
            // isDefault: true,
        }] : [])
    ];

    const handleAddressUpdate = () => {
        // The addresses array will automatically update since it uses profile data
        setShowAddressModal(false);
    };

    const toggleItemExpansion = (itemId: string) => {
        const newExpandedItems = new Set(expandedItems);
        if (newExpandedItems.has(itemId)) {
            newExpandedItems.delete(itemId);
        } else {
            newExpandedItems.add(itemId);
        }
        setExpandedItems(newExpandedItems);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.white }]}>
            <Header title="Checkout" />
            <ScrollView style={[styles.content, { backgroundColor: theme.colors.background, paddingTop: 10, borderTopLeftRadius: theme.borderRadius.md, borderTopRightRadius: theme.borderRadius.md }]}>
                {/* Delivery Address */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Delivery Address</Text>
                        <TouchableOpacity onPress={() => setShowAddressModal(true)}>
                            <Text style={styles.changeLink}>Change Address</Text>
                        </TouchableOpacity>
                    </View>

                    <Controller
                        control={control}
                        name="address"
                        render={({ field: { value, onChange } }) => (
                            <View style={styles.addressList}>
                                {addresses.map((addr) => (
                                    <Pressable
                                        key={addr.id}
                                        style={styles.addressCard}
                                        onPress={() => onChange(addr.id)}
                                    >
                                        <View style={styles.radioButton}>
                                            {value === addr.id && <View style={styles.radioInner} />}
                                        </View>
                                        <View style={styles.addressInfo}>
                                            <Text style={styles.addressName}>{addr.name}</Text>
                                            <Text style={styles.addressText}>{addr.address}</Text>
                                            <Text style={styles.addressPhone}>{addr.phone}</Text>
                                            {addr.isDefault && (
                                                <Text style={styles.defaultTag}>Default address</Text>
                                            )}
                                        </View>
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    />
                </View>

                {/* Order Items */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Order Items ({items.length})</Text>
                        <TouchableOpacity onPress={() => router.push('/cart')}>
                            <Text style={styles.changeLink}>View Cart</Text>
                        </TouchableOpacity>
                    </View>

                    {Object.entries(itemsByVendor).map(([vendor, vendorItems]) => {
                        const isExpanded = expandedVendors.has(vendor);
                        const vendorDeliveryFee = deliveryFeesByVendor[vendor] || 0;
                        const vendorTotal = vendorSubtotal(vendor);
                        const vendorItemCount = vendorItemCounts[vendor] || 0;
                        return (
                            <View key={vendor} style={{ marginBottom: 16 }}>
                                <TouchableOpacity
                                    style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: 12,
                                        paddingHorizontal: 4,
                                        paddingVertical: 8,
                                        backgroundColor: theme.colors.primary + '10',
                                        borderRadius: 8,
                                        borderLeftWidth: 4,
                                        borderLeftColor: theme.colors.primary
                                    }}
                                    onPress={() => toggleVendor(vendor)}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                        <View style={{
                                            backgroundColor: theme.colors.lightBlue,
                                            paddingHorizontal: 8,
                                            paddingVertical: 4,
                                            borderRadius: 12,
                                            marginRight: 8
                                        }}>
                                            <Text style={{
                                                fontFamily: 'Poppins-SemiBold',
                                                fontSize: 12,
                                                color: theme.colors.primary
                                            }}>{vendor}</Text>
                                        </View>
                                        <Text style={{
                                            fontFamily: 'Poppins-Medium',
                                            fontSize: 12,
                                            color: theme.colors.textSecondary
                                        }}>
                                            {vendorItemCount} item{vendorItemCount > 1 ? 's' : ''}
                                        </Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <View style={{ alignItems: 'flex-end', marginRight: 4 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: vendorDeliveryFee > 0 ? 2 : 0 }}>
                                                <Text style={{
                                                    fontFamily: 'Poppins-Regular',
                                                    fontSize: 12,
                                                    color: theme.colors.textSecondary,
                                                }}>
                                                    Subtotal:
                                                </Text>
                                                <Text style={{
                                                    fontFamily: 'Poppins-SemiBold',
                                                    fontSize: 14,
                                                    color: theme.colors.primary,
                                                }}>
                                                    ₦{vendorTotal.toLocaleString()}
                                                </Text>
                                            </View>
                                            {vendorDeliveryFee > 0 && (
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                    <Text style={{
                                                        fontFamily: 'Poppins-Regular',
                                                        fontSize: 12,
                                                        color: theme.colors.textSecondary,
                                                    }}>
                                                        Delivery Fee:
                                                    </Text>
                                                    <Text style={{
                                                        fontFamily: 'Poppins-Medium',
                                                        fontSize: 12,
                                                        color: theme.colors.textSecondary,
                                                    }}>
                                                        ₦{vendorDeliveryFee.toLocaleString()}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                        <Ionicons
                                            name={isExpanded ? "chevron-up" : "chevron-down"}
                                            size={20}
                                            color={theme.colors.primary}
                                        />
                                    </View>
                                </TouchableOpacity>

                                {isExpanded && vendorItems.map((item: CartItem) => (
                                    <View key={item.id} style={styles.orderItem}>
                                        <View style={styles.itemMainContent}>
                                            <Image
                                                source={typeof item.image === 'string' && item.image.length > 0
                                                    ? { uri: item.image }
                                                    : require('@/assets/images/Dashboard.png')}
                                                style={styles.itemImage}
                                                resizeMode="cover"
                                            />
                                            <View style={styles.itemInfo}>
                                                <Text style={styles.itemTitle}>{item.name}</Text>
                                                <Text style={styles.itemPrice}>₦{item.price.toLocaleString()}</Text>
                                                <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
                                                {item.isRenewable && (
                                                    <TouchableOpacity
                                                        style={styles.autoRenewCheckbox}
                                                        onPress={() => {
                                                            const updatedItems = items.map(i =>
                                                                i.id === item.id
                                                                    ? { ...i, autoRenew: !i.autoRenew }
                                                                    : i
                                                            );
                                                            updateCartItems(updatedItems);
                                                        }}
                                                    >
                                                        <View style={[
                                                            styles.checkbox,
                                                            {
                                                                borderColor: theme.colors.border,
                                                                backgroundColor: item.autoRenew ? theme.colors.primary : 'transparent'
                                                            }
                                                        ]}>
                                                            {item.autoRenew && (
                                                                <Ionicons name="checkmark" size={16} color="white" />
                                                            )}
                                                        </View>
                                                        <Text style={[styles.autoRenewText, { color: theme.colors.text }]}>
                                                            Auto-renew subscription
                                                        </Text>
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>

                                        {/* Collapsible Section */}
                                        <TouchableOpacity
                                            style={styles.expandButton}
                                            onPress={() => toggleItemExpansion(item.id)}
                                        >
                                            <Ionicons
                                                name={expandedItems.has(item.id) ? "chevron-up" : "chevron-down"}
                                                size={16}
                                                color={theme.colors.textSecondary}
                                            />
                                        </TouchableOpacity>

                                        {expandedItems.has(item.id) && (
                                            <View style={styles.itemDetails}>
                                                {item.selectedOptions && Array.isArray(item.selectedOptions) && item.selectedOptions
                                                    .filter(option => !isDeliveryOption(option.name))
                                                    .map((option, index) => (
                                                        <View key={index} style={styles.detailRow}>
                                                            <Text style={styles.detailLabel}>{option.name}</Text>
                                                            <Text style={styles.detailValue}>₦{option.amount?.toLocaleString() || '0'}</Text>
                                                        </View>
                                                    ))}

                                                <View style={styles.detailRow}>
                                                    <Text style={styles.detailLabel}>Subtotal</Text>
                                                    <Text style={styles.detailValue}>₦{(item.price * item.quantity).toLocaleString()}</Text>
                                                </View>
                                                {item.isRenewable && (
                                                    <View style={styles.detailRow}>
                                                        <Text style={styles.detailLabel}>Auto-renew</Text>
                                                        <Text style={styles.detailValue}>
                                                            {item.autoRenew ? 'Enabled' : 'Disabled'}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        )}
                                    </View>
                                ))}
                            </View>
                        );
                    })}
                </View>

                {/* Add Notes */}
                <Controller
                    control={control}
                    name="notes"
                    render={({ field: { value, onChange } }) => (
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Add Notes (Optional)</Text>
                            </View>
                            <TextInput
                                style={styles.notesInput}
                                placeholder="Anything you would like us to know?"
                                placeholderTextColor="#999"
                                value={value}
                                onChangeText={onChange}
                                multiline
                                numberOfLines={3}
                                textAlignVertical="top"
                            />
                        </View>
                    )}
                />

                {/* Payment Method */}
                <Controller
                    control={control}
                    name="payment"
                    render={({ field: { value, onChange } }) => (
                        <View style={[styles.section, { marginBottom: -15 }]}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Payment Method</Text>
                            </View>
                            <View style={styles.paymentMethods}>
                                {PAYMENT_METHODS.map((method) => (
                                    <TouchableOpacity
                                        key={method.id}
                                        style={[
                                            styles.paymentMethod,
                                            value === method.id && styles.paymentMethodSelected,
                                            method.disabled && styles.paymentMethodDisabled
                                        ]}
                                        onPress={() => !method.disabled && onChange(method.id)}
                                        disabled={method.disabled}
                                    >
                                        <Feather
                                            name={method.icon}
                                            size={20}
                                            color={method.disabled ? theme.colors.gray : value === method.id ? theme.colors.text : theme.colors.textSecondary}
                                        />
                                        <Text style={[
                                            styles.paymentMethodText,
                                            value === method.id && styles.paymentMethodTextSelected,
                                            method.disabled && styles.paymentMethodTextDisabled
                                        ]}>
                                            {method.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}
                />

                {/* Wallet Balance */}
                {selectedPayment === 'wallet' && (
                    <View style={[styles.section,]}>
                        {walletData?.isLocked && (
                            <View style={{ backgroundColor: '#FFF3CD', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#FFEEBA', marginBottom: 12 }}>
                                <Text style={{ color: '#856404', marginBottom: 8, fontFamily: 'Poppins-Medium' }}>
                                    Your wallet is locked. BVN is required to use wallet payments.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setShowBvnModal(true)}
                                    style={{ backgroundColor: theme.colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}
                                >
                                    <Text style={{ color: theme.colors.white, fontFamily: 'Poppins-SemiBold' }}>Update BVN</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                        <View style={{ backgroundColor: theme.colors.grayLighter, borderRadius: theme.borderRadius.md, padding: theme.spacing.md / 2 }}>
                            <View style={styles.balanceRow}>
                                <Text style={styles.balanceLabel}>Available Balance</Text>
                                {isLoadingWallet ? (
                                    <ActivityIndicator size="small" color={theme.colors.primary} />
                                ) : (
                                    <Text style={styles.balanceAmount}>₦{walletBalance.toLocaleString()}</Text>
                                )}
                            </View>
                            {remainingBalance < 0 && (
                                <>
                                    <View style={styles.balanceRow}>
                                        <Text style={styles.negativeBalance}>Remaining Balance</Text>
                                        <Text style={[
                                            styles.remainingAmount,
                                            remainingBalance < 0 && styles.negativeBalance
                                        ]}>
                                            ₦{remainingBalance.toLocaleString()}
                                        </Text>
                                    </View>
                                    <View style={styles.balanceRow}>
                                        <Text style={[styles.balanceLabel, { fontSize: 12 }]}>Insufficient wallet balance. Please top up or select another payment method.</Text>
                                    </View>
                                    <TouchableOpacity
                                        style={styles.topUpButton}
                                        onPress={() => router.push('/wallet')}
                                    >
                                        <Text style={styles.topUpText}>Add Money to Wallet</Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </View>
                    </View>
                )}

                {/* Auto-renew warning if no card on file */}
                {hasAutoRenew && !hasCard && (
                    <View style={{ padding: 16, backgroundColor: '#FFF3CD', borderRadius: 8, margin: 16, borderColor: '#FFEEBA', borderWidth: 1 }}>
                        <Text style={{ color: '#856404', marginBottom: 8 }}>
                            To enable auto-renew, you need to add a card to your account.
                        </Text>
                        <TouchableOpacity
                            style={{ backgroundColor: theme.colors.primary, padding: 12, borderRadius: 6, alignItems: 'center' }}
                            onPress={() => router.push('/manage-cards')}
                        >
                            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Add Card</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>

            {/* Order Summary */}
            <View style={[styles.section, { marginBottom: theme.spacing.lg, paddingBottom: 10 }]}>
                <TouchableOpacity
                    style={[styles.sectionHeader, { flexDirection: 'column', alignItems: 'center' }]}
                    onPress={() => setIsSummaryExpanded(!isSummaryExpanded)}
                >
                    <View style={{
                        marginBottom: 8,
                        backgroundColor: theme.colors.primary + '20',
                        borderRadius: 8,
                        padding: 2,
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <Ionicons
                            name={isSummaryExpanded ? "chevron-down" : "chevron-up"}
                            size={20}
                            color={theme.colors.primary}
                        />
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <Text style={styles.sectionTitle}>Order Summary</Text>
                        {!isSummaryExpanded && (<Text style={styles.totalAmount}>₦{finalTotal.toLocaleString()}</Text>
                        )}
                    </View>


                </TouchableOpacity>

                {isSummaryExpanded && (
                    <>
                        <View style={[styles.summaryRow, { borderBottomWidth: 1, borderBottomColor: theme.colors.border, paddingBottom: theme.spacing.md }]}>
                            <Text style={styles.summaryLabel}>Subtotal ({items.length} items)</Text>
                            <Text style={styles.summaryAmount}>₦{itemsSubtotal.toLocaleString()}</Text>
                        </View>
                        {deliveryFeeFromItems > 0 && (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Delivery Fee</Text>
                                <Text style={styles.summaryAmount}>₦{deliveryFeeFromItems.toLocaleString()}</Text>
                            </View>
                        )}
                        {/* Only show transaction fee if payment is wallet */}
                        {selectedPayment === 'wallet' && (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Transaction fee</Text>
                                {isChargesLoading ? (
                                    <Text style={styles.summaryAmount}>Calculating...</Text>
                                ) : chargesError ? (
                                    <Text style={[styles.summaryAmount, { color: theme.colors.error }]}>--</Text>
                                ) : (
                                    <Text style={styles.summaryAmount}>₦{paymentCharge.toLocaleString()}</Text>
                                )}
                            </View>
                        )}

                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Stamp Duty</Text>
                            <Text style={styles.summaryAmount}>₦{stampDuty.toLocaleString()}</Text>
                        </View>

                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>VAT</Text>
                            <Text style={styles.summaryAmount}>₦{vat.toLocaleString()}</Text>
                        </View>

                        <View style={[styles.summaryRow, styles.totalRow]}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalAmount}>₦{finalTotal.toLocaleString()}</Text>
                        </View>
                    </>
                )}

                <TouchableOpacity
                    style={[styles.button, items.length === 0 && styles.buttonDisabled]}
                    onPress={handleSubmit(onSubmit)}
                    disabled={items.length === 0}
                >
                    <Text style={styles.buttonText}>{isPlacingOrder ? 'Placing Order...' : 'Place Order'}</Text>
                </TouchableOpacity>
            </View>
            {/* Update BVN Modal */}
            <Modal visible={showBvnModal} transparent animationType="fade" onRequestClose={() => setShowBvnModal(false)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: '85%', backgroundColor: theme.colors.surface, borderRadius: 12, padding: 16 }}>
                        <Text style={{ color: theme.colors.text, fontFamily: 'Poppins-SemiBold', fontSize: 16, marginBottom: 8 }}>Update BVN</Text>
                        <Text style={{ color: theme.colors.textSecondary, marginBottom: 12 }}>Enter your BVN to upgrade your wallet tier.</Text>
                        <TextInput
                            value={bvn}
                            onChangeText={setBvn}
                            placeholder="Enter BVN (11 digits)"
                            placeholderTextColor={theme.colors.textSecondary}
                            keyboardType="number-pad"
                            maxLength={11}
                            style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 10, color: theme.colors.text, marginBottom: 12 }}
                        />
                        <TouchableOpacity
                            onPress={async () => {
                                try {
                                    await upgradeBvn({ bvn });
                                    setShowBvnModal(false);
                                    setBvn('');
                                    refetchWallet();
                                } catch { }
                            }}
                            style={{ backgroundColor: theme.colors.primary, padding: 12, borderRadius: 8, alignItems: 'center' }}
                        >
                            <Text style={{ color: theme.colors.white }}>{isUpgrading ? 'Submitting...' : 'Submit'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setShowBvnModal(false)} style={{ marginTop: 8, alignItems: 'center' }}>
                            <Text style={{ color: theme.colors.textSecondary }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            <VerificationCodeModal
                email={profile?.email || ''}
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                onResend={() => {
                    setLoading(true);
                    resendOtp({ transactionId: parseInt(transactionId) }, {
                        onSuccess: (response) => {
                            console.log('response', response);
                            setLoading(false);
                        },
                        onError: (error) => {
                            console.log('error', error);
                            setLoading(false);
                        }
                    });
                    console.log('Resending code...');
                }}
                onVerify={(code) => {
                    console.log('code', code);
                    console.log('transactionId', transactionId);
                    setLoading(true);
                    verifyCode({
                        transactionId,
                        otp: code
                    }, {
                        onSuccess: async (response) => {
                            console.log('response', response);
                            const responseData = response.data;
                            console.log('responseData', responseData);
                            if (response?.code === '00' && responseData?.data?.reference) {
                                console.log('selectedPayment', selectedPayment);

                                // Handle payment based on payment type
                                if (selectedPayment === 'wallet') {
                                    try {
                                        const walletPayload = { reference: responseData.data.reference };
                                        console.log('walletPayload', walletPayload);
                                        payWithWallet(walletPayload, {
                                            onSuccess: async (walletResponse) => {
                                                console.log('walletResponse', walletResponse);
                                                if (walletResponse?.data?.code === '00') {
                                                    // Clear cart first, then navigate
                                                    await clearCart();
                                                    router.replace({
                                                        pathname: '/order-success',
                                                        params: { orderNumber: transactionId }
                                                    });
                                                    setIsModalVisible(false);
                                                } else {
                                                    Alert.alert(
                                                        'Wallet Payment',
                                                        walletResponse?.data?.description || 'Wallet payment failed',
                                                        [{ text: 'OK' }]
                                                    );
                                                }
                                                setLoading(false);
                                            },
                                            onError: (error: any) => {
                                                console.log(' walleterror', error);
                                                Alert.alert(
                                                    'Wallet Payment',
                                                    error?.data?.description || 'Wallet payment failed',
                                                    [{ text: 'OK' }]
                                                );
                                                setLoading(false);
                                            }
                                        });
                                    } catch (error: any) {
                                        console.log('error', error);
                                        Alert.alert(
                                            'Wallet Payment',
                                            error?.response?.data?.description || 'Wallet payment failed',
                                            [{ text: 'OK' }]
                                        );
                                        setLoading(false);
                                    }
                                } else {
                                    // Handle card payment
                                    setIsModalVisible(false);
                                    setPaystackReference(responseData.data.reference);
                                    setAmount(responseData.data.amount);
                                    setShowPaystack(true);
                                    setLoading(false);
                                }
                            } else {
                                Alert.alert(
                                    'Checkout',
                                    responseData?.description || 'Failed to place order. Please try again.',
                                    [{ text: 'OK' }]
                                );
                                setLoading(false);
                            }
                        },
                        onError: (error: any) => {
                            console.log('error', error);
                            Alert.alert(
                                'Checkout',
                                error?.data?.description || 'Failed to verify code. Please try again.',
                                [{ text: 'OK' }]
                            );
                            setLoading(false);
                        }
                    });
                }}
                transactionId={parseInt(transactionId)}
            />

            {showPaystack && (
                <PaystackModal
                    visible={showPaystack}
                    publicKey={process.env.EXPO_PUBLIC_PAYSTACKKEY || ''}
                    email={profile?.email || ''}
                    amount={amount} // Convert to kobo
                    reference={paystackReference}
                    onSuccess={(response) => {
                        console.log('Paystack success:', response);
                        // Close Paystack modal first
                        setShowPaystack(false);
                        // Then show loader and process callback
                        setLoading(true);
                        paymentCallback(
                            { reference: paystackReference.toString() },
                            {
                                onSuccess: async (callbackResponse) => {
                                    console.log('Payment callback success:', callbackResponse);
                                    // Clear cart first, then navigate
                                    await clearCart();
                                    router.replace({
                                        pathname: '/order-success',
                                        params: { orderNumber: transactionId }
                                    });
                                    setIsModalVisible(false);
                                    setLoading(false);
                                },
                                onError: (error) => {
                                    console.error('Payment callback error:', error);
                                    Alert.alert(
                                        'Checkout',
                                        error?.response?.data?.description || 'Failed to complete payment. Please contact support.',
                                        [{ text: 'OK' }]
                                    );
                                    setLoading(false);
                                }
                            }
                        );
                    }}
                    onCancel={() => {
                        console.log('Paystack cancelled');
                        setShowPaystack(false);
                    }}
                />
            )}

            <AddAddressModal
                visible={showAddressModal}
                onClose={() => setShowAddressModal(false)}
                onSuccess={handleAddressUpdate}
                currentAddress={profile?.address || ''}
                currentState={profile?.state || ''}
            />

            <Loader isVisible={loading || isPlacingOrder || isVerifyingCode} message="Processing..." />
        </SafeAreaView>
    );
}
