import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PlanSheet, Marker, TeamMember, Problem } from "./data";

const KEYS = {
  PLANS: "@electroplan_plans",
  MARKERS: "@electroplan_markers",
  TEAM: "@electroplan_team",
  PROBLEMS: "@electroplan_problems",
  LAST_PLAN_ID: "@electroplan_last_plan_id",
};

export const getPlans = async (): Promise<PlanSheet[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.PLANS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const savePlans = async (plans: PlanSheet[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.PLANS, JSON.stringify(plans));
  } catch {}
};

export const addPlan = async (plan: PlanSheet): Promise<void> => {
  const plans = await getPlans();
  plans.push(plan);
  await savePlans(plans);
};

export const getMarkers = async (): Promise<Marker[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.MARKERS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveMarkers = async (markers: Marker[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.MARKERS, JSON.stringify(markers));
  } catch {}
};

export const addMarker = async (marker: Marker): Promise<void> => {
  const markers = await getMarkers();
  markers.push(marker);
  await saveMarkers(markers);
};

export const updateMarker = async (
  id: string,
  updates: Partial<Marker>,
): Promise<void> => {
  const markers = await getMarkers();
  const index = markers.findIndex((m) => m.id === id);
  if (index !== -1) {
    markers[index] = { ...markers[index], ...updates };
    await saveMarkers(markers);
  }
};

export const getTeamMembers = async (): Promise<TeamMember[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.TEAM);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveTeamMembers = async (members: TeamMember[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.TEAM, JSON.stringify(members));
  } catch {}
};

export const getProblems = async (): Promise<Problem[]> => {
  try {
    const data = await AsyncStorage.getItem(KEYS.PROBLEMS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveProblems = async (problems: Problem[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.PROBLEMS, JSON.stringify(problems));
  } catch {}
};

export const getLastPlanId = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(KEYS.LAST_PLAN_ID);
  } catch {
    return null;
  }
};

export const setLastPlanId = async (id: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.LAST_PLAN_ID, id);
  } catch {}
};

export const clearAllData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  } catch {}
};

export const getCacheSize = async (): Promise<string> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    let totalSize = 0;
    for (const key of keys) {
      const value = await AsyncStorage.getItem(key);
      if (value) {
        totalSize += value.length * 2;
      }
    }
    if (totalSize < 1024) {
      return `${totalSize} B`;
    } else if (totalSize < 1024 * 1024) {
      return `${(totalSize / 1024).toFixed(1)} KB`;
    } else {
      return `${(totalSize / (1024 * 1024)).toFixed(1)} MB`;
    }
  } catch {
    return "0 B";
  }
};
