import { Text, View } from '@/components/Themed';
import { usePomodoro } from '@/context/PomodoroContext';
import { buttonPressHaptic } from '@/utils/haptics';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    TouchableOpacity,
} from 'react-native';

// Swiss Design Colors (matching main screen)
const COLORS = {
    bg: '#646464',
    text: '#111111',
    textLight: '#F3F0E6',
    surface: '#4a4a4a',
    accent: '#969696',
    border: '#373A41',
};

interface SettingRowProps {
    label: string;
    value: string | number;
    onPress?: () => void;
    isSwitch?: boolean;
    switchValue?: boolean;
    onSwitchChange?: (value: boolean) => void;
}

const SettingRow: React.FC<SettingRowProps> = ({
    label,
    value,
    onPress,
    isSwitch,
    switchValue,
    onSwitchChange,
}) => (
    <TouchableOpacity
        style={styles.settingRow}
        onPress={onPress}
        disabled={isSwitch}
        activeOpacity={isSwitch ? 1 : 0.7}
    >
        <Text style={styles.settingLabel}>{label}</Text>
        {isSwitch ? (
            <Switch
                value={switchValue}
                onValueChange={(val) => {
                    buttonPressHaptic();
                    onSwitchChange?.(val);
                }}
                trackColor={{ false: COLORS.surface, true: COLORS.accent }}
                thumbColor={COLORS.textLight}
            />
        ) : (
            <View style={styles.settingValueContainer}>
                <Text style={styles.settingValue}>{value}</Text>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
            </View>
        )}
    </TouchableOpacity>
);

interface NumberPickerModalProps {
    visible: boolean;
    title: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    onClose: () => void;
    onSave: (value: number) => void;
}

const NumberPickerModal: React.FC<NumberPickerModalProps> = ({
    visible,
    title,
    value,
    min,
    max,
    step,
    unit,
    onClose,
    onSave,
}) => {
    const [localValue, setLocalValue] = useState(value);

    if (!visible) return null;

    const increment = () => {
        buttonPressHaptic();
        setLocalValue((v) => Math.min(max, v + step));
    };

    const decrement = () => {
        buttonPressHaptic();
        setLocalValue((v) => Math.max(min, v - step));
    };

    return (
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>{title}</Text>

                <View style={styles.pickerContainer}>
                    <TouchableOpacity
                        style={styles.pickerButton}
                        onPress={decrement}
                        disabled={localValue <= min}
                    >
                        <Ionicons
                            name="remove"
                            size={32}
                            color={localValue <= min ? COLORS.surface : COLORS.textLight}
                        />
                    </TouchableOpacity>

                    <View style={styles.pickerValue}>
                        <Text style={styles.pickerValueText}>{localValue}</Text>
                        <Text style={styles.pickerUnit}>{unit}</Text>
                    </View>

                    <TouchableOpacity
                        style={styles.pickerButton}
                        onPress={increment}
                        disabled={localValue >= max}
                    >
                        <Ionicons
                            name="add"
                            size={32}
                            color={localValue >= max ? COLORS.surface : COLORS.textLight}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.modalActions}>
                    <TouchableOpacity style={styles.modalButton} onPress={onClose}>
                        <Text style={styles.modalButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.modalButton, styles.modalButtonPrimary]}
                        onPress={() => {
                            buttonPressHaptic();
                            onSave(localValue);
                            onClose();
                        }}
                    >
                        <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>
                            Save
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

