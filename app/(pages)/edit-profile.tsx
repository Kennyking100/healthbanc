import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, SafeAreaView, Alert, ActivityIndicator, Modal, FlatList, Dimensions, Platform, KeyboardAvoidingView } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useUserDataStore } from '@/store/userDataStore';
import { router } from 'expo-router';
import Header from '@/components/ui/header';
import { Ionicons } from '@expo/vector-icons';
import { UserAvatar } from '@/components/UserAvatar';
import * as ImagePicker from 'expo-image-picker';
import { useImageUpload } from '@/hooks/useImageUpload';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { format, subYears } from 'date-fns';
import { NIGERIAN_STATES } from '@/constants/states';
import { Formik } from 'formik';
import * as Yup from 'yup';
import HeightWeightSelector from '@/components/HeightWeightSelector';
import { useUpdateProfile } from '@/hooks/useUpdateProfile';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Loader from '@/components/Loader';

const genderOptions = [
    { label: 'Male', value: 0 },
    { label: 'Female', value: 1 },
    // { label: 'Other', value: 2 },
];

interface HealthDetail {
    height: number;
    heightUnit: 'cm' | 'ft';
    weight: number;
    weightUnit: 'kg' | 'lbs';
}

interface ExistingHealthDetail {
    weight?: string;
    height?: string;
    allergies?: string;
}

const convertToHealthDetail = (existingDetail?: ExistingHealthDetail): HealthDetail => {
    if (!existingDetail) {
        return initialHealthDetails;
    }

    return {
        height: existingDetail.height ? parseInt(existingDetail.height, 10) : initialHealthDetails.height,
        heightUnit: 'cm',
        weight: existingDetail.weight ? parseInt(existingDetail.weight, 10) : initialHealthDetails.weight,
        weightUnit: 'kg',
    };
};

const initialHealthDetails: HealthDetail = {
    height: 170,
    heightUnit: 'cm',
    weight: 70,
    weightUnit: 'kg',
};

const cmToFeetAndInches = (cm: number) => {
    const inches = cm / 2.54;
    const feet = Math.floor(inches / 12);
    const remainingInches = Math.round(inches % 12);
    return feet * 12 + remainingInches; // Return total inches
};

const feetAndInchesToCm = (totalInches: number) => {
    return Math.round(totalInches * 2.54);
};

