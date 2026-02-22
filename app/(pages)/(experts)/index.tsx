import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Platform,
    Image,
    Dimensions,
    SafeAreaView,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import { ArrowLeft, Search } from 'lucide-react-native';
import { scale, verticalScale, moderateScale } from 'react-native-size-matters';
import Header from '@/components/ui/header';
import { useExperts } from '@/hooks/useExperts';
import { useLocalSearchParams } from 'expo-router';
import ExpertSkeleton from '@/components/ExpertSkeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const expertCategories = [
    {
        id: '1',
        title: 'Fitness Trainers',
        description: 'Match with your fitness style',
        image: require('@/assets/images/fitness-trainer.png'),
        lightBgColor: '#E3F2FD',
        darkBgColor: '#1A2737',
    },
    {
        id: '2',
        title: 'Dieticians',
        description: 'Personalised meal plans',
        image: require('@/assets/images/dietician.png'),
        lightBgColor: '#E8F5E9',
        darkBgColor: '#1A2F1D',
    },
    {
        id: '3',
        title: 'Mental Health',
        description: 'Professional counseling',
        image: require('@/assets/images/mental-health.png'),
        lightBgColor: '#FFF3E0',
        darkBgColor: '#2D261A',
    },
];

const backgroundColors = [
    '#E3F2FD', // Light blue
    '#E8F5E9', // Light green
    '#FFF3E0', // Light orange
];
const darkBackgroundColors = [
    '#1A2737', // Dark blue
    '#1A2F1D', // Dark green
    '#2D261A', // Dark orange
];

