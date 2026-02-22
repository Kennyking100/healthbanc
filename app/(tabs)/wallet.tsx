import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '@/components/ui/header';
import { WalletCard } from '@/components/WalletCard';
import WalletAccountModal from '@/components/WalletAccountModal';
import { useTheme } from '@/context/ThemeContext';
import { useWalletBalance, useWalletHistory } from '@/hooks/useWallet';
import { useUpgradeBvnHook } from '@/hooks/usePayment';
import { format } from 'date-fns';
import { useLogger } from '@/context/LogtailProvider';
import { useQueryClient } from '@tanstack/react-query';

type FilterTabsProps = {
    options: string[];
    selected: string;
    onSelect: (option: string) => void;
};

type TransactionItemProps = {
    type: 'credit' | 'debit';
    title: string;
    category: string;
    date: string;
    time: string;
    amount: string;
};

const TransactionItem = ({ type, title, category, date, time, amount }: TransactionItemProps) => {
    const { theme } = useTheme();
    const isCredit = type.toLowerCase() === 'credit';
    console.log('type', type);
    console.log('amount', amount);

    const colors = theme.colors;
    return (
        <View style={[styles.transactionContainer, { backgroundColor: colors.surface }]}>
            <View style={[
                styles.iconContainer,
                { backgroundColor: isCredit ? `${colors.primary}15` : `${colors.warning}15` }
            ]}>
                <Ionicons
                    name={isCredit ? 'arrow-down' : 'arrow-up'}
                    size={24}
                    color={isCredit ? colors.primary : colors.warning}
                />
            </View>

            <View style={styles.detailsContainer}>
                <View style={styles.mainInfo}>
                    <View style={styles.titleContainer}>
                        <Text style={[styles.title, { color: colors.text, textAlign: 'left', width: '60%' }]} numberOfLines={2}>{title}</Text>
                        <Text style={[
                            styles.amount,
                            { color: isCredit ? colors.primary : colors.warning }
                        ]}>
                            {isCredit ? '+' : '-'}₦{amount}
                        </Text>
                    </View>

                    <View style={styles.subInfo}>
                        <Text style={[styles.category, { color: colors.textSecondary }]} numberOfLines={1}>{category}</Text>
                        <Text style={[styles.dot, { color: colors.textSecondary }]}>•</Text>
                        <Text style={[styles.date, { color: colors.textSecondary }]}>{date}</Text>
                        {/* <Text style={[styles.time, { color: colors.textSecondary }]}>{time}</Text> */}
                    </View>
                </View>
            </View>
        </View>
    );
};

