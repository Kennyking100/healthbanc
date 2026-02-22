import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, ImageBackground, TouchableOpacity, ScrollView, StyleSheet, Image, ActivityIndicator, Animated } from 'react-native';
import { Checkbox } from 'react-native-paper';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useCartOperations, CartItem, useCart, isDeliveryOption } from '@/context/CartContext';
import { usePlanDetails } from '@/hooks/usePlanDetails';
import { useLogger } from '@/context/LogtailProvider';
import { PlanDescription, Charge } from '@/store/shopStore';
import ProductDetailsSkeleton from '@/components/ProductDetailsSkeleton';

interface ExtendedCartItem extends CartItem {
    selectedOptions?: Charge[];
    startDate?: string;
}

interface Plan {
    productID: number;
    productName: string;
    vendorId: number;
    isRenewable?: boolean;
    vendor: string;
    categoryName: string;
    categoryId: number;
    subCategoryName: string;
    subCategoryId: number | null;
    discount: number;
    retailPrice: number;
    availableForSubscription: boolean;
    status: number;
    planDescriptions: PlanDescription[];
    mandatoryCharges: Charge[];
    optionalCharges: Charge[];
    images: string[];
    timeLine: number;
    timePeriods: number;
    tag: string | null;
    price: number;
}

const PackageScreen = () => {
    const { planId } = useLocalSearchParams<{ planId: string }>();
    const [quantity, setQuantity] = useState(1);
    const [datePickerVisible, setDatePickerVisible] = useState(false);
    const [startDate, setStartDate] = useState<string | null>(null);
    const [planData, setPlanData] = useState<Plan | null>(null);
    const [total, setTotal] = useState(0);
    const [selectedOptions, setSelectedOptions] = useState<Charge[]>([]);

    const { theme } = useTheme();
    const { addItem } = useCartOperations();
    const { log } = useLogger();
    const colors = theme.colors;

    const { plan, isLoading, error } = usePlanDetails({
        productID: parseInt(planId || '0', 10)
    });
    const skeletonOpacity = useRef(new Animated.Value(1)).current;
    const contentOpacity = useRef(new Animated.Value(0)).current;

    // console.log('plan', plan)
    const getUniqueCharges = (charges: Charge[]) => {
        const unique = new Map();
        charges.forEach(charge => {
            const key = `${charge.id}_${charge.name}_${charge.amount}`;
            if (!unique.has(key)) {
                unique.set(key, charge);
            }
        });
        return Array.from(unique.values());
    };
    // Calculate total whenever quantity, plan, or selected options change
    const calculateTotal = useCallback(() => {
        if (!planData) return 0;

        const basePrice = planData.price;
        // Only include optional charges in the calculation since mandatory ones are always included
        const optionalChargesTotal = selectedOptions
            .filter(option => planData.optionalCharges.some((opt: Charge) => opt.id === option.id))
            .reduce((sum: number, option: Charge) => sum + option.amount, 0);

        // Add mandatory charges total
        const mandatoryChargesTotal = planData.mandatoryCharges.reduce((sum: number, charge: Charge) => sum + charge.amount, 0);

        return quantity * (basePrice);
    }, [planData, quantity, selectedOptions]);

    useEffect(() => {
        // console.log('main plan from api', plan)
        if (plan) {
            setPlanData({
                productID: plan.productID,
                productName: plan.productName,
                vendor: plan.vendor,
                vendorId: plan.vendorId,
                categoryName: plan.categoryName,
                categoryId: plan.categoryId,
                subCategoryName: plan.subCategoryName,
                subCategoryId: plan.subCategoryId,
                discount: plan.discount,
                retailPrice: plan.retailPrice,
                availableForSubscription: plan.availableForSubscription,
                status: plan.status,
                planDescriptions: plan.planDescriptions,
                mandatoryCharges: plan.mandatoryCharges,
                optionalCharges: plan.optionalCharges,
                images: plan.images,
                timeLine: plan.timeLine,
                timePeriods: plan.timePeriods,
                tag: plan.tag,
                price: plan.price,
                isRenewable: plan.isRenewable
            });
            // Initialize selected options with mandatory charges only
            const mandatorySelected = plan.mandatoryCharges;
            setSelectedOptions(mandatorySelected);
        }
    }, [plan]);

    useEffect(() => {
        setTotal(calculateTotal());
    }, [calculateTotal]);

    useEffect(() => {
        if (!startDate) {
            setStartDate(new Date().toISOString());
        }
    }, []);

    useEffect(() => {
        // Show skeleton by default when component mounts
        if (isLoading === undefined || isLoading) {
            skeletonOpacity.setValue(1);
            contentOpacity.setValue(0);
        } else {
            Animated.parallel([
                Animated.timing(skeletonOpacity, {
                    toValue: 0,
                    duration: 350,
                    useNativeDriver: true,
                }),
                Animated.timing(contentOpacity, {
                    toValue: 1,
                    duration: 350,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [isLoading]);

    const formatDateForDisplay = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const handleConfirmDate = (date: Date) => {
        setStartDate(date.toISOString());
        setDatePickerVisible(false);
    };

    const handleToggleOption = (option: Charge) => {
        // Don't allow toggling if it's a mandatory charge
        if (planData?.mandatoryCharges.some(charge => charge.id === option.id)) {
            return;
        }

        setSelectedOptions(prev => {
            // Use deep comparison
            const isSelected = prev.some(item =>
                item.id === option.id &&
                item.name === option.name &&
                item.amount === option.amount
            );

            if (isSelected) {
                return prev.filter(item =>
                    !(item.id === option.id &&
                        item.name === option.name &&
                        item.amount === option.amount)
                );
            } else {
                return [...prev, option];
            }
        });
    };

    const handleAddToCart = () => {
        if (!planData) return;

        // Separate delivery options from non-delivery options
        const deliveryOptions = selectedOptions.filter(option => isDeliveryOption(option.name));
        const nonDeliveryOptions = selectedOptions.filter(option => !isDeliveryOption(option.name));

        // Calculate base price (plan price + mandatory charges)
        const mandatoryChargesTotal = planData.mandatoryCharges.reduce((sum: number, charge: Charge) => sum + charge.amount, 0);
        const basePrice = planData.price + mandatoryChargesTotal;

        // Calculate price with only non-delivery options
        const nonDeliveryChargesTotal = nonDeliveryOptions.reduce((sum: number, option: Charge) => sum + option.amount, 0);
        const itemPrice = basePrice + nonDeliveryChargesTotal;

        // Keep all selected options (including delivery) in selectedOptions
        // but price field only includes basePrice + non-delivery options
        const cartItem: ExtendedCartItem = {
            id: `${planData.productID}`,
            planId: planData.productID,
            name: planData.productName || '',
            price: itemPrice, // Base price + non-delivery options only
            basePrice: planData.price, // Base item price without any charges
            quantity: quantity,
            image: planData?.images[0] || '',
            vendor: planData.vendor || '',
            selectedOptions: selectedOptions, // All options including delivery
            startDate: startDate || undefined,
            isRenewable: planData.isRenewable,
            subscribe: planData.availableForSubscription,
            chargeIds: selectedOptions.map(option => option.id),
        };
        console.log("cartItem", cartItem);
        addItem(cartItem);
        router.push('/cart');
    };

    const renderHighlightedText = (text: string) => {
        if (text.toLowerCase().includes("please note")) {
            return (
                <View style={styles.pleaseNoteContainer}>
                    <Text style={styles.pleaseNoteText}>
                        {text}
                    </Text>
                </View>
            );
        }
        return (
            <Text style={[styles.description, { color: colors.textSecondary }]}>
                {text}
            </Text>
        );
    };

    // Show skeleton while loading or when no data is available yet
    if (isLoading || !planData) {
        return (
            <View style={{ flex: 1 }}>
                <ProductDetailsSkeleton />
            </View>
        );
    }

    if (error) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: colors.error }}>{error || 'Plan not found'}</Text>
            </View>
        );
    }

    return (
        <View style={{ flex: 1 }}>
            <Animated.View style={{ position: 'absolute', width: '100%', height: '100%', opacity: skeletonOpacity, zIndex: 1 }} pointerEvents={isLoading ? 'auto' : 'none'}>
                <ProductDetailsSkeleton />
            </Animated.View>
            {!isLoading && planData && (
                <View style={{ flex: 1 }}>
                    <View style={[styles.container, { backgroundColor: colors.background }]}>
                        <ImageBackground
                            source={{ uri: planData?.images[0] || '' }}
                            style={styles.headerImage}
                            imageStyle={{ resizeMode: 'cover' }}
                        >
                            <TouchableOpacity
                                style={styles.backButton}
                                onPress={() => router.back()}
                            >
                                <Ionicons name="arrow-back" size={24} color="#333" />
                            </TouchableOpacity>
                        </ImageBackground>
                        <ScrollView
                            style={[styles.contentContainer, { backgroundColor: colors.background, marginBottom: 100 }]}
                            contentContainerStyle={{ paddingBottom: 100 }}
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Text style={styles.tag}>{planData.vendor}</Text>
                            </View>
                            <View style={styles.titleDescriptionContainer}>
                                <Text style={[styles.title, { color: colors.text }]}>{planData.productName}</Text>
                                <View style={styles.section}>
                                    {planData.planDescriptions.map((desc: PlanDescription, index: number) => (
                                        <View key={`desc_${desc.id || index}`}>
                                            {renderHighlightedText(desc.name)}
                                        </View>
                                    ))}
                                </View>
                            </View>
                            {planData.availableForSubscription && <TouchableOpacity
                                style={[styles.dateButton, { borderColor: colors.border }]}
                                onPress={() => setDatePickerVisible(true)}
                            >
                                <Text style={[styles.dateButtonText, { color: colors.text }]}> {formatDateForDisplay(startDate || '')} </Text>
                                <MaterialCommunityIcons name="calendar" size={24} color={colors.primary} />
                            </TouchableOpacity>}
                            {planData.mandatoryCharges.length > 0 && <View style={styles.section}>
                                <Text style={[styles.sectionTitle, { color: colors.text }]}>Mandatory Charges</Text>
                                {getUniqueCharges(planData.mandatoryCharges).map((option, index) => {
                                    const uniqueKey = `opt_${option.id}_${option.name.replace(/\s+/g, '_')}_${index}`;
                                    return (
                                        <View key={uniqueKey} style={[styles.optionRow, {
                                            borderColor: colors.border,
                                            backgroundColor: colors.surface,
                                            opacity: 0.7 // Make it look disabled
                                        }]}> <View style={[styles.customCheckbox, { borderColor: colors.border, backgroundColor: colors.primary, opacity: 0.7 }]}> <Ionicons name="checkmark" size={16} color="white" /> </View> <View style={styles.optionDetails}> <Text style={[styles.optionLabel, { color: colors.text }]}>{option.name}</Text> <Text style={[styles.optionPrice, { color: colors.text }]}>₦{option.amount.toLocaleString()}</Text> </View> </View>
                                    );
                                })}
                            </View>}
                            {planData.optionalCharges.length > 0 && <View style={styles.section}>
                                <Text style={[styles.sectionTitle, { color: colors.text }]}>Additional Charges</Text>
                                {getUniqueCharges(planData.optionalCharges).map((option, index) => {
                                    const isSelected = selectedOptions.some(item => item.id === option.id && item.name === option.name && item.amount === option.amount);
                                    const uniqueKey = `opt_${option.id}_${option.name.replace(/\s+/g, '_')}_${index}`;
                                    return (
                                        <View style={[styles.optionRow, { borderColor: colors.border, backgroundColor: colors.surface }]}> <TouchableOpacity style={[styles.customCheckbox, { borderColor: colors.border, backgroundColor: isSelected ? colors.primary : 'transparent' }]} onPress={() => handleToggleOption(option)} > {isSelected && (<Ionicons name="checkmark" size={16} color="white" />)} </TouchableOpacity> <View style={styles.optionDetails}> <Text style={[styles.optionLabel, { color: colors.text }]}>{option.name}</Text> <Text style={[styles.optionPrice, { color: colors.text }]}>₦{option.amount.toLocaleString()}</Text> </View> </View>
                                    );
                                })}
                            </View>}
                        </ScrollView>
                        <View style={[styles.bottomBar, { backgroundColor: colors.primary }]}>
                            <Text style={[styles.total, { color: colors.staticWhite }]}>₦ {total.toLocaleString()}</Text>
                            <View style={[styles.quantityBox, { borderColor: colors.staticWhite }]}>
                                <TouchableOpacity style={[styles.qtyButton, { backgroundColor: colors.staticWhite }]} onPress={() => setQuantity(Math.max(1, quantity - 1))} >
                                    <Text style={[styles.qtyBtn, { color: colors.primary }]}>−</Text> </TouchableOpacity> <Text style={[styles.qty, { color: colors.staticWhite }]}>{quantity}</Text>
                                <TouchableOpacity style={[styles.qtyButton, { backgroundColor: colors.staticWhite }]} onPress={() => setQuantity(quantity + 1)} >
                                    <Text style={[styles.qtyBtn, { color: colors.primary }]}>＋</Text> </TouchableOpacity> </View>
                            <TouchableOpacity style={[styles.cartBtn, { backgroundColor: colors.staticWhite }]} onPress={handleAddToCart} >
                                <Ionicons name="cart-outline" size={24} color={colors.primary} /> </TouchableOpacity> </View>
                        <DateTimePickerModal isVisible={datePickerVisible} mode="date" onConfirm={handleConfirmDate} onCancel={() => setDatePickerVisible(false)} />
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        // backgroundColor: 'transparent'
    },
    customCheckbox: {
        width: 24,
        height: 24,
        borderWidth: 2,
        borderRadius: 4,
        marginRight: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerImage: {
        height: 280,
        justifyContent: 'flex-start',
        paddingTop: 50,
        paddingHorizontal: 20
    },
    backButton: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 8,
        alignSelf: 'flex-start'
    },
    contentContainer: {
        flex: 1,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        marginTop: -24,
        padding: 24,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 0.5,
        borderLeftWidth: 0.5,
        borderRightWidth: 0.5,
        borderColor: '#D1D5DB'
    },
    tag: {
        color: '#1DC17B',
        fontWeight: '500',
        marginVertical: 20,
        width: '40%',
        fontSize: 12,
        borderRadius: 25,
        borderColor: '#1DC17B',
        borderWidth: 0.3,
        padding: 15,
        textAlign: 'center'
    },
    title: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 10
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '500',
        marginBottom: 16,
    },
    description: {
        fontSize: 12,
        color: '#666',
        marginBottom: 20,
        fontWeight: '400'
    },
    pleaseNoteContainer: {
        backgroundColor: '#FEF3F2',
        borderColor: '#F87171',
        borderWidth: 0.2,
        borderRadius: 8,
        padding: 12,
        marginVertical: 8
    },
    pleaseNoteText: {
        fontSize: 11,
        color: '#DC2626',
        fontWeight: '500',
        lineHeight: 16
    },
    titleDescriptionContainer: {
        // backgroundColor: '#FFFFFF',
        borderWidth: 0.2,
        borderColor: '#D1D5DB',
        borderRadius: 8,
        padding: 16,
        marginBottom: 20
    },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 8,
        padding: 14,
        marginTop: 8,
        borderWidth: 1
    },
    // checkboxContainer: {
    //     borderRadius: 4,
    //     overflow: 'hidden',
    //     width: 24,
    //     height: 24,
    //     alignItems: 'center',
    //     justifyContent: 'center',
    //     marginRight: 10,
    //     borderWidth: 1
    // },
    chargeDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1
    },
    checkboxLabel: {
        fontSize: 16,
        fontWeight: '600'
    },
    dateButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        borderWidth: 2,
        marginBottom: 20,
        backgroundColor: '#F8F9FA',
        borderColor: '#D1D5DB'
    },
    dateButtonText: {
        fontSize: 16,
        fontWeight: '400',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        flexDirection: 'row',
        padding: 16,
        width: '80%',
        alignItems: 'center',
        justifyContent: 'space-between',
        alignSelf: 'center',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        borderBottomEndRadius: 20,
        marginBottom: "1%"
    },
    total: {
        fontSize: 18,
        fontWeight: '700'
    },
    quantityBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        borderWidth: 1,
        width: '38%',
        gap: 5,
        paddingVertical: 15
    },
    qtyButton: {
        borderRadius: 32,
        width: 27,
        height: 27,
        alignItems: 'center',
        justifyContent: 'center'
    },
    qtyBtn: {
        fontSize: 18,
        fontWeight: '600'
    },
    qty: {
        fontSize: 16,
        fontWeight: '600'
    },
    cartBtn: {
        borderRadius: 12,
        padding: 15
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 8,
        padding: 14,
        marginTop: 8,
        borderWidth: 2,
        backgroundColor: '#FFFFFF',
        borderColor: '#D1D5DB'
    },
    checkboxContainer: {
        borderRadius: 4,
        overflow: 'hidden',
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
        borderWidth: 1
    },
    optionDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1
    },
    optionLabel: {
        fontSize: 16,
        fontWeight: '600',
        flexShrink: 1,
        marginRight: 10
    },
    optionPrice: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1DC17B'
    },
});

export default PackageScreen;