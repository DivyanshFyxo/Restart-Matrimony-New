import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useSharedValue, withSpring } from 'react-native-reanimated';
import React from 'react';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { lightImpactHaptic, selectionHaptic } from '@/utils/haptic';
import { LikeIcon, PassIcon, RewindIcon } from './icons';

type MatchActionsProps = {
  canRewind: boolean;
  busy?: boolean;
  bottomInset?: number;
  likes: number;
  passes: number;
  onRewind: () => void;
  onPass: () => void;
  onLike: () => void;
};

type ActionButtonProps = {
  label: string;
  icon: React.ReactElement;
  size: number;
  background: string;
  disabled?: boolean;
  onPress: () => void;
};

function ActionButton({
  label,
  icon: Icon,
  size,
  background,
  disabled = false,
  onPress,
}: ActionButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const { ms } = useAppTheme();
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    setIsPressed(true);
    scale.set(withSpring(0.88));
    if (!disabled) lightImpactHaptic();
  };
  const handlePressOut = () => {
    setIsPressed(false);
    scale.set(withSpring(1));
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
        borderWidth: 1,
        borderColor: '#ECE6F5',
        opacity: disabled ? 0.45 : isPressed ? 0.85 : 1,
        transform: [{ scale: isPressed ? 0.92 : 1 }],
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: ms(8),
        elevation: 4,
      }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        {Icon}
      </Animated.View>
    </Pressable>
  );
}

export function MatchActions({
  canRewind,
  busy = false,
  bottomInset = 0,
  likes,
  passes,
  onRewind,
  onPass,
  onLike,
}: MatchActionsProps) {
  const { spacing, ms } = useAppTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: bottomInset + spacing.xl,
        backgroundColor: '#FFFFFF',
        gap: spacing.sm,
      }}
    >
      <AppText variant="caption" color="textMuted" style={{ fontSize: ms(11) }}>
        Swipe left to pass · right to like
      </AppText>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
        <ActionButton
          label="Undo last swipe"
          icon={<RewindIcon size={ms(20)} color="#9C95A8" />}
          size={ms(48)}
          background="#FFFFFF"
          disabled={!canRewind || busy}
          onPress={() => {
            selectionHaptic();
            onRewind();
          }}
        />
        <ActionButton
          label="Pass"
          icon={<PassIcon size={ms(26)} color="#FD595C" />}
          size={ms(72)}
          background="#FFFFFF"
          disabled={busy}
          onPress={() => {
            lightImpactHaptic();
            onPass();
          }}
        />
        <ActionButton
          label="Like"
          icon={<LikeIcon size={ms(26)} color="#FFFFFF" />}
          size={ms(72)}
          background="#FD595C"
          disabled={busy}
          onPress={() => {
            lightImpactHaptic();
            onLike();
          }}
        />
      </View>

      <AppText variant="caption" color="textMuted" style={{ fontSize: ms(10) }}>
        {likes} liked · {passes} passed
        {likes > 0 ? ' · Keep going!' : ''}
      </AppText>
    </View>
  );
}
