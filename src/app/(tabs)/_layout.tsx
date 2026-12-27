import { Tabs } from 'expo-router';
import { BottomNav } from '@/components/BottomNav';
import { color } from '@/theme/tokens';

/** Android back goes from any tab to home first, then leaves the app. */
export default function TabsLayout() {
  return (
    <Tabs backBehavior="firstRoute" screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.page } }} tabBar={({ state }) => <BottomNav on={state.routes[state.index].name} />}>
      <Tabs.Screen name="home" /><Tabs.Screen name="requests" /><Tabs.Screen name="notifications" /><Tabs.Screen name="profile" />
    </Tabs>
  );
}
