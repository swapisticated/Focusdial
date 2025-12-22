import { Text, View } from '@/components/Themed';
import { getSessionsForDate, getSessionsForWeek, SessionRecord } from '@/utils/storage';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
} from 'react-native';

// Swiss Design Colors (matching main screen focus mode)
const COLORS = {
    bg: '#4e4e4e',
    text: '#111111',
    textLight: '#F3F0E6',
    surface: '#3a3a3a',
    accent: '#969696',
    border: '#373A41',
    focus: '#FF6B35',
    break: '#568b75',
};

interface DayStats {
    date: Date;
    focusSessions: number;
    focusMinutes: number;
    breakSessions: number;
}

const getDayName = (date: Date): string => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[date.getDay()];
};

const formatDate = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return `${getDayName(date)}, ${date.getDate()}/${date.getMonth() + 1}`;
};

const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
}> = ({ title, value, subtitle, icon, color }) => (
    <View style={styles.statCard}>
        <View style={[styles.statIconContainer, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon} size={24} color={color} />
        </View>
        <View style={styles.statContent}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statTitle}>{title}</Text>
            {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
        </View>
    </View>
);

const DayRow: React.FC<{ day: DayStats; maxMinutes: number }> = ({ day, maxMinutes }) => {
    const barWidth = maxMinutes > 0 ? (day.focusMinutes / maxMinutes) * 100 : 0;

    return (
        <View style={styles.dayRow}>
            <Text style={styles.dayLabel}>{formatDate(day.date)}</Text>
            <View style={styles.dayBarContainer}>
                <View style={[styles.dayBar, { width: `${barWidth}%` }]} />
            </View>
            <Text style={styles.dayValue}>
                {day.focusMinutes > 0 ? `${Math.round(day.focusMinutes)}m` : '-'}
            </Text>
        </View>
    );
};

/**
 * Reusable Statistics Content Component
 * Can be embedded in PagerView or used standalone
 */
interface ThemeColors {
    bg: string;
    text: string;
    accent: string;
}

export const StatisticsContent: React.FC<{
    showHeader?: boolean;
    themeColors?: ThemeColors;
}> = ({ showHeader = false, themeColors }) => {
    // Use passed theme colors or fall back to defaults
    const colors = themeColors || { bg: COLORS.bg, text: COLORS.textLight, accent: COLORS.accent };

    const [todayStats, setTodayStats] = useState<DayStats | null>(null);
    const [weekStats, setWeekStats] = useState<DayStats[]>([]);
    const [weekTotals, setWeekTotals] = useState({ sessions: 0, minutes: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            // Load today's sessions
            const today = new Date();
            const todaySessions = await getSessionsForDate(today);
            const todayFocus = todaySessions.filter(s => s.type === 'FOCUS' && s.wasCompleted);

            setTodayStats({
                date: today,
                focusSessions: todayFocus.length,
                focusMinutes: todayFocus.reduce((acc, s) => acc + s.duration / 60, 0),
                breakSessions: todaySessions.filter(s => s.type !== 'FOCUS').length,
            });

            // Load week sessions
            const allWeekSessions = await getSessionsForWeek();
            const dayMap = new Map<string, SessionRecord[]>();

            // Initialize last 7 days
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                dayMap.set(d.toDateString(), []);
            }

            // Group sessions by day
            allWeekSessions.forEach(session => {
                const dateStr = new Date(session.completedAt).toDateString();
                if (dayMap.has(dateStr)) {
                    dayMap.get(dateStr)!.push(session);
                }
            });

            // Convert to DayStats array
            const weekData: DayStats[] = [];
            let totalSessions = 0;
            let totalMinutes = 0;

            dayMap.forEach((sessions, dateStr) => {
                const focusSessions = sessions.filter(s => s.type === 'FOCUS' && s.wasCompleted);
                const focusMinutes = focusSessions.reduce((acc, s) => acc + s.duration / 60, 0);

                totalSessions += focusSessions.length;
                totalMinutes += focusMinutes;

                weekData.push({
                    date: new Date(dateStr),
                    focusSessions: focusSessions.length,
                    focusMinutes,
                    breakSessions: sessions.filter(s => s.type !== 'FOCUS').length,
                });
            });

            setWeekStats(weekData);
            setWeekTotals({ sessions: totalSessions, minutes: totalMinutes });
        } catch (error) {
            console.error('Failed to load stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const maxMinutes = Math.max(...weekStats.map(d => d.focusMinutes), 1);

    return (
        <View style={[styles.container, { backgroundColor: colors.bg }]}>
            {showHeader && (
                <View style={styles.embeddedHeader}>
                    <Text style={styles.embeddedHeaderTitle}>Statistics</Text>
                </View>
            )}

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Today's Summary */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>TODAY</Text>
                    <View style={styles.statsGrid}>
                        <StatCard
                            title="Sessions"
                            value={todayStats?.focusSessions ?? 0}
                            icon="checkmark-circle"
                            color={COLORS.focus}
                        />
                        <StatCard
                            title="Focus Time"
                            value={`${Math.round(todayStats?.focusMinutes ?? 0)}m`}
                            icon="time"
                            color={COLORS.break}
                        />
                    </View>
                </View>

                {/* Weekly Overview */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>THIS WEEK</Text>
                    <View style={styles.statsGrid}>
                        <StatCard
                            title="Total Sessions"
                            value={weekTotals.sessions}
                            icon="flame"
                            color={COLORS.focus}
                        />
                        <StatCard
                            title="Total Focus"
                            value={`${Math.round(weekTotals.minutes)}m`}
                            subtitle={`${(weekTotals.minutes / 60).toFixed(1)}h`}
                            icon="trending-up"
                            color={COLORS.break}
                        />
                    </View>
                </View>

                {/* Daily Breakdown */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>DAILY BREAKDOWN</Text>
                    <View style={styles.chartContainer}>
                        {weekStats.map((day, index) => (
                            <DayRow key={index} day={day} maxMinutes={maxMinutes} />
                        ))}
                    </View>
                </View>

                {loading && (
                    <View style={styles.loadingContainer}>
                        <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                )}

                <View style={styles.bottomPadding} />
            </ScrollView>
        </View>
    );
};

/**
 * Standalone Statistics Screen (for deep-linking/navigation)
 */
export default function StatisticsScreen() {
    return (
        <View style={styles.container}>
            <Stack.Screen
                options={{
                    headerShown: true,
                    headerStyle: { backgroundColor: COLORS.bg },
                    headerTintColor: COLORS.textLight,
                    headerTitle: 'Statistics',
                    headerTitleStyle: {
                        fontWeight: '700',
                        fontSize: 18,
                    },
                    headerLeft: () => (
                        <Pressable onPress={() => router.back()} style={{ marginRight: 10 }}>
                            <Ionicons name="arrow-back" size={24} color={COLORS.textLight} />
                        </Pressable>
                    ),
                }}
            />
            <StatusBar barStyle="light-content" />
            <StatisticsContent />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.bg,
    },
    scrollView: {
        flex: 1,
    },
    section: {
        marginTop: 24,
        paddingHorizontal: 20,
        backgroundColor: 'transparent',
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.accent,
        letterSpacing: 1,
        marginBottom: 12,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: 'transparent',
    },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statContent: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    statValue: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.textLight,
    },
    statTitle: {
        fontSize: 12,
        color: COLORS.accent,
        marginTop: 2,
    },
    statSubtitle: {
        fontSize: 11,
        color: COLORS.accent,
        opacity: 0.7,
    },
    chartContainer: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: 16,
    },
    dayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        backgroundColor: 'transparent',
    },
    dayLabel: {
        width: 80,
        fontSize: 13,
        color: COLORS.textLight,
        fontWeight: '500',
    },
    dayBarContainer: {
        flex: 1,
        height: 8,
        backgroundColor: COLORS.border,
        borderRadius: 4,
        marginHorizontal: 12,
        overflow: 'hidden',
    },
    dayBar: {
        height: '100%',
        backgroundColor: COLORS.focus,
        borderRadius: 4,
    },
    dayValue: {
        width: 40,
        fontSize: 13,
        color: COLORS.accent,
        textAlign: 'right',
    },
    loadingContainer: {
        padding: 40,
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    loadingText: {
        color: COLORS.accent,
        fontSize: 14,
    },
    bottomPadding: {
        height: 40,
        backgroundColor: 'transparent',
    },
    embeddedHeader: {
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 10,
        backgroundColor: 'transparent',
    },
    embeddedHeaderTitle: {
        fontSize: 32,
        fontWeight: '700',
        color: COLORS.textLight,
        letterSpacing: -1,
    },
});
