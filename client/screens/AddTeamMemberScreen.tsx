import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { teamMembersService, type TeamMember } from "@/lib/db-service";
import { useProject } from "@/contexts/ProjectContext";

type RouteParams = {
  AddTeamMember: {
    memberId?: string;
    email?: string;
    name?: string;
    role?: TeamMember["role"];
  };
};

const ROLES: { value: TeamMember["role"]; labelKey: string; color: string }[] = [
  { value: "OWNER_ADMIN", labelKey: "team.role.OWNER_ADMIN", color: Colors.light.error },
  { value: "FOREMAN", labelKey: "team.role.FOREMAN", color: Colors.light.accent },
  { value: "WORKER", labelKey: "team.role.WORKER", color: Colors.light.success },
  { value: "VIEWER", labelKey: "team.role.VIEWER", color: Colors.light.textSecondary },
];

export default function AddTeamMemberScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, "AddTeamMember">>();
  const { activeProjectId } = useProject();

  const isEditing = !!route.params?.memberId;

  const [email, setEmail] = useState(route.params?.email || "");
  const [name, setName] = useState(route.params?.name || "");
  const [role, setRole] = useState<TeamMember["role"]>(route.params?.role || "WORKER");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = useCallback(async () => {
    if (!activeProjectId) return;

    if (!email.trim()) {
      setError(t("team.emailRequired"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!validateEmail(email.trim())) {
      setError(t("team.invalidEmail"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!name.trim()) {
      setError(t("team.nameRequired"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditing && route.params?.memberId) {
        await teamMembersService.update(route.params.memberId, {
          name: name.trim(),
          role,
        });
      } else {
        const existing = await teamMembersService.getByEmail(activeProjectId, email.trim());
        if (existing) {
          setError(t("team.emailExists"));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setIsSubmitting(false);
          return;
        }

        await teamMembersService.create({
          projectId: activeProjectId,
          email: email.trim(),
          name: name.trim(),
          role,
        });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (err) {
      console.error("Failed to save team member:", err);
      setError(t("team.saveFailed"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  }, [activeProjectId, email, name, role, isEditing, route.params?.memberId, navigation]);

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: insets.bottom + Spacing["3xl"],
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <ThemedText style={[styles.label, { color: theme.text }]}>
              {t("team.email")} *
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  color: theme.text,
                  borderColor: error?.includes("email") ? Colors.light.error : theme.border,
                },
                isEditing && styles.inputDisabled,
              ]}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError(null);
              }}
              placeholder={t("team.emailPlaceholder")}
              placeholderTextColor={theme.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isEditing}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={[styles.label, { color: theme.text }]}>
              {t("team.name")} *
            </ThemedText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundDefault,
                  color: theme.text,
                  borderColor: error?.includes("name") ? Colors.light.error : theme.border,
                },
              ]}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (error) setError(null);
              }}
              placeholder={t("team.namePlaceholder")}
              placeholderTextColor={theme.textTertiary}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={[styles.label, { color: theme.text }]}>
              {t("team.roleLabel")} *
            </ThemedText>
            <View style={styles.roleOptions}>
              {ROLES.map((roleOption) => (
                <Pressable
                  key={roleOption.value}
                  style={[
                    styles.roleOption,
                    {
                      backgroundColor:
                        role === roleOption.value
                          ? roleOption.color + "20"
                          : theme.backgroundDefault,
                      borderColor:
                        role === roleOption.value ? roleOption.color : theme.border,
                    },
                  ]}
                  onPress={() => setRole(roleOption.value)}
                >
                  <View
                    style={[
                      styles.roleRadio,
                      {
                        borderColor: roleOption.color,
                        backgroundColor:
                          role === roleOption.value ? roleOption.color : "transparent",
                      },
                    ]}
                  >
                    {role === roleOption.value && (
                      <Feather name="check" size={12} color="#FFFFFF" />
                    )}
                  </View>
                  <ThemedText
                    style={[
                      styles.roleLabel,
                      { color: role === roleOption.value ? roleOption.color : theme.text },
                    ]}
                  >
                    {t(roleOption.labelKey)}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          {error ? (
            <ThemedText style={[styles.errorText, { color: Colors.light.error }]}>
              {error}
            </ThemedText>
          ) : null}
        </View>

        <Pressable
          style={[
            styles.submitButton,
            { backgroundColor: Colors.light.accent },
            isSubmitting && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Feather name={isEditing ? "save" : "user-plus"} size={20} color="#FFFFFF" />
              <ThemedText style={styles.submitButtonText}>
                {isEditing ? t("action.save") : t("team.addMember")}
              </ThemedText>
            </>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing["2xl"],
  },
  form: {
    gap: Spacing["2xl"],
    marginBottom: Spacing["3xl"],
  },
  inputGroup: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.headline,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    ...Typography.body,
  },
  inputDisabled: {
    opacity: 0.6,
  },
  roleOptions: {
    gap: Spacing.sm,
  },
  roleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  roleRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  roleLabel: {
    ...Typography.body,
  },
  errorText: {
    ...Typography.caption,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.md,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    ...Typography.headline,
    color: "#FFFFFF",
  },
});
