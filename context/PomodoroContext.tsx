import { modeSwitchHaptic, timerCompleteHaptic } from '@/utils/haptics';
import {
    cancelTimerNotification,
    requestNotificationPermissions,
    scheduleTimerNotification,
    setupNotificationChannel,
} from '@/utils/notifications';
import { loadCurrentTask, loadSettings, saveCurrentTask, saveSession, saveSettings } from '@/utils/storage';
import { useAudioPlayer } from 'expo-audio';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

// Types
export type PomodoroMode = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

export interface PomodoroSettings {
    focusTime: number; // in minutes
    shortBreakTime: number; // in minutes
    longBreakTime: number; // in minutes
    autoStartBreaks: boolean;
    autoStartPomodoros: boolean;
    longBreakInterval: number; // number of pomodoros before long break
    soundEnabled: boolean;
    vibrationEnabled: boolean;
}

interface PomodoroState {
    timeLeft: number; // in seconds
    isActive: boolean;
    mode: PomodoroMode;
    pomodorosCompleted: number;
}

interface PomodoroContextType {
    state: PomodoroState;
    settings: PomodoroSettings;
    settingsLoaded: boolean;
    currentTask: string;
    setCurrentTask: (task: string) => void;
    startTimer: () => void;
    pauseTimer: () => void;
    resetTimer: () => void;
    skipTimer: () => void;
    updateSettings: (newSettings: Partial<PomodoroSettings>) => void;
}

const defaultSettings: PomodoroSettings = {
    focusTime: 0.1,
    shortBreakTime: 0.1,
    longBreakTime: 0.25,
    autoStartBreaks: true,
    autoStartPomodoros: true,
    longBreakInterval: 4,
    soundEnabled: true,
    vibrationEnabled: true,
};

const PomodoroContext = createContext<PomodoroContextType | undefined>(undefined);

// Helper to get duration for a mode
const getDuration = (currentMode: PomodoroMode, settings: PomodoroSettings): number => {
    switch (currentMode) {
        case 'FOCUS': return settings.focusTime * 60;
        case 'SHORT_BREAK': return settings.shortBreakTime * 60;
        case 'LONG_BREAK': return settings.longBreakTime * 60;
        default: return 25 * 60;
    }
};

