import React, { useEffect, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    Text,
    Animated,
    Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';

const videoSource = require('@/assets/videos/onboarding.mp4');
const placeholderImage = require('@/assets/images/bg-image.png'); // this should resemble the first/last frame of video

export function OnboardingVideo({ onComplete }) {
    const [isFinished, setIsFinished] = useState(false);
    const [isReady, setIsReady] = useState(false);

    const placeholderOpacity = useState(new Animated.Value(1))[0];

    const player = useVideoPlayer(videoSource, (player) => {
        player.loop = false;
        player.play();
    });

    // Fade out placeholder once video is ready
    useEffect(() => {
        const readyCheck = setInterval(() => {
            if (!isReady && player?.duration > 0) {
                setIsReady(true);
                Animated.timing(placeholderOpacity, {
                    toValue: 0,
                    duration: 700,
                    useNativeDriver: true,
                }).start();
                clearInterval(readyCheck);
            }
        }, 200);
        return () => clearInterval(readyCheck);
    }, [player, isReady]);

    // When video finishes, fade placeholder back in and signal completion
    useEffect(() => {
        const endCheck = setInterval(() => {
            if (!isFinished && player?.currentTime && player?.duration) {
                if (player.duration - player.currentTime < 0.2) {
                    setIsFinished(true);
                    Animated.timing(placeholderOpacity, {
                        toValue: 1,
                        duration: 700,
                        useNativeDriver: true,
                    }).start(() => {
                        setTimeout(async () => {
                            // Mark as completed in AsyncStorage
                            try {
                                await AsyncStorage.setItem('firstTimeUserChecker', 'completed');
                            } catch (error) {
                                console.error('Failed to save first time user status:', error);
                            }
                            // Signal completion to parent component
                            onComplete();
                        }, 500); // pause slightly after fade in
                    });
                }
            }
        }, 300);
        return () => clearInterval(endCheck);
    }, [player, isFinished, onComplete]);

    const skipVideo = async () => {
        player.pause();
        try {
            await AsyncStorage.setItem('firstTimeUserChecker', 'completed');
        } catch (error) {
            console.error('Failed to save first time user status:', error);
        }
        onComplete();
    };

    return (
        <View style={styles.container}>
            {/* Video underneath */}
            <VideoView
                style={StyleSheet.absoluteFill}
                player={player}
                contentFit="cover"
                allowsFullscreen={false}
                allowsPictureInPicture={false}
                nativeControls={false} // Hide native controls
            />

            {/* Placeholder overlays the video and fades in/out */}
            <Animated.Image
                source={placeholderImage}
                style={[styles.placeholder, { opacity: placeholderOpacity }]}
                resizeMode="cover"
            />

            <TouchableOpacity style={styles.skipButton} onPress={skipVideo}>
                <Text style={styles.skipText}>Skip</Text>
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