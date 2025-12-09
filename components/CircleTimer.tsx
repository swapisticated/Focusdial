import React from 'react';
import { View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';

interface CircleTimerProps {
    size: number;
    strokeWidth: number;
    progress: number; // 0 to 1
    totalDuration: number; // in seconds
    isActive: boolean;
    color: string; // Dot color
    trackColor: string; // Ring track color
    mode?: string;
}

const CircleTimer: React.FC<CircleTimerProps> = ({
    size,
    strokeWidth,
    progress,
    totalDuration,
    isActive,
    color,
    trackColor,
    mode
}) => {
    const animatedProgress = useSharedValue(progress);

    // Color scheme based on mode
    const isLongBreak = mode === 'LONG_BREAK';
    const ringColor = isLongBreak ? '#2a2a2a' : '#3C6153';
    const dotColor = isLongBreak ? '#666666' : '#568b75';

    React.useEffect(() => {
        if (isActive) {
            // Only start animation if not already running
            animatedProgress.value = withTiming(0, {
                duration: totalDuration * progress * 1000,
                easing: Easing.linear,
            });
        } else {
            // When paused, just cancel the animation without snapping to new position
            cancelAnimation(animatedProgress);
        }
    }, [isActive]);

    // Separate effect to handle progress updates when not active
    React.useEffect(() => {
        if (!isActive) {
            animatedProgress.value = withTiming(progress, {
                duration: 300,
                easing: Easing.out(Easing.quad),
            });
        }
    }, [progress]);

    // Orbit radius = same as donut's ring center
    const radius = (size - strokeWidth) / 2;
    const dotSize = strokeWidth;

    // Simple revolving dot animation
    const dotStyle = useAnimatedStyle(() => {
        // Convert progress to angle (progress 1 = start at top, progress 0 = full circle)
        const angle = interpolate(
            animatedProgress.value,
            [0, 1],
            [360, 0] // Full revolution clockwise
        );

        // Convert angle to position
        const radians = (angle - 90) * (Math.PI / 180); // -90 to start at top
        const x = radius * Math.cos(radians);
        const y = radius * Math.sin(radians);

        return {
            transform: [
                { translateX: x },
                { translateY: y }
            ],
        };
    });

    return (
        <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
            {/* Full Ring (like DonutTimer's base ring) */}
            <View
                style={{
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: ringColor,
                    position: 'absolute',
                }}
            />

            {/* Center Hole (creates the donut effect) */}
            <View
                style={{
                    width: size - strokeWidth * 2,
                    height: size - strokeWidth * 2,
                    borderRadius: (size - strokeWidth * 2) / 2,
                    backgroundColor: ringColor, // Same color as the ring
                    position: 'absolute',
                }}
            />

            {/* Revolving Dot */}
            <Animated.View
                style={[
                    {
                        width: dotSize,
                        height: dotSize,
                        borderRadius: dotSize / 2,
                        backgroundColor: dotColor,
                        position: 'absolute',
                    },
                    dotStyle
                ]}
            />
        </View>
    );
};

export default CircleTimer;