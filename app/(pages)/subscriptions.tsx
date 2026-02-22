import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, KeyboardAvoidingView, ActivityIndicator } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useSubscriptions, Subscription } from '@/hooks/useSubscriptions';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Header from '@/components/ui/header';

const TABS = [
    { key: 'all', label: 'All' },
    { key: 'ongoing', label: 'Ongoing' },
    { key: 'completed', label: 'Completed' },
];

const getStatus = (sub: Subscription) => {
    // You can adjust this logic based on your real data
    if (sub.status === true) return 'ongoing';
    return 'completed';
};

const formatDateTime = (iso: string) => {
    const date = new Date(iso);
    return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}  ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
};

const SubscriptionCard = ({ sub }: { sub: Subscription }) => {
    console.log("Subs", sub)
    // Placeholder images for demo
    const { theme } = useTheme();
    const colors = theme.colors;
    const images = [
        'https://images.pexels.com/photos/936094/pexels-photo-936094.jpeg',
        'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',
    ];
    const img = images[sub.id % images.length];
    return (
        <View style={[styles.card, { borderColor: colors.border, borderWidth: 0.5 }]}>
            {/* <Image source={{ uri: img }} style={styles.cardImage} /> */}
            <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.title} numberOfLines={1}>{sub.productName}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    <Ionicons name="calendar-outline" size={16} color="#888" style={{ marginRight: 4 }} />
                    <Text style={styles.date}>{formatDateTime(sub.expirationDate)}</Text>
                </View>
            </View>
            <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', height: 48 }}>
                <Text style={styles.orderNo}>{sub.id}</Text>
                <TouchableOpacity onPress={() => router.push({ pathname: './subscriptions-details', params: { sub: JSON.stringify(sub) } })}>
                    <Text style={styles.viewOrder}>View </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

export default function SubscriptionsPage() {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [tab, setTab] = useState<'all' | 'ongoing' | 'completed'>('ongoing');
    const { data, isLoading } = useSubscriptions();

    const filtered = useMemo(() => {
        if (!data?.data) return [];
        if (tab === 'all') return data.data;
        return data.data.filter(sub => getStatus(sub) === tab);
    }, [data, tab]);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>

            <Header title='My Subscriptions' />
            {/* <View style={styles.tabsRow}>
                {TABS.map(t => (
                    <TouchableOpacity
                        key={t.key}
                        style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
                        onPress={() => setTab(t.key as any)}
                    >
                        <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
                    </TouchableOpacity>
                ))}
            </View> */}
            {isLoading && (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 40 }}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            )}
            <FlatList
                data={filtered}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={{ padding: 16 }}
                renderItem={({ item }) => <SubscriptionCard sub={item} />}
                ListEmptyComponent={!isLoading ? <Text style={{ textAlign: 'center', marginTop: 40, color: '#888' }}>No subscriptions found.</Text> : null}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 32,
        paddingBottom: 12,
        paddingHorizontal: 16,
        backgroundColor: '#fff',
    },
    backBtn: { marginRight: 8 },
    header: {
        fontSize: 22,
        fontWeight: 'bold',
        flex: 1,
        textAlign: 'center',
        marginRight: 36,
    },
    tabsRow: {
        flexDirection: 'row',
        backgroundColor: '#F7F8FA',
        borderRadius: 12,
        margin: 16,
        padding: 4,
        justifyContent: 'space-between',
    },
    tabBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    tabBtnActive: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: {
        fontSize: 16,
        color: '#888',
        fontWeight: '500',
    },
    tabTextActive: {
        color: '#222',
        fontWeight: 'bold',
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 12,
        marginBottom: 14,
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
    },
    cardImage: {
        width: 48,
        height: 48,
        borderRadius: 8,
        backgroundColor: '#eee',
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#222',
        marginBottom: 2,
    },
    date: {
        color: '#888',
        fontSize: 14,
    },
    orderNo: {
        color: '#555',
        fontWeight: '600',
        fontSize: 15,
    },
    viewOrder: {
        color: '#2563eb',
        fontWeight: '500',
        fontSize: 15,
        marginTop: 4,
    },
}); 