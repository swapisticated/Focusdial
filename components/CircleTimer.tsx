import React, { useRef } from 'react';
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
    const wasActiveRef = useRef(isActive);

    // Match DonutTimer's exact timing behavior
    React.useEffect(() => {
        if (isActive) {
            // Animate to the *next* second's progress over 1 second
            // This ensures we reach 0 exactly when the timer ticks to 0
            const step = totalDuration > 0 ? 1 / totalDuration : 0;
            const target = Math.max(0, progress - step);

            animatedProgress.value = withTiming(target, {
                duration: 1000,
                easing: Easing.linear,
            });
        } else if (wasActiveRef.current && !isActive) {
            // Transitioning from active to paused - freeze in place
            cancelAnimation(animatedProgress);
        } else {
            // When not active, animate to current progress smoothly
            animatedProgress.value = withTiming(progress, {
                duration: 300,
                easing: Easing.out(Easing.quad),
            });
        }

        wasActiveRef.current = isActive;
    }, [progress, isActive, totalDuration]);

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
                    backgroundColor: '#3C6153',
                    position: 'absolute',
                }}
            />

            {/* Center Hole (creates the donut effect) */}
            <View
                style={{
                    width: size - strokeWidth * 2,
                    height: size - strokeWidth * 2,
                    borderRadius: (size - strokeWidth * 2) / 2,
                    backgroundColor: '#3C6153', // This masks the center like DonutTimer's fillColor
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
                        backgroundColor: '#568b75',
                        position: 'absolute',
                    },
                    dotStyle
                ]}
            />
        </View>
    );
};

export default CircleTimer;