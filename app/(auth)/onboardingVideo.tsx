import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    Text,
    Animated,
    Image,
    Alert,
    Platform,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';

const videoSource = require('@/assets/videos/onboarding.mp4');
const placeholderImage = require('@/assets/images/bg-image.png');

export default function OnboardingVideo() {
    const [isFinished, setIsFinished] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);
    const [isPlayerDisposed, setIsPlayerDisposed] = useState(false);

    const placeholderOpacity = useState(new Animated.Value(1))[0];
    const readyCheckRef = useRef<NodeJS.Timeout | null>(null);
    const endCheckRef = useRef<NodeJS.Timeout | null>(null);
    const navigationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const player = useVideoPlayer(videoSource, (player) => {
        try {
            if (player && !isPlayerDisposed) {
                player.loop = false;

                // Add a small delay before playing, especially on Android
                setTimeout(() => {
                    if (!isPlayerDisposed && player) {
                        player.play().catch(error => {
                            console.warn('Error playing video:', error);
                        });
                    }
                }, Platform.OS === 'android' ? 100 : 0);
            }
        } catch (error) {
            console.warn('Error initializing video player:', error);
        }
    });

    const cleanupTimers = useCallback(() => {
        if (readyCheckRef.current) {
            clearInterval(readyCheckRef.current);
            readyCheckRef.current = null;
        }
        if (endCheckRef.current) {
            clearInterval(endCheckRef.current);
            endCheckRef.current = null;
        }
        if (navigationTimeoutRef.current) {
            clearTimeout(navigationTimeoutRef.current);
            navigationTimeoutRef.current = null;
        }
    }, []);

    const safeNavigateToOnboarding = useCallback(() => {
        if (isNavigating) return;

        setIsNavigating(true);
        cleanupTimers();

        // Mark player as disposed to prevent further operations
        setIsPlayerDisposed(true);

        try {
            // Safely pause the player
            if (player && typeof player.pause === 'function') {
                player.pause().catch(error => {
                    console.warn('Error pausing video during navigation:', error);
                });
            }
        } catch (error) {
            console.warn('Error handling player during navigation:', error);
        }

        // Add a small delay for Android to process the pause
        navigationTimeoutRef.current = setTimeout(() => {
            try {
                router.replace('/onboarding');
            } catch (error) {
                console.warn('Navigation error:', error);
                Alert.alert('Retry', 'Failed to navigate. Please try again.');
                setIsNavigating(false);
                setIsPlayerDisposed(false);
            }
        }, Platform.OS === 'android' ? 100 : 0);
    }, [isNavigating, player, cleanupTimers]);

    // Fade out placeholder once video is ready
    useEffect(() => {
        if (isPlayerDisposed) return;

        try {
            readyCheckRef.current = setInterval(() => {
                if (!isReady && !isPlayerDisposed && player?.duration > 0) {
                    setIsReady(true);
                    Animated.timing(placeholderOpacity, {
                        toValue: 0,
                        duration: 700,
                        useNativeDriver: true,
                    }).start();

                    if (readyCheckRef.current) {
                        clearInterval(readyCheckRef.current);
                        readyCheckRef.current = null;
                    }
                }
            }, 200);
        } catch (error) {
            console.warn('Error in ready check:', error);
        }

        return () => {
            if (readyCheckRef.current) {
                clearInterval(readyCheckRef.current);
                readyCheckRef.current = null;
            }
        };
    }, [player, isReady, isPlayerDisposed]);

    // When video finishes, fade placeholder back in and route
    useEffect(() => {
        if (isPlayerDisposed || isFinished) return;

        try {
            endCheckRef.current = setInterval(() => {
                if (!isFinished && !isPlayerDisposed && player?.currentTime && player?.duration) {
                    if (player.duration - player.currentTime < 0.2) {
                        setIsFinished(true);

                        if (endCheckRef.current) {
                            clearInterval(endCheckRef.current);
                            endCheckRef.current = null;
                        }

                        Animated.timing(placeholderOpacity, {
                            toValue: 1,
                            duration: 700,
                            useNativeDriver: true,
                        }).start(() => {
                            navigationTimeoutRef.current = setTimeout(() => {
                                safeNavigateToOnboarding();
                            }, 500);
                        });
                    }
                }
            }, 300);
        } catch (error) {
            console.warn('Error in end check:', error);
        }

        return () => {
            if (endCheckRef.current) {
                clearInterval(endCheckRef.current);
                endCheckRef.current = null;
            }
        };
    }, [player, isFinished, isPlayerDisposed, safeNavigateToOnboarding]);

    const skipVideo = useCallback(() => {
        if (isNavigating || isPlayerDisposed) return;

        try {
            safeNavigateToOnboarding();
        } catch (error) {
            console.warn('Error in skipVideo:', error);
            // Fallback navigation without video operations
            setIsNavigating(true);
            setIsPlayerDisposed(true);
            cleanupTimers();

            navigationTimeoutRef.current = setTimeout(() => {
                router.replace('/onboarding');
            }, 100);
        }
    }, [isNavigating, isPlayerDisposed, safeNavigateToOnboarding, cleanupTimers]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            cleanupTimers();
            setIsPlayerDisposed(true);
        };
    }, [cleanupTimers]);

    return (
        <View style={styles.container}>
            {/* Video underneath */}
            {!isPlayerDisposed && (
                <VideoView
                    style={StyleSheet.absoluteFill}
                    player={player}
                    contentFit="cover"
                    allowsFullscreen={false}
                    allowsPictureInPicture={false}
                    nativeControls={false}
                />
            )}

            {/* Placeholder overlays the video and fades in/out */}
            <Animated.Image
                source={placeholderImage}
                style={[styles.placeholder, { opacity: placeholderOpacity }]}
                resizeMode="cover"
            />

            <TouchableOpacity
                style={styles.skipButton}
                onPress={skipVideo}
                disabled={isNavigating || isPlayerDisposed}
                activeOpacity={0.7}
            >
                <Text style={styles.skipText}>
                    {isNavigating ? 'Loading...' : 'Skip'}
                </Text>
            </TouchableOpacity>
            <StatusBar hidden />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    placeholder: {
        ...StyleSheet.absoluteFillObject,
        width: '100%',
        height: '100%',
    },
    skipButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        zIndex: 999,
    },
    skipText: {
        color: 'white',
        fontSize: 16,
    },
});