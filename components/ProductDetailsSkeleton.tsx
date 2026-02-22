import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Skeleton } from 'moti/skeleton';

const { width } = Dimensions.get('window');

export default function ProductDetailsSkeleton() {
    return (
        <View style={styles.container}>
            <View style={styles.headerImage}>
                <Skeleton
                    width={width}
                    height={220}
                    radius={0}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <View style={styles.backButton}>
                    <Skeleton
                        width={32}
                        height={32}
                        radius={16}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
            </View>
            <View style={styles.contentContainer}>
                <View style={styles.vendorRow}>
                    <Skeleton
                        width={100}
                        height={16}
                        radius={8}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
                <View style={styles.title}>
                    <Skeleton
                        width={200}
                        height={24}
                        radius={8}
                        colorMode="light"
                        transition={{
                            type: 'timing',
                            duration: 1000,
                        }}
                    />
                </View>
                <View style={styles.section}>
                    {[...Array(3)].map((_, i) => (
                        <View key={i} style={{ marginBottom: 12 }}>
                            <Skeleton
                                width={width - 64}
                                height={14}
                                radius={6}
                                colorMode="light"
                                transition={{
                                    type: 'timing',
                                    duration: 1000,
                                }}
                            />
                        </View>
                    ))}
                </View>
                <View style={styles.section}>
                    <View style={{ marginBottom: 8 }}>
                        <Skeleton
                            width={160}
                            height={18}
                            radius={8}
                            colorMode="light"
                            transition={{
                                type: 'timing',
                                duration: 1000,
                            }}
                        />
                    </View>
                    {[...Array(2)].map((_, i) => (
                        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                            <Skeleton
                                width={24}
                                height={24}
                                radius={6}
                                colorMode="light"
                                transition={{
                                    type: 'timing',
                                    duration: 1000,
                                }}
                            />
                            <View style={{ marginLeft: 12 }}>
                                <Skeleton
                                    width={120}
                                    height={14}
                                    radius={6}
                                    colorMode="light"
                                    transition={{
                                        type: 'timing',
                                        duration: 1000,
                                    }}
                                />
                            </View>
                            <View style={{ marginLeft: 12 }}>
                                <Skeleton
                                    width={60}
                                    height={14}
                                    radius={6}
                                    colorMode="light"
                                    transition={{
                                        type: 'timing',
                                        duration: 1000,
                                    }}
                                />
                            </View>
                        </View>
                    ))}
                </View>
            </View>
            <View style={styles.bottomBar}>
                <Skeleton
                    width={100}
                    height={24}
                    radius={8}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <Skeleton
                    width={100}
                    height={36}
                    radius={8}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
                <Skeleton
                    width={48}
                    height={36}
                    radius={8}
                    colorMode="light"
                    transition={{
                        type: 'timing',
                        duration: 1000,
                    }}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    headerImage: {
        position: 'relative',
        height: 220,
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 16,
        zIndex: 1,
    },
    contentContainer: {
        padding: 16,
    },
    vendorRow: {
        marginBottom: 8,
    },
    title: {
        marginBottom: 16,
    },
    section: {
        marginBottom: 24,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
}); 