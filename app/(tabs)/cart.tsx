import Header from '@/components/ui/header';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, FlatList, TextInput, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import type { ExternalPathString } from 'expo-router/build/types';
import { CartItem, useCartOperations } from '@/context/CartContext';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

const ShoppingCartScreen = () => {
    const { theme, isDark } = useTheme();
    const colors = theme.colors;
    const { items, total, removeItem, updateQuantity, syncWithAPI, lastSync } = useCartOperations();
    const [expandedVendors, setExpandedVendors] = useState<Set<string>>(new Set());

    useEffect(() => {
        const now = Date.now();
        if (!lastSync || now - lastSync > 5 * 60 * 1000) {
            syncWithAPI();
        }
    }, []);


    const increment = (id: string) => {
        const item = items.find(item => item.id === id);
        if (item) {
            updateQuantity(id, item.quantity + 1);
        }
    };

    const decrement = (id: string) => {
        const item = items.find(item => item.id === id);
        if (item && item.quantity > 1) {
            updateQuantity(id, item.quantity - 1);
        }
    };
    const renderItem = ({ item }: { item: CartItem }) => {
        const itemTotal = item.price * item.quantity;
        return (
            <View style={[styles.itemContainer, { backgroundColor: colors.surface }]}>
                <Image
                    source={typeof item.image === 'string' && item.image.length > 0
                        ? { uri: item.image }
                        : require('@/assets/images/Dashboard.png')}
                    style={styles.image}
                />
                <View style={{ flex: 1, flexDirection: 'column' }}>
                    <View style={styles.details}>
                        <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                        <Text style={[styles.vendorName, { color: colors.textSecondary }]}>{item.vendor}</Text>
                    </View>

                    <View style={styles.priceAndQuantity}>
                        <Text style={[styles.price, { color: colors.primary }]}>₦{item.price.toLocaleString()}</Text>
                        <View style={styles.quantityWrapper}>
                            <View style={[styles.quantityContainer, { borderColor: colors.border, backgroundColor: colors.white }]}>
                                <TouchableOpacity
                                    onPress={() => decrement(item.id)}
                                    style={[styles.quantityBtn, { backgroundColor: colors.white }]}
                                >
                                    <Text style={[styles.quantityBtnText, { color: colors.text }]}>−</Text>
                                </TouchableOpacity>
                                <Text style={[styles.quantity, { color: colors.text }]}>{item.quantity}</Text>
                                <TouchableOpacity
                                    onPress={() => increment(item.id)}
                                    style={[styles.quantityBtn, { backgroundColor: colors.white }]}
                                >
                                    <Text style={[styles.quantityBtnText, { color: colors.text }]}>＋</Text>
                                </TouchableOpacity>
                            </View>
                            <TouchableOpacity
                                onPress={() => removeItem(item.id)}
                                style={styles.deleteBtn}
                            >
                                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </View>
        )
    };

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
    useEffect(() => {
        if (Object.keys(itemsByVendor).length > 0) {
            const allVendors = new Set(Object.keys(itemsByVendor));
            setExpandedVendors(allVendors);
        }
    }, [itemsByVendor]);

    const vendorSubtotal = (vendorItems: CartItem[]) => {
        try {
            return vendorItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
        } catch {
            return 0;
        }
    };

    const vendorItemCount = (vendorItems: CartItem[]) => {
        return vendorItems.reduce((count, item) => count + (item.quantity || 0), 0);
    };

    const cartSubtotal = useMemo(() => {
        return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }, [items]);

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

    const styles = StyleSheet.create({
        itemContainer: {
            flexDirection: 'row',
            padding: Platform.OS === 'ios' ? theme.spacing.md / 1.5 : 12,
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 12,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: colors.border,
            // shadowColor: isDark ? colors.black : '#000',
            // shadowOffset: {
            //     width: 0,
            //     height: 2,
            // },
            // shadowOpacity: 0.1,
            // shadowRadius: 8,
            // elevation: 3,
        },
        image: {
            width: 68,
            height: 80,
            borderRadius: 12,
            marginRight: Platform.OS === 'ios' ? 16 : 12,
        },
        details: {
            flex: 1,
            marginRight: Platform.OS === 'ios' ? 12 : 8,
        },
        name: {
            fontSize: 16,
            fontFamily: 'Poppins',
            fontWeight: '400',
            marginBottom: 4,
        },
        vendorName: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            marginBottom: 8,
        },
        priceAndQuantity: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            marginTop: 4,
        },
        priceBlock: {
            flexDirection: 'column',
            marginRight: 12,
        },
        price: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            flexShrink: 1,
            minWidth: 0,
        },
        priceNote: {
            fontSize: 12,
            fontFamily: 'Poppins-Regular',
            marginTop: -2,
        },
        itemTotalWrapper: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },
        itemTotalLabel: {
            fontSize: 12,
            fontFamily: 'Poppins-Regular',
        },
        itemTotal: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        },
        quantityWrapper: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: Platform.OS === 'ios' ? 2 : 4,
            marginLeft: 'auto',
            minWidth: Platform.OS === 'ios' ? 120 : 110,
        },
        quantityContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#fff',
            minWidth: Platform.OS === 'ios' ? 100 : 90,
        },
        quantityBtn: {
            width: 28,
            height: 28,
            borderRadius: 6,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#F5F5F5',
            borderWidth: 1,
            borderColor: '#E0E0E0',
            flexShrink: 0,
        },
        quantityBtnText: {
            fontSize: 18,
            fontFamily: 'Poppins-Medium',
        },
        quantity: {
            marginHorizontal: Platform.OS === 'ios' ? 12 : 8,
            fontSize: 16,
            fontFamily: 'Poppins-Medium',
            minWidth: 20,
            textAlign: 'center',
        },
        deleteBtn: {
            padding: 8,
            marginLeft: 5,
        },
        footer: {
            paddingTop: 20,
            borderTopWidth: 1,
            paddingBottom: 10,
            marginHorizontal: 20
        },
        totalRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        totalLabel: {
            fontSize: 16,
            fontFamily: 'Poppins-Medium'
        },
        subLabel: {
            fontSize: 16,
            fontWeight: '400',
            fontFamily: 'Poppins'
        },
        totalAmount: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold'
        },
        note: {
            fontSize: 13,
            fontFamily: 'Poppins-Regular',
            marginTop: 4,
            alignSelf: 'center'
        },
        couponInput: {
            borderWidth: 1,
            borderRadius: 12,
            padding: 14,
            marginTop: 16,
            fontSize: 16,
            fontFamily: 'Poppins-Regular'
        },
        proceedBtn: {
            borderRadius: 25,
            paddingVertical: 16,
            alignItems: 'center',
            marginTop: 10,
        },
        proceedText: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold'
        },
        shopNowBtn: {
            borderRadius: 25,
            paddingVertical: 14,
            paddingHorizontal: 32,
            alignItems: 'center',
            marginTop: 10,
        },
        shopNowText: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        }
    });

    return (
        <SafeAreaView style={[staticStyles.container, { backgroundColor: colors.white }]}>
            <Header title="Shopping Cart" />
            <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === 'ios' ? 10 : 6 }}>
                {items.length === 0 ? (
                    <View style={staticStyles.emptyCart}>
                        <Image
                            source={require('@/assets/images/empty-cart.png')}
                            style={staticStyles.emptyCartLottie}
                            resizeMode="contain"
                        />
                        <Text style={[staticStyles.emptyCartText, { color: colors.textSecondary }]}>Your cart is empty!</Text>
                        <Text style={[staticStyles.emptyCartSubText, { color: colors.textSecondary }]}>Looks like you haven't added anything yet. Start shopping for your health and happiness!</Text>
                        <TouchableOpacity
                            style={[staticStyles.shopNowBtn, { backgroundColor: colors.primary }]}
                            onPress={() => router.push('/(pages)/(shop)' as ExternalPathString)}
                        >
                            <Text style={[staticStyles.shopNowText, { color: colors.white }]}>Shop Now</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>

                        <ScrollView
                            style={staticStyles.list}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ flexGrow: 1 }}
                        >
                            {Object.entries(itemsByVendor).map(([vendor, vendorItems]) => {
                                const isExpanded = expandedVendors.has(vendor);
                                const vendorQuantity = vendorItemCount(vendorItems);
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
                                                backgroundColor: colors.primary + '10',
                                                borderRadius: 8,
                                                borderLeftWidth: 4,
                                                borderLeftColor: colors.primary
                                            }}
                                            onPress={() => toggleVendor(vendor)}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                                <View style={{
                                                    backgroundColor: colors.lightBlue,
                                                    paddingHorizontal: 8,
                                                    paddingVertical: 4,
                                                    borderRadius: 12,
                                                    marginRight: 8
                                                }}>
                                                    <Text style={{
                                                        fontFamily: 'Poppins-SemiBold',
                                                        fontSize: 12,
                                                        color: colors.primary
                                                    }}>{vendor}</Text>
                                                </View>
                                                <Text style={{
                                                    fontFamily: 'Poppins-Medium',
                                                    fontSize: 12,
                                                    color: colors.textSecondary
                                                }}>
                                                    {vendorQuantity} item{vendorQuantity === 1 ? '' : 's'}
                                                </Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={{
                                                    fontFamily: 'Poppins-SemiBold',
                                                    fontSize: 14,
                                                    color: colors.primary,
                                                    marginRight: 8
                                                }}>
                                                    ₦{vendorSubtotal(vendorItems).toLocaleString()}
                                                </Text>
                                                <Ionicons
                                                    name={isExpanded ? "chevron-up" : "chevron-down"}
                                                    size={20}
                                                    color={colors.primary}
                                                />
                                            </View>
                                        </TouchableOpacity>
                                        {isExpanded && vendorItems.map((it) => (
                                            <React.Fragment key={it.id}>
                                                {renderItem({ item: it })}
                                            </React.Fragment>
                                        ))}
                                    </View>
                                );
                            })}
                        </ScrollView>

                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                            keyboardVerticalOffset={Platform.OS === 'ios' ? 150 : 100}
                            enabled
                            style={[staticStyles.footer,
                            { borderColor: colors.border, gap: 5, backgroundColor: colors.white, borderTopLeftRadius: theme.borderRadius.md, borderTopRightRadius: theme.borderRadius.md }]}>
                            <View style={{ marginHorizontal: Platform.OS === 'ios' ? 20 : 16 }}>
                                <View style={staticStyles.totalRow}>
                                    <Text style={[staticStyles.subLabel, { color: colors.text }]}>Sub Total:</Text>
                                    <Text style={[staticStyles.totalAmount, { color: colors.text }]}>
                                        ₦{cartSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </Text>
                                </View>
                                <View style={staticStyles.totalRow}>

                                    {/* <Text style={[staticStyles.subLabel, { color: colors.text }]}>Tax:</Text> */}
                                    {/* <Text style={[staticStyles.totalAmount, { color: colors.text }]}>
                                        ₦{(0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </Text> */}

                                </View>
                                {/* <View style={staticStyles.totalRow}>

                                    <Text style={[staticStyles.totalLabel, { color: colors.text }]}>Order Total:</Text>
                                    <Text style={[staticStyles.totalAmount, { color: colors.text }]}>
                                        ₦{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </Text>
                                </View>
                                <Text style={[staticStyles.note, { color: colors.textSecondary }]}>Delivery fee not included.</Text> */}

                                <TextInput
                                    style={[staticStyles.couponInput, {
                                        borderColor: colors.border,
                                        backgroundColor: colors.surface,
                                        color: colors.text
                                    }]}
                                    placeholder="Add coupon code"
                                    placeholderTextColor={colors.textSecondary}
                                />
                                <TouchableOpacity
                                    style={[staticStyles.proceedBtn, { backgroundColor: colors.primary, marginBottom: 10, }]}
                                    onPress={() => {
                                        router.push('/checkout' as ExternalPathString);
                                    }}
                                >
                                    <Text style={[staticStyles.proceedText, { color: colors.white }]}>Proceed to Checkout</Text>
                                </TouchableOpacity>
                            </View>
                        </KeyboardAvoidingView>

                    </>
                )}

            </View>
        </SafeAreaView>
    );
};

