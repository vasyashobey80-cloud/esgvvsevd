import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";

type AuthMode = "login" | "register";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleMode = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setError(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!email.trim() || !password.trim()) {
      setError(t("auth.fillAllFields"));
      return;
    }

    if (mode === "register" && !name.trim()) {
      setError(t("auth.enterName"));
      return;
    }

    if (password.length < 8) {
      setError(t("auth.passwordMinLength"));
      return;
    }

    setIsLoading(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = mode === "login"
        ? await login(email.trim(), password)
        : await register(email.trim(), password, name.trim());

      if (!result.success) {
        setError(result.error || t("auth.unknownError"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err) {
      setError(t("auth.networkError"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  }, [email, password, name, mode, login, register]);

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
            <View style={[styles.logoContainer, { backgroundColor: theme.accent }]}>
              <Feather name="zap" size={40} color="white" />
            </View>
            <ThemedText style={styles.title}>ElectroPlan</ThemedText>
            <ThemedText style={[styles.subtitle, { color: theme.textSecondary }]}>
              {mode === "login" ? t("auth.welcomeBack") : t("auth.createAccount")}
            </ThemedText>
          </Animated.View>

          <Animated.View entering={FadeIn.delay(200).duration(400)} style={styles.form}>
            {mode === "register" ? (
              <View style={styles.inputContainer}>
                <ThemedText style={[styles.label, { color: theme.textSecondary }]}>
                  {t("auth.name")}
                </ThemedText>
                <View style={[styles.inputWrapper, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <Feather name="user" size={20} color={theme.textTertiary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    value={name}
                    onChangeText={setName}
                    placeholder={t("auth.namePlaceholder")}
                    placeholderTextColor={theme.textTertiary}
                    autoCapitalize="words"
                    autoCorrect={false}
                    testID="input-name"
                  />
                </View>
              </View>
            ) : null}

            <View style={styles.inputContainer}>
              <ThemedText style={[styles.label, { color: theme.textSecondary }]}>
                {t("auth.email")}
              </ThemedText>
              <View style={[styles.inputWrapper, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                <Feather name="mail" size={20} color={theme.textTertiary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t("auth.emailPlaceholder")}
                  placeholderTextColor={theme.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  testID="input-email"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={[styles.label, { color: theme.textSecondary }]}>
                {t("auth.password")}
              </ThemedText>
              <View style={[styles.inputWrapper, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                <Feather name="lock" size={20} color={theme.textTertiary} />
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t("auth.passwordPlaceholder")}
                  placeholderTextColor={theme.textTertiary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  testID="input-password"
                />
                <Pressable onPress={() => setShowPassword((prev) => !prev)}>
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={20}
                    color={theme.textTertiary}
                  />
                </Pressable>
              </View>
            </View>

            {error ? (
              <Animated.View entering={FadeIn.duration(200)} style={styles.errorContainer}>
                <Feather name="alert-circle" size={16} color={Colors.light.error} />
                <ThemedText style={styles.errorText}>{error}</ThemedText>
              </Animated.View>
            ) : null}

            <Button
              title={isLoading ? "" : mode === "login" ? t("auth.login") : t("auth.register")}
              onPress={handleSubmit}
              disabled={isLoading}
              style={styles.submitButton}
              testID="button-submit"
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : null}
            </Button>

            <View style={styles.switchModeContainer}>
              <ThemedText style={{ color: theme.textSecondary }}>
                {mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")}
              </ThemedText>
              <Pressable onPress={toggleMode}>
                <ThemedText style={[styles.switchModeLink, { color: theme.accent }]}>
                  {mode === "login" ? t("auth.register") : t("auth.login")}
                </ThemedText>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: "center",
    marginBottom: 48,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  form: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 52,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: "100%",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.light.errorBackground,
    padding: 12,
    borderRadius: BorderRadius.md,
  },
  errorText: {
    color: Colors.light.error,
    fontSize: 14,
    flex: 1,
  },
  submitButton: {
    marginTop: 12,
    height: 52,
  },
  switchModeContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    marginTop: 24,
  },
  switchModeLink: {
    fontWeight: "600",
  },
});
