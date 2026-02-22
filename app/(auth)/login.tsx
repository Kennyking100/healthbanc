import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Image,
  Platform,
  KeyboardAvoidingView,
  ImageBackground,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { Eye, EyeOff, Fingerprint } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';


import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import * as AuthSession from 'expo-auth-session';
import { GoogleSignin, statusCodes, User } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';

import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '@/context/ThemeContext';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');
import { useLogin, useGoogleAuth, useAppleAuth } from '@/hooks/useAuths'; // Adjust the path to your useLogin hook
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginSchemaType } from '@/utils/zodSchemas';
import { ActivityIndicator } from 'react-native';
import { encryptData } from '@/utils/crypto';
import { StatusModal } from '@/components/StatusModal';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserDataStore } from '@/store/userDataStore';
import { useLogger } from '@/context/LogtailProvider';
import { initializeUserSession, } from '@/store/reminderStore';
import { useCart } from '@/context/CartContext';
import { BiometricAuth } from '@/app/utils/biometricAuth';

WebBrowser.maybeCompleteAuthSession();

// Gender conversion utility
const convertGenderToNumber = (gender: string): number => {
  const genderLower = gender.toLowerCase().trim();
  switch (genderLower) {
    case 'male':
    case 'm':
      return 0;
    case 'female':
    case 'f':
      return 1;
    case 'other':
    case 'o':
      return 2;
    default:
      return 0; // Default to male if unknown
  }
};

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

