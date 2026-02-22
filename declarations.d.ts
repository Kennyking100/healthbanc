declare module '*.svg' {
    import React from 'react';
    import { SvgProps } from 'react-native-svg';
    const content: React.FC<SvgProps>;
    export default content;
}

declare module '@/utils/personalizationProgress' {
    export const LAST_STEP_KEY: string;
    export const SECOND_POSITION_KEY: string;
    export type StepRoute =
        | '/personalization'
        | '/personalization/second'
        | '/personalization/third'
        | '/personalization/fourth'
        | '/personalization/fifth';
    export function setLastStep(step: StepRoute): Promise<void>;
    export function getLastStep(): Promise<StepRoute | null>;
    export function setSecondPosition(goalIndex: number, questionIndex: number): Promise<void>;
    export function getSecondPosition(): Promise<{ goalIndex: number; questionIndex: number } | null>;
    export function clearPersonalizationProgress(): Promise<void>;
}
