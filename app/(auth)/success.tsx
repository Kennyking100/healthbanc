import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ImageBackground, Dimensions, Image, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Shadow } from 'react-native-shadow-2';
import { FadeInUp } from 'react-native-reanimated';

import Animated, {
    FadeIn,
    FadeInDown,
    withSpring,
    withSequence,
    withDelay,
    useAnimatedStyle,
    useSharedValue,
} from 'react-native-reanimated';
import { PersonalizationModal } from '@/components/PersonalizationModal';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserDataStore } from '@/store/userDataStore';

const ICON_SIZE = 80;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SuccessScreen() {
    // let { userDetails } = useLocalSearchParams();
    // userDetails = JSON.parse(userDetails);
    const Profile = useUserDataStore(state => state.profile);

    // console.log('Payload:', userDetails);
    // const { name = 'Zainab' } = useLocalSearchParams();
    const scale = useSharedValue(0);
    const [showModal, setShowModal] = useState(false);
    const { theme } = useTheme();
    const { t } = useLanguage();

    useEffect(() => {
        scale.value = withSequence(
            withSpring(1.2),
            withDelay(100, withSpring(1))
        );

        // Show modal after 2 seconds
        const modalTimeout = setTimeout(() => {
            setShowModal(true);
        }, 2000);

        return () => clearTimeout(modalTimeout);
    }, []);

    const iconStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handleCloseModal = () => {
        setShowModal(false);
    };
    const handleGetStarted = () => {
        handleCloseModal()
        router.push('/personalization');
    };

    const handleSkip = () => {
        handleCloseModal()
        router.replace('/(tabs)');
    };

    return (
        // <SafeAreaView style={styles.container}>
        <ImageBackground
            source={require('@/assets/images/Bg-pattern.png')}
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            <Shadow distance={50} offset={[0, 4]} startColor="#00000020" containerViewStyle={{ margin: 20 }}>
                <View style={[styles.lcontainer]}>

                    <LinearGradient
                        colors={['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.9)']}
                        style={styles.card}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.content}>
                            <Animated.View style={[iconStyle]}>
                                <Image
                                    source={require('@/assets/icons/heart.png')}
                                    style={styles.icon}
                                />
                            </Animated.View>

                            <Animated.Text
                                entering={FadeInDown.delay(600).springify()}
                                style={{ ...styles.title, color: theme.colors.primary }} >
                                Hey {Profile?.displayName}!
                            </Animated.Text>

                            <Animated.Text
                                entering={FadeInDown.delay(600).springify()}
                                style={{ ...styles.subtitle, color: theme.colors.textSecondary }}
                            >
                                Welcome to Healthbanc
                            </Animated.Text>
                        </View>
                    </LinearGradient>
                </View>
            </Shadow>
            {showModal && (
                <Animated.View entering={FadeInUp.duration(1500)}>
                    <PersonalizationModal visible={showModal} onGetStarted={handleGetStarted} onSkip={handleSkip} />
                </Animated.View>)
            }
        </ImageBackground>
        // </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    lcontainer: {
        width: SCREEN_WIDTH * 1.2,
        height: 500,
        marginHorizontal: 16,
        borderRadius: 200,
        overflow: 'hidden',
        top: '-5%',

    },
    card: {
        flex: 1,
        borderRadius: 24,
        padding: 24,
        justifyContent: 'center',
        backgroundColor: 'transparent',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: {
                    width: 0,
                    height: 4,
                },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            },
            android: {
                elevation: 8,
            },
            web: {
                boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
            },
        }),
    },
    backgroundImage: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backgroundPattern: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        opacity: 0.05,
    },
    patternIcon: {
        position: 'absolute',
        width: 24,
        height: 24,
        opacity: 0.5,
        tintColor: '#34A853',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    iconContainer: {
        // width: ICON_SIZE,
        // height: ICON_SIZE,
        borderRadius: ICON_SIZE / 2,
        backgroundColor: '#4285FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    icon: {
        width: ICON_SIZE * 0.55,
        height: ICON_SIZE * 0.5,
        tintColor: '#4285FA',
    },
    title: {
        fontSize: 32,
        fontFamily: 'Poppins-SemiBold',
        color: '#FFFFFF',  // Changed text color to white
        marginBottom: 8,
        textAlign: 'center',
        // textShadowColor: 'rgba(0, 0, 0, 0.5)',  // Added shadow
        // textShadowOffset: { width: 0, height: 2 },
        // textShadowRadius: 6,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: 'Poppins-Light',
        color: '#FFFFFF',  // Changed text color to white
        marginBottom: 32,
        textAlign: 'center',
        // textShadowColor: 'rgba(0, 0, 0, 0.5)',  // Added shadow
        // textShadowOffset: { width: 0, height: 2 },
        // textShadowRadius: 6,
    },
});
