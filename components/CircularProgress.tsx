import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
    useSharedValue,
    useAnimatedProps,
    withTiming,
    interpolate,
} from "react-native-reanimated";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const CircularProgress = ({ progress = 0.5, size = 50, strokeWidth = 6, num = 1, denum = 4 }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    const animatedProgress = useSharedValue(progress);

    const animatedProps = useAnimatedProps(() => {
        const strokeDashoffset = interpolate(
            animatedProgress.value,
            [0, 1],
            [circumference, 0]
        );
        return { strokeDashoffset };
    });

    React.useEffect(() => {
        animatedProgress.value = withTiming(progress, { duration: 500 });
    }, [progress]);

    return (
        <View style={styles.container}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Background Circle */}
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="#E0E0E0"
                    strokeWidth={strokeWidth}
                    fill="none"
                />
                {/* Progress Circle */}
                <AnimatedCircle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="#007AFF"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    animatedProps={animatedProps}
                />
            </Svg>
            <View style={{ position: "absolute", alignItems: "center", justifyContent: "center", flexDirection: 'row' }}>
                <Text style={styles.step1}>{num}</Text>
                <Text style={styles.step}>/{denum}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: "center",
        alignItems: "center",
    },
    text: {
        position: "absolute",
        fontSize: 16,
        fontWeight: "bold",
        color: "#333",
    },
    step1: {
        fontSize: 16,
        fontFamily: 'Poppins',
        color: '#666666',
        fontWeight: '500',
    },
    step: {
        fontSize: 10,
        fontWeight: '400',
        fontFamily: 'Poppins',
        color: '#666666',
    },
});

export default CircularProgress;
