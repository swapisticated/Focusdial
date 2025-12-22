import { Text, View } from '@/components/Themed';
import { buttonPressHaptic } from '@/utils/haptics';
import { markFirstLaunchComplete } from '@/utils/storage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Dimensions,
    StatusBar,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';
import Animated, {
    FadeIn,
    FadeOut,
    SlideInRight,
    SlideOutLeft,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Swiss Design Colors
const COLORS = {
    bg: '#646464',
    bgDark: '#568b75',
    text: '#111111',
    textLight: '#F3F0E6',
    accent: '#969696',
    focus: '#969696',
};

interface OnboardingSlide {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    description: string;
    bgColor: string;
}

const SLIDES: OnboardingSlide[] = [
    {
        icon: 'timer-outline',
        title: 'Focus Sessions',
        description: 'Work in focused 25-minute sprints. Take breaks to stay fresh and productive throughout the day.',
        bgColor: COLORS.bg,
    },
    {
        icon: 'cafe-outline',
        title: 'Smart Breaks',
        description: 'Short breaks between sessions. Every 4 sessions, take a longer break to recharge.',
        bgColor: COLORS.bgDark,
    },
    {
        icon: 'stats-chart-outline',
        title: 'Track Progress',
        description: 'See your daily and weekly focus time. Build a streak and stay consistent.',
        bgColor: '#1a1a1a',
    },
];

const SlideContent: React.FC<{ slide: OnboardingSlide }> = ({ slide }) => (
    <Animated.View
        style={styles.slideContent}
        entering={SlideInRight.duration(400)}
        exiting={SlideOutLeft.duration(400)}
    >
        <View style={[styles.iconContainer, { backgroundColor: 'transparent' }]}>
            <Ionicons name={slide.icon} size={80} color={COLORS.textLight} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.description}>{slide.description}</Text>
    </Animated.View>
);

export default function OnboardingScreen() {
    const [currentSlide, setCurrentSlide] = useState(0);

    const handleNext = async () => {
        buttonPressHaptic();
        if (currentSlide < SLIDES.length - 1) {
            setCurrentSlide(currentSlide + 1);
        } else {
            await completeOnboarding();
        }
    };

    const handleSkip = async () => {
        buttonPressHaptic();
        await completeOnboarding();
    };

    const completeOnboarding = async () => {
        await markFirstLaunchComplete();
        router.replace('/(tabs)');
    };

    const currentSlideData = SLIDES[currentSlide];
    const isLastSlide = currentSlide === SLIDES.length - 1;

    return (
        <Animated.View
            style={[styles.container, { backgroundColor: currentSlideData.bgColor }]}
            entering={FadeIn.duration(300)}
            exiting={FadeOut.duration(300)}
        >
            <StatusBar barStyle="light-content" />

            {/* Skip button */}
            {!isLastSlide && (
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                    <Text style={styles.skipText}>Skip</Text>
                </TouchableOpacity>
            )}

            {/* Slide content */}
            <View style={styles.contentContainer}>
                <SlideContent key={currentSlide} slide={currentSlideData} />
            </View>

            {/* Pagination dots */}
            <View style={styles.pagination}>
                {SLIDES.map((_, index) => (
                    <View
                        key={index}
                        style={[
                            styles.dot,
                            index === currentSlide && styles.dotActive,
                        ]}
                    />
                ))}
            </View>

            {/* Next/Get Started button */}
            <TouchableOpacity
                style={styles.nextButton}
                onPress={handleNext}
                activeOpacity={0.8}
            >
                <Text style={styles.nextButtonText}>
                    {isLastSlide ? 'Get Started' : 'Next'}
                </Text>
                <Ionicons
                    name={isLastSlide ? 'checkmark' : 'arrow-forward'}
                    size={20}
                    color={COLORS.text}
                />
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 24,
    },
    skipButton: {
        position: 'absolute',
        top: 60,
        right: 24,
        zIndex: 10,
    },
    skipText: {
        color: COLORS.accent,
        fontSize: 16,
        fontWeight: '500',
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    slideContent: {
        alignItems: 'center',
        paddingHorizontal: 20,
        backgroundColor: 'transparent',
    },
    iconContainer: {
        marginBottom: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        color: COLORS.textLight,
        textAlign: 'center',
        marginBottom: 16,
        letterSpacing: -1,
    },
    description: {
        fontSize: 18,
        color: COLORS.accent,
        textAlign: 'center',
        lineHeight: 26,
        maxWidth: SCREEN_WIDTH * 0.8,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 32,
        backgroundColor: 'transparent',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: COLORS.accent,
        opacity: 0.3,
    },
    dotActive: {
        opacity: 1,
        width: 24,
    },
    nextButton: {
        backgroundColor: COLORS.textLight,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    nextButtonText: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.text,
    },
});