export default function EditProfileScreen() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const profile = useUserDataStore(state => state.profile);
    const updateProfile = useUserDataStore(state => state.updateProfile);
    const profileUpdater = useUpdateProfile();
    const minDOB = subYears(new Date(), 100); // Optional: set a reasonable lower bound
    const maxDOB = subYears(new Date(), 18); // User must be at least 18 years old

    // Validation schema (same as signup, minus password)
    const validationSchema = Yup.object().shape({
        fullName: Yup.string()
            .matches(/^[A-Za-z]+(?:\s+[A-Za-z]+)+$/, 'Enter your first and last name, letters only')
            .required('Full name is required'),
        email: Yup.string()
            .email('Invalid email address')
            .required('Email is required'),
        phoneNumber: Yup.string()
            .matches(/^[0-9]{10,11}$/, 'Phone number must be 10-11 digits')
            .required('Phone number is required'),
        dateOfBirth: Yup.date()
            .max(maxDOB, 'You must be at least 18 years old')
            .required('Date of birth is required'),
        gender: Yup.number()
            .oneOf([0, 1], 'Please select a valid gender')
            .required('Gender is required'),
        state: Yup.string().required('State is required'),
        address: Yup.string().required('Address is required'),
        referralCode: Yup.string(),
        healthDetails: Yup.object().shape({
            height: Yup.number().required('Height is required'),
            heightUnit: Yup.string().oneOf(['cm', 'ft']).required(),
            weight: Yup.number().required('Weight is required'),
            weightUnit: Yup.string().oneOf(['kg', 'lbs']).required(),
        }),
    });

    const initialValues = {
        fullName: profile?.fullName || '',
        email: profile?.email || '',
        phoneNumber: profile?.phoneNumber || '',
        address: profile?.address || '',
        state: profile?.state || '',
        dateOfBirth: profile?.dob || '',
        gender: profile?.gender || 0,
        referralCode: profile?.referralCode || '',
        healthDetails: convertToHealthDetail(profile?.healthDetailDTO),
    };
    const [showGenderModal, setShowGenderModal] = useState(false);
    const [showStateModal, setShowStateModal] = useState(false);
    const [isDatePickerVisible, setDatePickerVisible] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [avatar, setAvatar] = useState(profile?.avatar || '');
    const imageUpload = useImageUpload();
    const windowHeight = Dimensions.get('window').height;
    const [showHeightPicker, setShowHeightPicker] = useState(false);
    const [showWeightPicker, setShowWeightPicker] = useState(false);
    const [healthDetails, setHealthDetails] = useState<HealthDetail>(
        convertToHealthDetail(profile?.healthDetailDTO)
    );

    const handleChange = (key: keyof typeof initialValues, value: string | number) => {
        // Implementation of handleChange
    };

    const handleSubmit = async (values: typeof initialValues) => {
        try {
            const result = await profileUpdater.mutateAsync({
                firstName: values.fullName.split(' ')[0],
                lastName: values.fullName.split(' ')[1] ?? '',
                phonenumber: values.phoneNumber,
                address: values.address,
                state: values.state,
                dateOfBirth: values.dateOfBirth,
                updateHealthDetail: {
                    height: values.healthDetails.height.toString(),
                    weight: values.healthDetails.weight.toString(),
                },
            });

            console.log('profile update result', result);
            Alert.alert('Success', 'Profile updated successfully!');
            router.back();
        } catch (error: any) {
            console.error('Error updating profile:', error);
            const message = error?.data?.description || error?.message || 'Profile update failed. Please try again.';
            Alert.alert('Update failed', message);
        }
    };

    const handleChangePhoto = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission required', 'Please grant photo library permissions to change your profile photo.');
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });
            if (result.canceled) return;
            setUploading(true);
            const asset = result.assets[0];
            imageUpload.mutate({
                uri: asset.uri,
                name: asset.fileName || 'profile.jpg',
                type: asset.mimeType || 'image/jpeg',
                size: asset.fileSize,
            }, {
                onSuccess: (data) => {
                    console.log('data...........', data);
                    setAvatar(data.imageUrl);
                    updateProfile({ avatar: data.imageUrl });
                    Alert.alert('Success', 'Profile photo updated!');
                },
                onSettled: () => {
                    setUploading(false);
                }
            });
        } catch (error: any) {
            console.log('error updating profile photo', error);
            Alert.alert('Error', error.message || 'Failed to update profile photo.');
            setUploading(false);
        }
    };

    // Move styles here so colors is in scope
    const styles = StyleSheet.create({
        container: {
            flex: 1,
        },
        keyboardAvoidingView: {
            flex: 1,
        },
        content: {
            flex: 1,
            padding: 20,
        },
        avatarSection: {
            alignItems: 'center',
            marginBottom: 30,
        },
        changePhotoButton: {
            marginTop: 10,
            paddingHorizontal: 20,
            paddingVertical: 8,
            borderRadius: 20,
        },
        changePhotoText: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
        },
        formSection: {
            gap: 20,
        },
        inputGroup: {
            gap: 8,
        },
        label: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
        },
        input: {
            height: 50,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 16,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
        },
        saveButton: {
            marginTop: 10,
            height: 50,
            borderRadius: 25,
            justifyContent: 'center',
            alignItems: 'center',
            marginHorizontal: 20,
        },
        saveButtonText: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        },
        genderModal: {
            maxHeight: 200,
            backgroundColor: colors.surface,
            borderRadius: 8,
            padding: 16,
        },
        genderOption: {
            padding: 8,
        },
        genderOptionText: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: colors.text,
            // textAlign: 'left',
        },
        stateModal: {
            maxHeight: 200,
            backgroundColor: colors.surface,
            borderRadius: 8,
            padding: 16,
        },
        modalOverlay: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.4)',
        },
        modalContent: {
            width: '80%',
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 20,
            alignItems: 'center',
        },
        modalTitle: {
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
            marginBottom: 16,
        },
        modalOption: {
            paddingVertical: 12,
            alignItems: 'center',
        },
        sectionTitle: {
            fontSize: 18,
            fontWeight: '600',
            marginTop: 24,
            marginBottom: 16,
        },
        measurementContainer: {
            flexDirection: 'row',
            gap: 10,
            marginBottom: 24,
        },
        measurementInput: {
            flex: 1,
            height: 50,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 16,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            backgroundColor: colors.surface,
        },
        unitSelector: {
            flexDirection: 'row',
            borderRadius: 8,
            overflow: 'hidden',
            backgroundColor: '#F8F9FA',
        },
        unitButton: {
            paddingHorizontal: 20,
            paddingVertical: 12,
            justifyContent: 'center',
            alignItems: 'center',
        },
        unitButtonActive: {
            backgroundColor: '#E7F0FF',
        },
        unitButtonText: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
        },
        unitButtonTextActive: {
            color: '#007AFF',
        },
    });

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.white }]}>
            <Header title="Edit Profile" />
            <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >
                {({ handleChange, handleBlur, handleSubmit, setFieldValue, values, errors, touched }) => (
                    <>
                        <KeyboardAwareScrollView
                            style={styles.content}
                            contentContainerStyle={{ flexGrow: 1 }}
                            showsVerticalScrollIndicator={false}
                            enableOnAndroid={true}
                            enableAutomaticScroll={true}
                            extraHeight={Platform.OS === 'ios' ? 150 : 250}
                            extraScrollHeight={Platform.OS === 'ios' ? 150 : 250}
                            keyboardOpeningTime={250}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                        >
                            <View style={styles.avatarSection}>
                                <UserAvatar
                                    imageUrl={avatar}
                                    gender={String(values.gender)}
                                    fullName={values.fullName}
                                    size={100}
                                />
                                <TouchableOpacity style={[styles.changePhotoButton, { backgroundColor: colors.primary }]} onPress={handleChangePhoto} disabled={uploading}>
                                    {uploading ? (
                                        <ActivityIndicator color={colors.white} />
                                    ) : (
                                        <Text style={[styles.changePhotoText, { color: colors.white }]}>Change Photo</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                            <View style={styles.formSection}>
                                {/* Full Name */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
                                    <TextInput
                                        style={[styles.input, touched.fullName && errors.fullName && { borderColor: colors.error }, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                                        value={values.fullName}
                                        onChangeText={handleChange('fullName')}
                                        onBlur={handleBlur('fullName')}
                                        placeholder="Enter your full name"
                                        placeholderTextColor={colors.textSecondary}
                                    />
                                    {touched.fullName && errors.fullName && (
                                        <Text style={{ color: colors.error }}>{errors.fullName}</Text>
                                    )}
                                </View>
                                {/* Email (readonly) */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Email</Text>
                                    <TextInput
                                        style={[
                                            styles.input,
                                            { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border, opacity: values.email ? 0.4 : 1 }
                                        ]}
                                        value={values.email}
                                        editable={!values.email}
                                        selectTextOnFocus={!values.email}
                                        placeholder="Enter your email"
                                        placeholderTextColor={colors.textSecondary}
                                    />
                                </View>
                                {/* Phone Number */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Phone Number</Text>
                                    <TextInput
                                        style={[
                                            styles.input,
                                            touched.phoneNumber && errors.phoneNumber && { borderColor: colors.error },
                                            { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border, opacity: values.phoneNumber ? 0.4 : 1 }
                                        ]}
                                        value={values.phoneNumber}
                                        onChangeText={handleChange('phoneNumber')}
                                        onBlur={handleBlur('phoneNumber')}
                                        placeholder="Enter your phone number"
                                        placeholderTextColor={colors.textSecondary}
                                        keyboardType="phone-pad"
                                        editable={!values.phoneNumber}
                                        selectTextOnFocus={!values.phoneNumber}
                                    />
                                    {touched.phoneNumber && errors.phoneNumber && (
                                        <Text style={{ color: colors.error }}>{errors.phoneNumber}</Text>
                                    )}
                                </View>
                                {/* Date of Birth */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Date of Birth</Text>
                                    <TouchableOpacity
                                        style={[styles.input, { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, justifyContent: 'space-between', borderColor: colors.border }]}
                                        onPress={() => setDatePickerVisible(true)}
                                    >
                                        <Text style={{ color: values.dateOfBirth ? colors.text : colors.textSecondary }}>
                                            {values.dateOfBirth ? format(new Date(values.dateOfBirth), 'dd/MM/yyyy') : 'dd/mm/yyyy'}
                                        </Text>
                                        <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginLeft: 8 }} />
                                    </TouchableOpacity>
                                    {touched.dateOfBirth && errors.dateOfBirth && (
                                        <Text style={{ color: colors.error }}>{errors.dateOfBirth}</Text>
                                    )}
                                    <DateTimePickerModal
                                        isVisible={isDatePickerVisible}
                                        mode="date"
                                        date={values.dateOfBirth ? new Date(values.dateOfBirth) : maxDOB}
                                        maximumDate={maxDOB}
                                        minimumDate={minDOB}
                                        onConfirm={date => {
                                            setDatePickerVisible(false);
                                            setFieldValue('dateOfBirth', date.toISOString());
                                        }}
                                        onCancel={() => setDatePickerVisible(false)}
                                    />
                                </View>
                                {/* Gender */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Gender</Text>
                                    <TouchableOpacity
                                        style={[styles.input, { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border }]}
                                        onPress={() => setShowGenderModal(true)}
                                    >
                                        <Text style={{ color: values.gender !== undefined ? colors.text : colors.textSecondary }}>
                                            {values.gender !== undefined ? genderOptions.find(option => option.value === Number(values.gender))?.label : 'Select gender'}
                                        </Text>
                                        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} style={{ marginLeft: 8 }} />
                                    </TouchableOpacity>
                                    {touched.gender && errors.gender && (
                                        <Text style={{ color: colors.error }}>{errors.gender}</Text>
                                    )}
                                    <Modal
                                        visible={showGenderModal}
                                        transparent
                                        animationType="fade"
                                        onRequestClose={() => setShowGenderModal(false)}
                                    >
                                        <View style={styles.modalOverlay}>
                                            <View style={[styles.modalContent, { maxHeight: windowHeight * 0.5 }]}>
                                                <Text style={[styles.modalTitle, { color: colors.text }]}>Select Gender</Text>
                                                <FlatList
                                                    data={genderOptions}
                                                    keyExtractor={item => item.value.toString()}
                                                    renderItem={({ item }) => (
                                                        <TouchableOpacity
                                                            style={styles.modalOption}
                                                            onPress={() => {
                                                                setFieldValue('gender', item.value);
                                                                setShowGenderModal(false);
                                                            }}
                                                        >
                                                            <Text style={[styles.genderOptionText, { color: colors.text }]}>{item.label}</Text>
                                                        </TouchableOpacity>
                                                    )}
                                                />
                                            </View>
                                        </View>
                                    </Modal>
                                </View>
                                {/* State */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>State</Text>
                                    <TouchableOpacity
                                        style={[styles.input, { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border }]}
                                        onPress={() => setShowStateModal(true)}
                                    >
                                        <Text style={{ color: values.state ? colors.text : colors.textSecondary }}>
                                            {values.state ? values.state.charAt(0).toUpperCase() + values.state.slice(1) : 'Select state'}
                                        </Text>
                                        <Ionicons name="chevron-down" size={20} color={colors.textSecondary} style={{ marginLeft: 8 }} />
                                    </TouchableOpacity>
                                    {touched.state && errors.state && (
                                        <Text style={{ color: colors.error }}>{errors.state}</Text>
                                    )}
                                    <Modal
                                        visible={showStateModal}
                                        transparent
                                        animationType="fade"
                                        onRequestClose={() => setShowStateModal(false)}
                                    >
                                        <View style={styles.modalOverlay}>
                                            <View style={[styles.modalContent, { maxHeight: windowHeight * 0.5 }]}>
                                                <Text style={[styles.modalTitle, { color: colors.text }]}>Select State</Text>
                                                <FlatList
                                                    data={NIGERIAN_STATES}
                                                    keyExtractor={item => item}
                                                    renderItem={({ item }) => (
                                                        <TouchableOpacity
                                                            style={styles.modalOption}
                                                            onPress={() => {
                                                                setFieldValue('state', item);
                                                                setShowStateModal(false);
                                                            }}
                                                        >
                                                            <Text style={[styles.genderOptionText, { color: colors.text }]}>{item}</Text>
                                                        </TouchableOpacity>
                                                    )}
                                                />
                                            </View>
                                        </View>
                                    </Modal>
                                </View>
                                {/* Address */}
                                <View style={styles.inputGroup}>
                                    <Text style={[styles.label, { color: colors.text }]}>Street Address</Text>
                                    <TextInput
                                        style={[styles.input, touched.address && errors.address && { borderColor: colors.error }, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border, minHeight: 60, paddingVertical: 10, paddingHorizontal: 16 }]}
                                        value={values.address}
                                        onChangeText={handleChange('address')}
                                        onBlur={handleBlur('address')}
                                        placeholder="Enter your address here"
                                        placeholderTextColor={colors.textSecondary}
                                        multiline
                                    />
                                    {touched.address && errors.address && (
                                        <Text style={{ color: colors.error }}>{errors.address}</Text>
                                    )}
                                </View>
                                {/* Referral Code (optional, hidden for now) */}
                                {/* <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: colors.text }]}>Referral Code</Text>
                                <TextInput
                                    style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                                    value={values.referralCode}
                                    onChangeText={handleChange('referralCode')}
                                    onBlur={handleBlur('referralCode')}
                                    placeholder="Enter referral code (optional)"
                                    placeholderTextColor={colors.textSecondary}
                                />
                            </View> */}
                            </View>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}></Text>

                            {/* Height Field */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: colors.text }]}>Height</Text>
                                <View style={styles.measurementContainer}>
                                    <TouchableOpacity
                                        style={[
                                            styles.measurementInput,
                                            { borderColor: colors.border }
                                        ]}
                                        onPress={() => setShowHeightPicker(true)}
                                    >
                                        <Text style={{ color: colors.text, top: '30%', fontFamily: 'Poppins-Regular' }}>
                                            {values.healthDetails.heightUnit === 'cm'
                                                ? values.healthDetails.height
                                                : `${Math.floor(values.healthDetails.height / 12)}'${values.healthDetails.height % 12}"`}
                                        </Text>
                                    </TouchableOpacity>
                                    <View style={styles.unitSelector}>
                                        <TouchableOpacity
                                            style={[
                                                styles.unitButton,
                                                values.healthDetails.heightUnit === 'cm' && styles.unitButtonActive
                                            ]}
                                            onPress={() => {
                                                if (values.healthDetails.heightUnit !== 'cm') {
                                                    setFieldValue('healthDetails', {
                                                        ...values.healthDetails,
                                                        heightUnit: 'cm',
                                                        height: feetAndInchesToCm(values.healthDetails.height)
                                                    });
                                                }
                                            }}
                                        >
                                            <Text style={[
                                                styles.unitButtonText,
                                                values.healthDetails.heightUnit === 'cm' && styles.unitButtonTextActive
                                            ]}>Cm</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.unitButton,
                                                values.healthDetails.heightUnit === 'ft' && styles.unitButtonActive
                                            ]}
                                            onPress={() => {
                                                if (values.healthDetails.heightUnit !== 'ft') {
                                                    setFieldValue('healthDetails', {
                                                        ...values.healthDetails,
                                                        heightUnit: 'ft',
                                                        height: cmToFeetAndInches(values.healthDetails.height)
                                                    });
                                                }
                                            }}
                                        >
                                            <Text style={[
                                                styles.unitButtonText,
                                                values.healthDetails.heightUnit === 'ft' && styles.unitButtonTextActive
                                            ]}>Inch</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            {/* Weight Field */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.label, { color: colors.text }]}>Weight</Text>
                                <View style={styles.measurementContainer}>
                                    <TouchableOpacity
                                        style={[
                                            styles.measurementInput,
                                            { borderColor: colors.border }
                                        ]}
                                        onPress={() => setShowWeightPicker(true)}
                                    >
                                        <Text style={{ color: colors.text, top: '30%' }}>
                                            {values.healthDetails.weight}
                                        </Text>
                                    </TouchableOpacity>
                                    <View style={styles.unitSelector}>
                                        <TouchableOpacity
                                            style={[
                                                styles.unitButton,
                                                values.healthDetails.weightUnit === 'kg' && styles.unitButtonActive
                                            ]}
                                            onPress={() => {
                                                setFieldValue('healthDetails', {
                                                    ...values.healthDetails,
                                                    weightUnit: 'kg',
                                                    weight: Math.round(values.healthDetails.weight * 0.453592)
                                                });
                                            }}
                                        >
                                            <Text style={[
                                                styles.unitButtonText,
                                                values.healthDetails.weightUnit === 'kg' && styles.unitButtonTextActive
                                            ]}>Kg</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[
                                                styles.unitButton,
                                                values.healthDetails.weightUnit === 'lbs' && styles.unitButtonActive
                                            ]}
                                            onPress={() => {
                                                setFieldValue('healthDetails', {
                                                    ...values.healthDetails,
                                                    weightUnit: 'lbs',
                                                    weight: Math.round(values.healthDetails.weight * 2.20462)
                                                });
                                            }}
                                        >
                                            <Text style={[
                                                styles.unitButtonText,
                                                values.healthDetails.weightUnit === 'lbs' && styles.unitButtonTextActive
                                            ]}>Lbs</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            {/* Height Picker Modal */}
                            <HeightWeightSelector
                                visible={showHeightPicker}
                                type="height"
                                value={values.healthDetails}
                                onChange={(newValue) => {
                                    setFieldValue('healthDetails', newValue);
                                    setShowHeightPicker(false);
                                }}
                                onClose={() => setShowHeightPicker(false)}
                            />

                            {/* Weight Picker Modal */}
                            <HeightWeightSelector
                                visible={showWeightPicker}
                                type="weight"
                                value={values.healthDetails}
                                onChange={(newValue) => {
                                    setFieldValue('healthDetails', newValue);
                                    setShowWeightPicker(false);
                                }}
                                onClose={() => setShowWeightPicker(false)}
                            />


                        </KeyboardAwareScrollView>
                        <View style={{ marginHorizontal: 20, marginBottom: 20 }}>
                            <TouchableOpacity
                                style={[styles.saveButton, { backgroundColor: colors.primary, opacity: profileUpdater.isPending ? 0.7 : 1 }]}
                                onPress={() => handleSubmit()}
                                disabled={profileUpdater.isPending}
                            >
                                {profileUpdater.isPending ? (
                                    <ActivityIndicator color={colors.white} />
                                ) : (
                                    <Text style={[styles.saveButtonText, { color: colors.white }]}>Save Changes</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                        <Loader isVisible={uploading} message="Uploading..." />
                    </>
                )}
            </Formik>
        </SafeAreaView>
    );
} 