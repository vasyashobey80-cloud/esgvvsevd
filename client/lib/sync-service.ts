import { markersService, plansService, localEventsService, projectsService, markerPhotosService } from "./db-service";
import type { Marker } from "./data";
import { getApiUrl } from "@/lib/query-client";
import { getAuthToken } from "@/contexts/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LAST_GLOBAL_SYNC_KEY = "last_global_sync";

type SyncCallback = (markers: Marker[]) => void;

export interface SyncEvent {
  entityType: string;
  entityId: string;
  action: "create" | "update" | "delete";
  payload: any;
  clientTimestamp: string;
}

interface ServerSyncResponse {
  events: Array<{
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    payload: any;
    serverTimestamp: string;
  }>;
  serverTimestamp: string;
}

class SyncService {
  private listeners: Map<string, Set<SyncCallback>> = new Map();
  private intervalId: NodeJS.Timeout | null = null;
  private lastSyncTime: Map<string, number> = new Map();
  private isOnline: boolean = true;
  private isSyncing: boolean = false;
  private pollInterval: number = 5000;
  private serverLastSync: Map<string, string> = new Map();
  private lastGlobalSync: string = new Date(0).toISOString();
  private lastGlobalSync: string = new Date(0).toISOString();

  constructor() {
    if (typeof window !== "undefined") {
      this.checkOnlineStatus();
      this.loadLastGlobalSync();
    }
  }

  private async loadLastGlobalSync(): Promise<void> {
    try {
      const lastSync = await AsyncStorage.getItem(LAST_GLOBAL_SYNC_KEY);
      this.lastGlobalSync = lastSync || new Date(0).toISOString();
    } catch (error) {
      console.error("Failed to load last global sync:", error);
      this.lastGlobalSync = new Date(0).toISOString();
    }
  }

  private async saveLastGlobalSync(): Promise<void> {
    try {
      await AsyncStorage.setItem(LAST_GLOBAL_SYNC_KEY, this.lastGlobalSync);
    } catch (error) {
      console.error("Failed to save last global sync:", error);
    }
  }

  private async checkOnlineStatus(): Promise<boolean> {
    try {
      const token = await getAuthToken();
      if (!token) {
        this.isOnline = false;
        return false;
      }

      const response = await fetch(new URL("/api/health", getApiUrl()).toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      this.isOnline = response.ok;
      return this.isOnline;
    } catch {
      this.isOnline = false;
      return false;
    }
  }

  subscribe(planId: string, callback: SyncCallback): () => void {
    if (!this.listeners.has(planId)) {
      this.listeners.set(planId, new Set());
    }
    this.listeners.get(planId)!.add(callback);

    if (!this.intervalId) {
      this.startPolling();
    }

    return () => {
      const planListeners = this.listeners.get(planId);
      if (planListeners) {
        planListeners.delete(callback);
        if (planListeners.size === 0) {
          this.listeners.delete(planId);
        }
      }

      if (this.listeners.size === 0 && this.intervalId) {
        this.stopPolling();
      }
    };
  }

  private startPolling() {
    this.intervalId = setInterval(() => {
      this.pollUpdates();
    }, this.pollInterval);
  }

  private stopPolling() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async pollUpdates() {
    if (this.isSyncing) return;
    this.isSyncing = true;

    try {
      await this.checkOnlineStatus();

      if (this.isOnline) {
        // Push pending local changes first
        await this.pushPendingEvents();
        
        // Pull global changes from server  
        await this.pullGlobalUpdates();
      }

      for (const [planId, callbacks] of this.listeners) {
        try {
          const markers = await markersService.getByPlanId(planId);
          const lastSync = this.lastSyncTime.get(planId) || 0;

          const hasUpdates = markers.some((m) => {
            const updatedAt = new Date(m.updatedAt || m.createdAt).getTime();
            return updatedAt > lastSync;
          });

          if (hasUpdates || lastSync === 0) {
            this.lastSyncTime.set(planId, Date.now());
            callbacks.forEach((cb) => cb(markers));
          }
        } catch (error) {
          console.error(`Sync error for plan ${planId}:`, error);
        }
      }
    } finally {
      this.isSyncing = false;
    }
  }

  private async pullGlobalUpdates(): Promise<void> {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const url = new URL("/api/sync/pull", getApiUrl());
      url.searchParams.set("last_synced_at", this.lastGlobalSync);
      
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const data: ServerSyncResponse = await response.json();
      this.lastGlobalSync = data.serverTimestamp;
      await this.saveLastGlobalSync();

      // Apply events to local database
      for (const event of data.events) {
        try {
          await this.applyServerEvent(event);
        } catch (error) {
          console.error("Error applying server event:", error);
        }
      }
    } catch (error) {
      console.error("Pull global sync error:", error);
    }
  }

