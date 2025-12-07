import CircleTimer from '@/components/CircleTimer';
import DonutTimer from '@/components/DonutTimer';
import { Text, View } from '@/components/Themed';
import { usePomodoro } from '@/context/PomodoroContext';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React from 'react';
import { Dimensions, StatusBar, StyleSheet, TouchableOpacity } from 'react-native';

// --- Swiss Design System ---
const COLORS = {
  bg: '#F3F0E6',        // Cream / Bone
  bgDark: '#568b75',    // Muted Green (Alternative Theme from ref)
  primary: '#FF4F30',   // Vibrant Orange-Red
  secondary: '#FCD298', // Muted Gold
  text: '#111111',      // Near Black
  textLight: '#F3F0E6', // Cream for dark backgrounds
  surface: '#EAE6D6',   // Slightly darker cream for elements
};

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function TabOneScreen() {
  const {
    state: { timeLeft, isActive, mode, pomodorosCompleted },
    settings,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer
  } = usePomodoro();

  const getTotalDuration = () => {
    switch (mode) {
      case 'FOCUS': return settings.focusTime * 60;
      case 'SHORT_BREAK': return settings.shortBreakTime * 60;
      case 'LONG_BREAK': return settings.longBreakTime * 60;
      default: return 25 * 60;
    }
  };

  const totalDuration = getTotalDuration();
  const progress = totalDuration > 0 ? timeLeft / totalDuration : 0;

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  // Theme Logic based on mode (Green for Break, Cream for Focus)
  const isBreak = mode !== 'FOCUS';
  const theme = {
    bg: isBreak ? COLORS.bgDark : COLORS.bg,
    text: isBreak ? COLORS.textLight : COLORS.text,
    accent: isBreak ? '#3C6153' : COLORS.primary, // Darker green on green, Orange on cream
    buttonBg: isBreak ? '#1a1a1a' : COLORS.primary,
    buttonText: isBreak ? '#FFFFFF' : COLORS.text,
  };

  const DONUT_SIZE = SCREEN_WIDTH * 0.85;
  const STROKE_WIDTH = DONUT_SIZE * 0.3; // Very thick, as per reference

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isBreak ? "light-content" : "dark-content"} />

      {/* --- Header --- */}
      <View style={[styles.header, { backgroundColor: 'transparent' }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {/* {mode === 'FOCUS' ? 'Lock In' : 'Rest'} */}

          {mode === 'FOCUS'
            ? 'Lock In'
            : mode === 'SHORT_BREAK'
              ? 'Rest'
              : 'Keep Resting'}

        </Text>
      </View>

      {/* --- Main Content (Donut Chart) --- */}
      <View style={[styles.contentContainer, { backgroundColor: 'transparent' }]}>
        <View style={styles.donutContainer}>
          {isBreak ? (
            <CircleTimer
              size={DONUT_SIZE}
              strokeWidth={STROKE_WIDTH}
              progress={progress}
              totalDuration={totalDuration}
              isActive={isActive}
              color={COLORS.textLight}
              trackColor={COLORS.textLight}
              mode={mode}
            />
          ) : (
            <DonutTimer
              size={DONUT_SIZE}
              strokeWidth={STROKE_WIDTH}
              progress={progress}
              totalDuration={totalDuration}
              isActive={isActive}
              color={theme.accent}
              trackColor={COLORS.secondary}
              fillColor={theme.bg}
              mode={mode}
            />
          )}
        </View>

        {/* Large Timer Display */}
        <View style={[styles.statsContainer, { backgroundColor: 'transparent' }]}>
          <Text style={[styles.timerText, { color: theme.text }]}>
            {formatTime(timeLeft)}
          </Text>
          {/* <View style={[styles.divider, { backgroundColor: theme.text, opacity: 0.2 }]} /> */}
          <View style={[styles.subStats, { backgroundColor: 'transparent' }]}>
            <Text style={[styles.label, { color: theme.text }]}>Session</Text>
            <Text style={[styles.value, { color: theme.text }]}>{pomodorosCompleted}</Text>
          </View>
        </View>
      </View>

      {/* --- Footer Grid --- */}
      <View style={styles.footerGrid}>
        {/* Left Col: Main Action */}
        <View style={[styles.footerCol, { borderRightWidth: 1, borderColor: 'rgba(0,0,0,0.05)', backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center', padding: 0 }]}>
          <TouchableOpacity
            style={[styles.bigActionButton, { backgroundColor: theme.buttonBg }]}
            onPress={isActive ? pauseTimer : startTimer}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isActive ? "square" : "play"}
              size={32}
              color={theme.buttonText}
              style={{ marginLeft: isActive ? 0 : 4 }}
            />
          </TouchableOpacity>
        </View>

        {/* Right Col: Secondary Actions */}
        <View style={[styles.footerCol, { backgroundColor: 'transparent', padding: 0, justifyContent: 'center' }]}>
          <View style={[styles.secondaryActions, { backgroundColor: 'transparent' }]}>
            <TouchableOpacity onPress={resetTimer} style={styles.iconButtonCell} activeOpacity={0.6}>
              <Ionicons name="refresh" size={28} color={theme.text} />
            </TouchableOpacity>

            <View style={{ height: 1, width: '100%', backgroundColor: theme.text, opacity: 0.1 }} />

            <TouchableOpacity onPress={skipTimer} style={styles.iconButtonCell} activeOpacity={0.6}>
              <Ionicons name="play-skip-forward" size={28} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  header: {
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -1,
    lineHeight: 36,
    width: '60%',
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
  },
  donutContainer: {
    width: SCREEN_WIDTH * 0.85,
    height: SCREEN_WIDTH * 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  statsContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  timerText: {
    fontSize: 80,
    fontWeight: '400',
    letterSpacing: -3,
    lineHeight: 80,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    flex: 1,
    marginHorizontal: 10,
    marginBottom: 20,
  },
  subStats: {
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: '600',
    opacity: 0.5,
  },
  value: {
    fontSize: 40,
    fontWeight: '300',
  },
  footerGrid: {
    flexDirection: 'row',
    height: 200,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    backgroundColor: 'transparent',
  },
  footerCol: {
    flex: 1,
    padding: 24,
    justifyContent: 'flex-end',
    paddingBottom: 40,
  },

  bigActionButton: {
    width: 100,
    height: 100,
    borderRadius: 50,

    alignItems: 'center',
    justifyContent: 'center',
    // shadowColor: "#000",
    // shadowOffset: {
    //   width: 0,
    //   height: 4,
    // },
    // shadowOpacity: 0.2,
    // shadowRadius: 5.46,
    // elevation: 9,
  },
  actionButtonText: {
    fontWeight: '600',
    fontSize: 16,
  },
  secondaryActions: {
    flexDirection: 'column',
    alignItems: 'center',
    height: '100%',
    width: '100%',
  },
  secondaryText: {
    fontWeight: '600',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  iconButtonCell: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