export default function SettingsScreen() {
    const { settings, updateSettings } = usePomodoro();

    const [pickerConfig, setPickerConfig] = useState<{
        visible: boolean;
        title: string;
        value: number;
        min: number;
        max: number;
        step: number;
        unit: string;
        key: keyof typeof settings;
    } | null>(null);

    const openPicker = (
        key: keyof typeof settings,
        title: string,
        min: number,
        max: number,
        step: number,
        unit: string
    ) => {
        buttonPressHaptic();
        setPickerConfig({
            visible: true,
            title,
            value: settings[key] as number,
            min,
            max,
            step,
            unit,
            key,
        });
    };

    const handleSave = (value: number) => {
        if (pickerConfig) {
            updateSettings({ [pickerConfig.key]: value });
        }
    };

    return (
        <View style={styles.container}>
            <Stack.Screen
                options={{
                    headerShown: true,
                    headerStyle: { backgroundColor: COLORS.bg },
                    headerTintColor: COLORS.textLight,
                    headerTitle: 'Settings',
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

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Timer Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>TIMER</Text>

                    <SettingRow
                        label="Focus Duration"
                        value={`${settings.focusTime} min`}
                        onPress={() => openPicker('focusTime', 'Focus Duration', 1, 60, 1, 'min')}
                    />
                    <SettingRow
                        label="Short Break"
                        value={`${settings.shortBreakTime} min`}
                        onPress={() =>
                            openPicker('shortBreakTime', 'Short Break', 1, 30, 1, 'min')
                        }
                    />
                    <SettingRow
                        label="Long Break"
                        value={`${settings.longBreakTime} min`}
                        onPress={() =>
                            openPicker('longBreakTime', 'Long Break', 1, 60, 1, 'min')
                        }
                    />
                    <SettingRow
                        label="Long Break Interval"
                        value={`${settings.longBreakInterval} sessions`}
                        onPress={() =>
                            openPicker(
                                'longBreakInterval',
                                'Long Break After',
                                1,
                                10,
                                1,
                                'sessions'
                            )
                        }
                    />
                </View>

                {/* Automation Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>AUTOMATION</Text>

                    <SettingRow
                        label="Auto-start Breaks"
                        value=""
                        isSwitch
                        switchValue={settings.autoStartBreaks}
                        onSwitchChange={(value) => updateSettings({ autoStartBreaks: value })}
                    />
                    <SettingRow
                        label="Auto-start Focus"
                        value=""
                        isSwitch
                        switchValue={settings.autoStartPomodoros}
                        onSwitchChange={(value) => updateSettings({ autoStartPomodoros: value })}
                    />
                </View>

                {/* About Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>ABOUT</Text>
                    <View style={styles.aboutRow}>
                        <Text style={styles.settingLabel}>Version</Text>
                        <Text style={styles.settingValue}>1.0.0</Text>
                    </View>
                </View>

                <View style={styles.bottomPadding} />
            </ScrollView>

            {pickerConfig && (
                <NumberPickerModal
                    visible={pickerConfig.visible}
                    title={pickerConfig.title}
                    value={pickerConfig.value}
                    min={pickerConfig.min}
                    max={pickerConfig.max}
                    step={pickerConfig.step}
                    unit={pickerConfig.unit}
                    onClose={() => setPickerConfig(null)}
                    onSave={handleSave}
                />
            )}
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
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        backgroundColor: 'transparent',
    },
    settingLabel: {
        fontSize: 16,
        color: COLORS.textLight,
        fontWeight: '500',
    },
    settingValueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'transparent',
    },
    settingValue: {
        fontSize: 16,
        color: COLORS.accent,
    },
    aboutRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: 'transparent',
    },
    bottomPadding: {
        height: 40,
        backgroundColor: 'transparent',
    },
    // Modal styles
    modalOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 320,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textLight,
        textAlign: 'center',
        marginBottom: 24,
    },
    pickerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        marginBottom: 24,
        backgroundColor: 'transparent',
    },
    pickerButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: COLORS.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    pickerValue: {
        alignItems: 'center',
        minWidth: 100,
        backgroundColor: 'transparent',
    },
    pickerValueText: {
        fontSize: 48,
        fontWeight: '300',
        color: COLORS.textLight,
    },
    pickerUnit: {
        fontSize: 14,
        color: COLORS.accent,
        marginTop: 4,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: 'transparent',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: COLORS.border,
        alignItems: 'center',
    },
    modalButtonPrimary: {
        backgroundColor: COLORS.accent,
    },
    modalButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textLight,
    },
    modalButtonTextPrimary: {
        color: COLORS.text,
    },
});
