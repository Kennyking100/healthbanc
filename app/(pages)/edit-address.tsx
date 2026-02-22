import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    TextInput,
    Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import NigerianFlag from '../components/NigerianFlag';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

interface FormData {
    firstName: string;
    lastName: string;
    phone: string;
    streetAddress: string;
    landmark: string;
    city: string;
    state: string;
    localGovt: string;
    isDefault: boolean;
}

const schema = yup.object().shape({
    firstName: yup.string().required('First name is required'),
    lastName: yup.string().required('Last name is required'),
    phone: yup.string().required('Phone number is required'),
    streetAddress: yup.string().required('Street address is required'),
    landmark: yup.string(),
    city: yup.string().required('City is required'),
    state: yup.string().required('State is required'),
    localGovt: yup.string().required('Local government area is required'),
    isDefault: yup.boolean(),
});

export default function EditAddressScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const addressId = params.id as string;

    // Mock data - replace with actual data fetching
    const existingAddress = {
        firstName: 'John',
        lastName: 'Doe',
        phone: '+2348123456789',
        streetAddress: '48A, Ayorinde close, Admiralty way',
        landmark: '',
        city: 'Lekki Phase 1',
        state: 'Lagos',
        localGovt: 'Eti-Osa',
        isDefault: true,
    };

    const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
        defaultValues: existingAddress,
        resolver: yupResolver(schema),
    });

    const onSubmit = (data: FormData) => {
        // Handle updating the address
        console.log(data);
        router.back();
    };

    const renderInput = (
        name: keyof FormData,
        label: string,
        placeholder: string,
        options: {
            isPhone?: boolean;
            isDropdown?: boolean;
        } = {}
    ) => (
        <Controller
            control={control}
            name={name}
            render={({ field: { onChange, value } }) => (
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>{label}</Text>
                    {options.isPhone ? (
                        <View style={styles.phoneInputContainer}>
                            <View style={styles.countryCode}>
                                <NigerianFlag size={20} />
                                <Text style={styles.countryCodeText}>+234</Text>
                            </View>
                            <TextInput
                                style={[styles.input, styles.phoneInput]}
                                placeholder={placeholder}
                                value={typeof value === 'string' ? value.replace('+234', '') : ''}
                                onChangeText={(text) => onChange('+234' + text)}
                                keyboardType="phone-pad"
                            />
                        </View>
                    ) : options.isDropdown ? (
                        <TouchableOpacity
                            style={[styles.input, styles.dropdownInput]}
                            onPress={() => {/* Open dropdown */ }}
                        >
                            <Text style={value ? styles.inputText : styles.placeholder}>
                                {value || placeholder}
                            </Text>
                            <Feather name="chevron-down" size={20} color="#666" />
                        </TouchableOpacity>
                    ) : (
                        <TextInput
                            style={styles.input}
                            placeholder={placeholder}
                            value={value}
                            onChangeText={onChange}
                        />
                    )}
                    {errors[name] && (
                        <Text style={styles.errorText}>{errors[name]?.message}</Text>
                    )}
                </View>
            )}
        />
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Feather name="chevron-left" size={24} color="black" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Address</Text>
                <View style={{ width: 24 }} />
            </View>

            <KeyboardAwareScrollView
                style={styles.content}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraHeight={Platform.OS === 'ios' ? 150 : 200}
                extraScrollHeight={Platform.OS === 'ios' ? 150 : 200}
                keyboardOpeningTime={250}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >
                {renderInput('firstName', 'Full Name', 'Enter full name')}
                {renderInput('lastName', 'Last Name', 'Enter Last name')}
                {renderInput('phone', 'Phone Number', '08123456789', { isPhone: true })}
                {renderInput('streetAddress', 'Street Address', 'Enter Street address')}
                {renderInput('landmark', 'Landmark', 'Enter Street address')}
                {renderInput('city', 'City', 'Enter city')}
                {renderInput('state', 'State', 'Select state', { isDropdown: true })}
                {renderInput('localGovt', 'Local Govt Area', 'Select local Govt Area', { isDropdown: true })}

                <Controller
                    control={control}
                    name="isDefault"
                    render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                            style={styles.checkboxContainer}
                            onPress={() => onChange(!value)}
                        >
                            <View style={[styles.checkbox, value && styles.checkboxChecked]}>
                                {value && <Feather name="check" size={16} color="#FFF" />}
                            </View>
                            <Text style={styles.checkboxLabel}>Default shipping address</Text>
                        </TouchableOpacity>
                    )}
                />
            </KeyboardAwareScrollView>

            <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSubmit(onSubmit)}
            >
                <Text style={styles.saveButtonText}>Save Changes</Text>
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
    inputContainer: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
        color: '#000000',
        marginBottom: 8,
    },
    input: {
        height: 48,
        backgroundColor: '#F8F8F8',
        borderRadius: 8,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#000000',
    },
    phoneInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    countryCode: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F8F8',
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 48,
        marginRight: 8,
        gap: 8,
    },
    countryCodeText: {
        fontSize: 16,
        color: '#000000',
        fontWeight: '500',
    },
    phoneInput: {
        flex: 1,
    },
    dropdownInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    inputText: {
        fontSize: 16,
        color: '#000000',
    },
    placeholder: {
        fontSize: 16,
        color: '#999999',
    },
    errorText: {
        color: '#FF3B30',
        fontSize: 12,
        marginTop: 4,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 24,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#007AFF',
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxChecked: {
        backgroundColor: '#007AFF',
    },
    checkboxLabel: {
        fontSize: 16,
        color: '#000000',
    },
    saveButton: {
        margin: 16,
        padding: 16,
        backgroundColor: '#007AFF',
        borderRadius: 100,
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
}); 