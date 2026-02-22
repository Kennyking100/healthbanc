import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    Pressable,
    Platform,
    ScrollView,
    Dimensions,
    LayoutAnimation,
    NativeSyntheticEvent,
    NativeScrollEvent,
} from 'react-native';

interface HeightWeightSelectorProps {
    value: {
        height: number;
        heightUnit: 'cm' | 'ft';
        weight: number;
        weightUnit: 'kg' | 'lbs';
    };
    onChange: (value: {
        height: number;
        heightUnit: 'cm' | 'ft';
        weight: number;
        weightUnit: 'kg' | 'lbs';
    }) => void;
    type: 'height' | 'weight';
    onClose: () => void;
    visible: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TICK_WIDTH = 2;
const TICK_HEIGHT = 20;
const TICK_GAP = 15;
const MAJOR_TICK_INTERVAL = 5;
const VISIBLE_RANGE = 20;

// Custom hook for debounced value
function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(timer);
        };
    }, [value, delay]);

    return debouncedValue;
}

const HeightWeightSelector: React.FC<HeightWeightSelectorProps> = ({
    value,
    onChange,
    type,
    onClose,
    visible
}) => {
    const [localValue, setLocalValue] = useState(value);
    const [selectedUnit, setSelectedUnit] = useState(type === 'height' ? value.heightUnit : value.weightUnit);
    const scrollViewRef = useRef<ScrollView>(null);
    const [scrollValue, setScrollValue] = useState(type === 'height' ? value.height : value.weight);
    const debouncedScrollValue = useDebounce(scrollValue, 500);
    const isScrollingRef = useRef(false);
    const isUpdatingFromScrollRef = useRef(false);

    // Memoize generateValues to prevent recreation on every render
    const generateValues = useMemo(() => {
        return (unit: 'cm' | 'ft' | 'kg' | 'lbs') => {
            if (type === 'height') {
                if (unit === 'cm') {
                    return Array.from({ length: 221 }, (_, i) => i + 30); // 30cm to 250cm
                } else {
                    const values = [];
                    for (let feet = 1; feet <= 8; feet++) {
                        for (let inches = 0; inches < 12; inches++) {
                            values.push(feet * 12 + inches);
                        }
                    }
                    return values;
                }
            } else {
                if (unit === 'kg') {
                    return Array.from({ length: 201 }, (_, i) => i + 20); // 20kg to 220kg
                } else {
                    return Array.from({ length: 441 }, (_, i) => i + 44); // 44lbs to 484lbs
                }
            }
        };
    }, [type]);

    // Memoize the values array for current unit
    const values = useMemo(() => generateValues(selectedUnit), [generateValues, selectedUnit]);

    const handleUnitChange = (newUnit: 'cm' | 'ft' | 'kg' | 'lbs') => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setSelectedUnit(newUnit);
        if (type === 'height') {
            if (newUnit === 'cm' && localValue.heightUnit === 'ft') {
                // Convert ft to cm
                const totalInches = Math.floor(localValue.height / 12) * 12 + (localValue.height % 12);
                const cm = Math.round(totalInches * 2.54);
                setLocalValue(prev => ({ ...prev, height: cm, heightUnit: 'cm' }));
                setScrollValue(cm);
            } else if (newUnit === 'ft' && localValue.heightUnit === 'cm') {
                // Convert cm to ft
                const inches = Math.round(localValue.height / 2.54);
                const feet = Math.floor(inches / 12);
                const remainingInches = inches % 12;
                const totalInches = feet * 12 + remainingInches;
                setLocalValue(prev => ({ ...prev, height: totalInches, heightUnit: 'ft' }));
                setScrollValue(totalInches);
            }
        } else {
            if (newUnit === 'kg' && localValue.weightUnit === 'lbs') {
                // Convert lbs to kg
                const kg = Math.round(localValue.weight * 0.453592);
                setLocalValue(prev => ({ ...prev, weight: kg, weightUnit: 'kg' }));
                setScrollValue(kg);
            } else if (newUnit === 'lbs' && localValue.weightUnit === 'kg') {
                // Convert kg to lbs
                const lbs = Math.round(localValue.weight * 2.20462);
                setLocalValue(prev => ({ ...prev, weight: lbs, weightUnit: 'lbs' }));
                setScrollValue(lbs);
            }
        }
    };

    // Initialize values when modal opens
    useEffect(() => {
        if (visible) {
            setLocalValue(value);
            setSelectedUnit(type === 'height' ? value.heightUnit : value.weightUnit);
            const initialValue = type === 'height' ? value.height : value.weight;
            setScrollValue(initialValue);
            isUpdatingFromScrollRef.current = false;
        }
    }, [value, type, visible]);

    // Update scroll position only when not actively scrolling
    useEffect(() => {
        if (visible && scrollViewRef.current && !isScrollingRef.current && !isUpdatingFromScrollRef.current) {
            const initialIndex = values.findIndex(v => v === scrollValue);
            if (initialIndex !== -1) {
                const xOffset = initialIndex * TICK_GAP;
                scrollViewRef.current.scrollTo({ x: xOffset, animated: false });
            }
        }
    }, [visible, selectedUnit, values]);

    // Update local value from debounced scroll value
    useEffect(() => {
        if (isUpdatingFromScrollRef.current && debouncedScrollValue !== undefined) {
            if (type === 'height') {
                setLocalValue(prev => ({ ...prev, height: debouncedScrollValue }));
            } else {
                setLocalValue(prev => ({ ...prev, weight: debouncedScrollValue }));
            }
        }
    }, [debouncedScrollValue, type]);

    const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!isScrollingRef.current) return;

        const xOffset = event.nativeEvent.contentOffset.x;
        const tickPosition = Math.round(xOffset / TICK_GAP);
        const newValue = values[tickPosition];

        if (newValue !== undefined && newValue !== scrollValue) {
            isUpdatingFromScrollRef.current = true;
            setScrollValue(newValue);
        }
    }, [values, scrollValue]);

    const handleScrollBeginDrag = useCallback(() => {
        isScrollingRef.current = true;
        isUpdatingFromScrollRef.current = true;
    }, []);

    const handleScrollEndDrag = useCallback(() => {
        // Keep scrolling flag true for a short period to prevent interference
        setTimeout(() => {
            isScrollingRef.current = false;
        }, 300);
    }, []);

    const handleMomentumScrollEnd = useCallback(() => {
        // Reset after momentum ends
        setTimeout(() => {
            isScrollingRef.current = false;
            isUpdatingFromScrollRef.current = false;
        }, 100);
    }, []);

    const handleSave = () => {
        const updatedValue = type === 'height'
            ? { ...value, height: scrollValue, heightUnit: selectedUnit as 'cm' | 'ft' }
            : { ...value, weight: scrollValue, weightUnit: selectedUnit as 'kg' | 'lbs' };
        onChange(updatedValue);
        onClose();
    };

    const formatValue = (value: number, unit: string) => {
        if (type === 'height' && unit === 'ft') {
            const feet = Math.floor(value / 12);
            const inches = value % 12;
            return `${feet}ft ${inches}in`;
        }
        return `${value} ${unit}`;
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <Pressable
                    style={styles.dismissArea}
                    onPress={onClose}
                />
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.title}>
                            {type === 'height' ? 'Your Height' : 'Your Weight'}
                        </Text>
                        <TouchableOpacity onPress={handleSave} style={styles.doneButton}>
                            <Text style={styles.doneButtonText}>Done</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.segmentedControl}>
                        {type === 'height' ? (
                            <>
                                <TouchableOpacity
                                    style={[
                                        styles.segmentButton,
                                        selectedUnit === 'cm' && styles.segmentButtonActive,
                                    ]}
                                    onPress={() => handleUnitChange('cm')}
                                >
                                    <Text style={[
                                        styles.segmentButtonText,
                                        selectedUnit === 'cm' && styles.segmentButtonTextActive,
                                    ]}>Centimetres</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.segmentButton,
                                        selectedUnit === 'ft' && styles.segmentButtonActive,
                                    ]}
                                    onPress={() => handleUnitChange('ft')}
                                >
                                    <Text style={[
                                        styles.segmentButtonText,
                                        selectedUnit === 'ft' && styles.segmentButtonTextActive,
                                    ]}>Feet/inches</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[
                                        styles.segmentButton,
                                        selectedUnit === 'kg' && styles.segmentButtonActive,
                                    ]}
                                    onPress={() => handleUnitChange('kg')}
                                >
                                    <Text style={[
                                        styles.segmentButtonText,
                                        selectedUnit === 'kg' && styles.segmentButtonTextActive,
                                    ]}>Kilograms</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.segmentButton,
                                        selectedUnit === 'lbs' && styles.segmentButtonActive,
                                    ]}
                                    onPress={() => handleUnitChange('lbs')}
                                >
                                    <Text style={[
                                        styles.segmentButtonText,
                                        selectedUnit === 'lbs' && styles.segmentButtonTextActive,
                                    ]}>Pounds</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>

                    <View style={styles.sliderContainer}>
                        <Text style={styles.valueText}>
                            {formatValue(scrollValue, selectedUnit)}
                        </Text>

                        <View style={styles.sliderTrack}>
                            <View style={styles.centerLine} />
                            <ScrollView
                                ref={scrollViewRef}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                onScroll={handleScroll}
                                onScrollBeginDrag={handleScrollBeginDrag}
                                onScrollEndDrag={handleScrollEndDrag}
                                onMomentumScrollEnd={handleMomentumScrollEnd}
                                scrollEventThrottle={32}
                                decelerationRate="fast"
                                snapToInterval={TICK_GAP}
                                contentContainerStyle={styles.ticksContainer}
                            >
                                {values.map((value, index) => (
                                    <View
                                        key={index}
                                        style={[
                                            styles.tick,
                                            index % MAJOR_TICK_INTERVAL === 0 && styles.majorTick,
                                        ]}
                                    >
                                        {index % MAJOR_TICK_INTERVAL === 0 && (
                                            <Text style={styles.tickLabel}>
                                                {formatValue(value, selectedUnit)}
                                            </Text>
                                        )}
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    dismissArea: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
    },
    doneButton: {
        padding: 10,
    },
    doneButtonText: {
        color: '#007AFF',
        fontSize: 17,
        fontWeight: '600',
    },
    segmentedControl: {
        flexDirection: 'row',
        marginHorizontal: 20,
        backgroundColor: '#F2F2F7',
        borderRadius: 8,
        padding: 2,
        marginBottom: 20,
    },
    segmentButton: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: 6,
    },
    segmentButtonActive: {
        backgroundColor: '#FFFFFF',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 2,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    segmentButtonText: {
        color: '#8E8E93',
        fontSize: 15,
    },
    segmentButtonTextActive: {
        color: '#000000',
        fontWeight: '500',
    },
    sliderContainer: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    valueText: {
        fontSize: 34,
        fontWeight: '500',
        marginBottom: 30,
        textAlign: 'center',
    },
    sliderTrack: {
        height: TICK_HEIGHT * 2,
        width: SCREEN_WIDTH - 40,
        justifyContent: 'center',
    },
    centerLine: {
        position: 'absolute',
        top: '50%',
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: '#007AFF',
    },
    ticksContainer: {
        paddingHorizontal: SCREEN_WIDTH / 2 - TICK_GAP,
        alignItems: 'center',
    },
    tick: {
        width: TICK_WIDTH,
        height: TICK_HEIGHT,
        backgroundColor: '#D1D1D6',
        marginHorizontal: TICK_GAP / 2,
    },
    majorTick: {
        height: TICK_HEIGHT * 1.5,
        backgroundColor: '#8E8E93',
    },
    tickLabel: {
        position: 'absolute',
        top: TICK_HEIGHT * 1.7,
        width: 60,
        textAlign: 'center',
        fontSize: 12,
        color: '#8E8E93',
        left: -29,
    },
});

export default HeightWeightSelector;