export default function LoginScreen() {
  const { theme } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const [email, setEmail] = useState('');
  const [mystatus, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const login = useLogin();
  const googleAuth = useGoogleAuth();
  const appleAuth = useAppleAuth();
  const updateUserProfile = useUserDataStore(state => state.updateProfile);
  const scheme = "com.cafeoneng.healthbanc";
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const { setMetadata, log } = useLogger();
  const { switchUser } = useCart();

  // Biometric authentication state
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [hasStoredCredentials, setHasStoredCredentials] = useState(false);
  const [storedCredentials, setStoredCredentials] = useState<any>(null);

  // Track if the verify button should be shown
  const [showVerifyButton, setShowVerifyButton] = useState(false);
  const [verifyButtonEmail, setVerifyButtonEmail] = useState<string | null>(null);

  // useEffect(() => {
  //   const checkAccessToken = async () => {
  //     try {
  //       const accessToken = await AsyncStorage.getItem('access_token');
  //       const expiryTime = await AsyncStorage.getItem('expiry_time');

  //       if (accessToken && expiryTime) {
  //         const now = Date.now();
  //         const expiry = parseInt(expiryTime, 10);

  //         if (now < expiry) {
  //           // Token still valid
  //           router.replace('/(tabs)');
  //           return;
  //         }
  //       }
  //     } catch (e) {
  //       console.error('Error checking token expiry:', e);
  //     }

  //     // Token is missing or expired
  //     setChecking(false);
  //   };

  //   checkAccessToken();
  // }, []);
  // Retrieve the Google Client ID from app.json
  const googleClientId = Constants.expoConfig?.extra?.googleClientId;
  const iosClientId = Constants.expoConfig?.extra?.iosClientId;
  const androidClientId = Constants.expoConfig?.extra?.androidClientId;
  const client_secret = process.env.EXPO_PUBLIC_CLIENT_SECRET;
  const [userInfo, setUserInfo] = React.useState(null);
  const [accessToken, setAccessToken] = React.useState(null);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'com.cafeoneng.healthbancapp',
    // useProxy: false, // Remove this line if not supported
  });

  // GoogleSignin.configure({
  //   iosClientId: process.env.EXPO_PUBLIC_IOS_CLIENT_ID,
  //   webClientId: process.env.EXPO_PUBLIC_WEB_CLIENT_ID, offlineAccess: true,
  //   forceCodeForRefreshToken: true,
  //   scopes: ['email', 'profile'],
  // });
  const [onboardingData, setOnboardingData] = useState(null);

  useEffect(() => {
    const getOnboardingData = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem('onboardingData');
        if (jsonValue !== null) {
          setOnboardingData(JSON.parse(jsonValue));
        }
      } catch (e) {
        console.error('Failed to load onboarding data', e);
      }
    };

    getOnboardingData();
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

  // Check biometric availability and stored credentials
  useEffect(() => {
    const checkBiometricAvailability = async () => {
      try {
        const available = await BiometricAuth.isBiometricAvailable();
        setIsBiometricAvailable(available);

        if (available) {
          const credentials = await BiometricAuth.getCredentials();
          setHasStoredCredentials(!!credentials);
          setStoredCredentials(credentials);
        }
      } catch (error) {
        console.error('Error checking biometric availability:', error);
      }
    };

    checkBiometricAvailability();
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchemaType>({
    resolver: zodResolver(loginSchema),
  });
  const handleCloseModal = () => {
    setLoading(false); // Close the modal when the user clicks the close button or taps outside
  };



  useEffect(() => {
    GoogleSignin.configure({
      // Use your Google OAuth client IDs
      webClientId: googleClientId, // Your web client ID from Google Console
      iosClientId: iosClientId, // Your iOS client ID from Google Console
      scopes: ['profile', 'email'], // The scopes you request
      offlineAccess: false // Set to true if you need a refresh token
    });
  }, [googleClientId, iosClientId, androidClientId]);

  // Then your handleGoogleLogin function
  const handleGoogleLogin = async () => {
    setMessage("Connecting to Google...");
    // router.push('/personalization');
    // await AsyncStorage.clear();
    // Ensure chooser shows by clearing prior Google session if any
    try {
      const hadPrevious = await GoogleSignin.hasPreviousSignIn();
      if (hadPrevious) {
        await GoogleSignin.revokeAccess().catch(() => { });
        await GoogleSignin.signOut().catch(() => { });
      }
    } catch { }
    try {
      await GoogleSignin.hasPlayServices();
      const signInResult = await GoogleSignin.signIn();
      console.log('signInResult', signInResult);

      if (signInResult.type === 'cancelled') {
        console.log('Google Sign-In Error:', signInResult);
        return;
      }
      // userInfo now contains the user's Google account information
      if (signInResult.data && signInResult.data.user && signInResult.data.user.email) {
        console.log('Google Sign-In Success:', signInResult.data.user.email);
      }
      const fullName = signInResult?.data?.user?.name?.split(' ') ?? [];
      const firstName = fullName[0] || '';
      const lastName = fullName.slice(1).join(' ');
      const email = signInResult?.data?.user?.email || '';
      const idToken = signInResult?.data?.idToken;
      if (!idToken) {
        throw new Error('No idToken received from Google');
      }
      // Authenticate with backend using idToken only
      try {
        setLoading(true);
        setStatus('loading');
        setMessage("Connecting to Google...");
        const googleAuthResponse = await googleAuth.mutateAsync({ idToken });
        await BiometricAuth.saveEmailCredentials(email || '', password || '');

        console.log('Google Auth Response:', googleAuthResponse);

        // Update user profile directly in the store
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
          await initializeUserSession(userData?.profile?.email || '');
          await switchUser(userData?.profile?.email || '');

          setMetadata({
            userId: userData?.profile?.id || '',
            userEmail: userData?.profile?.email || '',
            role: userData?.profile?.role || '',
          });
          log('User signed in with Google', 'info', {
            userId: userData?.profile?.id || '',
            userEmail: userData?.profile?.email || '',
            role: userData?.profile?.role || '',
          });
        }

        // Offer biometric login setup if available and not already enabled
        // if (isBiometricAvailable && !hasStoredCredentials) {
        //   try {
        //     await BiometricAuth.saveGoogleCredentials(email, firstName, lastName);
        //     setHasStoredCredentials(true);
        //     console.log('Google biometric login enabled for future use');
        //   } catch (biometricError) {
        //     console.error('Failed to save Google biometric credentials:', biometricError);
        //   }
        // }

        setLoading(true);
        setStatus('success');
        setMessage("Signed in with Google successfully! Redirecting...");
        setTimeout(() => {
          setLoading(false);
          router.replace('/(tabs)');
        }, 1000);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Failed to authenticate with server";
        setStatus('error');
        setMessage(errorMessage);
        // setLoading(true); // Don't set loading to true here, just leave modal open
      }
    } catch (error) {
      if (error instanceof Error) {
        const gError = error as { code?: string };
        if (gError.code === statusCodes.SIGN_IN_CANCELLED) {
          console.log('User cancelled the login flow');
          // setLoading(true); // Don't set loading to true here, just leave modal open
          setStatus('error');
          setMessage('Sign in cancelled');
        } else if (gError.code === statusCodes.IN_PROGRESS) {
          console.log('Sign in is in progress');
          // setLoading(true); // Don't set loading to true here, just leave modal open
          setStatus('error');
          setMessage('Sign in already in progress');
        } else if (gError.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          // setLoading(true); // Don't set loading to true here, just leave modal open
          setStatus('error');
          setMessage('Play services not available or outdated');
        } else {
          // setLoading(true); // Don't set loading to true here, just leave modal open
          setStatus('error');
          setMessage('Something went wrong with Google Sign In');
          console.error('Google sign in error:', error);
        }
        log('Google sign in error', 'error', { error: error.message });
      } else {
        // setLoading(true); // Don't set loading to true here, just leave modal open
        setStatus('error');
        setMessage('An unexpected error occurred');
        console.error('Unknown error:', error);
        log('Unknown error', 'error', { error: String(error) });
      }
    }
  };

  const handleAppleLogin = async () => {
    setMessage('Connecting to Apple...');
    try {
      // Anti-replay: generate a random nonce and SHA-256 it (Apple expects the hash)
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
      // const email = credential.email || '';
      // const firstName = credential.fullName?.givenName || '';
      // const lastName = credential.fullName?.familyName || '';
      // const payload = {
      //   identityToken: credential.identityToken,       // JWT from Apple
      //   authorizationCode: credential.authorizationCode, // short-lived
      //   rawNonce, // send the RAW nonce; backend can hash and compare to nonce in token
      // };
      if (!credential.identityToken) {
        setStatus('error');
        setMessage('Apple did not required details. Please use Google or Email sign in.');
        return;
      }

      try {
        setLoading(true);
        setStatus('loading');
        setMessage('Connecting to Apple...');
        if (!credential.identityToken) {
          setStatus('error');
          setMessage('Apple authentication failed - no identity token received');
          return;
        }
        console.log('credential.identityToken.......................................', credential.identityToken);
        console.log('rawNonce.......................................', rawNonce);
        const appleAuthResponse = await appleAuth.mutateAsync({
          identityToken: credential.identityToken,
          rawNonce: rawNonce,
        });
        console.log('appleAuthResponse.......................................', appleAuthResponse);
        const response = appleAuthResponse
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
        }

        setLoading(true);
        setStatus('success');
        setMessage('Signed in with Apple successfully! Redirecting...');
        setTimeout(() => {
          setLoading(false);
          router.replace('/(tabs)');
        }, 1000);
      } catch (error: any) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to authenticate with server';
        setStatus('error');
        setMessage(errorMessage);
      }
    } catch (error: any) {
      if (error?.code === 'ERR_REQUEST_CANCELED') {
        setStatus('error');
        setMessage('Sign in cancelled');
      } else {
        setStatus('error');
        setMessage('Something went wrong with Apple Sign In');
      }
    }
  };



  const handleLogin = async (data: LoginSchemaType) => {
    console.log('data.......................................', data.identifier, data.password);
    setLoading(true);
    setStatus('loading');
    setMessage("Please wait we are Signing you in..");
    try {

      const response = await login.mutateAsync({
        email: encryptData(data.identifier),
        password: encryptData(data.password),
      });
      if (response.error) {
        console.error('Error during sign in:', response.error);
        const errorCode = response.error.data?.code;
        const errorMsg = response.error.data?.description || response.error.data?.message || '';
        if (
          errorCode === '06' ||
          errorMsg.toLowerCase().includes('account not yet verified')
        ) {
          setStatus('error');
          setMessage(errorMsg || 'Account not yet verified. Please check your email to verify.');
          setShowVerifyButton(true);
          setVerifyButtonEmail(data.identifier);
          setTimeout(() => {
            setShowVerifyButton(false);
            setVerifyButtonEmail(null);
            router.replace(`/verify-email?email=${encodeURIComponent(data.identifier)}`);
          }, 10000); // 10 seconds
          return;
        }
        setStatus('error');
        setMessage(errorMsg || "An error occurred during sign in.");
        return;
      }
      console.log('Login response:', response);


      const userData = response;
      const splitedName = userData.fullName?.split(' ') ?? [];
      const firstName = splitedName[0] || '';
      const lastName = splitedName.slice(1).join(' ');

      console.log('User Data:', userData);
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
        gender: convertGenderToNumber(userData?.profile?.gender || '').toString(),
        healthDetailDTO: userData?.profile?.healthDetailDTO || null
      });
      setMetadata({
        userId: userData?.profile?.id || '',
        userEmail: userData?.profile?.email || '',
        role: userData?.profile?.role || '',
      });
      await initializeUserSession(userData?.profile?.email || '');
      await switchUser(userData?.profile?.email || '');
      log('User signed in with email', 'info', {
        userId: userData?.profile?.id || '',
        userEmail: userData?.profile?.email || '',
        role: userData?.profile?.role || '',
      });

      // Offer biometric login setup if available and not already enabled
      if (isBiometricAvailable && !hasStoredCredentials) {
        try {
          await BiometricAuth.saveCredentials({
            email: data.identifier,
            password: data.password,
            authType: 'email',
          });
          setHasStoredCredentials(true);
          console.log('Biometric login enabled for future use');
        } catch (biometricError) {
          console.error('Failed to save biometric credentials:', biometricError);
        }
      }

      setStatus('success');
      setMessage("Signed in successfully! Redirecting...");
      setTimeout(() => {
        setLoading(false); // Close the modal after navigation

        router.replace('/(tabs)');
      }, 1000); // 3 seconds



      // Navigate or handle success
    } catch (error: any) {
      const errorCode = error?.data?.code;
      const errorMsg = error?.data?.description || error?.data?.message || '';
      if (
        errorCode === '06' ||
        (typeof errorMsg === 'string' && errorMsg.toLowerCase().includes('account not yet verified'))
      ) {
        setStatus('error');
        setMessage(errorMsg || 'Account not yet verified. Please check your email to verify.');
        setShowVerifyButton(true);
        setVerifyButtonEmail(data.identifier);
        setTimeout(() => {
          setShowVerifyButton(false);
          setVerifyButtonEmail(null);
          router.replace(`/verify-email?email=${encodeURIComponent(data.identifier)}`);
        }, 10000); // 10 seconds
        return;
      }
      setStatus('error');
      setMessage(errorMsg || "An error occurred during sign in.");
      console.error('Error during sign in mutation:', error);
      log('Error during sign in mutation', 'error', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };


  useEffect(() => {
    translateY.value = withSpring(0, {
      damping: 20,
      stiffness: 90,
    });
  }, []);

  const containerStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });



  const handleSignUp = () => {
    router.push('/signup');
  };

  const handleForgotPassword = () => {
    router.push('/forgot-password');
  };

  const handleBiometricLogin = async () => {
    if (!isBiometricAvailable || !hasStoredCredentials) {
      return;
    }

    setLoading(true);
    setStatus('loading');
    setMessage("Authenticating with biometrics...");

    try {
      // Authenticate with biometrics
      const authenticated = await BiometricAuth.authenticate();
      if (!authenticated) {
        setStatus('error');
        setMessage("Biometric authentication failed");
        return;
      }

      // Get stored credentials
      const credentials = await BiometricAuth.getCredentials();
      if (!credentials) {
        setStatus('error');
        setMessage("No stored credentials found");
        return;
      }
      console.log('Credentials:', credentials);

      // Handle different auth types
      if (credentials.authType === 'google') {
        // Handle Google biometric login
        await handleGoogleBiometricLogin(credentials);
      } else {
        // Handle email biometric login
        await handleEmailBiometricLogin(credentials);
      }

    } catch (error: any) {
      setStatus('error');
      setMessage(error?.data?.description || "An error occurred during biometric login.");
      console.error('Error during biometric login:', error);
      log('Error during biometric login', 'error', {
        error: error,
      });
    }
  };

  const handleGoogleBiometricLogin = async (credentials: any) => {
    try {
      setMessage("Signing in with Google...");

      // Trigger Google sign-in
      await GoogleSignin.hasPlayServices();
      try {
        const hadPrevious = await GoogleSignin.hasPreviousSignIn();
        if (hadPrevious) {
          await GoogleSignin.revokeAccess().catch(() => { });
          await GoogleSignin.signOut().catch(() => { });
        }
      } catch { }
      const signInResult = await GoogleSignin.signIn();
      const idToken = signInResult?.data?.idToken || signInResult?.data?.idToken;
      console.log('idToken.......................................', idToken);
      if (!idToken) {
        throw new Error('No idToken received from Google');
      }

      // Authenticate with backend using idToken only
      const googleAuthResponse = await googleAuth.mutateAsync({ idToken });
      console.log('googleAuthResponse.......................................', googleAuthResponse);
      console.log('Google Biometric Auth Response:', googleAuthResponse);

      const response = googleAuthResponse as GoogleAuthResponse;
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
        await initializeUserSession(userData?.profile?.email || '');
        await switchUser(userData?.profile?.email || '');

        setMetadata({
          userId: userData?.profile?.id || '',
          userEmail: userData?.profile?.email || '',
          role: userData?.profile?.role || '',
        });
        log('User signed in with Google biometrics', 'info', {
          userId: userData?.profile?.id || '',
          userEmail: userData?.profile?.email || '',
          role: userData?.profile?.role || '',
        });
      }

      setStatus('success');
      setMessage("Signed in successfully with Google biometrics! Redirecting...");
      setTimeout(() => {
        setLoading(false);
        router.replace('/(tabs)');
      }, 1000);

    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        setStatus('error');
        setMessage('Google sign in cancelled');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        setStatus('error');
        setMessage('Google sign in already in progress');
      } else {
        setStatus('error');
        setMessage(error?.data?.description || "An error occurred during Google biometric login.");
        console.error('Error during Google biometric login:', error);
        log('Error during Google biometric login', 'error', {
          error: error,
        });
      }
    }
  };

  const handleEmailBiometricLogin = async (credentials: any) => {
    try {
      if (!credentials.password) {
        setStatus('error');
        setMessage("No password stored for email login");
        return;
      }

      // Use the stored credentials to login
      const response = await login.mutateAsync({
        email: encryptData(credentials.email),
        password: encryptData(credentials.password),
      });

      if (response.error) {
        console.error('Error during biometric login:', response.error);
        setStatus('error');
        setMessage(response.error.data?.description || "An error occurred during biometric login.");
        return;
      }

      console.log('Biometric login response:', response);

      const userData = response;
      const splitedName = userData.fullName?.split(' ') ?? [];
      const firstName = splitedName[0] || '';
      const lastName = splitedName.slice(1).join(' ');

      console.log('User Data:', userData);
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
      setMetadata({
        userId: userData?.profile?.id || '',
        userEmail: userData?.profile?.email || '',
        role: userData?.profile?.role || '',
      });
      await initializeUserSession(userData?.profile?.email || '');
      await switchUser(userData?.profile?.email || '');
      log('User signed in with biometrics', 'info', {
        userId: userData?.profile?.id || '',
        userEmail: userData?.profile?.email || '',
        role: userData?.profile?.role || '',
      });

      setStatus('success');
      setMessage("Signed in successfully with biometrics! Redirecting...");
      setTimeout(() => {
        setLoading(false);
        router.replace('/(tabs)');
      }, 1000);

    } catch (error: any) {
      setStatus('error');
      setMessage(error?.data?.description || "An error occurred during biometric login.");
      console.error('Error during biometric login:', error);
      log('Error during biometric login', 'error', {
        error: error,
      });
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      backgroundColor: theme.colors.background
    },
    overlay: {
      flex: 1,
      paddingBottom: 0,
      backgroundColor: theme.colors.background
    },
    welcomeText: {
      fontSize: 20,
      fontFamily: 'Poppins-SemiBold',
      color: theme.colors.staticWhite,
      marginTop: 160,
      paddingLeft: 30
    },
    formContainer: {
      flex: 1,
      backgroundColor: theme.colors.surface,
      marginTop: 18,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      ...Platform.select({
        ios: {
          shadowColor: theme.colors.black,
          shadowOffset: {
            width: 0,
            height: -4
          },
          shadowOpacity: 0.15,
          shadowRadius: 12
        },
        android: {
          elevation: 12
        }
      })
    },
    backgroundImage2: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      top: 0,
      left: 0,
      zIndex: -1,
      resizeMode: 'cover'
    },
    header: {
      paddingHorizontal: 24,
      paddingTop: 48
    },
    logo: {
      fontSize: 32,
      fontFamily: 'Poppins-SemiBold',
      color: '#34A853',
      marginBottom: 8
    },
    logoimage: {
      marginTop: 30,
      width: 180,
      height: 40
    },
    form: {
      padding: 28,
      paddingBottom: 40
    },
    inputGroup: {
      marginBottom: 20
    },
    label: {
      fontSize: 16,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.text,
      marginBottom: 8
    },
    input: {
      backgroundColor: theme.colors.grayLighter,
      borderRadius: 12,
      padding: 16,
      fontSize: 16,
      fontFamily: 'Poppins-Regular',
      color: theme.colors.text,
      flex: 1
    },
    passwordContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.grayLighter,
      borderRadius: 12
    },
    passwordInput: {
      flex: 1,
      padding: 16,
      fontSize: 16,
      fontFamily: 'Poppins-Regular',
      color: theme.colors.text
    },
    eyeButton: {
      padding: 16
    },
    forgotPasswordButton: {
      alignSelf: 'flex-end',
      marginBottom: 32
    },
    forgotPasswordText: {
      fontSize: 14,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.primary
    },
    // Standardized button styles
    button: {
      backgroundColor: theme.colors.primary,
      height: 56,
      minHeight: 56,
      maxHeight: 56,
      borderRadius: 24,
      width: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      ...Platform.select({
        ios: {
          shadowColor: theme.colors.primary,
          shadowOffset: {
            width: 0,
            height: 4
          },
          shadowOpacity: 0.3,
          shadowRadius: 8
        },
        android: {
          elevation: 6
        }
      })
    },
    btncontainer: {
      marginBottom: 12
    },
    // Standardized social button styles
    socialButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      height: 56,
      minHeight: 56,
      maxHeight: 56,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.border,
      width: '100%',
      ...Platform.select({
        ios: {
          shadowColor: theme.colors.black,
          shadowOffset: {
            width: 0,
            height: 2
          },
          shadowOpacity: 0.1,
          shadowRadius: 4
        },
        android: {
          elevation: 2
        }
      })
    },
    googleButton: {
      marginBottom: 12
    },
    appleButton: {
      marginBottom: 12
    },
    socialIcon: {
      width: 20,
      height: 20,
      marginRight: 12
    },
    socialButtonText: {
      fontSize: 16,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.text
    },
    signUpContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 8
    },
    signUpText: {
      fontSize: 14,
      fontFamily: 'Poppins-Regular',
      color: theme.colors.textSecondary
    },
    signUpLink: {
      fontSize: 14,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.primary
    },
    errorText: {
      color: theme.colors.error,
      fontSize: 12,
      marginTop: 4
    },
    signInButtonText: {
      fontSize: 16,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.staticWhite
    },
    biometricButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      height: 56,
      minHeight: 56,
      maxHeight: 56,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginTop: 12,
      width: '100%',
      ...Platform.select({
        ios: {
          shadowColor: theme.colors.black,
          shadowOffset: {
            width: 0,
            height: 2
          },
          shadowOpacity: 0.1,
          shadowRadius: 4
        },
        android: {
          elevation: 2
        }
      })
    },
    biometricButtonText: {
      fontSize: 16,
      fontFamily: 'Poppins-Medium',
      color: theme.colors.text,
      marginLeft: 8
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      enabled
      style={styles.overlay}
    >
      <ImageBackground
        source={require('@/assets/images/login_pat.png')}
        style={styles.container}
        resizeMode="cover"
      >
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid
          enableAutomaticScroll
        >
          {/* Logo and Welcome Text */}
          <Animated.View
            entering={FadeInDown.delay(200)}
            style={styles.header}
          >
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logoimage}
              resizeMode="contain"
            />
          </Animated.View>
          <Text style={styles.welcomeText}>Welcome Back</Text>

          {/* Login Form */}
          <Animated.View style={[styles.formContainer, containerStyle]}>
            <View style={[styles.form, { paddingBottom: 50 }]}> {/* Or adjust dynamically */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address/Phone Number
                </Text>
                <Controller
                  control={control}
                  name="identifier"
                  render={({ field: { value, onChange } }) => (
                    <TextInput
                      style={styles.input}
                      placeholder="Enter email address or phone number"
                      value={value}
                      autoCapitalize="none"
                      onChangeText={onChange}
                      keyboardType="email-address"
                    />
                  )}
                />
                {errors.identifier && (
                  <Text style={styles.errorText}>{errors.identifier.message}
                  </Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password

                </Text>
                <View style={styles.passwordContainer}>
                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { value, onChange } }) => (
                      <TextInput
                        style={styles.passwordInput}
                        placeholder="Password"
                        value={value}
                        onChangeText={onChange}
                        secureTextEntry={!showPassword}
                      />
                    )}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    {showPassword ? (
                      <EyeOff size={20} color="#666666" />
                    ) : (
                      <Eye size={20} color="#666666" />
                    )}
                  </TouchableOpacity>

                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password.message}</Text>
                )}
              </View>

              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotPasswordButton}
              >
                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
              </TouchableOpacity>
              <View style={styles.btncontainer}>

                <TouchableOpacity
                  style={styles.button}
                  onPress={handleSubmit(handleLogin)}
                >
                  {loading ? (
                    <ActivityIndicator color='#0F4BFF' />
                  ) : (
                    <Text style={styles.signInButtonText}>Sign In</Text>
                  )}

                </TouchableOpacity>

                {/* Biometric Login Button */}
                {isBiometricAvailable && hasStoredCredentials && (
                  <TouchableOpacity
                    style={styles.biometricButton}
                    onPress={handleBiometricLogin}
                    disabled={loading}
                  >
                    <Fingerprint size={20} color={theme.colors.primary} />
                    <Text style={styles.biometricButtonText}>
                      {storedCredentials?.authType === 'google'
                        ? 'Sign In with Biometrics'
                        : 'Sign In with Biometrics'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[styles.socialButton, styles.googleButton]}
                onPress={handleGoogleLogin}
              >
                <Image
                  source={{ uri: 'https://www.google.com/images/branding/googleg/1x/googleg_standard_color_128dp.png' }}
                  style={styles.socialIcon}
                />
                <Text style={styles.socialButtonText}>Sign In With Google</Text>
              </TouchableOpacity>

              {Platform.OS === 'ios' && isAppleAvailable && (
                <View style={[styles.socialButton, styles.appleButton]}>
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                    cornerRadius={24}
                    style={{
                      width: '100%',
                      height: 56,
                      borderRadius: 24,
                      minHeight: 56,
                      maxHeight: 56
                    }}
                    onPress={handleAppleLogin}
                  />
                </View>
              )}

              <View style={styles.signUpContainer}>
                <Text style={styles.signUpText}>Don't have an account? </Text>
                <TouchableOpacity onPress={handleSignUp}>
                  <Text style={styles.signUpLink}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </KeyboardAwareScrollView>
        <StatusModal
          visible={loading}
          mystatus={mystatus}
          message={message}
          onClose={handleCloseModal}
          extraButton={
            showVerifyButton && verifyButtonEmail ? (
              <TouchableOpacity
                style={{ marginTop: 16, backgroundColor: '#4285f4', padding: 12, borderRadius: 8 }}
                onPress={() => {
                  setShowVerifyButton(false);
                  setVerifyButtonEmail(null);
                  router.replace(`/verify-email?email=${encodeURIComponent(verifyButtonEmail)}`);
                }}
              >
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Go to Verify</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      </ImageBackground>
    </KeyboardAvoidingView>
  );
}