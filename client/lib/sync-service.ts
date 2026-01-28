import { markersService } from "./db-service";
import type { Marker } from "./data";

type SyncCallback = (markers: Marker[]) => void;

class SyncService {
  private listeners: Map<string, Set<SyncCallback>> = new Map();
  private intervalId: NodeJS.Timeout | null = null;
  private lastSyncTime: Map<string, number> = new Map();
  private isOnline: boolean = true;
  private pendingEvents: Array<{ type: string; data: any; timestamp: number }> = [];
  private pollInterval: number = 5000;

  constructor() {
    if (typeof window !== "undefined") {
      this.checkOnlineStatus();
    }
  }

  private async checkOnlineStatus() {
    try {
      const response = await fetch("https://www.google.com/favicon.ico", { 
        mode: "no-cors",
        cache: "no-store" 
      });
      this.isOnline = true;
    } catch {
      this.isOnline = false;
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
    await this.checkOnlineStatus();

    for (const [planId, callbacks] of this.listeners) {
      try {
        const markers = await markersService.getByPlanId(planId);
        const lastSync = this.lastSyncTime.get(planId) || 0;
        
        const hasUpdates = markers.some(m => {
          const updatedAt = new Date(m.updatedAt || m.createdAt).getTime();
          return updatedAt > lastSync;
        });

        if (hasUpdates || lastSync === 0) {
          this.lastSyncTime.set(planId, Date.now());
          callbacks.forEach(cb => cb(markers));
        }
      } catch (error) {
        console.error(`Sync error for plan ${planId}:`, error);
      }
    }
  }

  async forceRefresh(planId: string): Promise<Marker[]> {
    const markers = await markersService.getByPlanId(planId);
    this.lastSyncTime.set(planId, Date.now());
    
    const callbacks = this.listeners.get(planId);
    if (callbacks) {
      callbacks.forEach(cb => cb(markers));
    }
    
    return markers;
  }

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  queueEvent(type: string, data: any) {
    this.pendingEvents.push({ type, data, timestamp: Date.now() });
  }

  getPendingEventsCount(): number {
    return this.pendingEvents.length;
  }

  async flushPendingEvents(): Promise<void> {
    if (!this.isOnline || this.pendingEvents.length === 0) return;
    this.pendingEvents = [];
  }
}

export const syncService = new SyncService();
