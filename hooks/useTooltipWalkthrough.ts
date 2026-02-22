import { useState, useRef, useCallback, useEffect } from 'react';
import { useWalkthrough } from './useWalkthrough';

interface TooltipStep {
    id: string;
    target: string;
    title: string;
    description: string;
    position: 'top' | 'bottom' | 'left' | 'right';
    arrowPosition?: 'start' | 'center' | 'end';
}

const walkthroughSteps: TooltipStep[] = [
    {
        id: 'wallet',
        target: 'wallet-card',
        title: '💳 Wallet Information',
        description: 'View your balance and track all wallet transactions in one place.',
        position: 'bottom',
        arrowPosition: 'center',
    },
    {
        id: 'shop',
        target: 'shop-button',
        title: '🛍️ Shop',
        description: 'Browse and purchase wellness products and services — from spa sessions to diagnostics and nutrition.',
        position: 'bottom',
        arrowPosition: 'center',
    },
    {
        id: 'ai',
        target: 'ai-button',
        title: '🤖 Prevent AI',
        description: 'Chat with our AI-powered wellness assistant for instant health tips and personalized guidance.',
        position: 'bottom',
        arrowPosition: 'center',
    },
    {
        id: 'deals',
        target: 'deals-button',
        title: '💸 Deals',
        description: 'Discover exclusive discounts and special offers tailored to your wellness needs.',
        position: 'bottom',
        arrowPosition: 'center',
    },
    {
        id: 'rewards',
        target: 'rewards-button',
        title: '🎁 Rewards',
        description: 'Earn and track rewards from your activities, purchases, and referrals.',
        position: 'bottom',
        arrowPosition: 'center',
    },
    {
        id: 'recommendations',
        target: 'recommendations-section',
        title: '✨ Recommendations',
        description: 'See personalized service and product suggestions based on your wellness preferences.',
        position: 'top',
        arrowPosition: 'center',
    },
    {
        id: 'experts',
        target: 'experts-section',
        title: '👩‍⚕️ Speak to an Expert',
        description: 'Book sessions with certified wellness professionals — therapists, dieticians, trainers.',
        position: 'top',
        arrowPosition: 'center',
    },
    {
        id: 'reminders',
        target: 'reminders-section',
        title: '⏰ Wellness Reminders',
        description: 'Set and receive timely reminders for your wellness activities and checkups.',
        position: 'top',
        arrowPosition: 'center',
    },
];

export const useTooltipWalkthrough = () => {
    const { showWalkthrough, completeWalkthrough, skipWalkthrough } = useWalkthrough();
    const [currentStep, setCurrentStep] = useState(0);
    const [isActive, setIsActive] = useState(false);
    const targetRefs = useRef<{ [key: string]: any }>({});

    const startWalkthrough = useCallback(() => {
        if (showWalkthrough) {
            setIsActive(true);
            setCurrentStep(0);
        }
    }, [showWalkthrough]);

    const nextStep = useCallback(() => {
        if (currentStep < walkthroughSteps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            completeWalkthrough();
            setIsActive(false);
        }
    }, [currentStep, completeWalkthrough]);

    const previousStep = useCallback(() => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    }, [currentStep]);

    const handleComplete = useCallback(() => {
        completeWalkthrough();
        setIsActive(false);
    }, [completeWalkthrough]);

    const handleSkip = useCallback(() => {
        skipWalkthrough();
        setIsActive(false);
    }, [skipWalkthrough]);

    const registerTarget = useCallback((id: string, ref: any) => {
        targetRefs.current[id] = ref;
    }, []);

    const unregisterTarget = useCallback((id: string) => {
        delete targetRefs.current[id];
    }, []);

    // Auto-start walkthrough when it should be shown
    useEffect(() => {
        if (showWalkthrough && !isActive) {
            startWalkthrough();
        }
    }, [showWalkthrough, isActive, startWalkthrough]);

    return {
        steps: walkthroughSteps,
        currentStep,
        isActive: isActive && showWalkthrough,
        nextStep,
        previousStep,
        handleComplete,
        handleSkip,
        registerTarget,
        unregisterTarget,
        targetRefs: targetRefs.current,
    };
};
