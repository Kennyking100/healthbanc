import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, StatusBar, RefreshControl, Platform } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { TrendingUp, Calendar, Pill as Pills, FileText, Shield } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/Header';
import { WalletCard } from '@/components/WalletCard';
import { QuickActions } from '@/components/QuickActions';
import { CuratedCard } from '@/components/CuratedCard';
import { ExpertSection } from '@/components/ExpertSection';
import { WellnessReminders } from '@/components/WellnessReminders';
import { useScreenTracking } from '@/hooks/useScreenTracking';
import { useUserDataStore } from '@/store/userDataStore';
import { useOnboarding } from '@/context/OnboardingContext';
import { useCheckUserWellnessGoals, useLogout } from '@/hooks/useAuths';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import ProfileCompletionModal from '@/components/ProfileCompletionModal';
import { useWalletBalance } from '@/hooks/useWallet';
import { useUpgradeBvnHook } from '@/hooks/usePayment';
import { Modal, TextInput } from 'react-native';
import TooltipWalkthrough from '@/components/TooltipWalkthrough';
import { useTooltipWalkthrough } from '@/hooks/useTooltipWalkthrough';

export default function HomeScreen() {
  console.log('HomeScreen (Dashboard) rendered');
  const { theme, isDark } = useTheme();
  const { t } = useLanguage();
  console.log('useLanguage called');
  const { mutate: checkUserWellnessGoals, data: wellnessGoalsData } = useCheckUserWellnessGoals();
  const { mutate: logout } = useLogout();
  const trackScreenView = useUserDataStore(state => state.trackScreenView);
  const profile = useUserDataStore(state => state.profile);
  // const { trackScreenView, profile } = useUserDataStore(
  //   state => ({
  //     trackScreenView: state.trackScreenView,
  //     // profile: state.profile,
  //   })
  // );
  const [isPersonalization, setIsPersonalization] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const {
    setHasCompletedOnboarding,
    hasCompletedOnboarding
  } = useOnboarding();
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const { refetch: refetchWallet } = useWalletBalance();
  const { data: walletData } = useWalletBalance();
  const { mutateAsync: upgradeBvn, isPending: isUpgrading } = useUpgradeBvnHook();
  const [showBvnModal, setShowBvnModal] = useState(false);
  const [bvn, setBvn] = useState('');
  const {
    steps,
    currentStep,
    isActive,
    nextStep,
    previousStep,
    handleComplete,
    handleSkip,
    registerTarget,
    unregisterTarget,
    targetRefs,
  } = useTooltipWalkthrough();
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (walletData?.isLocked) {
      setShowBvnModal(true);
    }
  }, [walletData?.isLocked]);

  useEffect(() => {
    console.log('HomeScreen (Dashboard) mounted');
  }, []);

  useEffect(() => {
    // Track screen view
    trackScreenView('DashBoard');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Check wellness goals when component mounts
    checkUserWellnessGoals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Update personalization status when wellness goals data changes
    if (wellnessGoalsData && wellnessGoalsData?.data) {
      setIsPersonalization(true);
    } else {
      setIsPersonalization(false);
    }
  }, [wellnessGoalsData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Re-trigger any data fetching needed for the dashboard
    checkUserWellnessGoals();
    refetchWallet();
    // Add other refetches here if needed (e.g., curated items, wallet, etc.)
    setTimeout(() => setRefreshing(false), 1000);
  }, [checkUserWellnessGoals]);

  // Check profile completion on page focus
  useFocusEffect(
    useCallback(() => {
      if (profile) {
        const requiredFields = [
          profile.email,
          profile.phoneNumber,
          profile.dob,
          profile.address,
        ];

        const isComplete = requiredFields.every(field => field && field.trim() !== '');

        if (!isComplete) {
          setShowProfileModal(true);
        }
      }
    }, [profile])
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollView: {
      flex: 1,
    },
    contentContainer: {
      paddingHorizontal: 24,
      paddingBottom: 10,
      gap: 0,
    },
    header: {
      padding: 20,
      paddingTop: 60,
    },
    profileSection: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
    },
    welcomeText: {
      marginLeft: 12,
    },
    greeting: {
      fontSize: 14,
      fontFamily: 'Inter-Regular',
    },
    name: {
      fontSize: 18,
      fontFamily: 'Poppins-SemiBold',
    },
    balanceCard: {
      padding: 24,
      borderRadius: 20,
      backgroundColor: '#2563EB',
      marginBottom: 24,
    },
    balanceLabel: {
      fontSize: 14,
      fontFamily: 'Inter-Regular',
      color: '#E5E7EB',
      marginBottom: 4,
    },
    balanceAmount: {
      fontSize: 32,
      fontFamily: 'Poppins-SemiBold',
      color: '#FFFFFF',
      marginBottom: 16,
    },
    buttonContainer: {
      marginTop: 8,
    },
    sectionTitle: {
      fontSize: 20,
      fontFamily: 'Poppins-SemiBold',
      marginBottom: 16,
      marginTop: 8,
    },
    servicesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    serviceCard: {
      width: '48%',
      padding: 16,
      borderRadius: 16,
      marginBottom: 16,
      borderWidth: 1,
      alignItems: 'center',
    },
    iconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    serviceTitle: {
      fontSize: 14,
      fontFamily: 'Inter-SemiBold',
      textAlign: 'center',
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <TooltipWalkthrough
        visible={isActive}
        steps={steps}
        currentStep={currentStep}
        onNext={nextStep}
        onPrevious={previousStep}
        onComplete={handleComplete}
        onSkip={handleSkip}
        targetRefs={targetRefs}
        scrollViewRef={scrollViewRef}
      />
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={theme.colors.background}
      />
      <Header User={profile} />
      <ScrollView
        ref={scrollViewRef}
        style={[styles.scrollView, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.text}
            colors={[theme.colors.primary]}
          />
        }>
        <View ref={(ref) => registerTarget('wallet-card', ref)}>
          <WalletCard view />
        </View>
        <QuickActions onRegisterTarget={registerTarget} />
        <View ref={(ref) => registerTarget('recommendations-section', ref)}>
          <CuratedCard isPersonalization={isPersonalization} />
        </View>
        <View ref={(ref) => registerTarget('experts-section', ref)}>
          <ExpertSection />
        </View>
        <View ref={(ref) => registerTarget('reminders-section', ref)}>
          <WellnessReminders />
        </View>
      </ScrollView>

      <ProfileCompletionModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />

      <Modal visible={showBvnModal} transparent animationType="fade" onRequestClose={() => setShowBvnModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{
            width: '85%',
            backgroundColor: theme.colors.surface,
            borderRadius: 16,
            padding: 24,
            // Enhanced shadow for modal
            ...Platform.select({
              ios: {
                shadowColor: theme.colors.black,
                shadowOffset: {
                  width: 0,
                  height: 8,
                },
                shadowOpacity: 0.3,
                shadowRadius: 16,
              },
              android: {
                elevation: 12,
              },
            }),
          }}>
            <Text style={{
              color: theme.colors.text,
              fontFamily: 'Poppins-SemiBold',
              fontSize: 18,
              marginBottom: 8
            }}>Update BVN</Text>
            <Text style={{
              color: theme.colors.textSecondary,
              marginBottom: 16,
              fontSize: 14,
              lineHeight: 20
            }}>Enter your BVN to upgrade your wallet tier.</Text>
            <TextInput
              value={bvn}
              onChangeText={setBvn}
              placeholder="Enter BVN (11 digits)"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="number-pad"
              maxLength={11}
              style={{
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: 12,
                padding: 16,
                color: theme.colors.text,
                marginBottom: 20,
                fontSize: 16,
                fontFamily: 'Poppins-Regular'
              }}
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
              style={{
                backgroundColor: theme.colors.primary,
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
                marginBottom: 12,
                // Enhanced shadow for button
                ...Platform.select({
                  ios: {
                    shadowColor: theme.colors.primary,
                    shadowOffset: {
                      width: 0,
                      height: 4,
                    },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 6,
                  },
                }),
              }}
            >
              <Text style={{
                color: theme.colors.white,
                fontSize: 16,
                fontFamily: 'Poppins-Medium'
              }}>{isUpgrading ? 'Submitting...' : 'Submit'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowBvnModal(false)} style={{ alignItems: 'center' }}>
              <Text style={{
                color: theme.colors.textSecondary,
                fontSize: 14,
                fontFamily: 'Poppins-Regular'
              }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

