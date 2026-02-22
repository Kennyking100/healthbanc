import React, { useState } from 'react';
import { View, Text, ImageBackground, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Checkbox } from 'react-native-paper';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const PackageScreen = () => {
    const [quantity, setQuantity] = useState(1);
    const [datePickerVisible, setDatePickerVisible] = useState(false);
    const [startDate, setStartDate] = useState<string | null>(null);
    const [adultChecked, setAdultChecked] = useState(false);
    const [childrenChecked, setChildrenChecked] = useState(false);
    const router = useRouter();
    const [additionalCharges, setAdditionalCharges] = useState(0);
    const basePrice = 12550;
    const adultFee = 2000;
    const childrenFee = 1000;

    const total = quantity * (basePrice + (adultChecked ? adultFee : 0) + (childrenChecked ? childrenFee : 0));

    const handleConfirmDate = (date: Date) => {
        setStartDate(date.toDateString());
        setDatePickerVisible(false);
    };

    return (
        <View style={styles.container}>
            <ImageBackground
                source={require('@/assets/images/Dashboard.png')} // Replace with your actual image path
                style={styles.image}
                imageStyle={{ resizeMode: 'cover' }}
            >
                <TouchableOpacity style={styles.backButton}
                    onPress={() => router.back()}
                >
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
            </ImageBackground>

            <View style={styles.sheet}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
                    <Text style={styles.tag}>Fitness Factory</Text>
                    <Text style={styles.title}>Weekly Fitness Package</Text>
                    <Text style={styles.description}>
                        This plan is adaptable– allowing for customization based on individual needs and preferences– and aims to offer guidance for achieving desired fitness results.
                    </Text>

                    <TouchableOpacity style={styles.datePicker} onPress={() => setDatePickerVisible(true)}>
                        <Text style={styles.dateText}>{startDate || 'Choose start date'}</Text>
                        <MaterialCommunityIcons name="calendar" size={20} color="#333" />
                    </TouchableOpacity>

                    <Text style={styles.optionalTitle}>Optional</Text>
                    <View
                        style={[
                            styles.checkboxRow,
                            { borderColor: adultChecked ? '#0057FF' : '#000', borderWidth: 1, borderRadius: 8, padding: 8 }
                        ]}
                    >
                        <Checkbox
                            status={adultChecked ? 'checked' : 'unchecked'}
                            onPress={() => setAdultChecked(!adultChecked)}
                            color="#1DC17B"
                            uncheckedColor="#E6E6E6"
                        />
                        <View>
                            <Text style={styles.checkboxLabel}>Adult Registration Fee</Text>
                            <Text style={styles.subLabel}>First-time Members</Text>
                        </View>
                        <Text style={styles.price}>₦2,000</Text>
                    </View>

                    <View style={styles.checkboxRow}>
                        <Checkbox
                            status={childrenChecked ? 'checked' : 'unchecked'}
                            onPress={() => setChildrenChecked(!childrenChecked)}
                        />
                        <View>
                            <Text style={styles.checkboxLabel}>Children Registration Fee</Text>
                            <Text style={styles.subLabel}>First-time Members</Text>
                        </View>
                        <Text style={styles.price}>₦1,000</Text>
                    </View>
                </ScrollView>
            </View>

            <View style={styles.bottomBar}>
                <Text style={styles.total}>₦{total.toLocaleString()}</Text>
                <View style={styles.quantityBox}>
                    <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))}>
                        <Text style={styles.qtyBtn}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.qty}>{quantity}</Text>
                    <TouchableOpacity onPress={() => setQuantity(quantity + 1)}>
                        <Text style={styles.qtyBtn}>＋</Text>
                    </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.cartBtn}

                    onPress={

                        () => {
                            // Navigate to the cart screen
                            // Using Expo Router
                            router.push('/cart');
                        }
                    }>
                    <Ionicons name="cart-outline" size={24} color="#0057FF" />
                </TouchableOpacity>
            </View>

            <DateTimePickerModal
                isVisible={datePickerVisible}
                mode="date"
                onConfirm={handleConfirmDate}
                onCancel={() => setDatePickerVisible(false)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    image: { height: 220, justifyContent: 'flex-start', paddingTop: 50, paddingHorizontal: 20 },
    backButton: { backgroundColor: '#fff', borderRadius: 20, padding: 8, alignSelf: 'flex-start' },
    sheet: {
        flex: 1,
        backgroundColor: '#fff',
        marginTop: -30,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 20
    },
    tag: { color: '#1DC17B', fontWeight: '500', marginVertical: 20, width: '40%', fontSize: 12, borderRadius: 25, borderColor: '#1DC17B', borderWidth: 0.3, padding: 15, textAlign: 'center' },
    title: { fontSize: 16, fontWeight: '500', marginBottom: 10 },
    description: { fontSize: 12, color: '#666', marginBottom: 20, fontWeight: '400' },
    datePicker: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderColor: '#E6E6E6',
        borderWidth: 1,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20
    },
    dateText: { fontSize: 16, color: '#333' },
    optionalTitle: { fontWeight: '500', fontSize: 14, marginBottom: 12, marginTop: 20 },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    checkboxLabel: { fontSize: 16, fontWeight: '600' },
    subLabel: { fontSize: 12, color: '#777' },
    price: { marginLeft: 'auto', fontWeight: '600', fontSize: 16 },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#0057FF',
        width: '80%',
        alignItems: 'center',
        justifyContent: 'space-between',
        alignSelf: 'center',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        borderBottomEndRadius: 20,
        marginBottom: "8%"
        // paddingHorizontal: 40
    },
    total: { color: '#fff', fontSize: 18, fontWeight: '700' },
    quantityBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    qtyBtn: { fontSize: 20, fontWeight: '600', marginHorizontal: 10 },
    qty: { fontSize: 16, fontWeight: '600' },
    cartBtn: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20
    }
});

export default PackageScreen;
