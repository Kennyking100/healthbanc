import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Alert,
    ScrollView,
    ActivityIndicator,
    Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAccountDeletion } from '@/hooks/useAccountDeletion';
import { useCheckDeleteStatus } from '@/hooks/useAuths';

import { Ionicons } from '@expo/vector-icons';
import { useLogger } from '@/context/LogtailProvider';

const DELETE_REASONS = [
    'I no longer need the service',
    'I found a better alternative',
    'I have privacy concerns',
    'I am experiencing technical issues',
    'I am not satisfied with the service',
    'I am moving to a different location',
    'Other'
];

export default function DeleteAccountScreen() {
    const { theme } = useTheme();
    const [selectedReason, setSelectedReason] = useState<string>('');
    const [customReason, setCustomReason] = useState<string>('');
    const [feedback, setFeedback] = useState<string>('');
    const [showCustomInput, setShowCustomInput] = useState(false);
    const { data, isLoading, error, refetch } = useCheckDeleteStatus();
    const { log } = useLogger();
    console.log('data', data);

    const deleteAccount = useAccountDeletion();

    const status = (data?.data?.status as string | undefined) || undefined;

    const handleOpenCancelEmail = () => {
        Linking.openURL('mailto:hello@healthbanc.ng?subject=Cancel Account Deletion&body=Hi, I would like to cancel my account deletion request.');
    };

    const handleReasonSelect = (reason: string) => {
        if (reason === 'Other') {
            setShowCustomInput(true);
            setSelectedReason(reason);
        } else {
            setShowCustomInput(false);
            setSelectedReason(reason);
            setCustomReason('');
        }
    };

    const handleDeleteAccount = () => {
        if (!selectedReason || (selectedReason === 'Other' && !customReason.trim())) {
            Alert.alert('Delete Account', 'Please select a reason for account deletion');
            return;
        }

        Alert.alert(
            'Delete Account',
            'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
            [
                {
                    text: 'Cancel',
                    style: 'cancel'
                },
                {
                    text: 'Delete Account',
                    style: 'destructive',
                    onPress: () => confirmDeleteAccount()
                }
            ]
        );
    };

    const confirmDeleteAccount = async () => {
        try {
            const payload = {
                reason: selectedReason === 'Other' ? customReason.trim() : selectedReason,
                feedback: feedback.trim() || undefined
            };

            await deleteAccount.mutateAsync(payload);

            Alert.alert(
                'Account Deletion Request Received',
                'Your account deletion request has been received, You will be updated on the status withing 3 months. You will be redirected to the login screen.',
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            // Clear user data and redirect to login
                            router.replace('/(auth)/login');
                        }
                    }
                ]
            );
        } catch (error) {
            Alert.alert(
                'Delete Account',
                'Failed to delete account. Please try again or contact support.',
                [{ text: 'OK' }]
            );
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border,
        },
        backButton: {
            padding: 8,
        },
        headerTitle: {
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginLeft: 12,
        },
        content: {
            flex: 1,
            padding: 20,
        },
        pendingCard: {
            padding: 16,
            borderRadius: 12,
            backgroundColor: theme.colors.primary + '15',
            borderWidth: 1,
            borderColor: theme.colors.primary + '40',
            marginBottom: 16,
        },
        pendingHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 8,
        },
        pendingBadge: {
            backgroundColor: theme.colors.primary,
            borderRadius: 6,
            paddingVertical: 4,
            paddingHorizontal: 8,
            marginLeft: 8,
        },
        pendingBadgeText: {
            color: theme.colors.white,
            fontFamily: 'Poppins-Medium',
            fontSize: 12,
        },
        pendingTitle: {
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginLeft: 8,
        },
        pendingText: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            marginBottom: 12,
            lineHeight: 20,
        },
        pendingSubText: {
            fontSize: 13,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            marginBottom: 12,
        },
        pendingButton: {
            paddingVertical: 10,
            paddingHorizontal: 14,
            borderRadius: 8,
            backgroundColor: theme.colors.primary,
            alignSelf: 'flex-start',
        },
        pendingButtonText: {
            color: theme.colors.white,
            fontFamily: 'Poppins-Medium',
            fontSize: 14,
        },
        title: {
            fontSize: 24,
            fontFamily: 'Poppins-Bold',
            color: theme.colors.text,
            marginBottom: 8,
        },
        subtitle: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            marginBottom: 32,
            lineHeight: 24,
        },
        section: {
            marginBottom: 24,
        },
        sectionTitle: {
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: 16,
        },
        reasonContainer: {
            marginBottom: 12,
        },
        reasonButton: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: 16,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
        },
        reasonButtonSelected: {
            borderColor: theme.colors.primary,
            backgroundColor: theme.colors.primary + '20',
        },
        reasonText: {
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            flex: 1,
        },
        reasonTextSelected: {
            color: theme.colors.primary,
            fontFamily: 'Poppins-Medium',
        },
        checkIcon: {
            marginLeft: 12,
        },
        customInput: {
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: 12,
            padding: 16,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            marginTop: 12,
            minHeight: 100,
            textAlignVertical: 'top',
        },
        feedbackInput: {
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: 12,
            padding: 16,
            fontSize: 16,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            minHeight: 100,
            textAlignVertical: 'top',
        },
        deleteButton: {
            backgroundColor: theme.colors.error,
            paddingVertical: 16,
            paddingHorizontal: 32,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 32,
        },
        deleteButtonText: {
            color: theme.colors.staticWhite,
            fontSize: 18,
            fontFamily: 'Poppins-SemiBold',
        },
        deleteButtonDisabled: {
            backgroundColor: theme.colors.border,
        },
        warningText: {
            fontSize: 14,
            fontFamily: 'Poppins-Regular',
            color: theme.colors.error,
            textAlign: 'center',
            marginTop: 16,
            lineHeight: 20,
        },
    });

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                >
                    <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Delete Account</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {status === 'Pending' ? (
                    <View style={styles.pendingCard}>
                        <View style={styles.pendingHeader}>
                            <Ionicons name="time-outline" size={20} color={theme.colors.primary} />
                            <Text style={styles.pendingTitle}>Deletion request pending</Text>
                            <View style={styles.pendingBadge}>
                                <Text style={styles.pendingBadgeText}>Pending</Text>
                            </View>
                        </View>
                        <Text style={styles.pendingText}>
                            We received your deletion request. Deletion completes in 3 months.
                        </Text>
                        <Text style={styles.pendingSubText}>
                            To cancel this request at any time within the waiting period, email hello@healthbanc.ng.
                        </Text>
                        <TouchableOpacity onPress={handleOpenCancelEmail} style={styles.pendingButton}>
                            <Text style={styles.pendingButtonText}>Email to cancel</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        <Text style={styles.title}>We're sorry to see you go</Text>
                        <Text style={styles.subtitle}>
                            Please let us know why you're leaving so we can improve our service.
                            Your feedback is valuable to us.
                        </Text>

                        {/* Reason Selection */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Why are you deleting your account? *</Text>
                            {DELETE_REASONS.map((reason) => (
                                <TouchableOpacity
                                    key={reason}
                                    style={[
                                        styles.reasonButton,
                                        selectedReason === reason && styles.reasonButtonSelected
                                    ]}
                                    onPress={() => handleReasonSelect(reason)}
                                >
                                    <Text style={[
                                        styles.reasonText,
                                        selectedReason === reason && styles.reasonTextSelected
                                    ]}>
                                        {reason}
                                    </Text>
                                    {selectedReason === reason && (
                                        <Ionicons
                                            name="checkmark-circle"
                                            size={24}
                                            color={theme.colors.primary}
                                            style={styles.checkIcon}
                                        />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Custom Reason Input */}
                        {showCustomInput && (
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Please specify your reason</Text>
                                <TextInput
                                    style={styles.customInput}
                                    placeholder="Tell us why you're leaving..."
                                    value={customReason}
                                    onChangeText={setCustomReason}
                                    multiline
                                    numberOfLines={4}
                                />
                            </View>
                        )}

                        {/* Feedback Input */}
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Additional feedback (optional)</Text>
                            <TextInput
                                style={styles.feedbackInput}
                                placeholder="Share any additional thoughts or suggestions..."
                                value={feedback}
                                onChangeText={setFeedback}
                                multiline
                                numberOfLines={4}
                            />
                        </View>

                        {/* Warning */}
                        <Text style={styles.warningText}>
                            ⚠️ This action cannot be undone. All your data, including profile information,
                            orders, and preferences will be permanently deleted.
                        </Text>

                        {/* Delete Button */}
                        <TouchableOpacity
                            style={[
                                styles.deleteButton,
                                (!selectedReason || (selectedReason === 'Other' && !customReason.trim())) && styles.deleteButtonDisabled
                            ]}
                            onPress={handleDeleteAccount}
                            disabled={!selectedReason || (selectedReason === 'Other' && !customReason.trim()) || deleteAccount.isPending}
                        >
                            {deleteAccount.isPending ? (
                                <ActivityIndicator color={theme.colors.staticWhite} />
                            ) : (
                                <Text style={styles.deleteButtonText}>Delete My Account</Text>
                            )}
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
