import { Tabs } from 'expo-router/js-tabs';

import { PremiumTabBar } from '@/components/ui/PremiumTabBar';

export const unstable_settings = { anchor: 'home' };

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={(props) => <PremiumTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarAccessibilityLabel: 'Messages' }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarAccessibilityLabel: 'Matches' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Alerts', tabBarAccessibilityLabel: 'Notifications' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile' }} />
    </Tabs>
  );
}
