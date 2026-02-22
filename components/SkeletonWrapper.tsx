import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from 'moti/skeleton';

interface SkeletonWrapperProps {
    width: number | string;
    height: number;
    radius?: number;
    style?: any;
    children?: React.ReactNode;
}

export default function SkeletonWrapper({
    width,
    height,
    radius = 4,
    style,
    children
}: SkeletonWrapperProps) {
    return (
        <View style={[styles.container, style]}>
            <Skeleton
                width={width as any}
                height={height}
                radius={radius}
                colorMode="light"
                // opacity={0.5}
                transition={{
                    type: 'timing',
                    duration: 1000,
                    // easing: Easing.ease,
                    loop: true,
                    delay: 1000,
                }}
            />
            {children}
        </View>
    );
}

// Export a group component for multiple skeletons
export function SkeletonGroup({ children, style }: { children: React.ReactNode; style?: any }) {
    return (
        <View style={[styles.groupContainer, style]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        // Container styles if needed
    },
    groupContainer: {
        // Group container styles
    },
}); 