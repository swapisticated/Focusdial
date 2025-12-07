import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// Types
export type PomodoroMode = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

interface PomodoroSettings {
    focusTime: number; // in minutes
    shortBreakTime: number; // in minutes
    longBreakTime: number; // in minutes
    autoStartBreaks: boolean;
    autoStartPomodoros: boolean;
    longBreakInterval: number; // number of pomodoros before long break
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
    startTimer: () => void;
    pauseTimer: () => void;
    resetTimer: () => void;
    skipTimer: () => void;
    updateSettings: (newSettings: Partial<PomodoroSettings>) => void;
}

const defaultSettings: PomodoroSettings = {
    focusTime: 0.25,
    shortBreakTime: 0.15,
    longBreakTime: 15,
    autoStartBreaks: true,
    autoStartPomodoros: true,
    longBreakInterval: 4,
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
    const [mode, setMode] = useState<PomodoroMode>('FOCUS');
    const [timeLeft, setTimeLeft] = useState(() => getDuration('FOCUS', defaultSettings));
    const [isActive, setIsActive] = useState(false);
    const [pomodorosCompleted, setPomodorosCompleted] = useState(0);

    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Transition to next mode (called on timer complete or skip)
    const transitionToNextMode = useCallback(() => {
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

        setMode(nextMode);
        setTimeLeft(getDuration(nextMode, settings));

        // Auto-start logic
        const shouldAutoStart = nextMode === 'FOCUS' ? settings.autoStartPomodoros : settings.autoStartBreaks;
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
            // Play sound here (future)
            transitionToNextMode();
        }
    }, [timeLeft, isActive, transitionToNextMode]);

    const startTimer = useCallback(() => setIsActive(true), []);

    const pauseTimer = useCallback(() => setIsActive(false), []);

    const resetTimer = useCallback(() => {
        setIsActive(false);
        setTimeLeft(getDuration(mode, settings));
    }, [mode, settings]);

    const skipTimer = useCallback(() => {
        setIsActive(false);
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        transitionToNextMode();
    }, [transitionToNextMode]);

    const updateSettings = useCallback((newSettings: Partial<PomodoroSettings>) => {
        setSettings(prev => ({ ...prev, ...newSettings }));
    }, []);

    return (
        <PomodoroContext.Provider value={{
            state: { timeLeft, isActive, mode, pomodorosCompleted },
            settings,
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
