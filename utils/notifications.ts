import { PomodoroMode } from '@/context/PomodoroContext';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// Store the current notification ID for cancellation
let currentNotificationId: string | null = null;

/**
 * Request notification permissions from the user.
 * Should be called early in app lifecycle.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') {
        return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    return finalStatus === 'granted';
}

/**
 * Schedule a notification for when the timer completes.
 * @param seconds - Number of seconds until notification should fire
 * @param mode - Current pomodoro mode (FOCUS, SHORT_BREAK, LONG_BREAK)
 */
export async function scheduleTimerNotification(
    seconds: number,
    mode: PomodoroMode
): Promise<void> {
    // Cancel any existing scheduled notification first
    await cancelTimerNotification();

    if (Platform.OS === 'web' || seconds <= 0) {
        return;
    }

    const notificationContent = getNotificationContent(mode);

    try {
        currentNotificationId = await Notifications.scheduleNotificationAsync({
            content: notificationContent,
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: Math.max(1, Math.ceil(seconds)),
            },
        });
    } catch (error) {
        console.error('Failed to schedule notification:', error);
    }
}

/**
 * Cancel the currently scheduled timer notification.
 */
export async function cancelTimerNotification(): Promise<void> {
    if (currentNotificationId) {
        try {
            await Notifications.cancelScheduledNotificationAsync(currentNotificationId);
        } catch (error) {
            // Notification might already be dismissed
        }
        currentNotificationId = null;
    }
}

/**
 * Cancel all scheduled notifications (useful for cleanup).
 */
export async function cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
    currentNotificationId = null;
}

/**
 * Get notification content based on the current mode.
 * The notification announces what's COMPLETED, not what's next.
 * Uses custom alarm sounds registered in app.json.
 */
function getNotificationContent(mode: PomodoroMode): Notifications.NotificationContentInput {
    switch (mode) {
        case 'FOCUS':
            return {
                title: 'Focus Complete! 🍅',
                body: 'Great work! Time for a break.',
                sound: 'focus_complete.mp3', // Custom sound
            };
        case 'SHORT_BREAK':
            return {
                title: 'Break Over! ⏰',
                body: 'Ready to focus again?',
                sound: 'break_complete.mp3', // Custom sound
            };
        case 'LONG_BREAK':
            return {
                title: 'Long Break Over! 🚀',
                body: 'Feeling refreshed? Let\'s get back to it!',
                sound: 'break_complete.mp3', // Custom sound
            };
        default:
            return {
                title: 'Timer Complete!',
                body: 'Your timer has finished.',
                sound: 'focus_complete.mp3',
            };
    }
}

/**
 * Setup notification channel for Android (required for Android 8+).
 */
export async function setupNotificationChannel(): Promise<void> {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('timer', {
            name: 'Timer Notifications',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF6B35',
            sound: 'default',
        });
    }
}
