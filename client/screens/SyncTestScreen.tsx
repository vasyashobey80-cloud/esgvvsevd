import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  ScrollView,
  View,
  Pressable,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { SyncBadge } from "@/components/SyncBadge";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { syncService } from "@/lib/sync-service";
import { localEventsService, markersService, projectsService, plansService } from "@/lib/db-service";
import { generateId } from "@/lib/data";
import { Spacing, Colors } from "@/constants/theme";

export default function SyncTestScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user, logout } = useAuth();
  
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [onlineStatus, setOnlineStatus] = useState(true);

  useEffect(() => {
    const updateStatus = async () => {
      try {
        const events = await localEventsService.getUnsynced();
        setPendingCount(events.length);
        setOnlineStatus(syncService.getOnlineStatus());
      } catch (error) {
        console.error("Error updating sync status:", error);
      }
    };

    updateStatus();
    const interval = setInterval(updateStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  const createTestProject = async () => {
    try {
      setIsSyncing(true);
      
      const project = await projectsService.create({
        name: `Test Project ${new Date().toLocaleTimeString()}`,
        address: "123 Test Street",
        description: "Auto-generated test project for sync testing",
        clientName: "Test Client",
        status: "active",
      });

      Alert.alert("Success", `Created project: ${project.name}`);
    } catch (error) {
      console.error("Error creating project:", error);
      Alert.alert("Error", "Failed to create test project");
    } finally {
      setIsSyncing(false);
    }
  };

  const createTestPlan = async () => {
    try {
      setIsSyncing(true);
      
      // Get an active project first
      const projects = await projectsService.getAll();
      if (projects.length === 0) {
        Alert.alert("Info", "Create a project first!");
        return;
      }

      const plan = await plansService.create({
        projectId: projects[0].id,
        name: `Test Plan ${new Date().toLocaleTimeString()}`,
        floorName: "Ground Floor",
        revision: 1,
        pageCount: 1,
      });

      Alert.alert("Success", `Created plan: ${plan.name}`);
    } catch (error) {
      console.error("Error creating plan:", error);
      Alert.alert("Error", "Failed to create test plan");
    } finally {
      setIsSyncing(false);
    }
  };

  const createTestMarker = async () => {
    try {
      setIsSyncing(true);
      
      // Get plans first
      const plans = await plansService.getAll();
      if (plans.length === 0) {
        Alert.alert("Info", "Create a plan first!");
        return;
      }

      const marker = await markersService.create({
        planSheetId: plans[0].id,
        elementTypeCode: "outlet",
        x: Math.random() * 500 + 50,
        y: Math.random() * 500 + 50,
        pageIndex: 0,
        statusCode: "planned",
        codeHuman: `T${Math.floor(Math.random() * 1000)}`,
        deviationFlag: false,
      });

      Alert.alert("Success", `Created marker: ${marker.codeHuman}`);
    } catch (error) {
      console.error("Error creating marker:", error);
      Alert.alert("Error", "Failed to create test marker");
    } finally {
      setIsSyncing(false);
    }
  };

  const forceSyncNow = async () => {
    try {
      setIsSyncing(true);
      setLastSync(new Date());
      
      await syncService.flushPendingEvents();
      
      // Update pending count after sync
      const events = await localEventsService.getUnsynced();
      setPendingCount(events.length);
      
      Alert.alert("Success", "Sync completed successfully!");
    } catch (error) {
      console.error("Sync error:", error);
      Alert.alert("Error", "Sync failed. Check network connection.");
    } finally {
      setIsSyncing(false);
    }
  };

  const clearPendingEvents = async () => {
    try {
      await localEventsService.clearSynced();
      const events = await localEventsService.getUnsynced();
      setPendingCount(events.length);
      Alert.alert("Success", "Cleared synced events");
    } catch (error) {
      console.error("Error clearing events:", error);
      Alert.alert("Error", "Failed to clear events");
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText style={styles.title}>Sync Test Dashboard</ThemedText>
          <ThemedText style={[styles.subtitle, { color: theme.textSecondary }]}>
            Test authentication and synchronization
          </ThemedText>
        </View>

        {/* User Info */}
        <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.sectionHeader}>
            <Feather name="user" size={20} color={theme.accent} />
            <ThemedText style={styles.sectionTitle}>Authentication Status</ThemedText>
          </View>
          <View style={styles.infoRow}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>User:</ThemedText>
            <ThemedText style={styles.value}>{user?.name || "Unknown"}</ThemedText>
          </View>
          <View style={styles.infoRow}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Email:</ThemedText>
            <ThemedText style={styles.value}>{user?.email || "Unknown"}</ThemedText>
          </View>
          <Button
            title="Logout"
            onPress={logout}
            variant="secondary"
            style={styles.logoutButton}
          />
        </View>

        {/* Sync Status */}
        <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.sectionHeader}>
            <Feather name="refresh-cw" size={20} color={theme.accent} />
            <ThemedText style={styles.sectionTitle}>Sync Status</ThemedText>
          </View>
          
          <SyncBadge
            isSyncing={isSyncing}
            lastSyncTime={lastSync}
            pendingChanges={pendingCount}
          />
          
          <View style={styles.infoRow}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Online:</ThemedText>
            <View style={[styles.statusDot, { backgroundColor: onlineStatus ? Colors.success : Colors.error }]} />
            <ThemedText style={styles.value}>{onlineStatus ? "Yes" : "No"}</ThemedText>
          </View>
          
          <View style={styles.infoRow}>
            <ThemedText style={[styles.label, { color: theme.textSecondary }]}>Pending:</ThemedText>
            <ThemedText style={[styles.value, pendingCount > 0 && { color: Colors.warning }]}>
              {pendingCount} events
            </ThemedText>
          </View>

          <View style={styles.buttonRow}>
            <Button
              title="Sync Now"
              onPress={forceSyncNow}
              variant="primary"
              disabled={isSyncing}
              style={styles.syncButton}
            />
            <Button
              title="Clear"
              onPress={clearPendingEvents}
              variant="secondary"
              style={styles.clearButton}
            />
          </View>
        </View>

        {/* Test Actions */}
        <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.sectionHeader}>
            <Feather name="play" size={20} color={theme.accent} />
            <ThemedText style={styles.sectionTitle}>Test Actions</ThemedText>
          </View>
          <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
            Create test data to verify sync functionality
          </ThemedText>

          <Button
            title="Create Test Project"
            onPress={createTestProject}
            variant="primary"
            disabled={isSyncing}
            style={styles.testButton}
          />

          <Button
            title="Create Test Plan"
            onPress={createTestPlan}
            variant="primary"
            disabled={isSyncing}
            style={styles.testButton}
          />

          <Button
            title="Create Test Marker"
            onPress={createTestMarker}
            variant="primary"
            disabled={isSyncing}
            style={styles.testButton}
          />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
  },
  section: {
    borderRadius: 12,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginLeft: Spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 14,
    marginRight: Spacing.sm,
    minWidth: 60,
  },
  value: {
    fontSize: 14,
    fontWeight: "500",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  buttonRow: {
    flexDirection: "row",
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  syncButton: {
    flex: 1,
  },
  clearButton: {
    flex: 1,
  },
  logoutButton: {
    marginTop: Spacing.md,
  },
  testButton: {
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 14,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
});