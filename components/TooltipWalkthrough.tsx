import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Modal,
    Animated,
    PanResponder,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { scale } from 'react-native-size-matters';

const { width, height } = Dimensions.get('window');

interface TooltipStep {
    id: string;
    target: string; // ref name
    title: string;
    description: string;
    position: 'top' | 'bottom' | 'left' | 'right';
    arrowPosition?: 'start' | 'center' | 'end';
}

interface TooltipWalkthroughProps {
    visible: boolean;
    steps: TooltipStep[];
    currentStep: number;
    onNext: () => void;
    onPrevious: () => void;
    onComplete: () => void;
    onSkip: () => void;
    targetRefs: { [key: string]: View | null };
    scrollViewRef?: React.RefObject<ScrollView | null>;
}

export const TooltipWalkthrough: React.FC<TooltipWalkthroughProps> = ({
    visible,
    steps,
    currentStep,
    onNext,
    onPrevious,
    onComplete,
    onSkip,
    targetRefs,
    scrollViewRef,
}) => {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [targetLayout, setTargetLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
    const [tooltipLayout, setTooltipLayout] = useState({ width: 0, height: 0 });
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    const currentStepData = steps[currentStep];

    useEffect(() => {
        if (visible && currentStepData) {
            measureTarget();
            animateIn();
        }
    }, [visible, currentStep, currentStepData]);

    const measureTarget = () => {
        const targetRef = targetRefs[currentStepData.target];
        if (targetRef) {
            // Scroll to target element first
            if (scrollViewRef?.current) {
                targetRef.measureLayout(
                    scrollViewRef.current as any,
                    (x, y, width, height) => {
                        // Scroll to bring the target into view
                        scrollViewRef.current?.scrollTo({
                            y: Math.max(0, y - height * 0.5),
                            animated: true,
                        });
                    },
                    () => { }
                );
            }

            // Then measure and show tooltip after scroll
            setTimeout(() => {
                targetRef.measure((x, y, width, height, pageX, pageY) => {
                    setTargetLayout({ x: pageX, y: pageY, width, height });
                });
            }, 500); // Wait for scroll to complete
        }
    };

    const animateIn = () => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 100,
                friction: 8,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const animateOut = (callback: () => void) => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 0.8,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start(callback);
    };

    const handleNext = () => {
        animateOut(() => {
            onNext();
        });
    };

    const handlePrevious = () => {
        animateOut(() => {
            onPrevious();
        });
    };

    const handleComplete = () => {
        animateOut(() => {
            onComplete();
        });
    };

    const handleSkip = () => {
        animateOut(() => {
            onSkip();
        });
    };

    if (!visible || !currentStepData) return null;

    const getTooltipPosition = () => {
        const { position } = currentStepData;
        const spacing = scale(20);
        const arrowSize = scale(12);

        let tooltipX = targetLayout.x + targetLayout.width / 2 - tooltipLayout.width / 2;
        let tooltipY = targetLayout.y;

        // Adjust position based on tooltip position
        switch (position) {
            case 'top':
                tooltipY = targetLayout.y - tooltipLayout.height - spacing - arrowSize;
                break;
            case 'bottom':
                tooltipY = targetLayout.y + targetLayout.height + spacing + arrowSize;
                break;
            case 'left':
                tooltipX = targetLayout.x - tooltipLayout.width - spacing - arrowSize;
                tooltipY = targetLayout.y + targetLayout.height / 2 - tooltipLayout.height / 2;
                break;
            case 'right':
                tooltipX = targetLayout.x + targetLayout.width + spacing + arrowSize;
                tooltipY = targetLayout.y + targetLayout.height / 2 - tooltipLayout.height / 2;
                break;
        }

        // Keep tooltip within screen bounds
        const bottomMenuHeight = scale(80); // Account for bottom tab bar
        const safeAreaBottom = scale(34); // Account for safe area
        const totalBottomSpace = bottomMenuHeight + safeAreaBottom;

        tooltipX = Math.max(scale(20), Math.min(tooltipX, width - tooltipLayout.width - scale(20)));
        tooltipY = Math.max(scale(20), Math.min(tooltipY, height - tooltipLayout.height - totalBottomSpace));

        return { x: tooltipX, y: tooltipY };
    };

    const getArrowPosition = () => {
        const { position, arrowPosition = 'center' } = currentStepData;
        const { x: tooltipX, y: tooltipY } = getTooltipPosition();
        const arrowSize = scale(12);

        let arrowX = 0;
        let arrowY = 0;

        switch (position) {
            case 'top':
                arrowX = arrowPosition === 'start' ? scale(20) :
                    arrowPosition === 'end' ? tooltipLayout.width - scale(20) :
                        tooltipLayout.width / 2;
                arrowY = tooltipLayout.height;
                break;
            case 'bottom':
                arrowX = arrowPosition === 'start' ? scale(20) :
                    arrowPosition === 'end' ? tooltipLayout.width - scale(20) :
                        tooltipLayout.width / 2;
                arrowY = -arrowSize;
                break;
            case 'left':
                arrowX = tooltipLayout.width;
                arrowY = arrowPosition === 'start' ? scale(20) :
                    arrowPosition === 'end' ? tooltipLayout.height - scale(20) :
                        tooltipLayout.height / 2;
                break;
            case 'right':
                arrowX = -arrowSize;
                arrowY = arrowPosition === 'start' ? scale(20) :
                    arrowPosition === 'end' ? tooltipLayout.height - scale(20) :
                        tooltipLayout.height / 2;
                break;
        }

        return { x: arrowX, y: arrowY };
    };

    const { x: tooltipX, y: tooltipY } = getTooltipPosition();
    const { x: arrowX, y: arrowY } = getArrowPosition();

    return (
        <Modal visible={visible} transparent animationType="none">
            <View style={styles.overlay}>
                {/* Highlight overlay */}
                <View style={styles.highlightOverlay}>
                    <TouchableOpacity
                        style={[styles.highlight, {
                            left: targetLayout.x - scale(8),
                            top: targetLayout.y - scale(8),
                            width: targetLayout.width + scale(16),
                            height: targetLayout.height + scale(16),
                        }]}
                        onPress={onNext}
                        activeOpacity={0.8}
                    />
                </View>

                {/* Tooltip */}
                <Animated.View
                    style={[
                        styles.tooltip,
                        {
                            left: tooltipX,
                            top: tooltipY,
                            opacity: fadeAnim,
                            transform: [{ scale: scaleAnim }],
                        },
                    ]}
                    onLayout={(event) => {
                        const { width, height } = event.nativeEvent.layout;
                        setTooltipLayout({ width, height });
                    }}
                >
                    {/* Arrow */}
                    <View
                        style={[
                            styles.arrow,
                            {
                                left: arrowX,
                                top: arrowY,
                                transform: [
                                    {
                                        rotate: currentStepData.position === 'top' ? '45deg' :
                                            currentStepData.position === 'bottom' ? '45deg' :
                                                currentStepData.position === 'left' ? '45deg' : '45deg'
                                    }
                                ],
                            },
                        ]}
                    />

                    {/* Content */}
                    <View style={[styles.tooltipContent, { backgroundColor: colors.surface }]}>
                        <View style={styles.tooltipHeader}>
                            <Text style={[styles.title, { color: colors.text }]}>
                                {currentStepData.title}
                            </Text>
                            <TouchableOpacity onPress={onSkip} style={styles.skipButton}>
                                <Ionicons name="close" size={scale(20)} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <Text style={[styles.description, { color: colors.textSecondary }]}>
                            {currentStepData.description}
                        </Text>
                        {/* <View style={styles.tapHint}>
                            <Ionicons name="hand-left" size={scale(16)} color={colors.primary} />
                            <Text style={[styles.tapHintText, { color: colors.primary }]}>
                                Tap the highlighted area to continue
                            </Text>
                        </View> */}

                        {/* Navigation */}
                        <View style={styles.navigation}>
                            <View style={styles.stepIndicator}>
                                <Text style={[styles.stepText, { color: colors.textSecondary }]}>
                                    {currentStep + 1} of {steps.length}
                                </Text>
                            </View>

                            <View style={styles.buttons}>
                                {currentStep > 0 && (
                                    <TouchableOpacity
                                        onPress={handlePrevious}
                                        style={[styles.button, styles.previousButton, { borderColor: colors.border }]}
                                    >
                                        <Text style={[styles.buttonText, { color: colors.text }]}>Previous</Text>
                                    </TouchableOpacity>
                                )}

                                <TouchableOpacity
                                    onPress={currentStep === steps.length - 1 ? handleComplete : handleNext}
                                    style={[styles.button, styles.nextButton, { backgroundColor: colors.primary }]}
                                >
                                    <Text style={[styles.buttonText, { color: colors.white }]}>
                                        {currentStep === steps.length - 1 ? 'Got it!' : 'Next'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                            <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    highlightOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    highlight: {
        position: 'absolute',
        backgroundColor: 'rgba(59, 130, 246, 0.15)',
        borderRadius: scale(12),
        borderWidth: 3,
        borderColor: '#3B82F6',
        borderStyle: 'solid',
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: scale(12),
        elevation: 12,
    },
    tooltip: {
        position: 'absolute',
        maxWidth: scale(320),
        minWidth: scale(280),
        zIndex: 1000,
    },
    arrow: {
        position: 'absolute',
        width: scale(12),
        height: scale(12),
        backgroundColor: '#FFFFFF',
        zIndex: 1001,
    },
    tooltipContent: {
        borderRadius: scale(12),
        padding: scale(12),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: scale(8),
        elevation: 8,
    },
    tooltipHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: scale(6),
    },
    skipButton: {
        padding: scale(4),
    },
    tapHint: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: scale(8),
        paddingTop: scale(8),
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.1)',
    },
    tapHintText: {
        fontSize: scale(12),
        fontFamily: 'Poppins-Medium',
        marginLeft: scale(6),
    },
    title: {
        fontSize: scale(16),
        fontFamily: 'Poppins-Bold',
        marginBottom: scale(6),
    },
    description: {
        fontSize: scale(13),
        fontFamily: 'Poppins-Regular',
        lineHeight: scale(18),
        marginBottom: scale(12),
    },
    navigation: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: scale(8),
    },
    stepIndicator: {
        flex: 1,
    },
    stepText: {
        fontSize: scale(12),
        fontFamily: 'Poppins-Medium',
    },
    buttons: {
        flexDirection: 'row',
        gap: scale(8),
    },
    button: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(8),
        borderRadius: scale(20),
        minWidth: scale(80),
        alignItems: 'center',
    },
    previousButton: {
        borderWidth: 1,
    },
    nextButton: {
        // backgroundColor set dynamically
    },
    buttonText: {
        fontSize: scale(14),
        fontFamily: 'Poppins-Medium',
    },
    skipText: {
        fontSize: scale(12),
        fontFamily: 'Poppins-Medium',
    },
});

export default TooltipWalkthrough;