const staticStyles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: Platform.OS === 'ios' ? 20 : 16
    },
    list: {
        flex: 1,
        marginHorizontal: Platform.OS === 'ios' ? 20 : 16
    },
    emptyCart: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    emptyCartLottie: {
        width: 150,
        height: 150,
        marginBottom: 24,
    },
    emptyCartText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium'
    },
    emptyCartSubText: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
        marginBottom: 24,
        textAlign: 'center',
        maxWidth: '80%'
    },
    shopNowBtn: {
        borderRadius: 25,
        paddingVertical: 14,
        paddingHorizontal: 32,
        alignItems: 'center',
        marginTop: 10,
    },
    shopNowText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    footer: {
        paddingTop: Platform.OS === 'ios' ? 20 : 16,
        borderTopWidth: 1,
        paddingBottom: Platform.OS === 'ios' ? 10 : 8,
        // marginHorizontal: 20
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    totalLabel: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium'
    },
    subLabel: {
        fontSize: 16,
        fontWeight: '400',
        fontFamily: 'Poppins'
    },
    totalAmount: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold'
    },
    note: {
        fontSize: 13,
        fontFamily: 'Poppins-Regular',
        marginTop: 4,
        alignSelf: 'center'
    },
    couponInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        marginTop: 16,
        fontSize: 16,
        fontFamily: 'Poppins-Regular'
    },
    proceedBtn: {
        borderRadius: 25,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 10,
    },
    proceedText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold'
    }
});

export default ShoppingCartScreen;
