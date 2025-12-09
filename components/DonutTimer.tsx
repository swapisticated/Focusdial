import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    interpolate,
    useAnimatedProps,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface DonutTimerProps {
    size: number;
    strokeWidth: number;
    progress: number; // 0 to 1
    totalDuration: number; // in seconds
    isActive: boolean;
    color: string;
    trackColor: string;
    fillColor?: string; // Center circle color (background of the hole)
    mode?: string; // Current mode (FOCUS, SHORT_BREAK, LONG_BREAK)
}

const DonutTimer: React.FC<DonutTimerProps> = ({
    size,
    strokeWidth,
    progress,
    totalDuration,
    isActive,
    color,
    trackColor,
    fillColor = 'transparent'
}) => {
    const animatedProgress = useSharedValue(progress);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;

    useEffect(() => {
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
    useEffect(() => {
        if (!isActive) {
            animatedProgress.value = withTiming(progress, {
                duration: 300,
                easing: Easing.out(Easing.quad),
            });
        }
    }, [progress]);

    const animatedProps = useAnimatedProps(() => {
        // Prevent complete disappearance by stopping just short of full circumference
        const strokeDashoffset = interpolate(
            animatedProgress.value,
            [1, 0],
            [0, -circumference * 0.99] // Stop at 99% to keep a small visible stroke
        );

        return {
            strokeDashoffset,
        };
    });

    return (
        <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Track ring - filled circle with hole */}
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius + strokeWidth / 2}
                    fill={trackColor}
                />
                {fillColor !== 'transparent' && (
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={(size - strokeWidth * 2) / 2}
                        fill={fillColor}
                    />
                )}
                
                <AnimatedCircle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={color}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeLinecap="round"
                    animatedProps={animatedProps}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </Svg>
        </View>
    );
};

export default DonutTimer;
