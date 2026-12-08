import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type PlaceholderScreenProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

/** Temporary shell for tabs until their Figma screens are built. */
export function PlaceholderScreen({ title, subtitle, children }: PlaceholderScreenProps) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background dark:bg-night">
      <View className="flex-1 items-center justify-center gap-3 px-6">
        <Text className="text-2xl font-bold text-ink dark:text-night-text">{title}</Text>
        {subtitle ? (
          <Text className="text-center text-base text-ink-muted dark:text-night-muted">{subtitle}</Text>
        ) : null}
        {children}
      </View>
    </SafeAreaView>
  );
}
