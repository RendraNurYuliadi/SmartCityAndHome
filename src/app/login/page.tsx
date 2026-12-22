"use client";

import { useRouter } from "next/navigation";
import AuthenticationScreen from "./AuthenticationScreen";
import { useThemePreference } from "../use-theme-preference";

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useThemePreference();

  return (
    <AuthenticationScreen
      initialError=""
      theme={theme}
      onToggleTheme={toggleTheme}
      onBack={() => router.push("/")}
      onAuthenticated={() => router.push("/")}
    />
  );
}
