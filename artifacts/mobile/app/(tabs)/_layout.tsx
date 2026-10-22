import { activeColors } from "@/constants/theme";
import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, useColorScheme } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import AppLoadingScreen from "@/components/AppLoadingScreen";

function NativeTabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>Feed</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="discover">
        <Icon sf={{ default: "safari", selected: "safari.fill" }} />
        <Label>Duos</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="recommendations">
        <Icon sf={{ default: "sparkles", selected: "sparkles" }} />
        <Label>For You</Label>
      </NativeTabs.Trigger>
      {/* Retained off the tab bar for a future experiences integration. */}
      <NativeTabs.Trigger name="experiences" hidden />
      <NativeTabs.Trigger name="travel">
        <Icon sf={{ default: "airplane", selected: "airplane" }} />
        <Label>Travel</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <Icon sf={{ default: "person.circle", selected: "person.circle.fill" }} />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
      {/* Off-tab-bar routes that are still pushed programmatically. */}
      <NativeTabs.Trigger name="messages" hidden />
      <NativeTabs.Trigger name="matches" hidden />
    </NativeTabs>
  );
}

function ClassicTabLayout() {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenListeners={({ navigation, route }) => ({
        tabPress: (event) => {
          // Reload only the selected footer page. Resolve by route name, never
          // by visual position (hidden tabs can change the navigator indices).
          if (!["index", "travel", "recommendations"].includes(route.name)) return;
          event.preventDefault();
          const state = navigation.getState();
          const index = state.routes.findIndex((item) => item.name === route.name);
          if (index >= 0) {
            navigation.reset({
              ...state,
              index,
              routes: state.routes.map((item, position) =>
                position === index
                  ? { ...item, key: `${item.name}-reload-${Date.now()}`, params: undefined, state: undefined }
                  : item,
              ),
            });
          }
        },
      })}
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: isIOS ? "transparent" : "#FFFFFF",
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: "#000000",
          elevation: 0,
          ...(isWeb ? { height: 64, paddingBottom: 6 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={100}
              tint="light"
              style={StyleSheet.absoluteFill}
            />
          ) : isWeb ? (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: activeColors().card }]}
            />
          ) : null,
        tabBarLabelStyle: {
          fontSize: 9,
          fontFamily: "Inter_600SemiBold",
        },
        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Feed",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="house" tintColor={color} size={24} />
            ) : (
              <Feather name="home" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: "Duos",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="safari" tintColor={color} size={24} />
            ) : (
              <Feather name="compass" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="recommendations"
        options={{
          title: "For You",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="sparkles" tintColor={color} size={24} />
            ) : (
              <Feather name="thumbs-up" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="experiences"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="travel"
        options={{
          title: "Travel",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="airplane" tintColor={color} size={24} />
            ) : (
              <Feather name="map" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="person.circle" tintColor={color} size={24} />
            ) : (
              <Feather name="user" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen name="matches" options={{ href: null }} />
      {/* Messages moved off the tab bar — reachable from the Profile header. */}
      <Tabs.Screen name="messages" options={{ href: null }} />
    </Tabs>
  );
}

export default function TabLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { isLoading, profile } = useApp();

  // The root router resolves sign-in/onboarding. Do not mount the feed (and
  // start its media requests) before that decision has completed.
  if (!isLoaded || !isSignedIn || isLoading || !profile) {
    return <AppLoadingScreen />;
  }

  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