export default function ExpertsScreen() {
    const { theme, isDark } = useTheme();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        console.log('ExpertsScreen mounted');
    }, []);

    // Get the category param from the URL
    const params = useLocalSearchParams();
    const selectedCategoryId = params.category;

    // Use the experts hook to fetch experts
    const {
        experts,
        fetchExpertsByCategory,
        fetchExperts,
        resetExperts,
        isLoading,
        error,
    } = useExperts({
        autoFetch: true,
    });

    // Filter experts based on search query
    const filteredExperts = experts.filter(expert => {
        if (!searchQuery.trim()) return true;

        const query = searchQuery.toLowerCase();
        return (
            expert.name?.toLowerCase().includes(query) ||
            expert.healthFieldName?.toLowerCase().includes(query) ||
            expert.description?.toLowerCase().includes(query) ||
            expert.healthField?.toLowerCase().includes(query)
        );
    });
    // Fetch experts by category if selectedCategoryId is present and not 'all'
    useEffect(() => {
        resetExperts();
        if (selectedCategoryId === 'all') {
            fetchExperts(1);
        } else if (selectedCategoryId) {
            fetchExpertsByCategory(selectedCategoryId.toString(), 1);
        }
        // Optionally log here if you want
        console.log('Selected Category Param:', selectedCategoryId);
    }, [selectedCategoryId, fetchExperts, fetchExpertsByCategory, resetExperts]);
    console.log('🔍 filteredExperts:', filteredExperts);

    // Manual fetch function for testing
    // const handleManualFetch = async () => {
    //     try {
    //         console.log('Manually fetching categories...');
    //         await fetchCategories();
    //     } catch (error) {
    //         console.error('Failed to fetch categories:', error);
    //     }
    // };

    const handleBack = () => {
        router.back();
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.colors.background,
        },
        header: {
            paddingHorizontal: scale(24),
            paddingTop: Platform.OS === 'ios' ? verticalScale(60) : verticalScale(20),
            paddingBottom: verticalScale(20),
            flexDirection: 'row',
            alignItems: 'center',
            gap: scale(16),
        },
        backButton: {
            padding: scale(4),
        },
        headerTitle: {
            flex: 1,
            fontSize: moderateScale(24),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
        },
        subtitle: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            paddingHorizontal: scale(24),
            marginBottom: verticalScale(24),
        },
        searchContainer: {
            paddingHorizontal: scale(24),
            marginBottom: verticalScale(24),
        },
        searchInput: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.colors.surface,
            borderRadius: scale(12),
            paddingHorizontal: scale(16),
            // height: verticalScale(48),
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.13,
            shadowRadius: 2,
            elevation: 2,
        },
        input: {
            flex: 1,
            marginLeft: scale(12),
            fontSize: moderateScale(16),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderRadius: scale(12),
            paddingHorizontal: scale(16),
            paddingVertical: scale(12),
        },
        content: {
            paddingHorizontal: scale(24),
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: scale(16),
            justifyContent: 'space-between',
        },
        expertCard: {
            flexDirection: 'column',
            borderRadius: scale(10),
            marginBottom: verticalScale(16),
            width: (SCREEN_WIDTH - scale(24) * 2 - scale(16)) / 2,
            overflow: 'hidden',
        },
        cardImage: {
            width: '100%',
            height: verticalScale(80),
        },
        cardContent: {
            padding: scale(12),
        },
        cardTitle: {
            fontSize: moderateScale(14),
            fontFamily: 'Poppins-SemiBold',
            color: theme.colors.text,
            marginBottom: verticalScale(4),
        },
        cardDescription: {
            fontSize: moderateScale(12),
            fontFamily: 'Poppins-Regular',
            color: theme.colors.textSecondary,
            marginBottom: verticalScale(8),
        },
        arrowButton: {
            width: scale(28),
            height: scale(28),
            borderRadius: scale(14),
            backgroundColor: theme.colors.surface,
            justifyContent: 'center',
            alignItems: 'center',
            alignSelf: 'flex-end',
        },
        feeBadge: {
            position: 'absolute',
            bottom: scale(4),
            right: scale(5),
            backgroundColor: 'rgba(150, 149, 149, 0.7)',
            borderRadius: scale(5),
            paddingHorizontal: scale(5),
            paddingVertical: scale(2),
        },
        feeText: {
            fontSize: moderateScale(11),
            fontFamily: 'Poppins-SemiBold',
            color: '#FFFFFF',
        },
    });

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.white }]}>
            <Header title="Speak to an Expert" />

            <Text style={styles.subtitle}>1-on-1 Guidance for Lasting Results</Text>

            <View style={styles.searchContainer}>
                <View style={styles.searchInput}>
                    <Search size={20} color={theme.colors.textSecondary} style={{}} />
                    <TextInput
                        style={styles.input}
                        placeholder="Search..."
                        placeholderTextColor={theme.colors.textSecondary}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={[styles.content, {
                    backgroundColor: theme.colors.background, borderRadius: scale(10),
                    borderTopLeftRadius: scale(10),
                    borderTopRightRadius: scale(10),
                    paddingVertical: scale(16)
                }]}>
                    {isLoading
                        ? [...Array(4)].map((_, i) => (
                            <View key={i} style={styles.expertCard}>
                                <ExpertSkeleton />
                            </View>
                        ))
                        : filteredExperts.length === 0
                            ? (
                                <View style={{ padding: 24, width: '100%' }}>
                                    <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', marginVertical: 32 }}>
                                        {searchQuery.trim() ? 'No experts found matching your search.' : 'No experts found for this category.'}
                                    </Text>
                                </View>
                            )
                            : filteredExperts.map((expert, index) => {
                                const bgColor = isDark
                                    ? darkBackgroundColors[index % darkBackgroundColors.length]
                                    : backgroundColors[index % backgroundColors.length];
                                return (
                                    <TouchableOpacity
                                        key={expert.id || index}
                                        style={[
                                            styles.expertCard,
                                            { backgroundColor: bgColor }
                                        ]}
                                        activeOpacity={0.7}
                                        onPress={() => router.push({
                                            pathname: '/(experts)/[id]' as any,
                                            params: {
                                                id: expert.id,
                                                expert: JSON.stringify(expert)
                                            }
                                        })}
                                    >
                                        <View style={{ position: 'relative' }}>
                                            <Image source={expert.imgUrl ? { uri: expert.imgUrl } : undefined} style={styles.cardImage} resizeMode="cover" />
                                            {/* {expert.fee && (
                                                <View style={styles.feeBadge}>
                                                    <Text style={styles.feeText}>₦{expert.fee}</Text>
                                                </View>
                                            )} */}
                                        </View>
                                        <View style={styles.cardContent}>
                                            <Text style={styles.cardTitle}>{expert.healthFieldName}</Text>
                                            <Text style={styles.cardDescription}>{expert.name}</Text>
                                            <View style={styles.arrowButton}>
                                                <ArrowLeft size={16} color={theme.colors.text} style={{ transform: [{ rotate: '180deg' }] }} />
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })
                    }
                </View>
            </ScrollView>
        </SafeAreaView>
    );
} 