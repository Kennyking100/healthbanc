import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    ScrollView,
    Image,
    StatusBar,
    SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { scale } from 'react-native-size-matters';

const { width, height } = Dimensions.get('window');

interface WalkthroughStep {
    id: string;
    title: string;
    description: string;
    icon: string;
    color: string;
}

const walkthroughSteps: WalkthroughStep[] = [
    {
        id: 'wallet',
        title: 'Wallet Information',
        description: 'Easily view your balance and track all wallet-related transactions in one place.',
        icon: 'wallet-outline',
        color: '#3B82F6',
    },
    {
        id: 'shop',
        title: '🛍️ Shop',
        description: 'Browse and purchase wellness products and services — from spa sessions to diagnostics and nutrition.',
        icon: 'storefront-outline',
        color: '#10B981',
    },
    {
        id: 'ai',
        title: '🤖 Prevent AI',
        description: 'Chat with our AI-powered wellness assistant to get instant health tips, answers to your wellness questions, and personalized guidance.',
        icon: 'chatbubble-outline',
        color: '#8B5CF6',
    },
    {
        id: 'deals',
        title: '💸 Deals',
        description: 'Discover exclusive discounts and special offers tailored to your wellness needs.',
        icon: 'pricetag-outline',
        color: '#F59E0B',
    },
    {
        id: 'rewards',
        title: '🎁 Rewards',
        description: 'Earn and track rewards from your activities, purchases, and referrals. Redeem them to save more.',
        icon: 'gift-outline',
        color: '#EF4444',
    },
    {
        id: 'recommendations',
        title: '✨ Recommendations',
        description: 'See personalized service and product suggestions based on your wellness preferences and goals.',
        icon: 'star-outline',
        color: '#EC4899',
    },
    {
        id: 'experts',
        title: '👩‍⚕️ Speak to an Expert',
        description: 'Book a session with a certified wellness professional — therapists, dieticians, trainers — whenever you need guidance.',
        icon: 'medical-outline',
        color: '#06B6D4',
    },
    {
        id: 'reminders',
        title: '⏰ Wellness Reminders',
        description: 'Set and receive timely reminders for your wellness activities, like workout sessions, water intake, or checkups.',
        icon: 'alarm-outline',
        color: '#84CC16',
    },
];

interface AppWalkthroughProps {
    visible: boolean;
    onComplete: () => void;
    onSkip: () => void;
}

export const AppWalkthrough: React.FC<AppWalkthroughProps> = ({
    visible,
    onComplete,
    onSkip,
}) => {
    const { theme } = useTheme();
    const colors = theme.colors;
    const [currentStep, setCurrentStep] = useState(0);
    const scrollViewRef = useRef<ScrollView>(null);

    const handleNext = () => {
        if (currentStep < walkthroughSteps.length - 1) {
            const nextStep = currentStep + 1;
            setCurrentStep(nextStep);
            scrollViewRef.current?.scrollTo({
                x: nextStep * width,
                animated: true,
            });
        } else {
            onComplete();
        }
    };

    const handlePrevious = () => {
        if (currentStep > 0) {
            const prevStep = currentStep - 1;
            setCurrentStep(prevStep);
            scrollViewRef.current?.scrollTo({
                x: prevStep * width,
                animated: true,
            });
        }
    };

    const handleSkip = () => {
        onSkip();
    };

    const renderStep = (step: WalkthroughStep, index: number) => (
        <View key={step.id} style={[styles.stepContainer, { width }]}>
            <View style={styles.content}>
                <View style={[styles.iconContainer, { backgroundColor: step.color + '20' }]}>
                    <Ionicons name={step.icon as any} size={scale(60)} color={step.color} />
                </View>

                <Text style={[styles.title, { color: colors.text }]}>
                    {step.title}
                </Text>

                <Text style={[styles.description, { color: colors.textSecondary }]}>
                    {step.description}
                </Text>
            </View>
        </View>
    );

    if (!visible) return null;

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                    <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
                </TouchableOpacity>
            </View>

            {/* Steps */}
            <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEnabled={false}
                style={styles.scrollView}
            >
                {walkthroughSteps.map((step, index) => renderStep(step, index))}
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
                {/* Dots */}
                <View style={styles.dotsContainer}>
                    {walkthroughSteps.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                {
                                    backgroundColor: index === currentStep ? colors.primary : colors.border,
                                },
                            ]}
                        />
                    ))}
                </View>

                {/* Navigation Buttons */}
                <View style={styles.navigationContainer}>
                    {currentStep > 0 && (
                        <TouchableOpacity
                            onPress={handlePrevious}
                            style={[styles.navButton, styles.previousButton, { borderColor: colors.border }]}
                        >
                            <Ionicons name="chevron-back" size={scale(20)} color={colors.text} />
                            <Text style={[styles.navButtonText, { color: colors.text }]}>Previous</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={handleNext}
                        style={[styles.navButton, styles.nextButton, { backgroundColor: colors.primary }]}
                    >
                        <Text style={[styles.navButtonText, { color: colors.white }]}>
                            {currentStep === walkthroughSteps.length - 1 ? 'Get Started' : 'Next'}
                        </Text>
                        <Ionicons name="chevron-forward" size={scale(20)} color={colors.white} />
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: scale(20),
        paddingTop: scale(10),
    },
    skipButton: {
        padding: scale(8),
    },
    skipText: {
        fontSize: scale(16),
        fontFamily: 'Poppins-Medium',
    },
    scrollView: {
        flex: 1,
    },
    stepContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scale(20),
    },
    content: {
        alignItems: 'center',
        maxWidth: scale(300),
    },
    iconContainer: {
        width: scale(120),
        height: scale(120),
        borderRadius: scale(60),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: scale(30),
    },
    title: {
        fontSize: scale(24),
        fontFamily: 'Poppins-Bold',
        textAlign: 'center',
        marginBottom: scale(16),
    },
    description: {
        fontSize: scale(16),
        fontFamily: 'Poppins-Regular',
        textAlign: 'center',
        lineHeight: scale(24),
    },
    footer: {
        paddingHorizontal: scale(20),
        paddingBottom: scale(40),
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: scale(30),
    },
    dot: {
        width: scale(8),
        height: scale(8),
        borderRadius: scale(4),
        marginHorizontal: scale(4),
    },
    navigationContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    navButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scale(20),
        paddingVertical: scale(12),
        borderRadius: scale(25),
        minWidth: scale(120),
        justifyContent: 'center',
    },
    previousButton: {
        borderWidth: 1,
    },
    nextButton: {
        marginLeft: 'auto',
    },
    navButtonText: {
        fontSize: scale(16),
        fontFamily: 'Poppins-Medium',
        marginHorizontal: scale(4),
    },
});

export default AppWalkthrough;
