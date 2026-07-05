import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { color, font } from "../../theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.teal,
        tabBarInactiveTintColor: color.inkSoft,
        tabBarStyle: { backgroundColor: color.bone, borderTopColor: color.line },
        tabBarLabelStyle: { fontFamily: font.bodyMedium, fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Lake",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="map" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="squads"
        options={{
          title: "Squads",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="people" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: "Top Helpers",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="trophy" size={size} color={c} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color: c, size }) => <Ionicons name="person-circle" size={size} color={c} />,
        }}
      />
    </Tabs>
  );
}
