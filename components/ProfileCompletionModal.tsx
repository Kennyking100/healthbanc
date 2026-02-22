import React from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { useUserDataStore } from '@/store/userDataStore';
import { router } from 'expo-router';

interface ProfileCompletionModalProps {
    visible: boolean;
    onClose: () => void;
}

const ProfileCompletionModal: React.FC<ProfileCompletionModalProps> = ({
    visible,
    onClose,
}) => {
    const { theme } = useTheme();
    const profile = useUserDataStore(state => state.profile);

    // Check if all required profile fields are completed
    const isProfileComplete = () => {
        if (!profile) return false;

        const requiredFields = [
            profile.email,
            profile.phoneNumber,
            profile.dob,
            profile.address,
        ];

        return requiredFields.every(field => field && field.trim() !== '');
    };

    const handleEditProfile = () => {
        onClose();
        router.push('/(pages)/edit-profile');
    };

    const styles = StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        modal: {
            backgroundColor: theme.colors.background,
            borderRadius: 20,
            padding: 24,
            margin: 20,
            maxWidth: 400,
            width: '90%',
            shadowColor: theme.colors.black,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
            elevation: 8,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 20,
        },
        icon: {
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: theme.colors.warning + '20',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 16,
        },
        title: {
            fontSize: 20,
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            flex: 1,
        },
        subtitle: {
            fontSize: 14,
            fontFamily: 'Inter-Regular',
            color: theme.colors.textSecondary,
            lineHeight: 20,
            marginBottom: 24,
        },
        fieldSection: {
            marginBottom: 16,
        },
        fieldTitle: {
            fontSize: 14,
            fontFamily: 'Inter-SemiBold',
            color: theme.colors.text,
            marginBottom: 8,
        },
        fieldStatus: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            backgroundColor: theme.colors.surface,
        },
        statusText: {
            fontSize: 12,
            fontFamily: 'Inter-Regular',
            marginLeft: 8,
        },
        completedText: {
            color: theme.colors.success,
        },
        missingText: {
            color: theme.colors.warning,
        },
        button: {
            backgroundColor: theme.colors.primary,
            paddingVertical: 16,
            paddingHorizontal: 24,
            borderRadius: 12,
            alignItems: 'center',
            marginTop: 24,
        },
        buttonText: {
            color: theme.colors.staticWhite,
            fontSize: 16,
            fontFamily: 'Poppins-SemiBold',
        },
        closeButton: {
            position: 'absolute',
            top: 16,
            right: 16,
            padding: 8,
        },
    });

    const getFieldStatus = (value: string | undefined, fieldName: string) => {
        const isCompleted = value && value.trim() !== '';
        return {
            isCompleted,
            text: isCompleted ? '✓ Completed' : '✗ Missing',
            color: isCompleted ? theme.colors.success : theme.colors.warning,
        };
    };

    const emailStatus = getFieldStatus(profile?.email, 'Email');
    const phoneStatus = getFieldStatus(profile?.phoneNumber, 'Phone');
    const dobStatus = getFieldStatus(profile?.dob, 'Date of Birth');
    const addressStatus = getFieldStatus(profile?.address, 'Address');

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent
            onRequestClose={() => {
                // Only allow closing if profile is complete
                if (isProfileComplete()) {
                    onClose();
                }
            }}
        >
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    {isProfileComplete() && (
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Feather name="x" size={24} color={theme.colors.text} />
                        </TouchableOpacity>
                    )}

                    <View style={styles.header}>
                        <View style={styles.icon}>
                            <Feather
                                name={isProfileComplete() ? "check-circle" : "alert-circle"}
                                size={24}
                                color={isProfileComplete() ? theme.colors.success : theme.colors.warning}
                            />
                        </View>
                        <Text style={styles.title}>
                            {isProfileComplete() ? 'Profile Complete!' : 'Complete Your Profile'}
                        </Text>
                    </View>

                    <Text style={styles.subtitle}>
                        {isProfileComplete()
                            ? 'All your profile details are complete. You can now access all features.'
                            : 'Please complete your profile information to access all features and get personalized recommendations.'
                        }
                    </Text>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={styles.fieldSection}>
                            <Text style={styles.fieldTitle}>Required Information</Text>

                            <View style={styles.fieldStatus}>
                                <Feather
                                    name={emailStatus.isCompleted ? "check" : "x"}
                                    size={16}
                                    color={emailStatus.color}
                                />
                                <Text style={[styles.statusText, emailStatus.isCompleted ? styles.completedText : styles.missingText]}>
                                    Email Address
                                </Text>
                            </View>

                            <View style={styles.fieldStatus}>
                                <Feather
                                    name={phoneStatus.isCompleted ? "check" : "x"}
                                    size={16}
                                    color={phoneStatus.color}
                                />
                                <Text style={[styles.statusText, phoneStatus.isCompleted ? styles.completedText : styles.missingText]}>
                                    Phone Number
                                </Text>
                            </View>

                            <View style={styles.fieldStatus}>
                                <Feather
                                    name={dobStatus.isCompleted ? "check" : "x"}
                                    size={16}
                                    color={dobStatus.color}
                                />
                                <Text style={[styles.statusText, dobStatus.isCompleted ? styles.completedText : styles.missingText]}>
                                    Date of Birth
                                </Text>
                            </View>

                            <View style={styles.fieldStatus}>
                                <Feather
                                    name={addressStatus.isCompleted ? "check" : "x"}
                                    size={16}
                                    color={addressStatus.color}
                                />
                                <Text style={[styles.statusText, addressStatus.isCompleted ? styles.completedText : styles.missingText]}>
                                    Address
                                </Text>
                            </View>
                        </View>
                    </ScrollView>

                    {!isProfileComplete() && (
                        <TouchableOpacity style={styles.button} onPress={handleEditProfile}>
                            <Text style={styles.buttonText}>Complete Profile</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </Modal>
    );
};

export default ProfileCompletionModal; 