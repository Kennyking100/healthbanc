import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import CuratedBg from '@/assets/images/personalisedcard.svg';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

// Scaling utilities
const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

const scale = (size: number) => (width / guidelineBaseWidth) * size;
const verticalScale = (size: number) => (height / guidelineBaseHeight) * size;
const moderateScale = (size: number, factor = 0.5) =>
  size + (scale(size) - size) * factor;

export const CuratedCard = ({ isPersonalization }: { isPersonalization: boolean }) => {
  const { theme, isDark } = useTheme();
  const { t } = useLanguage();
  const { colors } = theme;
  const [svgLoaded, setSvgLoaded] = React.useState(false);
  const [contentLoading, setContentLoading] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setContentLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const styles = StyleSheet.create({
    container: {
      height: verticalScale(171),
      flex: 1,
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      padding: moderateScale(16),
      justifyContent: 'center',
      backgroundColor: colors.lightBlue,
      shadowColor: isDark ? colors.black : '#000',
      shadowOffset: {
        width: 0,
        height: verticalScale(4),
      },
      shadowOpacity: isDark ? 0.3 : 0.1,
      shadowRadius: scale(8),
      elevation: isDark ? 8 : 4,
      position: 'relative',
      marginBottom: verticalScale(24),
      marginTop: verticalScale(14),
    },
    svgWrapper: {
      ...StyleSheet.absoluteFillObject,
      height: scale(171),
      width: scale(355),
      position: 'absolute',
      top: 0,
      left: -15,
      right: 0,
      bottom: 0,
    },
    content: {
      gap: verticalScale(16),
      maxWidth: '60%',
    },
    title: {
      fontSize: moderateScale(12),
      fontFamily: 'Poppins',
      fontWeight: '600',
      lineHeight: verticalScale(16),
      color: colors.primary,
    },
    description: {
      fontSize: moderateScale(12),
      fontFamily: 'Poppins',
      fontWeight: '300',
      lineHeight: verticalScale(16),
      color: colors.primary,
    },
    button: {
      backgroundColor: colors.staticWhite,
      borderRadius: moderateScale(24),
      paddingHorizontal: moderateScale(12),
      paddingVertical: verticalScale(8),
      alignSelf: 'flex-start',
      width: scale(191),
      shadowColor: isDark ? colors.black : '#000',
      shadowOffset: {
        width: 0,
        height: verticalScale(2),
      },
      shadowOpacity: isDark ? 0.2 : 0.1,
      shadowRadius: scale(4),
      elevation: isDark ? 4 : 2,
    },
    buttonText: {
      fontSize: moderateScale(12),
      fontFamily: 'Poppins',
      fontWeight: '600',
      lineHeight: verticalScale(16),
      color: colors.primary,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.svgWrapper}>
        <CuratedBg
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
          style={{
            opacity: isDark ? 0.8 : 1,
          }}
        />
      </View>
      <View style={styles.content}>
        {contentLoading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 16 }} />
        ) : (
          <>
            <Text style={styles.title}>{isPersonalization ? t('common.curated3') : 'Complete Your Profile'}</Text>
            <Text style={styles.description}>
              {isPersonalization
                ? t('common.curated1')
                : 'Please complete your personalization questions to get tailored recommendations for your wellness journey.'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                if (isPersonalization) {
                  router.push({
                    pathname: '/(pages)/(curated)/CuratedForYou',
                  });
                } else {
                  router.push('/(auth)/personalization');
                }
              }}
              style={styles.button}>
              <Text style={styles.buttonText}>
                {isPersonalization ? t('common.curated2') : 'Complete Now'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};
