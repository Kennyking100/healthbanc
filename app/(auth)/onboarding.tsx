import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Platform,
  ScrollView,
  ImageBackground,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useDispatch } from "react-redux";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';
import { GoogleSignin, statusCodes, type User } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { StatusModal } from '@/components/StatusModal';
import { useGoogleAuth } from '@/hooks/useAuths';
import { useAppleAuth } from '@/hooks/useAuths';
import { useThemeHook } from '@/hooks/useThemeHook';
import { Button } from '@/components/themed/Button';
import { createThemedStyle } from '@/utils/styles';
import { useUserDataStore } from '@/store/userDataStore';
import { useLogger } from '@/context/LogtailProvider';
import { initializeUserSession } from '@/store/reminderStore';
import { useCart } from '@/context/CartContext';
import * as Crypto from 'expo-crypto';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
WebBrowser.maybeCompleteAuthSession();

const slides = [
  {
    title: 'Your All-in-One\nWellness Hub',
    subtitle: 'Find and book wellness services,\nfitness programs, and self-care\nexperiences in one place',
    image: require("@/assets/images/bg-image.png"),
  },
  {
    title: 'Personalised\nfor You',
    subtitle: "Tell us your goals, and we'll curate \nthe best wellness plans just for you.",
    image: require("@/assets/images/bg-image1.png"),
  },
  {
    title: 'Seamless & \nRewarding',
    subtitle: 'Enjoy exclusive discounts, and get \nthe most out of your wellness \njourney',
    image: require("@/assets/images/bg-image2.png"),
  },
];
interface GoogleAuthResponse {
  data: {
    data: {
      username: string;
      fullName: string;
      FirstName: string;
      LastName: string;
    };
  };
  profile?: {
    email: string;
    firstName: string;
    lastName: string;
    id: string;
    role: string;
    profileImageURL?: string;
    phoneNumber?: string;
    address?: string;
    state?: string;
    dateOfBirth?: string;
    healthDetailDTO?: any;
  };
}
export default function Welcome() {
  const { theme } = useThemeHook();
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mystatus, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const googleAuth = useGoogleAuth();
  const appleAuth = useAppleAuth();
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const updateUserProfile = useUserDataStore(state => state.updateProfile);
  const { log, setMetadata } = useLogger();
  const scrollRef = useRef<ScrollView>(null);
  const translateY = useSharedValue(50);
  const { switchUser } = useCart();

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: Constants.expoConfig?.extra?.googleClientId,
      iosClientId: Constants.expoConfig?.extra?.iosClientId,
      scopes: ['profile', 'email'],
      offlineAccess: false
    });
  }, []);

  useEffect(() => {
    const checkAppleAvailability = async () => {
      try {
        const available = await AppleAuthentication.isAvailableAsync();
        setIsAppleAvailable(available);
      } catch {
        setIsAppleAvailable(false);
      }
    };
    checkAppleAvailability();
  }, []);

  const handleCloseModal = () => {
    setLoading(false);
  };

  const handleScroll = (event: any) => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / SCREEN_WIDTH
    );
    setActiveSlide(slideIndex);
  };

  const handleGoogleSignUp = async () => {
    try {
      await GoogleSignin.hasPlayServices();
      // Ensure chooser shows by clearing prior session if any
      try {
        const hadPrevious = await GoogleSignin.hasPreviousSignIn();
        if (hadPrevious) {
          await GoogleSignin.revokeAccess().catch(() => { });
          await GoogleSignin.signOut().catch(() => { });
        }
      } catch { }
      console.log('GoogleSignin.hasPlayServices');
      const signInResult = await GoogleSignin.signIn();
      console.log('signInResult', signInResult);

      const idToken = signInResult?.data?.idToken;
      if (!idToken) {
        setStatus('error');
        setMessage('Failed to retrieve idToken from Google');
        return;
      }
      try {
        setLoading(true);
        setStatus('loading');
        setMessage("Connecting to Google...");

        const googleAuthResponse = await googleAuth.mutateAsync({ idToken });
        const response = googleAuthResponse as GoogleAuthResponse;
        console.log('response prof', response)
        if (response?.data) {
          const userData = response;
          updateUserProfile({
            email: userData?.profile?.email || '',
            displayName: userData?.profile?.firstName || '',
            username: userData?.profile?.email || '',
            fullName: `${userData?.profile?.firstName || ''} ${userData?.profile?.lastName || ''}`,
            updatedAt: new Date().toISOString(),
            avatar: userData?.profile?.profileImageURL || '',
            phoneNumber: userData?.profile?.phoneNumber || '',
            address: userData?.profile?.address || '',
            state: userData?.profile?.state || '',
            dob: userData?.profile?.dateOfBirth || '',
            healthDetailDTO: userData?.profile?.healthDetailDTO || null
          });
          setStatus('success');
          setMessage("Signed Up with Google successfully! Redirecting...");
          await initializeUserSession(userData?.profile?.email || '');
          await switchUser(userData?.profile?.email || '');
          setTimeout(() => {
            setLoading(false);
            router.replace(`/success?userDetails=${encodeURIComponent(JSON.stringify(userData))}`);
          }, 2000);
        }
      } catch (error: any) {
        log('Error during Google sign in:', 'error', {
          error: error
        });
        setStatus('error');
        setMessage(error.message || "Failed to authenticate with server");
        setLoading(true);
      }
    } catch (error: any) {
      setLoading(true);
      setStatus('error');
      log('Error during Google sign in:', 'error', {
        error: error
      });
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        setMessage('Sign in cancelled');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        setMessage('Sign in already in progress');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setMessage('Play services not available or outdated');
      } else {
        setMessage('Something went wrong with Google Sign In');
        console.error('Google sign in error:', error);
      }
    }
  };

  const handleEmailSignUp = () => {
    router.push('/signup');
  };

  const handleSignIn = () => {
    router.push('/login');
  };

  const handleAppleSignUp = async () => {
    setMessage('Connecting to Apple...');

    try {
      const rawNonce = Math.random().toString(36).slice(2) + Date.now();
      const nonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce
      );
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,

        ],
        nonce,
        state: 'your-csrf-state', // optional but recommended

      });
      console.log('credential.......................................', credential);
      if (!credential.identityToken) {
        setStatus('error');
        setMessage('Apple did not required details. Please use Google or Email sign up.');
        return;
      }


      try {
        setLoading(true);
        setStatus('loading');
        setMessage('Connecting to Apple...');

        console.log('credential.identityToken.......................................', credential.identityToken);
        console.log('rawNonce.......................................', rawNonce);
        const appleAuthResponse = await appleAuth.mutateAsync({
          identityToken: credential.identityToken,
          rawNonce: rawNonce,
        });
        console.log('appleAuthResponse.......................................', appleAuthResponse);
        const response = appleAuthResponse as GoogleAuthResponse;
        console.log('response prof', response)
        console.log('response.data', response?.data);

        if (response?.data) {
          const userData = response;
          console.log('userData.......................................', userData.profile);
          updateUserProfile({
            email: userData?.profile?.email || '',
            displayName: userData?.profile?.firstName || '',
            username: userData?.profile?.email || '',
            fullName: `${userData?.profile?.firstName || ''} ${userData?.profile?.lastName || ''}`,
            updatedAt: new Date().toISOString(),
            avatar: userData?.profile?.profileImageURL || '',
            phoneNumber: userData?.profile?.phoneNumber || '',
            address: userData?.profile?.address || '',
            state: userData?.profile?.state || '',
            dob: userData?.profile?.dateOfBirth || '',
            healthDetailDTO: userData?.profile?.healthDetailDTO || null,
          });
          await initializeUserSession(userData?.profile?.email || '');
          await switchUser(userData?.profile?.email || '');

          setMetadata({
            userId: userData?.profile?.id || '',
            userEmail: userData?.profile?.email || '',
            role: userData?.profile?.role || '',
          });
          log('User signed in with Apple', 'info', {
            userId: userData?.profile?.id || '',
            userEmail: userData?.profile?.email || '',
            role: userData?.profile?.role || '',
          });
          setStatus('success');
          setMessage("Signed Up with Apple successfully! Redirecting...");
          await initializeUserSession(userData?.profile?.email || '');
          await switchUser(userData?.profile?.email || '');
          setTimeout(() => {
            setLoading(false);
            router.replace(`/success?userDetails=${encodeURIComponent(JSON.stringify(userData))}`);
          }, 2000);
        }



      } catch (error: any) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to authenticate with server';
        setStatus('error');
        setMessage(errorMessage);
      }
    } catch (error: any) {
      setLoading(true);
      setStatus('error');
      if (error?.code === 'ERR_REQUEST_CANCELED') {
        setMessage('Sign in cancelled');
      } else {
        setMessage('Something went wrong with Apple Sign Up');
      }
    }
  };

  const styles = createThemedStyle((theme) => ({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    slide: {
      width: SCREEN_WIDTH,
      height: '100%',
      position: 'relative',
    },
    slideImage: {
      width: '100%',
      height: '100%',
      position: 'absolute',
      top: 0,
      left: 0,
    },
    gradient: {
      width: '100%',
      height: '100%',
      position: 'absolute',
      top: 0,
      left: 0,
    },
    logoContainer: {
      position: 'absolute',
      top: Platform.OS === 'ios' ? 60 : 40,
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
    },
    logo: {
      marginTop: 30,
      width: 180,
      height: 40,
    },
    content: {
      position: 'absolute',
      top: '30%',
      left: theme.spacing.lg,
      right: theme.spacing.lg,
    },
    layerContainer: {
      backgroundColor: 'rgba(104, 104, 106, 0.14)',
      borderRadius: theme.borderRadius.lg,
      padding: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.white,
      width: '90%',
      height: 200,
      justifyContent: 'center',
      alignSelf: 'center',
      marginVertical: theme.spacing.md,
    },
    title: {
      fontSize: 24,
      fontFamily: 'Poppins-Regular',
      color: theme.colors.white,
      lineHeight: 26,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: theme.spacing.sm,
      textShadowColor: 'rgba(0, 0, 0, 0.3)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 4,
    },
    description: {
      fontSize: 16,
      fontFamily: 'Poppins-ExtraLight',
      color: theme.colors.white,
      textAlign: 'center',
      lineHeight: 24,
      textShadowColor: 'rgba(0, 0, 0, 0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 5,
    },
    pagination: {
      position: 'absolute',
      bottom: 340,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    paginationDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: 'rgba(255, 255, 255, 0.5)',
      marginHorizontal: 4,
    },
    paginationDotActive: {
      backgroundColor: theme.colors.white,
      width: 24,
    },
    bottomSheet: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      padding: theme.spacing.lg,
      paddingBottom: Platform.OS === 'ios' ? 100 : 50,
      ...Platform.select({
        ios: {
          shadowColor: theme.colors.black,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
        },
        android: {
          elevation: 8,
        },
      }),
    },
    signInContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: theme.spacing.md,
    },
    signInText: {
      fontSize: 14,
      fontFamily: 'Poppins-Regular',
      color: theme.colors.textSecondary,
    },
    signInLink: {
      fontSize: 14,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.primary,
      marginLeft: theme.spacing.xs,
    },
  }))(theme);

  return (
    <ImageBackground
      source={require('@/assets/images/Bg-pattern.png')}
      style={{ flex: 1 }}
      resizeMode="cover"
      imageStyle={{ opacity: 0.3 }}
    >
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {slides.map((slide, index) => (
            <View key={index} style={styles.slide}>
              <Image source={slide.image} style={styles.slideImage} />
              <LinearGradient
                colors={['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.7)']}
                style={styles.gradient}
                locations={[0, 0.5, 1]}
              />

              <Animated.View
                entering={FadeIn.delay(300)}
                style={styles.logoContainer}
              >
                <Image
                  source={require("@/assets/images/logo.png")}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(600)}
                style={styles.content}
              >
                <View style={styles.layerContainer}>
                  <Text style={styles.title}>{slide.title}</Text>
                  <Text style={styles.description}>{slide.subtitle}</Text>
                </View>
              </Animated.View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.paginationDot,
                index === activeSlide && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>

        <Animated.View style={styles.bottomSheet}>
          <Button
            variant="outline"
            onPress={handleGoogleSignUp}
            style={{ marginBottom: theme.spacing.md }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Image
                source={require("@/assets/icons/devicon_google.png")}
                style={{ width: 24, height: 24, marginRight: 12 }}
              />
              <Text style={{ color: theme.colors.text, fontFamily: 'Poppins-Medium' }}>
                Sign Up With Google
              </Text>
            </View>
          </Button>

          {Platform.OS === 'ios' && isAppleAvailable && (
            <View style={{ marginBottom: theme.spacing.md }}>
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={12}
                style={{ width: '100%', height: 44 }}
                onPress={handleAppleSignUp}
              />
            </View>
          )}

          <Button onPress={handleEmailSignUp}>
            Sign Up With Email
          </Button>

          <View style={styles.signInContainer}>
            <Text style={styles.signInText}>Already have an account?</Text>
            <TouchableOpacity onPress={handleSignIn}>
              <Text style={styles.signInLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <StatusModal
          visible={loading}
          mystatus={mystatus}
          message={message}
          onClose={handleCloseModal}
        />
      </View>
    </ImageBackground>
  );
}