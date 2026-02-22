import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

type BottomLoaderProps = {
    size?: number;
    color?: string;
};

const BottomLoader: React.FC<BottomLoaderProps> = ({ size = 8, color }) => {
    const { theme } = useTheme();
    const colors = theme.colors;

    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const createAnimation = (animated: Animated.Value, delay: number) =>
            Animated.loop(
                Animated.sequence([
                    Animated.timing(animated, {
                        toValue: 1,
                        duration: 400,
                        easing: Easing.inOut(Easing.quad),
                        useNativeDriver: true,
                        delay,
                    }),
                    Animated.timing(animated, {
                        toValue: 0,
                        duration: 400,
                        easing: Easing.inOut(Easing.quad),
                        useNativeDriver: true,
                    }),
                ])
            );

        const a1 = createAnimation(dot1, 0);
        const a2 = createAnimation(dot2, 130);
        const a3 = createAnimation(dot3, 260);

        a1.start();
        a2.start();
        a3.start();

        return () => {
            a1.stop();
            a2.stop();
            a3.stop();
        };
    }, [dot1, dot2, dot3]);

    const dotStyle = (animated: Animated.Value) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color || colors.primary,
        marginHorizontal: size * 0.5,
        transform: [
            {
                translateY: animated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -size * 0.75],
                }),
            },
            {
                scale: animated.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.15],
                }),
            },
        ],
        opacity: animated.interpolate({
            inputRange: [0, 1],
            outputRange: [0.5, 1],
        }),
    });

    return (
        <View style={styles.container}>
            <Animated.View style={dotStyle(dot1)} />
            <Animated.View style={dotStyle(dot2)} />
            <Animated.View style={dotStyle(dot3)} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
    },
});

export default BottomLoader;