  private async applyServerEvent(event: any): Promise<void> {
    const { entityType, action, payload } = event;

    switch (entityType) {
      case "project":
        if (action === "create") {
          try {
            await projectsService.create(payload);
          } catch {
            // Might already exist
          }
        } else if (action === "update") {
          await projectsService.update(payload.id, payload);
        }
        break;

      case "plan":
        if (action === "create") {
          try {
            await plansService.create(payload);
          } catch {
            // Might already exist  
          }
        } else if (action === "update") {
          await plansService.update(payload.id, payload);
        }
        break;

      case "marker":
        if (action === "create") {
          try {
            await markersService.create(payload);
          } catch {
            // Might already exist
          }
        } else if (action === "update") {
          await markersService.update(payload.id, payload);
        } else if (action === "delete") {
          try {
            await markersService.delete(payload.id);
          } catch {
            // Might not exist
          }
        }
        break;

      case "marker_photo":
        if (action === "create") {
          try {
            await markerPhotosService.create(payload);
          } catch {
            // Might already exist
          }
        } else if (action === "delete") {
          try {
            await markerPhotosService.delete(payload.id);
          } catch {
            // Might not exist
          }
        }
        break;
    }
  }

  private async pullUpdatesFromServer(planId: string): Promise<void> {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const plan = await plansService.getById(planId);
      if (!plan?.projectId) return;

      const since = this.serverLastSync.get(planId);
      const url = new URL(`/api/projects/${plan.projectId}/sync`, getApiUrl());
      if (since) {
        url.searchParams.set("since", since);
      }

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const data: ServerSyncResponse = await response.json();
      this.serverLastSync.set(planId, data.serverTimestamp);

      for (const event of data.events) {
        if (event.entityType === "marker") {
          const payload = event.payload as Marker;
          if (payload.planSheetId !== planId) continue;

          if (event.action === "create" || event.action === "update") {
            const existing = await markersService.getById(event.entityId);
            if (!existing) {
              await markersService.create(payload);
            } else {
              await markersService.update(event.entityId, payload);
            }
          } else if (event.action === "delete") {
            await markersService.delete(event.entityId);
          }
        }
      }
    } catch (error) {
      console.error("Pull sync error:", error);
    }
  }

  private async pushPendingEvents(): Promise<void> {
    try {
      const pendingEvents = await localEventsService.getUnsynced();
      if (pendingEvents.length === 0) return;

      const token = await getAuthToken();
      if (!token) return;

      // Convert to sync events format
      const syncEvents: SyncEvent[] = pendingEvents.map((event) => ({
        entityType: event.entityType,
        entityId: event.entityId,
        action: event.action,
        payload: JSON.parse(event.payload),
        clientTimestamp: event.createdAt,
      }));

      // Send to global sync endpoint
      try {
        const response = await fetch(
          new URL("/api/sync/push", getApiUrl()).toString(),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ events: syncEvents }),
          }
        );

        if (response.ok) {
          const result = await response.json();
          
          // Mark successfully synced events as synced
          for (let i = 0; i < result.results.length; i++) {
            const syncResult = result.results[i];
            const originalEvent = pendingEvents[i];
            
            if (syncResult.success && originalEvent) {
              await localEventsService.markSynced(originalEvent.id);
            }
          }
        } else {
          console.error("Push sync failed:", response.status, response.statusText);
        }
      } catch (error) {
        console.error("Push sync error:", error);
      }
    } catch (error) {
      console.error("Push sync error:", error);
    }
  }

  async forceRefresh(planId: string): Promise<Marker[]> {
    if (this.isOnline) {
      await this.pullUpdatesFromServer(planId);
    }

    const markers = await markersService.getByPlanId(planId);
    this.lastSyncTime.set(planId, Date.now());

    const callbacks = this.listeners.get(planId);
    if (callbacks) {
      callbacks.forEach((cb) => cb(markers));
    }

    return markers;
  }

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  async getPendingEventsCount(): Promise<number> {
    const events = await localEventsService.getUnsynced();
    return events.length;
  }

  async flushPendingEvents(): Promise<void> {
    if (!this.isOnline) return;
    await this.pushPendingEvents();
  }
}

export const syncService = new SyncService();
