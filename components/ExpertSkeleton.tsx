import React from 'react';
import { View, StyleSheet } from 'react-native';
import { scale, verticalScale } from 'react-native-size-matters';
import { Dimensions } from 'react-native';
import { Skeleton } from 'moti/skeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ExpertSkeleton = () => {
    return (
        <View style={styles.card}>
            <Skeleton
                width={'100%'}
                height={verticalScale(80)}
                radius={scale(10)}
                colorMode="light"
                transition={{
                    type: 'timing',
                    duration: 1000,
                }}
            />
            <View style={styles.content}>
                <Skeleton
                    width={'60%'}
                    height={scale(16)}
                    radius={scale(4)}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <Skeleton
                    width={'80%'}
                    height={scale(12)}
                    radius={scale(4)}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <Skeleton
                    width={'40%'}
                    height={scale(20)}
                    radius={scale(6)}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        flexDirection: 'column',
        borderRadius: scale(10),
        marginBottom: verticalScale(16),
        width: (SCREEN_WIDTH - scale(24) * 2 - scale(16)) / 2,
        overflow: 'hidden',
        backgroundColor: '#fff',
        marginHorizontal: scale(8),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    content: {
        padding: scale(12),
        gap: scale(8),
    },
});

export default ExpertSkeleton; 