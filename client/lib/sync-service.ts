import { markersService, plansService, localEventsService } from "./db-service";
import type { Marker } from "./data";
import { getApiUrl } from "@/lib/query-client";
import { getAuthToken } from "@/contexts/AuthContext";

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

  constructor() {
    if (typeof window !== "undefined") {
      this.checkOnlineStatus();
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
        await this.pushPendingEvents();
      }

      for (const [planId, callbacks] of this.listeners) {
        try {
          if (this.isOnline) {
            await this.pullUpdatesFromServer(planId);
          }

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

      const projectIds = new Set<string>();
      
      for (const event of pendingEvents) {
        if (event.entityType === "marker") {
          try {
            const payload = JSON.parse(event.payload);
            if (payload.planSheetId) {
              const plan = await plansService.getById(payload.planSheetId);
              if (plan?.projectId) {
                projectIds.add(plan.projectId);
              }
            }
          } catch {}
        }
      }

      for (const projectId of projectIds) {
        const projectEvents: SyncEvent[] = [];
        
        for (const event of pendingEvents) {
          try {
            const payload = JSON.parse(event.payload);
            if (event.entityType === "marker" && payload.planSheetId) {
              const plan = await plansService.getById(payload.planSheetId);
              if (plan?.projectId === projectId) {
                projectEvents.push({
                  entityType: event.entityType,
                  entityId: event.entityId,
                  action: event.action,
                  payload,
                  clientTimestamp: event.createdAt,
                });
              }
            }
          } catch {}
        }

        if (projectEvents.length === 0) continue;

        try {
          const response = await fetch(
            new URL(`/api/projects/${projectId}/sync`, getApiUrl()).toString(),
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ events: projectEvents }),
            }
          );

          if (response.ok) {
            for (const event of projectEvents) {
              const originalEvent = pendingEvents.find(
                (e) => e.entityId === event.entityId && e.entityType === event.entityType
              );
              if (originalEvent) {
                await localEventsService.markSynced(originalEvent.id);
              }
            }
          }
        } catch (error) {
          console.error(`Push sync error for project ${projectId}:`, error);
        }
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
