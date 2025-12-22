import CircleTimer from '@/components/CircleTimer';
import DonutTimer from '@/components/DonutTimer';
import { Text, View } from '@/components/Themed';
import { usePomodoro } from '@/context/PomodoroContext';
import { buttonPressHaptic, timerToggleHaptic, timerTouchHaptic } from '@/utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Dimensions, Pressable, StatusBar, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import PagerView from 'react-native-pager-view';
import { StatisticsContent } from '../statistics';

// --- Swiss Design System ---
const COLORS = {
  bg: '#4e4e4eff',        // Cream / Bone
  bgDark: '#568b75',    // Muted Green (Alternative Theme from ref)
  primary: '#969696',   // Vibrant Orange-Red
  secondary: '#2a2a2a', // Muted Gold
  text: '#111111',      // Near Black
  textLight: '#F3F0E6', // Cream for dark backgrounds
  surface: '#EAE6D6',   // Slightly darker cream for elements
  button: '#BAB8BA'
};

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function TabOneScreen() {
  const {
    state: { timeLeft, isActive, mode, pomodorosCompleted },
    settings,
    currentTask,
    setCurrentTask,
    startTimer,
    pauseTimer,
    resetTimer,
    skipTimer
  } = usePomodoro();

  // Button pressed states
  const [isMainButtonPressed, setIsMainButtonPressed] = useState(false);
  const [isResetButtonPressed, setIsResetButtonPressed] = useState(false);
  const [isSkipButtonPressed, setIsSkipButtonPressed] = useState(false);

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

  // Theme Logic based on mode (Green for Short Break, Dark for Long Break, Cream for Focus)
  const isBreak = mode !== 'FOCUS';
  const isLongBreak = mode === 'LONG_BREAK';

  const isFocus = mode === 'FOCUS';

  const theme = {
    bg: isLongBreak ? '#1a1a1a' : (isBreak ? COLORS.bgDark : COLORS.bg), // Dark grey for long break
    text: isLongBreak ? '#cccccc' : (isBreak ? COLORS.textLight : COLORS.text), // Light grey text for long break
    accent: isLongBreak ? '#666666' : (isBreak ? '#3C6153' : COLORS.primary), // Grey accent for long break
    buttonBg: isLongBreak ? '#2a2a2a' : (isBreak ? '#3C6153' : COLORS.primary), // Darker grey button for long break
    buttonText: isLongBreak ? '#cccccc' : (isBreak ? '#FFFFFF' : COLORS.button), // Light grey button text for long break
    secondary: isLongBreak ? '#2a2a2a' : (isBreak ? '#3C6153' : COLORS.secondary),
    // Pressed state colors
    buttonPressedBg: isFocus ? '#111111' : (isLongBreak ? '#2a2a2a' : '#3C6153'), // #BAB8BA for focus mode when pressed

  };

  const DONUT_SIZE = SCREEN_WIDTH * 0.85;
  const STROKE_WIDTH = DONUT_SIZE * 0.3; // Very thick, as per reference

  // Page state for swipeable navigation
  const [currentPage, setCurrentPage] = useState(0);
  const pagerRef = useRef<PagerView>(null);

  const onPageSelected = (e: { nativeEvent: { position: number } }) => {
    setCurrentPage(e.nativeEvent.position);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isBreak ? "light-content" : "dark-content"} />

      <PagerView
        ref={pagerRef}
        style={styles.pagerView}
        initialPage={0}
        onPageSelected={onPageSelected}
      >
        {/* Page 0: Timer Screen */}
        <View key="timer" style={[styles.pageContainer, { backgroundColor: theme.bg }]}>
          {/* --- Header --- */}
          <View style={[styles.header, { backgroundColor: 'transparent' }]}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              {mode === 'FOCUS'
                ? 'Lock In'
                : mode === 'SHORT_BREAK'
                  ? 'Take Five'
                  : 'Maintenance'}
            </Text>
            {/* Chevron to indicate swipe right for stats */}
            <TouchableOpacity
              onPress={() => pagerRef.current?.setPage(1)}
              activeOpacity={0.7}
              style={styles.settingsButton}
            >
              <Ionicons name="chevron-forward" size={28} color={theme.text} />
            </TouchableOpacity>
          </View>

          {/* --- Main Content (Donut Chart) --- */}
          <View style={[styles.contentContainer, { backgroundColor: 'transparent' }]}>
            <Pressable style={styles.donutContainer} onPress={timerTouchHaptic}>
              {isBreak ? (
                <CircleTimer
                  size={DONUT_SIZE}
                  strokeWidth={STROKE_WIDTH}
                  progress={progress}
                  totalDuration={totalDuration}
                  isActive={isActive}
                  color={theme.accent}
                  trackColor={theme.bg}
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
            </Pressable>

            {/* Large Timer Display */}
            <View style={[styles.statsContainer, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.timerText, { color: theme.text }]}>
                {formatTime(timeLeft)}
              </Text>
              <View style={[styles.subStats, { backgroundColor: 'transparent' }]}>
                <Text style={[styles.label, { color: theme.text }]}>Session</Text>
                <Text style={[styles.value, { color: theme.text }]}>{pomodorosCompleted}</Text>
              </View>
            </View>

            {/* Task Input */}
            <View style={[styles.taskContainer, { backgroundColor: 'transparent' }]}>
              <TextInput
                style={[styles.taskInput, {
                  color: theme.text,
                  borderColor: theme.accent,
                  backgroundColor: 'rgba(0,0,0,0.1)',
                }]}
                placeholder="What are you working on?"
                placeholderTextColor={theme.accent}
                value={currentTask}
                onChangeText={setCurrentTask}
                editable={!isActive}
                selectTextOnFocus
              />
            </View>
          </View>

          {/* --- Footer Grid --- */}
          <View style={[styles.footerGrid, {
            borderTopColor: isLongBreak ? 'transparent' : '#373A41',
            borderTopWidth: 2,
            backgroundColor: theme.accent
          }]}>
            {/* Left Block: Main Action Button */}
            <TouchableOpacity
              style={[styles.footerBlockLeft, {
                backgroundColor:
                  isMainButtonPressed && isFocus ? theme.buttonPressedBg :
                    isActive ? theme.secondary : theme.bg,
                borderRightWidth: 2,
                borderColor: isLongBreak ? 'rgba' : '#373A41',
              }]}
              onPress={() => {
                timerToggleHaptic();
                isActive ? pauseTimer() : startTimer();
              }}
              onPressIn={() => setIsMainButtonPressed(true)}
              onPressOut={() => setIsMainButtonPressed(false)}
              activeOpacity={1}
            >
              <Ionicons
                name={isActive ? "square" : "play"}
                size={32}
                color={theme.buttonText}
                style={{ marginLeft: isActive ? 0 : 4 }}
              />
            </TouchableOpacity>

            {/* Right Column: Reset and Skip Buttons */}
            <View style={[styles.footerBlockRight, { backgroundColor: theme.bg }]}>
              {/* Reset Button Block */}
              <TouchableOpacity
                style={[styles.footerBlockRightButton, {
                  backgroundColor: isResetButtonPressed ? theme.buttonPressedBg : 'transparent',
                  borderBottomWidth: 2,
                  borderColor: isLongBreak ? 'rgba(200,200,200,0.15)' : '#373A41',
                }]}
                onPress={() => {
                  buttonPressHaptic();
                  resetTimer();
                }}
                onPressIn={() => setIsResetButtonPressed(true)}
                onPressOut={() => setIsResetButtonPressed(false)}
                activeOpacity={1}
              >
                <Ionicons name="refresh" size={32} color={theme.buttonText} />
              </TouchableOpacity>

              {/* Skip Button Block */}
              <TouchableOpacity
                style={[styles.footerBlockRightButton, {
                  backgroundColor: isSkipButtonPressed ? theme.buttonPressedBg : 'transparent'
                }]}
                onPress={() => {
                  buttonPressHaptic();
                  skipTimer();
                }}
                onPressIn={() => setIsSkipButtonPressed(true)}
                onPressOut={() => setIsSkipButtonPressed(false)}
                activeOpacity={1}
              >
                <Ionicons name="play-skip-forward" size={32} color={theme.buttonText} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Page 1: Statistics Screen */}
        <View key="stats" style={[styles.pageContainer, { backgroundColor: theme.bg }]}>
          {/* Stats Header */}
          <View style={[styles.header, { backgroundColor: 'transparent' }]}>
            {/* Chevron back to timer */}
            <TouchableOpacity
              onPress={() => pagerRef.current?.setPage(0)}
              activeOpacity={0.7}
              style={styles.settingsButton}
            >
              <Ionicons name="chevron-back" size={28} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.text, textAlign: 'center' }]}>
              Statistics
            </Text>
            {/* Settings button */}
            <TouchableOpacity
              onPress={() => {
                buttonPressHaptic();
                router.push('/settings');
              }}
              activeOpacity={0.7}
              style={styles.settingsButton}
            >
              <Ionicons name="settings-outline" size={24} color={theme.text} />
            </TouchableOpacity>
          </View>
          <StatisticsContent themeColors={{ bg: theme.bg, text: theme.text, accent: theme.accent }} />
        </View>
      </PagerView>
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
    flex: 1,
  },
  settingsButton: {
    padding: 8,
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
    paddingBottom: 5,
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
  },
  footerBlockLeft: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  footerBlockRight: {
    flex: 1,
    flexDirection: 'column',
    height: '100%',
  },
  footerBlockRightButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  taskContainer: {
    width: '100%',
    marginTop: 16,
  },
  taskInput: {
    fontSize: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    textAlign: 'center',
  },
  pagerView: {
    flex: 1,
  },
  pageContainer: {
    flex: 1,
  },
});
