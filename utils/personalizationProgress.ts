import AsyncStorage from '@react-native-async-storage/async-storage';

export const LAST_STEP_KEY = 'personalization:lastStep';
export const SECOND_POSITION_KEY = 'personalization:secondPosition';

export type StepRoute =
    | '/personalization'
    | '/personalization/second'
    | '/personalization/third'
    | '/personalization/fourth'
    | '/personalization/fifth';

export async function setLastStep(step: StepRoute): Promise<void> {
    try {
        await AsyncStorage.setItem(LAST_STEP_KEY, step);
    } catch { }
}

export async function getLastStep(): Promise<StepRoute | null> {
    try {
        const val = await AsyncStorage.getItem(LAST_STEP_KEY);
        return (val as StepRoute) || null;
    } catch {
        return null;
    }
}

export async function setSecondPosition(goalIndex: number, questionIndex: number): Promise<void> {
    try {
        const payload = JSON.stringify({ goalIndex, questionIndex });
        await AsyncStorage.setItem(SECOND_POSITION_KEY, payload);
    } catch { }
}

export async function getSecondPosition(): Promise<{ goalIndex: number; questionIndex: number } | null> {
    try {
        const raw = await AsyncStorage.getItem(SECOND_POSITION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (
            typeof parsed?.goalIndex === 'number' &&
            typeof parsed?.questionIndex === 'number'
        ) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

export async function clearPersonalizationProgress(): Promise<void> {
    try {
        await AsyncStorage.multiRemove([LAST_STEP_KEY, SECOND_POSITION_KEY]);
    } catch { }
}