// Filter tabs component
const FilterTabs = ({ options, selected, onSelect }: FilterTabsProps) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    return (
        <View style={[styles.tabContainer, { backgroundColor: colors.border }]}>
            {options.map((option) => (
                <TouchableOpacity
                    key={option}
                    style={[
                        styles.tab,
                        selected === option && [styles.selectedTab, { backgroundColor: colors.surface }]
                    ]}
                    onPress={() => onSelect(option)}
                >
                    <Text
                        style={[
                            styles.tabText,
                            { color: colors.textSecondary },
                            selected === option && { color: colors.text }
                        ]}
                    >
                        {option}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );
};

const TransactionList = ({ showAccountModal, setShowAccountModal }: { showAccountModal: boolean; setShowAccountModal: (show: boolean) => void }) => {
    const [selectedTab, setSelectedTab] = useState('All');
    const [refreshing, setRefreshing] = useState(false);
    const { theme } = useTheme();
    const colors = theme.colors;
    const { data: transactions, isLoading, isError, refetch } = useWalletHistory();
    const { log } = useLogger();
    const queryClient = useQueryClient();

    log('Transactions', 'info', {
        transactions: transactions,
        isLoading: isLoading,
        isError: isError
    });
    const formatCurrency = useCallback((amount: number) => {
        try {
            return new Intl.NumberFormat('en-NG', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(amount);
        } catch (error) {
            console.warn('Error formatting currency:', error);
            return '0.00';
        }
    }, []);

    const formatDateTime = useCallback((dateString: string) => {
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) {
                throw new Error('Invalid date');
            }
            return {
                date: format(date, 'MMM dd, yyyy'),
                time: format(date, 'hh:mm a')
            };
        } catch (error) {
            console.warn('Error formatting date:', error);
            return {
                date: 'Invalid Date',
                time: 'Invalid Time'
            };
        }
    }, []);

    const handleRetry = useCallback(() => {
        try {
            refetch();
        } catch (error) {
            console.warn('Error retrying fetch:', error);
            Alert.alert('Wallet', 'Failed to retry. Please try again later.');
        }
    }, [refetch]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['wallet-balance'] }),
                queryClient.invalidateQueries({ queryKey: ['wallet-history'] }),
            ]);
        } catch (error) {
            console.warn('Error refreshing wallet data:', error);
        } finally {
            setRefreshing(false);
        }
    }, [queryClient]);

    const filteredTransactions = React.useMemo(() => {
        try {
            return transactions?.transactions?.filter((item: any) => {
                if (!item) return false;
                if (selectedTab === 'All') return true;
                if (selectedTab === 'Money In') return String(item.type).toLowerCase() === 'credit';
                if (selectedTab === 'Money Out') return String(item.type).toLowerCase() === 'debit';
                return true;
            }) || [];
        } catch (error) {
            console.warn('Error filtering transactions:', error);
            return [];
        }
    }, [transactions, selectedTab]);

    return (
        <SafeAreaView style={[{ flex: 1 }, { backgroundColor: colors.white }]}>
            <Header title='Wallet' />
            <WalletCard add onAddPress={() => setShowAccountModal(true)} />
            <View style={{ paddingHorizontal: 20 }}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Transaction History</Text>
                <FilterTabs
                    options={['All', 'Money In', 'Money Out']}
                    selected={selectedTab}
                    onSelect={setSelectedTab}
                />
            </View>
            <View style={[styles.mainContainer, { backgroundColor: colors.background }]}>
                {isLoading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                ) : isError ? (
                    <View style={styles.errorContainer}>
                        <Text style={[styles.errorText, { color: colors.error }]}>
                            We couldn't load your transactions, please try again
                        </Text>
                        <TouchableOpacity
                            style={[styles.retryButton, { backgroundColor: colors.primary }]}
                            onPress={handleRetry}
                        >
                            <Text style={[styles.retryText, { color: colors.surface }]}>Retry</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <ScrollView
                        style={styles.transactionsList}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor={colors.primary}
                            />
                        }
                    >
                        {filteredTransactions.map((transaction: any) => {
                            console.log('transactions', transaction);

                            if (!transaction?.transactionId) return null;
                            const { date, time } = formatDateTime(transaction.dateTimeOfTransaction);
                            return (
                                <TransactionItem
                                    key={transaction.transactionId}
                                    type={transaction.type}
                                    title={transaction.description || 'No Description'}
                                    category={transaction.type || 'Uncategorized'}
                                    date={transaction.dateTimeOfTransaction}
                                    time={time}

                                    amount={formatCurrency(transaction.amount || 0)}
                                />
                            );
                        })}
                        {filteredTransactions.length === 0 && (
                            <View style={styles.emptyContainer}>
                                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                    No transactions found
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                )}
            </View>
            <WalletAccountModal
                visible={showAccountModal}
                onClose={() => setShowAccountModal(false)}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 24,
    },
    container: {
        flex: 1,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'Poppins-SemiBold',
        marginBottom: 16,
    },
    tabContainer: {
        flexDirection: 'row',
        marginBottom: 20,
        borderRadius: 8,
        padding: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 6,
    },
    selectedTab: {
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.15,
        shadowRadius: 2,
        elevation: 2,
    },
    tabText: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    transactionsList: {
        flex: 1,
    },
    transactionContainer: {
        flexDirection: 'row',
        padding: 16,
        marginBottom: 10,
        borderRadius: 12,
        alignItems: 'center',
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    detailsContainer: {
        flex: 1,
    },
    mainInfo: {
        flex: 1,
    },
    titleContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    title: {
        fontSize: 14,
        fontFamily: 'Poppins-Medium',
    },
    amount: {
        fontSize: 14,
        fontFamily: 'Poppins-SemiBold',
    },
    subInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    category: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    dot: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    date: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    time: {
        fontSize: 12,
        fontFamily: 'Poppins-Regular',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 40,
    },
    emptyText: {
        fontSize: 16,
        fontFamily: 'Poppins-Regular',
    },
    retryButton: {
        marginTop: 16,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 8,
    },
    retryText: {
        fontSize: 16,
        fontFamily: 'Poppins-Medium',
    },
});

export default function WalletPage() {
    const [showAccountModal, setShowAccountModal] = useState(false);
    const [showBvnModal, setShowBvnModal] = useState(false);
    const [bvn, setBvn] = useState('');
    const { theme } = useTheme();
    const { data: walletData, refetch: refetchWallet } = useWalletBalance();
    const { mutateAsync: upgradeBvn, isPending: isUpgrading } = useUpgradeBvnHook();

    React.useEffect(() => {
        if (walletData?.isLocked) {
            setShowBvnModal(true);
        }
    }, [walletData?.isLocked]);

    return (
        <>
            <TransactionList
                showAccountModal={showAccountModal}
                setShowAccountModal={setShowAccountModal}
            />

            <Modal visible={showBvnModal} transparent animationType="fade" onRequestClose={() => setShowBvnModal(false)}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
                    <View style={{ width: '85%', backgroundColor: theme.colors.surface, borderRadius: 12, padding: 16 }}>
                        <Text style={{ color: theme.colors.text, fontFamily: 'Poppins-SemiBold', fontSize: 16, marginBottom: 8 }}>Update BVN</Text>
                        <Text style={{ color: theme.colors.textSecondary, marginBottom: 12 }}>Enter your BVN to upgrade your wallet tier.</Text>
                        <TextInput
                            value={bvn}
                            onChangeText={setBvn}
                            placeholder="Enter BVN (11 digits)"
                            placeholderTextColor={theme.colors.textSecondary}
                            keyboardType="number-pad"
                            maxLength={11}
                            style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 10, color: theme.colors.text, marginBottom: 12 }}
                        />
                        <TouchableOpacity
                            onPress={async () => {
                                try {
                                    await upgradeBvn({ bvn });
                                    setShowBvnModal(false);
                                    setBvn('');
                                    refetchWallet();
                                } catch { }
                            }}
                            style={{ backgroundColor: theme.colors.primary, padding: 12, borderRadius: 8, alignItems: 'center' }}
                        >
                            <Text style={{ color: theme.colors.white }}>{isUpgrading ? 'Submitting...' : 'Submit'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setShowBvnModal(false)} style={{ marginTop: 8, alignItems: 'center' }}>
                            <Text style={{ color: theme.colors.textSecondary }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </>
    );
}