import { Redirect, Stack } from "expo-router";

import { useAuth } from "@/context/LocalAuthContext";

export default function AuthLayout() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
