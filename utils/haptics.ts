import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic feedback utility for the Pomodoro app.
 * Provides consistent haptic patterns for different user interactions.
 */

// Light haptic for button presses
export const buttonPressHaptic = () => {
    if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
};

// Medium haptic for significant actions (start/pause timer)
export const timerToggleHaptic = () => {
    if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
};

// Heavy haptic for mode switches
export const modeSwitchHaptic = () => {
    if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
};

// Success notification for timer completion
export const timerCompleteHaptic = () => {
    if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
};

// Selection haptic for minor interactions
export const selectionHaptic = () => {
    if (Platform.OS !== 'web') {
        Haptics.selectionAsync();
    }
};

// Burst pattern for timer dial interaction (3 quick taps)
export const timerTouchHaptic = async () => {
    if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        await new Promise(resolve => setTimeout(resolve, 50));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await new Promise(resolve => setTimeout(resolve, 50));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
};
