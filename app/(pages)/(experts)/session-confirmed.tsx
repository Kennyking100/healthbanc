import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    ScrollView,
    Platform,
    StatusBar
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Feather } from '@expo/vector-icons';
import { format } from 'date-fns';

interface SessionData {
    topic: string;
    time: string;
    contactMethod: string;
    date: string;
    email: string;
    phone: string;
    numberOfSessions: number;
    amountPerSession: number;
    expertName: string;
    expertImage?: string;
}

export default function SessionConfirmedScreen() {
    const router = useRouter();
    const { theme } = useTheme();
    const colors = theme.colors;
    const params = useLocalSearchParams();

    // Parse session data from params or use default data
    const sessionData: SessionData = params.sessionData
        ? JSON.parse(params.sessionData as string)
        : {
            topic: 'Mental Health',
            time: '5:30pm',
            contactMethod: 'Email',
            date: 'Thursday May 22, 2025',
            email: 'sonya34@gmail.com',
            phone: '07089763578',
            numberOfSessions: 1,
            amountPerSession: 15000,
            expertName: 'Fitness Trainers',
            expertImage: undefined
        };

    const totalAmount = sessionData.amountPerSession * sessionData.numberOfSessions;

    const formatDate = (dateString: string) => {
        try {
            const date = new Date(dateString);
            return format(date, 'EEEE MMMM d, yyyy');
        } catch {
            return dateString;
        }
    };

    const formatTime = (timeString: string) => {
        return timeString;
    };

    const handleContinueShopping = () => {
        router.push('/(tabs)');
    };

    const handleDone = () => {
        router.push('/(tabs)');
    };

    const handleClose = () => {
        router.push('/(tabs)');
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            {/* Header with close button */}
            <View style={styles.header}>
                <View style={styles.headerSpacer} />
                <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                    <Feather name="x" size={24} color={colors.text} />
                </TouchableOpacity>
            </View>

            <ScrollView
                style={styles.content}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Success Icon and Message */}
                <View style={styles.successSection}>
                    <View style={[styles.successIcon, { backgroundColor: colors.success }]}>
                        <Feather name="check" size={32} color={colors.white} />
                    </View>
                    <Text style={[styles.successTitle, { color: colors.text }]}>
                        Your Session Is Confirmed!
                    </Text>
                    <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
                        A confirmation email with more details about your session will be sent shortly.
                    </Text>
                </View>

                {/* Session Details */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Session Details</Text>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Topic</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{sessionData.topic}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Time</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{formatTime(sessionData.time)}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Contact Method</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{sessionData.contactMethod}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Date</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{formatDate(sessionData.date)}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Email Address</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{sessionData.email}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Phone number</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{sessionData.phone}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>No of sessions</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>{sessionData.numberOfSessions}</Text>
                    </View>

                    <View style={styles.detailItem}>
                        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Amount per session</Text>
                        <Text style={[styles.detailValue, { color: colors.text }]}>
                            ₦{sessionData.amountPerSession.toLocaleString()}
                        </Text>
                    </View>
                </View>

                {/* Your Order */}
                <View style={[styles.section, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Order</Text>

                    <View style={styles.orderItem}>
                        <View style={styles.orderItemLeft}>
                            <View style={[styles.expertImage, { backgroundColor: colors.primary + '20' }]}>
                                <Feather name="user" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.orderItemInfo}>
                                <Text style={[styles.expertName, { color: colors.text }]}>{sessionData.expertName}</Text>
                                <Text style={[styles.expertDescription, { color: colors.textSecondary }]}>
                                    Match with your fitness style
                                </Text>
                            </View>
                        </View>
                        <Text style={[styles.orderAmount, { color: colors.text }]}>
                            ₦{totalAmount.toLocaleString()}
                        </Text>
                    </View>

                    <View style={styles.totalSection}>
                        <Text style={[styles.totalLabel, { color: colors.text }]}>Total:</Text>
                        <Text style={[styles.totalAmount, { color: colors.text }]}>
                            ₦{totalAmount.toLocaleString()}
                        </Text>
                    </View>
                </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.continueButton, {
                        backgroundColor: colors.white,
                        borderColor: colors.primary
                    }]}
                    onPress={handleContinueShopping}
                >
                    <Text style={[styles.continueButtonText, { color: colors.primary }]}>
                        Continue Shopping
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.doneButton, { backgroundColor: colors.primary }]}
                    onPress={handleDone}
                >
                    <Text style={[styles.doneButtonText, { color: colors.white }]}>
                        Done
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    headerSpacer: {
        width: 24,
    },
    closeButton: {
        padding: 4,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    successSection: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    successIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    successTitle: {
        fontSize: 24,
        fontFamily: 'Poppins-Bold',
        textAlign: 'center',
        marginBottom: 8,
    },
    successSubtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: 32,
    },
    section: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 16,
    },
    detailItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    detailLabel: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    detailValue: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },
    orderItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    orderItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    expertImage: {
        width: 48,
        height: 48,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    orderItemInfo: {
        flex: 1,
    },
    expertName: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 4,
    },
    expertDescription: {
        fontSize: 14,
        fontFamily: 'Poppins-Regular',
    },
    orderAmount: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    totalSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 16,
        marginTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
    },
    totalLabel: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    totalAmount: {
        fontSize: 18,
        fontFamily: 'Poppins-Bold',
    },
    footer: {
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        gap: 12,
    },
    continueButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
    },
    continueButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
    doneButton: {
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    doneButtonText: {
        fontSize: 16,
        fontFamily: 'Poppins-SemiBold',
    },
}); 