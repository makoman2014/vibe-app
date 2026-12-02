import { colors } from '@vibe/shared';
import { Tabs } from 'expo-router';
import { Icon, type IconName } from '../../src/ui/Icon';
import { fonts } from '../../src/ui/theme';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: string }) => <Icon name={icon} color={color} />,
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="home" options={tab('Home', 'home')} />
      <Tabs.Screen name="explore" options={tab('Explore', 'explore')} />
      <Tabs.Screen name="saved" options={tab('Saved', 'bookmark')} />
      <Tabs.Screen name="profile" options={tab('Profile', 'profile')} />
    </Tabs>
  );
}
