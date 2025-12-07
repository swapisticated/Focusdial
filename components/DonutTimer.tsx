import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    Extrapolate,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withTiming
} from 'react-native-reanimated';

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
    fillColor = 'transparent',
    mode
}) => {
    const animatedProgress = useSharedValue(0); // Start from 0 for initial animation
    const wasActiveRef = useRef(isActive);
    const prevProgressRef = useRef(progress);
    const prevDurationRef = useRef(totalDuration);
    const prevModeRef = useRef(mode);
    const isFirstMountRef = useRef(true);
    const halfSize = size / 2;
    // Radius of the path (center of the stroke)
    const radius = (size - strokeWidth) / 2;

    useEffect(() => {
        // On first mount, animate from 0 to 1 (show refill animation)
        if (isFirstMountRef.current) {
            isFirstMountRef.current = false;
            animatedProgress.value = withSequence(
                withTiming(0, { duration: 0 }), // Ensure starting from 0
                withTiming(1, {
                    duration: 500, // Visible refill animation
                    easing: Easing.out(Easing.quad),
                })
            );
            prevProgressRef.current = progress;
            prevModeRef.current = mode;
            wasActiveRef.current = isActive;
            prevDurationRef.current = totalDuration;
            return;
        }

        // Detect if mode changed (shouldn't happen since component remounts on mode change)
        const modeChanged = mode !== prevModeRef.current && prevModeRef.current !== undefined;

        // Detect if this is a reset (progress jumped significantly within same mode)
        const progressJump = Math.abs(progress - prevProgressRef.current);
        const isReset = progressJump > 0.1 && !modeChanged;

        if (modeChanged) {
            // Mode changed - force animation from 0 to 1 (refill the donut)
            // Use withSequence to chain: instant reset to 0, then animate to 1
            animatedProgress.value = withSequence(
                withTiming(0, { duration: 0 }), // Instant reset to empty
                withTiming(1, {
                    duration: 500, // Visible refill animation
                    easing: Easing.out(Easing.quad),
                })
            );
        } else if (isReset) {
            // Reset within same mode - animate to progress
            animatedProgress.value = withTiming(progress, {
                duration: 400,
                easing: Easing.out(Easing.quad),
            });
        } else if (isActive) {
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
            // Not active and wasn't active (initial state)
            animatedProgress.value = withTiming(progress, {
                duration: 300,
                easing: Easing.out(Easing.quad),
            });
        }

        wasActiveRef.current = isActive;
        prevProgressRef.current = progress;
        prevDurationRef.current = totalDuration;
        prevModeRef.current = mode;
    }, [progress, isActive, totalDuration, mode]);

    // Animations for the two half-circle spinners
    // 1. Right Half (0-0.5)
    // 2. Left Half (0.5-1.0)

    // Rotate Right Spinner: 0 -> 180 (for progress 0->0.5)
    const rStyleRight = useAnimatedStyle(() => {
        const rotate = interpolate(
            animatedProgress.value,
            [0, 0.5],
            [180, 360],
            Extrapolate.CLAMP
        );
        return { transform: [{ rotate: `${rotate}deg` }] };
    });

    // Rotate Left Spinner: 0 -> 180 (for progress 0.5->1.0)
    const rStyleLeft = useAnimatedStyle(() => {
        const rotate = interpolate(
            animatedProgress.value,
            [0.5, 1],
            [0, 180],
            Extrapolate.CLAMP
        );
        return {
            transform: [{ rotate: `${rotate}deg` }],
            // Optimization: Hide this layer when not needed to prevent artifacts? 
            // Actually, keeping opacity simple is safer.
            opacity: animatedProgress.value >= 0.5 ? 1 : 0
        };
    });

    // Rotate End Cap (The "Head" of the snake): 0 -> 360
    const rStyleCap = useAnimatedStyle(() => {
        const rotate = interpolate(
            animatedProgress.value,
            [0, 1],
            [0, 360],
            Extrapolate.CLAMP
        );
        return { transform: [{ rotate: `${rotate}deg` }] };
    });

    // Rotate the entire component to shift the "Gap" to the start (12 o'clock)
    // and make it grow Clockwise.
    // Rotation = (1 - progress) * 360
    // So as progress 1 -> 0, Rotation 0 -> 360.
    const containerStyle = useAnimatedStyle(() => {
        const rotate = interpolate(
            animatedProgress.value,
            [0, 1],
            [360, 0],
            Extrapolate.CLAMP
        );
        return { transform: [{ rotate: `${rotate}deg` }] };
    });

    return (
        <Animated.View style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }, containerStyle]}>

            {/* 1. Track (Base Ring) */}
            <View
                style={{
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: trackColor,
                    position: 'absolute',
                }}
            />

            {/* 2. Progress Arcs */}

            {/* Right Half Container (overflow hidden, right side) */}
            <View style={{ width: halfSize, height: size, position: 'absolute', right: 0, overflow: 'hidden' }}>
                <Animated.View style={[
                    { width: size, height: size, position: 'absolute', right: 0 },
                    rStyleRight
                ]}>
                    <View style={{ flex: 1, flexDirection: 'row' }}>
                        <View style={{ flex: 1, backgroundColor: 'transparent' }} />
                        <View style={{ flex: 1, backgroundColor: color, borderTopRightRadius: halfSize, borderBottomRightRadius: halfSize }} />
                    </View>
                </Animated.View>
            </View>

            {/* Left Half Container (overflow hidden, left side) */}
            <View style={{ width: halfSize, height: size, position: 'absolute', left: 0, overflow: 'hidden' }}>
                <Animated.View style={[
                    { width: size, height: size, position: 'absolute', left: 0 },
                    rStyleLeft
                ]}>
                    <View style={{ flex: 1, flexDirection: 'row' }}>
                        <View style={{ flex: 1, backgroundColor: 'transparent' }} />
                        <View style={{ flex: 1, backgroundColor: color, borderTopRightRadius: halfSize, borderBottomRightRadius: halfSize }} />
                    </View>
                </Animated.View>
            </View>

            {/* 3. Center Hole (Creates the Donut) */}
            <View
                style={{
                    width: size - strokeWidth * 2,
                    height: size - strokeWidth * 2,
                    borderRadius: (size - strokeWidth * 2) / 2,
                    backgroundColor: fillColor, // This masks the center
                    position: 'absolute',
                }}
            />

            {/* 4. Rounded Caps */}
            {/* Start Cap (Static at 12 o'clock / 0 deg in local frame) */}
            {/* In Global Frame, this rotates with the container, effectively "Chasing" the tail? 
                No. The Container Rotate moves 0->360.
                So the "Start" of the Fill (12 o'clock) moves 12->3->6...
                So the Fill STARTS at the moving head.
                And continues for `progress` degrees?
                Wait.
                Fill is 0..Theta.
                Container is Rotated (360-Theta).
                So Visual Fill is (360-Theta)..(360-Theta+Theta) = (360-Theta)..360.
                (Which is (360-Theta)..0).
                So Fill is at the END of the circle.
                Gap is 0..(360-Theta).
                So Fill ENDS at 12 o'clock (Static).
                Fill STARTS at moving angle.
                
                So the "Start Cap" needs to be at the "Start of the Fill" (which is moving).
                And the "End Cap" needs to be at the "End of the Fill" (which is Static 12 o'clock).
                
                Let's check logic:
                Start Cap (Static in Local Frame at 0 deg).
                In Global Frame, it is at (360-Theta).
                This is the "Head" of the Fill (Clockwise most point? No).
                Range is (360-Theta)..360.
                Start Point (360-Theta). End Point 360 (0).
                So Static Cap (Local 0) becomes Global (360-Theta).
                Moving Cap (Local Theta) becomes Global (360-Theta + Theta) = 360 (0).
                
                So:
                "End Cap" (Local Theta) will end up visually Static at 12 o'clock.
                "Start Cap" (Local 0) will end up visually Moving Clocwise.
                
                So the "Erase" happens because the "Start" of the fill moves away from 12?
                No. (360-Theta) moves 0 -> 360 as Theta 360 -> 0.
                Wait.
                Theta (Progress 0->360).
                Rotation (360->0).
                Start Cap (Local 0). Global: 0 -> 360.
                So Start Cap moves 12 -> 3 -> 6...
                This defines the "Gap" opening.
                
                So the "Moving Cap" in local frame (Theta) ends up at Global 0 (Static).
                So we have a Static Cap at 12 o'clock.
                And a Moving Cap that erases.
                
                Do we need to swap colors of caps? They are same color.
                Just ensuring they are placed correctly.
            */}
            <View
                style={{
                    width: strokeWidth,
                    height: strokeWidth,
                    borderRadius: strokeWidth / 2,
                    backgroundColor: color,
                    position: 'absolute',
                    top: 0,
                    left: (size - strokeWidth) / 2,
                }}
            />

            {/* End Cap (Rotates with progress in local frame) */}
            <Animated.View
                style={[
                    {
                        width: size,
                        height: size,
                        position: 'absolute',
                        alignItems: 'center',
                    },
                    rStyleCap
                ]}
            >
                <View
                    style={{
                        width: strokeWidth,
                        height: strokeWidth,
                        borderRadius: strokeWidth / 2,
                        backgroundColor: color,
                        top: 0,
                    }}
                />
            </Animated.View>

        </Animated.View>
    );
};

export default DonutTimer;
