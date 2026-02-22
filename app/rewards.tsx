import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Image, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import { useRewardPoints } from '@/hooks/useRewardPoints';
import { useRewardHistory, RewardHistoryItem } from '@/hooks/useRewardHistory';

export default function RewardsApp() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [referralHistory] = useState([]);
    const [isHelpVisible, setHelpVisible] = useState(false);

    // Use the new hook
    const { data, isLoading, error, refetch } = useRewardPoints();
    const totalPoints = data?.totalPoints ?? 0;
    const referralCode = data?.code ?? '';

    // Reward history hook moved to top level
    const { data: rewardHistory, isLoading: isRewardHistoryLoading, error: rewardHistoryError, refetch: refetchRewardHistory } = useRewardHistory();

    const copyReferralCode = async () => {
        if (!referralCode) return;
        await Clipboard.setStringAsync(referralCode);
        Alert.alert('Copied!', 'Referral code copied to clipboard');
    };

    const copyToClipboard = async () => {
        if (!referralCode) return;
        await Clipboard.setStringAsync(referralCode);
        Alert.alert('Copied!', 'Referral code copied to clipboard');
    };

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Loading rewards...</Text>
            </View>
        );
    }
    if (error) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Error loading rewards.</Text>
                <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 16 }}>
                    <Text style={{ color: colors.primary }}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    function formatDate(dateString: string): string {
        const date = new Date(dateString);
        const now = new Date();
        // If today, show 'Today' + time
        if (
            date.getDate() === now.getDate() &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear()
        ) {
            return `Today ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        }
        // Otherwise, show formatted date
        return date.toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }) + ` ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    function RewardsHistoryList({ data, isLoading, error, refetch }: { data: RewardHistoryItem[] | undefined, isLoading: boolean, error: any, refetch: () => void }) {
        if (isLoading) return <Text style={{ textAlign: 'center', marginTop: 24 }}>Loading reward history...</Text>;
        if (error) return (
            <View style={{ alignItems: 'center', marginTop: 24 }}>
                <Text>Error loading reward history.</Text>
                <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 8 }}>
                    <Text style={{ color: '#4285f4' }}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
        if (!data || data.length === 0) {
            // Show the empty state UI inside a scroll view
            return (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
                    <View style={styles.emptyState}>
                        <View style={styles.emptyStateIcon}>
                            <Image source={require('../assets/images/reward-empty.png')} style={styles.emptyStateIcon} />
                        </View>
                        <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No reward history</Text>
                        <Text style={[styles.emptyStateDescription, { color: colors.text }]}>Start referring and earn ₦200 for{' '}each friend you invite!</Text>
                        <TouchableOpacity style={[styles.copyReferralButton, { backgroundColor: colors.primary }]} onPress={copyReferralCode}>
                            <Text style={[styles.copyReferralButtonText, { color: colors.white }]}>Copy Referral Code</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            );
        }
        return (
            <View style={{ marginTop: 32 }}>
                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16, marginLeft: 8 }}>Referral History</Text>
                <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
                    {data.map((item: RewardHistoryItem) => (
                        <View key={item.id} style={{
                            backgroundColor: '#fff',
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: '#E8E8E8',
                            padding: 16,
                            marginBottom: 16,
                            shadowColor: '#000',
                            shadowOpacity: 0.03,
                            shadowRadius: 4,
                            shadowOffset: { width: 0, height: 2 },
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}>
                            <View style={{ flex: 1, gap: 20 }}>
                                <Text style={{ fontSize: 14, color: '#222', marginBottom: 4 }}>{formatDate(item.earnedAt)}</Text>
                                <Text style={{ fontSize: 18, fontWeight: '600', color: '#222' }}>{item.referredName}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', gap: 20 }}>
                                <Text style={{ fontSize: 14, color: '#888', marginBottom: 4 }}>#{item.reference?.slice(-3) || '001'}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={[styles.coinIcon, { backgroundColor: '#6D5000', borderColor: '#FCAE1D', marginRight: 4, width: 20, height: 20 }]}>
                                        {/* <Text style={styles.coinSymbol}>₦</Text> */}
                                        <Ionicons name="star" size={10} color="#FCAE1D" />
                                    </View>                                    <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#222' }}>{item.points}</Text>
                                </View>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: colors.white }]}>
            <StatusBar style="dark" />

            {/* How it works Modal */}
            <Modal
                visible={isHelpVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setHelpVisible(false)}
            >
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ backgroundColor: '#F8F8F8', borderRadius: 24, padding: 28, width: '90%', maxWidth: 400 }}>
                        <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 12, color: '#222' }}>
                            Healthbanc points are our in-app currency
                        </Text>
                        <Text style={{ fontSize: 15, color: '#444', marginBottom: 18 }}>
                            Help us grow and get rewarded. When you invite friends to join the platform, you earn points — and those points automatically convert into coins you can spend while shopping.
                        </Text>
                        <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 8, color: '#222' }}>How to earn</Text>
                        <Text style={{ fontSize: 15, color: '#444', marginBottom: 18 }}>
                            Refer to your friends and family and get points that would be used to purchase things in our app.
                        </Text>
                        <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 8, color: '#222' }}>How it work</Text>
                        <Text style={{ fontSize: 15, color: '#444', marginBottom: 12 }}>
                            <Text style={{ fontWeight: 'bold' }}>Step 1:</Text> Share your referral link{' '}
                            <Text style={{ fontWeight: 'bold' }}>Step 2:</Text> Your friend signs up{' '}
                            <Text style={{ fontWeight: 'bold' }}>Step 3:</Text> You earn points (e.g. 100 points per referral){' '}
                            <Text style={{ fontWeight: 'bold' }}>Step 4:</Text> Points convert into coins — automatically!
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
                            <View style={{ backgroundColor: '#FFF7E0', borderRadius: 50, padding: 8, marginRight: 10 }}>
                                <Ionicons name="star" size={24} color="#FCAE1D" />
                            </View>
                            <Text style={{ fontSize: 17, color: '#222', fontWeight: 'bold' }}>100 Points = 1 Coin</Text>
                        </View>
                        <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 8, color: '#222' }}>How to spend</Text>
                        <Text style={{ fontSize: 15, color: '#444', marginBottom: 18 }}>
                            Coins are your in-app shopping currency. you can:{' '}
                            <Text>💰 Use coins at checkout to get discounts{' '}</Text>
                            <Text>🛍️ Fully pay for select products with coins{' '}</Text>
                            <Text>🎁 Unlock exclusive “coin-only” items in the store</Text>
                        </Text>
                        <TouchableOpacity
                            style={{ backgroundColor: '#2563eb', borderRadius: 30, paddingVertical: 16, alignItems: 'center', marginTop: 10 }}
                            onPress={() => setHelpVisible(false)}
                        >
                            <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>Got it</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
            {/* Header with Gradient */}
            <LinearGradient
                colors={['#DDEEF1', '#DBE4F3', '#DDEEF1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.gradientHeader,]}
            >
                <View style={styles.header}>
                    <View style={{ flexDirection: 'row', }}>
                        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                            <Ionicons name="arrow-back" size={24} color="#666" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Rewards</Text>
                    </View>
                    <View>
                        <TouchableOpacity style={styles.helpButton} onPress={() => setHelpVisible(prev => !prev)}>
                            <Ionicons name="help-circle-outline" size={24} color="#666" />
                        </TouchableOpacity>
                        {isHelpVisible && (
                            <View style={[styles.helpTooltip, { zIndex: 1000 }]}>
                                <Text style={styles.helpTooltipText}>
                                    Share your code with friends to earn rewards!{'\n'}The more friends you invite, the more perks you{'\n'}unlock.
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                <Text style={styles.subtitle}>Invite friends and earn points</Text>
            </LinearGradient>

            <View style={styles.content} >
                {/* Points Card positioned to overlap with gradient */}
                <View style={[styles.pointsCard, { backgroundColor: colors.white }]}>
                    <View style={[styles.pointsContainer, { backgroundColor: colors.white }]}>
                        <View style={styles.coinIcon}>
                            {/* <Text style={styles.coinSymbol}>₦</Text> */}
                            <Ionicons name="star" size={20} color="#FCAE1D" />
                        </View>
                        <Text style={[styles.pointsValue, { color: colors.text }]}>{totalPoints}</Text>


                    </View>
                    <Text style={[styles.pointsLabel, { color: colors.text }]}>Total points earned</Text>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />

                    <View style={styles.referralSection}>
                        <Text style={[styles.sectionLabel, { color: colors.text }]}>Referral code</Text>
                        <View style={styles.referralCodeContainer}>
                            <Text style={[styles.referralCodeText, { color: colors.text }]}>{referralCode}</Text>
                            <TouchableOpacity style={[styles.copyButton, { backgroundColor: colors.white }]} onPress={copyToClipboard}>
                                <Ionicons name="copy-outline" size={16} color={colors.primary} />
                                <Text style={[styles.copyButtonText, { color: colors.primary }]}>Copy</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>



                {/* Referral History Section */}
                <RewardsHistoryList
                    data={rewardHistory}
                    isLoading={isRewardHistoryLoading}
                    error={rewardHistoryError}
                    refetch={refetchRewardHistory}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    gradientHeader: {
        paddingTop: 70,
        paddingHorizontal: 24,
        paddingBottom: 160,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 8,
        marginTop: 20,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1A1A1A',
        flex: 1,
        textAlign: 'left',
        marginLeft: 10,
    },
    backButton: {
        padding: 4,
        width: 32,
        alignItems: 'flex-start',
    },
    helpButton: {
        padding: 4,
        width: 32,
        alignItems: 'flex-end',
        marginRight: 20,
        marginLeft: -20,
    },
    helpTooltip: {
        position: 'absolute',
        // top: 10,
        right: 40,
        backgroundColor: '#4A6DA7',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        width: 330,
        zIndex: 1000,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    },
    helpTooltipText: {
        color: 'white',
        textAlign: 'center',
        fontSize: 15,
        lineHeight: 22,
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 0,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        marginTop: -120,
    },
    pointsCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    pointsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    coinIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#6D5000',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FCAE1D',
        marginRight: 12,
    },
    coinSymbol: {
        color: '#FCAE1D',
        fontSize: 18,
        fontWeight: '700',
    },
    pointsValue: {
        fontSize: 38,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    pointsLabel: {
        fontSize: 16,
        color: '#666',
        fontWeight: '500',
    },
    referralSection: {
        marginBottom: 20,
        marginTop: 20,
    },
    sectionLabel: {
        fontSize: 16,
        color: '#666',
        marginBottom: 8,
        fontWeight: '500',
    },
    referralCodeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        // backgroundColor: '#F5F5F5',
        borderRadius: 12,
        // padding: 16,
    },
    referralCodeText: {
        fontSize: 12,
        color: '#1A1A1A',
        flex: 1,
        fontWeight: '500',
    },
    copyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#007AFF',
    },
    copyButtonText: {
        color: '#007AFF',
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 4,
    },
    historySection: {
        flex: 1,
    },
    historyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 24,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyStateIcon: {
        marginBottom: 24,
        width: 100,
        height: 100,
    },
    phoneIcon: {
        position: 'relative',
        backgroundColor: '#E3F2FD',
        borderRadius: 50,
        width: 100,
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
    },
    wifiIcon: {
        position: 'absolute',
        bottom: 15,
        left: 20,
    },
    questionIcon: {
        position: 'absolute',
        top: 10,
        right: 15,
        backgroundColor: '#007AFF',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    questionMark: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
    emptyStateTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        marginBottom: 8,
    },
    emptyStateDescription: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 32,
    },
    copyReferralButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 12,
        shadowColor: '#007AFF',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    copyReferralButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
    historyList: {
        // Styles for when there are history items
    },
    divider: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginTop: 16,
    },
});