import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import React, { useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import ExpertDecoration from '@/assets/images/expert.svg'; // SVG as component!
import { useRouter } from 'expo-router';
import { useExperts } from '@/hooks/useExperts';

// Define the 3 background colors for randomization
const backgroundColors = [
  '#DDF1EA', // Light green
  '#DDEEF1', // Light blue
  '#F2CBAA', // Light orange
];

// Function to distribute colors evenly among categories
const getDistributedColors = (categoryCount: number) => {
  const colors = [];

  for (let i = 0; i < categoryCount; i++) {
    // Cycle through the available colors
    const colorIndex = i % backgroundColors.length;
    colors.push(backgroundColors[colorIndex]);
  }

  return colors;
};

// Scaling
const { width, height } = Dimensions.get('window');
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;

export const ExpertSection = () => {
  const { theme, isDark } = useTheme();
  const { colors } = theme;
  const { t } = useLanguage();
  const router = useRouter();

  // Use the experts hook to fetch categories
  const { categories, fetchCategories, isLoading, error, clearError } = useExperts({
    autoFetchCategories: true
  });
  console.log('error:', error);
  // Clear error when ExpertSection mounts
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Console log the categories when they are fetched


  // Manual fetch function (optional)
  const handleManualFetch = async () => {
    try {
      await fetchCategories();
      console.log('Manually fetched categories');
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: '#F8F9FA',
      borderRadius: 10,
      borderBottomEndRadius: 0,
      borderTopLeftRadius: 10,
      borderTopRightRadius: 10,
      paddingVertical: scale(24),
      paddingLeft: scale(15),
      paddingRight: scale(0),
      marginTop: verticalScale(24),
      marginBottom: verticalScale(10),
      // Enhanced shadow for better section differentiation
      ...Platform.select({
        ios: {
          shadowColor: isDark ? colors.black : '#000',
          shadowOffset: {
            width: 0,
            height: 4,
          },
          shadowOpacity: isDark ? 0.3 : 0.05,
          shadowRadius: 5,
        },
        android: {
          elevation: 6,
        },
      }),
      position: 'relative',
    },
    header: {
      gap: 6,
      marginBottom: verticalScale(16),
      justifyContent: 'space-between',
      flexDirection: 'row',
      alignItems: 'center',
    },
    title: {
      fontSize: scale(14),
      fontFamily: 'Poppins-SemiBold',
      color: colors.staticBlack,
    },
    subtitle: {
      fontSize: scale(12),
      fontFamily: 'Poppins-Light',
      color: colors.textSecondary,
    },
    headerLeft: {
      gap: 6,
    },
    seeAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(4),
      marginRight: scale(10),
    },
    seeAllText: {
      fontSize: scale(12),
      fontFamily: 'Poppins-Medium',
      color: colors.primary,
    },
    scrollContent: {
      gap: verticalScale(12),
      paddingRight: scale(24),
    },
    expertCard: {
      width: scale(200),
      height: verticalScale(320),
      borderRadius: scale(12),
      overflow: 'hidden',
    },
    cardContent: {
      flex: 1,
      padding: scale(16),
      justifyContent: 'flex-end',
      gap: verticalScale(16),
    },
    expertTitle: {
      fontSize: scale(12),
      fontFamily: 'Poppins-SemiBold',
      color: colors.textPrimary,
    },
    expertDescription: {
      fontSize: scale(10),
      fontFamily: 'Poppins-Regular',
      color: colors.textPrimary,
    },
    bookButton: {
      backgroundColor: colors.staticWhite,
      borderRadius: scale(8),
      padding: scale(8),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    bookButtonText: {
      fontSize: scale(12),
      fontFamily: 'Poppins-SemiBold',
      color: isDark ? '#000000' : colors.textPrimary,
    },
    svgWrapper: {
      position: 'absolute',
      top: verticalScale(0),
      right: scale(0),
      width: scale(80),
      height: verticalScale(80),
    },
    loadingContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: verticalScale(20),
    },
    loadingText: {
      fontSize: scale(14),
      fontFamily: 'Poppins-Regular',
      color: colors.textSecondary,
    },
    errorContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: verticalScale(20),
      gap: verticalScale(12),
    },
    errorText: {
      fontSize: scale(14),
      fontFamily: 'Poppins-Regular',
      color: colors.error || '#FF6B6B',
    },
    retryButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: scale(16),
      paddingVertical: scale(8),
      borderRadius: scale(8),
    },
    retryText: {
      fontSize: scale(12),
      fontFamily: 'Poppins-Medium',
      color: colors.white,
    },
  });

  const getCardBackground = (expertBg: string) =>
    isDark ? colors.surface : expertBg;

  return (
    <View style={styles.container}>
      {/* Scaled SVG positioned top-right */}
      <View style={styles.svgWrapper}>
        <ExpertDecoration width="100%" height="100%" />
      </View>

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{'Speak to an Expert'}</Text>
          <Text style={styles.subtitle}>
            {'1-on-1 Guidance for Lasting Results'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.seeAllButton}
          onPress={() => router.push({ pathname: '/(pages)/(experts)', params: { category: 'all' } })}
        >
          <Text style={styles.seeAllText}>See All</Text>
          <Icon name="chevron-right" size={scale(16)} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading experts...</Text>
        </View>
      ) : error?.categories ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to load categories</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleManualFetch}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Debug log before mapping categories */}
          {/* {(() => { console.log('experts categories:', categories); return null; })()} */}
          {(() => {
            const distributedColors = getDistributedColors(categories.length);
            return categories.map((category, index) => (
              <View
                key={category.id || index}
                style={[
                  styles.expertCard,
                  { backgroundColor: getCardBackground(distributedColors[index]) },
                ]}>
                <View style={styles.cardContent}>
                  {category.imgUrl && (
                    <Image
                      source={{ uri: category.imgUrl }}
                      style={{
                        width: scale(180),
                        height: Platform.OS === 'ios' ? scale(180) : scale(170),
                        borderRadius: scale(10),
                        alignSelf: 'center',
                        marginBottom: scale(2),
                        marginTop: verticalScale(10)
                      }}
                      resizeMode="cover"
                    />
                  )}
                  <Text style={styles.expertTitle}>{category.name}</Text>
                  <Text style={styles.expertDescription}>{category.description}</Text>
                  <TouchableOpacity
                    style={styles.bookButton}
                    onPress={() => router.push({ pathname: '/(pages)/(experts)', params: { category: category.id } })}
                  >
                    <Text style={styles.bookButtonText}>View Experts</Text>
                    <Icon name="arrow-right" size={scale(20)} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
            ));
          })()}
        </ScrollView>
      )}
    </View >
  );
};
