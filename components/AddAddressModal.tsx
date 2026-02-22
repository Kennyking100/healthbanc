import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useUpdateAddress } from '@/hooks/useUpdateAddress';
import { NIGERIAN_STATES } from '@/constants/states';
import { Ionicons } from '@expo/vector-icons';

interface AddAddressModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    currentAddress?: string;
    currentState?: string;
}

export default function AddAddressModal({
    visible,
    onClose,
    onSuccess,
    currentAddress = '',
    currentState = '',
}: AddAddressModalProps) {
    const { theme } = useTheme();
    const { mutate: updateAddress, isPending } = useUpdateAddress();
    const [address, setAddress] = useState(currentAddress);
    const [state, setState] = useState(currentState);
    const [showStatePicker, setShowStatePicker] = useState(false);

    const handleSubmit = () => {
        if (!address.trim()) {
            Alert.alert('Address', 'Please enter your address');
            return;
        }
        if (!state) {
            Alert.alert('Address', 'Please select your state');
            return;
        }

        // Combine address and state into a single delivery address
        const deliveryAddress = `${address.trim()}, ${state}`;

        updateAddress(
            {
                deliveryAddress: deliveryAddress,
            },
            {
                onSuccess: () => {
                    Alert.alert('Success', 'Address updated successfully!');
                    onSuccess();
                    onClose();
                },
                onError: (error: any) => {
                    Alert.alert('Address', error.message || 'Failed to update address');
                },
            }
        );
    };

    const styles = StyleSheet.create({
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        modalContent: {
            backgroundColor: theme.colors.background,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
            width: '90%',
            maxHeight: '80%',
        },
        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: theme.spacing.lg,
        },
        title: {
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        closeButton: {
            padding: theme.spacing.sm,
        },
        inputContainer: {
            marginBottom: theme.spacing.md,
        },
        label: {
            fontSize: 14,
            fontFamily: 'Poppins-Medium',
            color: theme.colors.text,
            marginBottom: theme.spacing.sm,
        },
        input: {
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            padding: theme.spacing.md,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            borderWidth: 1,
            borderColor: theme.colors.border,
        },
        statePicker: {
            backgroundColor: theme.colors.grayLighter,
            borderRadius: theme.borderRadius.md,
            padding: theme.spacing.md,
            borderWidth: 1,
            borderColor: theme.colors.border,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
        },
        stateText: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
        },
        placeholderText: {
            color: theme.colors.textSecondary,
        },
        stateModal: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        stateModalContent: {
            backgroundColor: theme.colors.background,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
            width: '90%',
            maxHeight: '70%',
        },
        stateItem: {
            padding: theme.spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
        },
        stateItemText: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
        },
        button: {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.borderRadius.full,
            paddingVertical: theme.spacing.md,
            alignItems: 'center',
            marginTop: theme.spacing.lg,
        },
        buttonDisabled: {
            opacity: 0.5,
        },
        buttonText: {
            color: theme.colors.staticWhite,
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        },
    });

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Update Address</Text>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Ionicons name="close" size={24} color={theme.colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>Address</Text>
                            <TextInput
                                style={styles.input}
                                value={address}
                                onChangeText={setAddress}
                                placeholder="Enter your full address"
                                placeholderTextColor={theme.colors.textSecondary}
                                multiline
                                numberOfLines={3}
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Text style={styles.label}>State</Text>
                            <TouchableOpacity
                                style={styles.statePicker}
                                onPress={() => setShowStatePicker(true)}
                            >
                                <Text style={[
                                    styles.stateText,
                                    !state && styles.placeholderText
                                ]}>
                                    {state || 'Select your state'}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color={theme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={[styles.button, isPending && styles.buttonDisabled]}
                            onPress={handleSubmit}
                            disabled={isPending}
                        >
                            {isPending ? (
                                <ActivityIndicator color={theme.colors.staticWhite} />
                            ) : (
                                <Text style={styles.buttonText}>Update Address</Text>
                            )}
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>

            {/* State Picker Modal */}
            <Modal
                visible={showStatePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowStatePicker(false)}
            >
                <View style={styles.stateModal}>
                    <View style={styles.stateModalContent}>
                        <View style={styles.header}>
                            <Text style={styles.title}>Select State</Text>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={() => setShowStatePicker(false)}
                            >
                                <Ionicons name="close" size={24} color={theme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {NIGERIAN_STATES.map((stateOption) => (
                                <TouchableOpacity
                                    key={stateOption}
                                    style={styles.stateItem}
                                    onPress={() => {
                                        setState(stateOption);
                                        setShowStatePicker(false);
                                    }}
                                >
                                    <Text style={styles.stateItemText}>{stateOption}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </Modal>
    );
} 