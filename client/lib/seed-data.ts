import { getDatabase } from "./database";
import { plansService, markersService, markerPhotosService } from "./db-service";

const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export async function clearAllDemoData(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM local_events");
  await db.runAsync("DELETE FROM marker_photos");
  await db.runAsync("DELETE FROM problems");
  await db.runAsync("DELETE FROM markers");
  await db.runAsync("DELETE FROM plans");
}

export async function loadDemoData(): Promise<void> {
  await clearAllDemoData();

  const plan1 = await plansService.create({
    name: "Office Building - Floor 1",
    floorName: "Ground Floor",
    revision: 1,
    pageCount: 2,
  });

  const plan2 = await plansService.create({
    name: "Office Building - Floor 2",
    floorName: "First Floor",
    revision: 1,
    pageCount: 1,
  });

  const plan3 = await plansService.create({
    name: "Warehouse Electrical",
    floorName: "Main Hall",
    revision: 2,
    pageCount: 3,
  });

  const demoMarkers = [
    {
      planSheetId: plan1.id,
      elementTypeCode: "outlet_single",
      x: 0.15,
      y: 0.25,
      statusCode: "completed",
      codeHuman: "P-001",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "outlet_double",
      x: 0.35,
      y: 0.30,
      statusCode: "installed",
      codeHuman: "P-002",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "switch_single",
      x: 0.55,
      y: 0.20,
      statusCode: "mounted",
      codeHuman: "P-003",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "data_outlet",
      x: 0.70,
      y: 0.40,
      statusCode: "cable_done",
      codeHuman: "L-001",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "data_outlet",
      x: 0.25,
      y: 0.60,
      statusCode: "planned",
      codeHuman: "L-002",
      pageIndex: 1,
      deviationFlag: false,
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "camera_dome",
      x: 0.80,
      y: 0.15,
      statusCode: "mounted",
      codeHuman: "C-001",
      pageIndex: 0,
      deviationFlag: true,
      deviationNote: "Moved 30cm left due to structural beam",
    },
    {
      planSheetId: plan1.id,
      elementTypeCode: "motion_sensor",
      x: 0.45,
      y: 0.75,
      statusCode: "zone_assigned",
      codeHuman: "A-001",
      pageIndex: 1,
      deviationFlag: false,
    },
    {
      planSheetId: plan2.id,
      elementTypeCode: "outlet_single",
      x: 0.20,
      y: 0.30,
      statusCode: "completed",
      codeHuman: "P-101",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan2.id,
      elementTypeCode: "switch_dimmer",
      x: 0.40,
      y: 0.25,
      statusCode: "issue",
      codeHuman: "P-102",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan2.id,
      elementTypeCode: "access_point",
      x: 0.60,
      y: 0.50,
      statusCode: "configured",
      codeHuman: "W-101",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan3.id,
      elementTypeCode: "panel_main",
      x: 0.10,
      y: 0.15,
      statusCode: "installed",
      codeHuman: "P-W01",
      pageIndex: 0,
      deviationFlag: false,
    },
    {
      planSheetId: plan3.id,
      elementTypeCode: "outlet_industrial",
      x: 0.30,
      y: 0.45,
      statusCode: "planned",
      codeHuman: "P-W02",
      pageIndex: 1,
      deviationFlag: false,
    },
    {
      planSheetId: plan3.id,
      elementTypeCode: "camera_bullet",
      x: 0.75,
      y: 0.20,
      statusCode: "completed",
      codeHuman: "C-W01",
      pageIndex: 0,
      deviationFlag: true,
      deviationNote: "Changed to PTZ model per client request",
    },
    {
      planSheetId: plan3.id,
      elementTypeCode: "control_panel",
      x: 0.85,
      y: 0.80,
      statusCode: "wired",
      codeHuman: "A-W01",
      pageIndex: 2,
      deviationFlag: false,
    },
  ];

  for (const markerData of demoMarkers) {
    await markersService.create(markerData as any);
  }
}

export async function getDemoDataStats(): Promise<{
  plans: number;
  markers: number;
  problems: number;
}> {
  const db = await getDatabase();
  
  const plansCount = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM plans"
  );
  
  const markersCount = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM markers"
  );
  
  const problemsCount = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM markers WHERE status_code != 'completed' OR deviation_flag = 1"
  );
  
  return {
    plans: plansCount?.count || 0,
    markers: markersCount?.count || 0,
    problems: problemsCount?.count || 0,
  };
}
