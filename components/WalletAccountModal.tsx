import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { scale, verticalScale } from 'react-native-size-matters';
import { useWalletBalance } from '@/hooks/useWallet';
import { showToast } from '@/utils/toast';
import * as Clipboard from 'expo-clipboard';

interface WalletAccountModalProps {
    visible: boolean;
    onClose: () => void;
}

const WalletAccountModal = ({ visible, onClose }: WalletAccountModalProps) => {
    const { theme } = useTheme();
    const { colors } = theme;
    const { data: walletData, isLoading } = useWalletBalance();

    const handleCopy = async (text: string, label: string) => {
        if (!text) {
            showToast.error('No data available to copy');
            return;
        }
        try {
            await Clipboard.setStringAsync(text);
            showToast.success(`${label} copied to clipboard`);
        } catch (error) {
            showToast.error('Failed to copy to clipboard');
        }
    };

    const renderAccountDetails = () => {
        if (isLoading) {
            return (
                <View style={styles.loadingContainer}>
                    <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                        Loading account details...
                    </Text>
                </View>
            );
        }

        if (!walletData) {
            return (
                <View style={styles.errorContainer}>
                    <Text style={[styles.errorText, { color: colors.error }]}>
                        Unable to load account details
                    </Text>
                </View>
            );
        }

        return (
            <View style={[styles.accountCard, { backgroundColor: colors.primary + '10' }]}>
                <Text style={[styles.bankName, { color: colors.primary }]}>
                    {walletData.bankName || 'Sterling Bank'}
                </Text>
                <View style={styles.accountNumberContainer}>
                    <Text style={[styles.accountNumber, { color: colors.text }]}>
                        {walletData.accountNumber || 'N/A'}
                    </Text>
                    {walletData.accountNumber && (
                        <TouchableOpacity
                            onPress={() => handleCopy(walletData.accountNumber, 'Account number')}
                            style={styles.copyButton}
                        >
                            <Ionicons name="copy-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
                <View style={styles.accountNameContainer}>
                    <Text style={[styles.accountName, { color: colors.textSecondary }]}>
                        {walletData.accountName || 'N/A'}
                    </Text>
                    {walletData.accountName && (
                        <TouchableOpacity
                            onPress={() => handleCopy(walletData.accountName, 'Account name')}
                            style={styles.copyButton}
                        >
                            <Ionicons name="copy-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
                <Text style={[styles.accountType, { color: colors.textSecondary }]}>
                    Savings Account
                </Text>
            </View>
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
                <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: colors.text }]}>Wallet Account Details</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content}>
                        {renderAccountDetails()}

                        <View style={styles.instructions}>
                            <Text style={[styles.instructionTitle, { color: colors.text }]}>
                                How to Fund Your Wallet
                            </Text>
                            <View style={styles.stepContainer}>
                                <Text style={[styles.stepNumber, { backgroundColor: colors.primary + '20' }]}>1</Text>
                                <Text style={[styles.stepText, { color: colors.text }]}>
                                    Make a transfer to the account details above
                                </Text>
                            </View>
                            <View style={styles.stepContainer}>
                                <Text style={[styles.stepNumber, { backgroundColor: colors.primary + '20' }]}>2</Text>
                                <Text style={[styles.stepText, { color: colors.text }]}>
                                    Use your name as the reference
                                </Text>
                            </View>
                            <View style={styles.stepContainer}>
                                <Text style={[styles.stepNumber, { backgroundColor: colors.primary + '20' }]}>3</Text>
                                <Text style={[styles.stepText, { color: colors.text }]}>
                                    Your wallet will be credited automatically
                                </Text>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 20,
        maxHeight: '80%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    title: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
    },
    closeButton: {
        padding: 5,
    },
    content: {
        paddingHorizontal: 20,
    },
    accountCard: {
        padding: 20,
        borderRadius: 12,
        marginBottom: 20,
    },
    bankName: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 8,
    },
    accountNumberContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    accountNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    accountNumber: {
        fontSize: 24,
        fontFamily: 'Poppins-Bold',
        letterSpacing: 1,
        flex: 1,
    },
    accountName: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
        flex: 1,
    },
    accountType: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    copyButton: {
        padding: 8,
        marginLeft: 8,
    },
    instructions: {
        marginBottom: 20,
    },
    instructionTitle: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 16,
    },
    stepContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    stepNumber: {
        width: 24,
        height: 24,
        borderRadius: 12,
        textAlign: 'center',
        lineHeight: 24,
        fontSize: 14,
        fontFamily: 'Poppins-SemiBold',
        marginRight: 12,
    },
    stepText: {
        flex: 1,
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    loadingContainer: {
        padding: 20,
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    errorContainer: {
        padding: 20,
        alignItems: 'center',
    },
    errorText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
});

export default WalletAccountModal; 