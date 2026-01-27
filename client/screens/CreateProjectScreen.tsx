import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";
import { projectsService } from "@/lib/db-service";
import { useProject } from "@/contexts/ProjectContext";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export default function CreateProjectScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { setActiveProject } = useProject();
  
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = useCallback((): boolean => {
    if (!name.trim()) {
      setError(t("project.nameRequired"));
      return false;
    }
    if (name.trim().length < 3) {
      setError(t("project.nameTooShort"));
      return false;
    }
    setError(null);
    return true;
  }, [name]);

  const handleCreate = useCallback(async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsCreating(true);
    try {
      const project = await projectsService.create({
        name: name.trim(),
        address: address.trim() || undefined,
        description: description.trim() || undefined,
      });
      
      await setActiveProject(project.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      navigation.reset({
        index: 0,
        routes: [{ name: "ProjectTabs" }],
      });
    } catch (err) {
      console.error("Failed to create project:", err);
      setError("Failed to create project");
      setIsCreating(false);
    }
  }, [name, address, description, validate, setActiveProject, navigation]);

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + Spacing["2xl"] },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <ThemedText style={[styles.label, { color: theme.text }]}>
                {t("project.name")} *
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.backgroundDefault,
                    color: theme.text,
                    borderColor: error ? Colors.light.error : theme.border,
                  },
                ]}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError(null);
                }}
                placeholder={t("project.namePlaceholder")}
                placeholderTextColor={theme.textTertiary}
                autoCapitalize="words"
                autoFocus
              />
              {error ? (
                <ThemedText style={[styles.errorText, { color: Colors.light.error }]}>
                  {error}
                </ThemedText>
              ) : null}
            </View>

            <View style={styles.inputGroup}>
              <ThemedText style={[styles.label, { color: theme.text }]}>
                {t("project.address")}
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
                ]}
                value={address}
                onChangeText={setAddress}
                placeholder={t("project.addressPlaceholder")}
                placeholderTextColor={theme.textTertiary}
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText style={[styles.label, { color: theme.text }]}>
                {t("project.description")}
              </ThemedText>
              <TextInput
                style={[
                  styles.textArea,
                  { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border },
                ]}
                value={description}
                onChangeText={setDescription}
                placeholder={t("project.descriptionPlaceholder")}
                placeholderTextColor={theme.textTertiary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          <Pressable
            style={[
              styles.submitButton,
              { backgroundColor: Colors.light.accent },
              isCreating && styles.submitButtonDisabled,
            ]}
            onPress={handleCreate}
            disabled={isCreating}
          >
            {isCreating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather name="check" size={20} color="#FFFFFF" />
                <ThemedText style={styles.submitButtonText}>
                  {t("project.create")}
                </ThemedText>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing["2xl"],
    paddingTop: Spacing["2xl"],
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
  textArea: {
    minHeight: 100,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    ...Typography.body,
  },
  errorText: {
    ...Typography.caption,
    marginTop: Spacing.xs,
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