export const PomodoroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<PomodoroSettings>(defaultSettings);
    const [settingsLoaded, setSettingsLoaded] = useState(false);
    const [mode, setMode] = useState<PomodoroMode>('FOCUS');
    const [timeLeft, setTimeLeft] = useState(() => getDuration('FOCUS', defaultSettings));
    const [isActive, setIsActive] = useState(false);
    const [pomodorosCompleted, setPomodorosCompleted] = useState(0);
    const [currentTask, setCurrentTaskState] = useState('');

    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Timestamp-based tracking for background accuracy
    const timerEndTimeRef = useRef<number | null>(null);

    // Audio players
    const focusPlayer = useAudioPlayer(require('@/assets/sounds/focus_complete.mp3'));
    const breakPlayer = useAudioPlayer(require('@/assets/sounds/break_complete.mp3'));

    // Initialize notifications, audio players, and load settings on mount
    useEffect(() => {
        const init = async () => {
            // Load saved settings
            const savedSettings = await loadSettings();
            if (savedSettings) {
                setSettings(savedSettings);
                setTimeLeft(getDuration('FOCUS', savedSettings));
            }

            // Load current task
            const savedTask = await loadCurrentTask();
            if (savedTask) {
                setCurrentTaskState(savedTask);
            }

            setSettingsLoaded(true);

            // Request notification permissions
            await requestNotificationPermissions();
            // Setup Android notification channel
            await setupNotificationChannel();

            // Initialize audio players to fix seeking issues (expo-audio workaround)
            focusPlayer.play();
            focusPlayer.pause();
            breakPlayer.play();
            breakPlayer.pause();
        };
        init();
    }, []);

    // Handle app state changes (background -> foreground)
    useEffect(() => {
        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active' && isActive && timerEndTimeRef.current) {
                // App came to foreground, recalculate time left based on timestamp
                const now = Date.now();
                const remainingMs = timerEndTimeRef.current - now;
                const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

                if (remainingSeconds <= 0) {
                    // Timer already completed while in background
                    setTimeLeft(0);
                } else {
                    setTimeLeft(remainingSeconds);
                }
            }
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);
        return () => subscription?.remove();
    }, [isActive]);

    // Transition to next mode (called on timer complete or skip)
    const transitionToNextMode = useCallback(async () => {
        let nextMode: PomodoroMode;
        let nextCount = pomodorosCompleted;

        if (mode === 'FOCUS') {
            nextCount = pomodorosCompleted + 1;
            setPomodorosCompleted(nextCount);

            if (nextCount > 0 && nextCount % settings.longBreakInterval === 0) {
                nextMode = 'LONG_BREAK';
            } else {
                nextMode = 'SHORT_BREAK';
            }
        } else {
            nextMode = 'FOCUS';
        }

        const nextDuration = getDuration(nextMode, settings);
        setMode(nextMode);
        setTimeLeft(nextDuration);

        // Haptic feedback for mode switch
        modeSwitchHaptic();

        // Auto-start logic
        const shouldAutoStart = nextMode === 'FOCUS' ? settings.autoStartPomodoros : settings.autoStartBreaks;

        if (shouldAutoStart) {
            // Set the end time and schedule notification for next timer
            timerEndTimeRef.current = Date.now() + (nextDuration * 1000);
            await scheduleTimerNotification(nextDuration, nextMode);
        } else {
            timerEndTimeRef.current = null;
        }

        setIsActive(shouldAutoStart);
    }, [mode, pomodorosCompleted, settings]);

    // Timer tick effect
    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        }

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [isActive, timeLeft]);

    // Check for timer completion
    useEffect(() => {
        if (timeLeft === 0 && isActive) {
            setIsActive(false);
            timerEndTimeRef.current = null;

            // Cancel any pending notification (timer completed naturally)
            cancelTimerNotification();

            // Record completed session
            saveSession({
                type: mode,
                duration: getDuration(mode, settings),
                completedAt: new Date().toISOString(),
                wasCompleted: true,
                task: currentTask || undefined,
            });

            // Haptic feedback
            timerCompleteHaptic();

            // Play alarm sound - reset position first for replay
            if (mode === 'FOCUS') {
                focusPlayer.seekTo(0);
                focusPlayer.play();
            } else {
                breakPlayer.seekTo(0);
                breakPlayer.play();
            }

            transitionToNextMode();
        }
    }, [timeLeft, isActive, mode, transitionToNextMode, focusPlayer, breakPlayer, settings]);

    const startTimer = useCallback(async () => {
        // Set end time for timestamp-based tracking
        timerEndTimeRef.current = Date.now() + (timeLeft * 1000);

        // Schedule notification
        await scheduleTimerNotification(timeLeft, mode);

        setIsActive(true);
    }, [timeLeft, mode]);

    const pauseTimer = useCallback(async () => {
        setIsActive(false);
        timerEndTimeRef.current = null;

        // Cancel scheduled notification
        await cancelTimerNotification();
    }, []);

    const resetTimer = useCallback(async () => {
        setIsActive(false);
        timerEndTimeRef.current = null;
        setTimeLeft(getDuration(mode, settings));

        // Cancel scheduled notification
        await cancelTimerNotification();
    }, [mode, settings]);

    const skipTimer = useCallback(async () => {
        setIsActive(false);
        timerEndTimeRef.current = null;

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        // Cancel scheduled notification
        await cancelTimerNotification();

        transitionToNextMode();
    }, [transitionToNextMode]);

    const updateSettings = useCallback((newSettings: Partial<PomodoroSettings>) => {
        setSettings(prev => {
            const updated = { ...prev, ...newSettings };
            saveSettings(updated); // Persist to storage
            return updated;
        });
    }, []);

    const setCurrentTask = useCallback((task: string) => {
        setCurrentTaskState(task);
        saveCurrentTask(task);
    }, []);

    return (
        <PomodoroContext.Provider value={{
            state: { timeLeft, isActive, mode, pomodorosCompleted },
            settings,
            settingsLoaded,
            currentTask,
            setCurrentTask,
            startTimer,
            pauseTimer,
            resetTimer,
            skipTimer,
            updateSettings
        }}>
            {children}
        </PomodoroContext.Provider>
    );
};

export const usePomodoro = () => {
    const context = useContext(PomodoroContext);
    if (context === undefined) {
        throw new Error('usePomodoro must be used within a PomodoroProvider');
    }
    return context;
};
