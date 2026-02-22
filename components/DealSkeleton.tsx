import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from 'moti/skeleton';

export default function DealSkeleton() {
    return (
        <View style={styles.dealCard}>
            <View style={styles.imageContainer}>
                <Skeleton
                    width={'100%'}
                    height={150}
                    radius={8}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <View style={styles.discountBadge}>
                    <Skeleton
                        width={40}
                        height={24}
                        radius={8}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
            </View>
            <View style={styles.contentContainer}>
                <View style={styles.title}>
                    <Skeleton
                        width={'70%'}
                        height={16}
                        radius={4}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
                <View style={styles.businessName}>
                    <Skeleton
                        width={'40%'}
                        height={14}
                        radius={4}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
                <View style={styles.priceRow}>
                    <View>
                        <View style={styles.discountedPrice}>
                            <Skeleton
                                width={80}
                                height={16}
                                radius={4}
                                colorMode="light"
                                transition={{
                                    type: 'timing',
                                    duration: 1000,
                                }}
                            />
                        </View>
                        <View style={styles.originalPrice}>
                            <Skeleton
                                width={60}
                                height={14}
                                radius={4}
                                colorMode="light"
                                transition={{
                                    type: 'timing',
                                    duration: 1000,
                                }}
                            />
                        </View>
                    </View>
                    <View style={styles.viewDealButton}>
                        <Skeleton
                            width={80}
                            height={36}
                            radius={4}
                            colorMode="light"
                            transition={{
                                type: 'timing',
                                duration: 1000,
                            }}
                        />
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    dealCard: {
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 16,
        marginHorizontal: 20,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    imageContainer: {
        position: 'relative',
        height: 150,
        backgroundColor: '#f8f9fa',
    },
    discountBadge: {
        position: 'absolute',
        right: 8,
        top: 8,
    },
    contentContainer: {
        padding: 16,
    },
    title: {
        marginBottom: 4,
    },
    businessName: {
        marginBottom: 12,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    discountedPrice: {
        marginBottom: 10,
    },
    originalPrice: {},
    viewDealButton: {},
}); 