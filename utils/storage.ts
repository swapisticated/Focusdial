import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const STORAGE_KEYS = {
    SETTINGS: '@pomodoro/settings',
    SESSIONS: '@pomodoro/sessions',
    DAILY_GOAL: '@pomodoro/daily_goal',
    FIRST_LAUNCH: '@pomodoro/first_launch',
    CURRENT_TASK: '@pomodoro/current_task',
};

// Types
export interface PomodoroSettings {
    focusTime: number; // in minutes
    shortBreakTime: number; // in minutes
    longBreakTime: number; // in minutes
    autoStartBreaks: boolean;
    autoStartPomodoros: boolean;
    longBreakInterval: number;
    soundEnabled: boolean;
    vibrationEnabled: boolean;
}

export interface SessionRecord {
    id: string;
    type: 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';
    duration: number; // in seconds
    completedAt: string; // ISO date string
    wasCompleted: boolean; // false if skipped
    task?: string; // optional task/project name
}

export interface DailyGoal {
    targetPomodoros: number;
    currentStreak: number;
    lastStreakDate: string | null;
}

// Default values
export const DEFAULT_SETTINGS: PomodoroSettings = {
    focusTime: 25,
    shortBreakTime: 5,
    longBreakTime: 15,
    autoStartBreaks: true,
    autoStartPomodoros: true,
    longBreakInterval: 4,
    soundEnabled: true,
    vibrationEnabled: true,
};

export const DEFAULT_DAILY_GOAL: DailyGoal = {
    targetPomodoros: 8,
    currentStreak: 0,
    lastStreakDate: null,
};

// Settings
export async function saveSettings(settings: PomodoroSettings): Promise<void> {
    try {
        await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
        console.error('Failed to save settings:', error);
    }
}

export async function loadSettings(): Promise<PomodoroSettings | null> {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('Failed to load settings:', error);
        return null;
    }
}

// Sessions
export async function saveSession(session: Omit<SessionRecord, 'id'>): Promise<void> {
    try {
        const sessions = await loadSessions();
        const newSession: SessionRecord = {
            ...session,
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        };
        sessions.push(newSession);

        // Keep only last 30 days of sessions
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const filteredSessions = sessions.filter(
            s => new Date(s.completedAt) > thirtyDaysAgo
        );

        await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(filteredSessions));
    } catch (error) {
        console.error('Failed to save session:', error);
    }
}

export async function loadSessions(): Promise<SessionRecord[]> {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Failed to load sessions:', error);
        return [];
    }
}

export async function getSessionsForDate(date: Date): Promise<SessionRecord[]> {
    const sessions = await loadSessions();
    const dateStr = date.toISOString().split('T')[0];
    return sessions.filter(s => s.completedAt.startsWith(dateStr));
}

export async function getSessionsForWeek(): Promise<SessionRecord[]> {
    const sessions = await loadSessions();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return sessions.filter(s => new Date(s.completedAt) > weekAgo);
}

// Daily Goal & Streaks
export async function saveDailyGoal(goal: DailyGoal): Promise<void> {
    try {
        await AsyncStorage.setItem(STORAGE_KEYS.DAILY_GOAL, JSON.stringify(goal));
    } catch (error) {
        console.error('Failed to save daily goal:', error);
    }
}

export async function loadDailyGoal(): Promise<DailyGoal> {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_GOAL);
        return data ? JSON.parse(data) : DEFAULT_DAILY_GOAL;
    } catch (error) {
        console.error('Failed to load daily goal:', error);
        return DEFAULT_DAILY_GOAL;
    }
}

// First launch detection
export async function isFirstLaunch(): Promise<boolean> {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.FIRST_LAUNCH);
        return data === null;
    } catch (error) {
        return true;
    }
}

export async function markFirstLaunchComplete(): Promise<void> {
    try {
        await AsyncStorage.setItem(STORAGE_KEYS.FIRST_LAUNCH, 'completed');
    } catch (error) {
        console.error('Failed to mark first launch:', error);
    }
}

// Current Task
export async function saveCurrentTask(task: string): Promise<void> {
    try {
        await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_TASK, task);
    } catch (error) {
        console.error('Failed to save current task:', error);
    }
}

export async function loadCurrentTask(): Promise<string> {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_TASK);
        return data || '';
    } catch (error) {
        console.error('Failed to load current task:', error);
        return '';
    }
}

// Clear all data (for debugging/reset)
export async function clearAllData(): Promise<void> {
    try {
        await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    } catch (error) {
        console.error('Failed to clear data:', error);
    }
}
