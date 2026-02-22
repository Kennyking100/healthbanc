import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import React, { forwardRef } from 'react';
import { StyleSheet, Text, View, Dimensions, TouchableWithoutFeedback, TouchableOpacity } from 'react-native';
import ShoppingBagIcon from '@/assets/icons/shop-1.svg';
import ShoppingCartIcon from '@/assets/icons/shopping-cart-1.svg';
import HandshakeIcon from '@/assets/icons/handshake-1.svg';
import PreventaIcon from '@/assets/icons/preventa.svg';
import AwardIcon from '@/assets/icons/medal-1.svg';
import { router } from 'expo-router';
import type { ExternalPathString } from 'expo-router/build/types';

const actions = [
  { icon: ShoppingBagIcon, label: 'Shop', action: '/(pages)/(shop)' as ExternalPathString, id: 'shop-button' },
  { icon: PreventaIcon, label: 'Prevent AI', action: '/(pages)/preventa' as ExternalPathString, id: 'ai-button' },
  { icon: HandshakeIcon, label: 'Deals', action: '/(pages)/(deals)' as ExternalPathString, id: 'deals-button' },
  { icon: AwardIcon, label: 'Rewards', action: '/rewards' as ExternalPathString, id: 'rewards-button' },
];

const { width, height } = Dimensions.get('window');
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;

interface QuickActionsProps {
  onRegisterTarget?: (id: string, ref: any) => void;
}

export const QuickActions = ({ onRegisterTarget }: QuickActionsProps) => {
  const { theme, isDark } = useTheme();
  const { colors } = theme;
  const { t } = useLanguage();

  const styles = StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: scale(12),
      marginTop: verticalScale(24),
      marginBottom: verticalScale(24),
      padding: scale(24),
      flexDirection: 'row',
      justifyContent: 'space-between',
      shadowColor: isDark ? colors.black : '#000',
      shadowOffset: {
        width: 0,
        height: verticalScale(4),
      },
      shadowOpacity: isDark ? 0.05 : 0.1,
      shadowRadius: scale(8),
      elevation: isDark ? 8 : 4,
    },
    actionItem: {
      alignItems: 'center',
      gap: verticalScale(8),
    },
    actionLabel: {
      fontSize: scale(12),
      color: colors.text,
      fontFamily: 'Poppins-Regular',
    },
  });

  return (
    <View style={styles.container}>
      {actions.map((action, index) => {
        const IconComponent = action.icon;
        return (
          <TouchableOpacity
            key={index}
            ref={(ref) => onRegisterTarget?.(action.id, ref)}
            onPress={() => {
              router.push({
                pathname: action.action,
              });
            }}
          >
            <View style={styles.actionItem}>
              <IconComponent width={scale(24)} height={scale(24)} color={colors.text} />
              <Text style={styles.actionLabel}>{action.label}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
