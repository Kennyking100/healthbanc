import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Dimensions, Platform, ActivityIndicator, Pressable } from 'react-native';
import { Wallet, RefreshCw, Info } from 'lucide-react-native';
import Icon from 'react-native-vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import { showToast } from '@/utils/toast';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import WalletBg from '@/assets/images/Walletbg.svg';
import { router } from 'expo-router';
import type { ExternalPathString } from 'expo-router/build/types';
import { useWalletBalance } from '@/hooks/useWallet';
import { useUpgradeBvnHook } from '@/hooks/usePayment';
import { useLogger } from '@/context/LogtailProvider';
const { width, height } = Dimensions.get('window');

// Base scale for consistency
const guidelineBaseWidth = 375;
const scale = (size: number) => (width / guidelineBaseWidth) * size;

interface WalletCardProps {
  view?: boolean;
  add?: boolean;
  onAddPress?: () => void;
}

export const WalletCard = ({ view, add, onAddPress }: WalletCardProps) => {
  const { theme, isDark } = useTheme();
  const { t } = useLanguage();
  const [showBalance, setShowBalance] = useState(true);
  const { data: walletData, isLoading, isError, refetch } = useWalletBalance();

  console.log('walletData', walletData);
  const { log } = useLogger();
  const colors = theme.colors;
  const cardWidth = width * 0.9;
  const cardHeight = cardWidth * 0.55;
  const borderRadius = scale(5);
  log('WalletCard', 'info', {
    // walletData: walletData,
    isLoading: isLoading,
    isError: isError
  });
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount);
  };
  const styles = StyleSheet.create({
    wrapper: {
      width: cardWidth,
      height: cardHeight,
      borderRadius,
      overflow: 'hidden',
      alignSelf: 'center',
      justifyContent: 'center',
      position: 'relative',
      // backgroundColor: isDark ? colors.primary : undefined,
    },
    backgroundImage: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
      borderRadius,
      opacity: isDark ? 0.8 : 1,
    },
    container: {
      paddingHorizontal: scale(15),
      paddingTop: scale(10),
      paddingBottom: scale(20),
      zIndex: 1,
      gap: scale(14),
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: scale(24),
    },
    walletInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(8),
    },
    accountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(6),
    },
    walletLabel: {
      color: colors.staticWhite,
      fontSize: scale(12),
      fontWeight: '400',
      fontFamily: 'Poppins',
    },
    dot: {
      width: scale(5),
      height: scale(5),
      borderRadius: scale(2.5),
      backgroundColor: colors.staticWhite,
    },
    accountNumber: {
      color: colors.staticWhite,
      fontSize: scale(12),
      fontWeight: '600',
      fontFamily: 'Poppins',
    },
    balanceContainer: {
      gap: scale(8),
    },
    balanceLabel: {
      color: colors.staticWhite,
      fontSize: scale(12),
      fontFamily: 'Poppins',
      fontWeight: '400',
      lineHeight: scale(16),
    },
    balanceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(12),
    },
    balanceAmount: {
      color: colors.staticWhite,
      fontSize: scale(22),
      fontFamily: 'Poppins',
      fontWeight: '700',
      lineHeight: scale(25),
    },
    viewButton: {
      position: 'absolute',
      bottom: scale(8),
      right: scale(1),
      backgroundColor: isDark ? colors.surface : colors.staticWhite,
      borderRadius: scale(24),
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: scale(14),
      paddingVertical: scale(8),
      gap: scale(6),
      shadowColor: isDark ? colors.black : '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.1 : 0.1,
      shadowRadius: 4,
      elevation: isDark ? 4 : 5,
    },
    svgWrapper: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: scale(28),
      overflow: 'hidden',
      height: scale(167),
      width: scale(355),
      position: 'absolute',
      top: 0,
      left: -10,
      right: 0,
      bottom: 0,
    },
    viewButtonText: {
      color: colors.primary,
      fontSize: scale(12),
      fontFamily: 'Poppins-Regular',
    },
    retryContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(8),
    },
    alertBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(8),
      top: scale(-15),
      paddingHorizontal: scale(12),
      paddingVertical: scale(10),
      borderRadius: scale(8),
      // backgroundColor: colors.error + '20',
      // borderWidth: StyleSheet.hairlineWidth,
      // borderColor: colors.error,
    },
    alertText: {
      color: colors.staticWhite,
      fontSize: scale(12),
      // fontFamily: 'Poppins',
      flex: 1,
      fontStyle: 'italic',
      flexShrink: 1,
      flexWrap: 'wrap',
      lineHeight: scale(18),
    },
  });

  return (
    <View style={styles.wrapper}>
      <View style={styles.svgWrapper}>
        <WalletBg
          width="102%"
          height="102%"


          // viewBox=" -10 10 375 167"

          preserveAspectRatio="xMidYMid slice"
          style={[StyleSheet.absoluteFillObject, {
            opacity: isDark ? 0.8 : 1,
            width: '100%',
            // height: '100%',
            left: scale(-5),
          }]}
        />
      </View>
      <View style={styles.container}>
        {isError ? (
          <>
            <View style={[styles.balanceContainer, { gap: scale(8) }]}>
              <View style={styles.alertBox}>
                <Info size={scale(14)} color={'yellow'} />
                <Text style={styles.alertText}>
                  Wallet information is currently unavailable. Refresh to retrieve your wallet details.
                </Text>
              </View>
              <Pressable onPress={() => refetch()} style={[styles.retryContainer, { marginTop: scale(1) }]}>
                <RefreshCw size={scale(14)} color={colors.white} style={{ marginLeft: scale(15) }} />
                <Text style={[styles.viewButtonText, { color: colors.staticWhite, }]}>Refresh</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.walletInfo}>
                <Text style={styles.walletLabel}>Wellness wallet</Text>
                <View style={styles.dot} />
                <View style={styles.accountRow}>
                  <Text style={styles.accountNumber}>{walletData?.accountNumber || '••••••••••••'}</Text>
                  {!!walletData?.accountNumber && (
                    <TouchableOpacity
                      onPress={async () => {
                        try {
                          await Clipboard.setStringAsync(walletData.accountNumber);
                          showToast.success('Account number copied');
                        } catch { }
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Icon name="copy" size={scale(14)} color={colors.staticWhite} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>

            <View style={styles.balanceContainer}>
              <Text style={styles.balanceLabel}>Total balance</Text>
              <View style={styles.balanceRow}>
                {isLoading ? (
                  <ActivityIndicator color={colors.staticWhite} size="small" />
                ) : (
                  <Text style={styles.balanceAmount}>
                    {showBalance ? formatCurrency(walletData?.balance || 0) : '₦••••••••••'}
                  </Text>
                )}
                {!isLoading && (
                  <TouchableOpacity onPress={() => setShowBalance(prev => !prev)}>
                    <Icon name={showBalance ? 'eye' : 'eye-off'} size={scale(20)} color={colors.white} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.viewButton}
              onPress={() => {
                if (add) {
                  onAddPress?.();
                } else if (view) {
                  router.push({
                    pathname: "/wallet" as ExternalPathString,
                  });
                }
              }}
            >
              {view && (
                <>
                  <Wallet width={scale(20)} height={scale(20)} color={colors.primary} />
                  <Text style={styles.viewButtonText}>View Wallet</Text>
                </>
              )}
              {add && (
                <>
                  <Wallet width={scale(20)} height={scale(20)} color={colors.primary} />
                  <Text style={styles.viewButtonText}>Add Money</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};
