import { getDatabase } from "./database";
import type { PlanSheet, Marker, Problem, Project } from "./data";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface MarkerPhoto {
  id: string;
  markerId: string;
  uri: string;
  statusAtCapture: string;
  caption?: string;
  createdAt: string;
}

export interface LocalEvent {
  id: string;
  entityType: "plan" | "marker" | "marker_photo" | "problem";
  entityId: string;
  action: "create" | "update" | "delete";
  payload: string;
  createdAt: string;
  syncedAt?: string;
}

const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

const now = (): string => new Date().toISOString();

const ACTIVE_PROJECT_KEY = "activeProjectId";

export const projectsService = {
  async getAll(): Promise<Project[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      name: string;
      address: string | null;
      description: string | null;
      created_at: string;
      updated_at: string;
    }>("SELECT * FROM projects ORDER BY updated_at DESC");
    
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address || undefined,
      description: row.description || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async getById(id: string): Promise<Project | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      name: string;
      address: string | null;
      description: string | null;
      created_at: string;
      updated_at: string;
    }>("SELECT * FROM projects WHERE id = ?", [id]);
    
    if (!row) return null;
    
    return {
      id: row.id,
      name: row.name,
      address: row.address || undefined,
      description: row.description || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async create(project: Omit<Project, "id" | "createdAt" | "updatedAt">): Promise<Project> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO projects (id, name, address, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, project.name, project.address || null, project.description || null, timestamp, timestamp]
    );
    
    await addLocalEvent("project", id, "create", { ...project, id });
    
    return {
      id,
      name: project.name,
      address: project.address,
      description: project.description,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  },

  async update(id: string, updates: Partial<Omit<Project, "id" | "createdAt">>): Promise<void> {
    const db = await getDatabase();
    const timestamp = now();
    
    const setClause: string[] = ["updated_at = ?"];
    const values: (string | null)[] = [timestamp];
    
    if (updates.name !== undefined) {
      setClause.push("name = ?");
      values.push(updates.name);
    }
    if (updates.address !== undefined) {
      setClause.push("address = ?");
      values.push(updates.address || null);
    }
    if (updates.description !== undefined) {
      setClause.push("description = ?");
      values.push(updates.description || null);
    }
    
    values.push(id);
    
    await db.runAsync(`UPDATE projects SET ${setClause.join(", ")} WHERE id = ?`, values);
    await addLocalEvent("project", id, "update", updates);
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM projects WHERE id = ?", [id]);
    await addLocalEvent("project", id, "delete", { id });
  },

  async getActiveProjectId(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(ACTIVE_PROJECT_KEY);
    } catch {
      return null;
    }
  },

  async setActiveProjectId(id: string): Promise<void> {
    await AsyncStorage.setItem(ACTIVE_PROJECT_KEY, id);
  },

  async clearActiveProjectId(): Promise<void> {
    await AsyncStorage.removeItem(ACTIVE_PROJECT_KEY);
  },

  async getProjectStats(projectId: string): Promise<{
    totalMarkers: number;
    completedMarkers: number;
    problemsCount: number;
    plansCount: number;
  }> {
    const db = await getDatabase();
    
    const plansCount = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM plans WHERE project_id = ?",
      [projectId]
    );
    
    const totalMarkers = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE p.project_id = ?`,
      [projectId]
    );
    
    const completedMarkers = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE p.project_id = ? AND m.status_code = 'completed'`,
      [projectId]
    );
    
    const problemsCount = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE p.project_id = ? AND (m.status_code = 'issue' OR m.deviation_flag = 1)`,
      [projectId]
    );
    
    return {
      totalMarkers: totalMarkers?.count || 0,
      completedMarkers: completedMarkers?.count || 0,
      problemsCount: problemsCount?.count || 0,
      plansCount: plansCount?.count || 0,
    };
  },
};

export const plansService = {
  async getAll(projectId?: string): Promise<PlanSheet[]> {
    const db = await getDatabase();
    const query = projectId
      ? "SELECT * FROM plans WHERE project_id = ? ORDER BY updated_at DESC"
      : "SELECT * FROM plans ORDER BY updated_at DESC";
    const params = projectId ? [projectId] : [];
    
    const rows = await db.getAllAsync<{
      id: string;
      project_id: string | null;
      name: string;
      floor_name: string;
      revision: number;
      page_count: number;
      pdf_uri: string | null;
      image_uri: string | null;
      created_at: string;
      updated_at: string;
    }>(query, params);
    
    return rows.map((row) => ({
      id: row.id,
      projectId: row.project_id || undefined,
      name: row.name,
      floorName: row.floor_name,
      revision: row.revision,
      pageCount: row.page_count,
      pdfUri: row.pdf_uri || undefined,
      imageUri: row.image_uri || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async getById(id: string): Promise<PlanSheet | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      name: string;
      floor_name: string;
      revision: number;
      page_count: number;
      pdf_uri: string | null;
      image_uri: string | null;
      created_at: string;
      updated_at: string;
    }>("SELECT * FROM plans WHERE id = ?", [id]);
    
    if (!row) return null;
    
    return {
      id: row.id,
      name: row.name,
      floorName: row.floor_name,
      revision: row.revision,
      pageCount: row.page_count,
      pdfUri: row.pdf_uri || undefined,
      imageUri: row.image_uri || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async create(plan: Omit<PlanSheet, "id" | "createdAt" | "updatedAt"> & { pdfUri?: string; imageUri?: string; projectId?: string }): Promise<PlanSheet> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO plans (id, project_id, name, floor_name, revision, page_count, pdf_uri, image_uri, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, plan.projectId || null, plan.name, plan.floorName, plan.revision, plan.pageCount, plan.pdfUri || null, plan.imageUri || null, timestamp, timestamp]
    );
    
    await addLocalEvent("plan", id, "create", { ...plan, id });
    
    return {
      id,
      projectId: plan.projectId,
      name: plan.name,
      floorName: plan.floorName,
      revision: plan.revision,
      pageCount: plan.pageCount,
      pdfUri: plan.pdfUri,
      imageUri: plan.imageUri,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  },

  async update(id: string, updates: Partial<Omit<PlanSheet, "id" | "createdAt">>): Promise<void> {
    const db = await getDatabase();
    const timestamp = now();
    
    const setClause: string[] = ["updated_at = ?"];
    const values: (string | number | null)[] = [timestamp];
    
    if (updates.name !== undefined) {
      setClause.push("name = ?");
      values.push(updates.name);
    }
    if (updates.floorName !== undefined) {
      setClause.push("floor_name = ?");
      values.push(updates.floorName);
    }
    if (updates.revision !== undefined) {
      setClause.push("revision = ?");
      values.push(updates.revision);
    }
    if (updates.pageCount !== undefined) {
      setClause.push("page_count = ?");
      values.push(updates.pageCount);
    }
    if ((updates as any).pdfUri !== undefined) {
      setClause.push("pdf_uri = ?");
      values.push((updates as any).pdfUri);
    }
    
    values.push(id);
    
    await db.runAsync(`UPDATE plans SET ${setClause.join(", ")} WHERE id = ?`, values);
    await addLocalEvent("plan", id, "update", updates);
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM plans WHERE id = ?", [id]);
    await addLocalEvent("plan", id, "delete", { id });
  },
};

export const markersService = {
  async getByPlanId(planId: string, pageIndex?: number): Promise<Marker[]> {
    const db = await getDatabase();
    const query = pageIndex !== undefined
      ? "SELECT * FROM markers WHERE plan_id = ? AND page_index = ? ORDER BY created_at DESC"
      : "SELECT * FROM markers WHERE plan_id = ? ORDER BY created_at DESC";
    const params = pageIndex !== undefined ? [planId, pageIndex] : [planId];
    
    const rows = await db.getAllAsync<{
      id: string;
      plan_id: string;
      element_type_code: string;
      x: number;
      y: number;
      planned_x: number | null;
      planned_y: number | null;
      page_index: number;
      status_code: string;
      code_human: string;
      assigned_to_user_id: string | null;
      deviation_flag: number;
      deviation_note: string | null;
      notes: string | null;
      created_at: string;
      updated_at: string;
    }>(query, params);
    
    return rows.map((row) => ({
      id: row.id,
      planSheetId: row.plan_id,
      elementTypeCode: row.element_type_code,
      x: row.x,
      y: row.y,
      plannedX: row.planned_x ?? row.x,
      plannedY: row.planned_y ?? row.y,
      pageIndex: row.page_index,
      statusCode: row.status_code,
      codeHuman: row.code_human,
      assignedToUserId: row.assigned_to_user_id || undefined,
      deviationFlag: row.deviation_flag === 1,
      deviationNote: row.deviation_note || undefined,
      notes: row.notes || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async getById(id: string): Promise<Marker | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      plan_id: string;
      element_type_code: string;
      x: number;
      y: number;
      planned_x: number | null;
      planned_y: number | null;
      page_index: number;
      status_code: string;
      code_human: string;
      assigned_to_user_id: string | null;
      deviation_flag: number;
      deviation_note: string | null;
      notes: string | null;
      created_at: string;
      updated_at: string;
    }>("SELECT * FROM markers WHERE id = ?", [id]);
    
    if (!row) return null;
    
    return {
      id: row.id,
      planSheetId: row.plan_id,
      elementTypeCode: row.element_type_code,
      x: row.x,
      y: row.y,
      plannedX: row.planned_x ?? row.x,
      plannedY: row.planned_y ?? row.y,
      pageIndex: row.page_index,
      statusCode: row.status_code,
      codeHuman: row.code_human,
      assignedToUserId: row.assigned_to_user_id || undefined,
      deviationFlag: row.deviation_flag === 1,
      deviationNote: row.deviation_note || undefined,
      notes: row.notes || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async create(marker: Omit<Marker, "id" | "createdAt" | "updatedAt">): Promise<Marker> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO markers (id, plan_id, element_type_code, x, y, planned_x, planned_y, page_index, status_code, code_human, assigned_to_user_id, deviation_flag, deviation_note, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        marker.planSheetId,
        marker.elementTypeCode,
        marker.x,
        marker.y,
        marker.x,
        marker.y,
        marker.pageIndex,
        marker.statusCode,
        marker.codeHuman,
        marker.assignedToUserId || null,
        marker.deviationFlag ? 1 : 0,
        marker.deviationNote || null,
        marker.notes || null,
        timestamp,
        timestamp,
      ]
    );
    
    await addLocalEvent("marker", id, "create", { ...marker, id });
    
    return {
      ...marker,
      id,
      plannedX: marker.x,
      plannedY: marker.y,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  },

  async update(id: string, updates: Partial<Omit<Marker, "id" | "createdAt">>): Promise<void> {
    const db = await getDatabase();
    const timestamp = now();
    
    const setClause: string[] = ["updated_at = ?"];
    const values: (string | number | null)[] = [timestamp];
    
    if (updates.x !== undefined) {
      setClause.push("x = ?");
      values.push(updates.x);
    }
    if (updates.y !== undefined) {
      setClause.push("y = ?");
      values.push(updates.y);
    }
    if (updates.pageIndex !== undefined) {
      setClause.push("page_index = ?");
      values.push(updates.pageIndex);
    }
    if (updates.statusCode !== undefined) {
      setClause.push("status_code = ?");
      values.push(updates.statusCode);
    }
    if (updates.codeHuman !== undefined) {
      setClause.push("code_human = ?");
      values.push(updates.codeHuman);
    }
    if (updates.assignedToUserId !== undefined) {
      setClause.push("assigned_to_user_id = ?");
      values.push(updates.assignedToUserId || null);
    }
    if (updates.deviationFlag !== undefined) {
      setClause.push("deviation_flag = ?");
      values.push(updates.deviationFlag ? 1 : 0);
    }
    if (updates.deviationNote !== undefined) {
      setClause.push("deviation_note = ?");
      values.push(updates.deviationNote || null);
    }
    if (updates.notes !== undefined) {
      setClause.push("notes = ?");
      values.push(updates.notes || null);
    }
    
    values.push(id);
    
    await db.runAsync(`UPDATE markers SET ${setClause.join(", ")} WHERE id = ?`, values);
    await addLocalEvent("marker", id, "update", updates);
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM markers WHERE id = ?", [id]);
    await addLocalEvent("marker", id, "delete", { id });
  },

  async move(id: string, x: number, y: number): Promise<void> {
    await this.update(id, { x, y });
  },
};

export const markerPhotosService = {
  async getByMarkerId(markerId: string): Promise<MarkerPhoto[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      marker_id: string;
      uri: string;
      status_at_capture: string;
      caption: string | null;
      created_at: string;
    }>("SELECT * FROM marker_photos WHERE marker_id = ? ORDER BY created_at DESC", [markerId]);
    
    return rows.map((row) => ({
      id: row.id,
      markerId: row.marker_id,
      uri: row.uri,
      statusAtCapture: row.status_at_capture,
      caption: row.caption || undefined,
      createdAt: row.created_at,
    }));
  },

  async create(photo: Omit<MarkerPhoto, "id" | "createdAt">): Promise<MarkerPhoto> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO marker_photos (id, marker_id, uri, status_at_capture, caption, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, photo.markerId, photo.uri, photo.statusAtCapture, photo.caption || null, timestamp]
    );
    
    await addLocalEvent("marker_photo", id, "create", { ...photo, id });
    
    return {
      ...photo,
      id,
      createdAt: timestamp,
    };
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM marker_photos WHERE id = ?", [id]);
    await addLocalEvent("marker_photo", id, "delete", { id });
  },
};

export const problemsService = {
  async getAll(): Promise<Problem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      marker_id: string;
      element_type_code: string;
      floor_name: string;
      reason: string;
      created_at: string;
      resolved_at: string | null;
    }>("SELECT * FROM problems WHERE resolved_at IS NULL ORDER BY created_at DESC");
    
    return rows.map((row) => ({
      id: row.id,
      markerId: row.marker_id,
      elementTypeCode: row.element_type_code,
      floorName: row.floor_name,
      reason: row.reason as Problem["reason"],
      createdAt: row.created_at,
    }));
  },

  async getByMarkerId(markerId: string): Promise<Problem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      marker_id: string;
      element_type_code: string;
      floor_name: string;
      reason: string;
      created_at: string;
      resolved_at: string | null;
    }>("SELECT * FROM problems WHERE marker_id = ? ORDER BY created_at DESC", [markerId]);
    
    return rows.map((row) => ({
      id: row.id,
      markerId: row.marker_id,
      elementTypeCode: row.element_type_code,
      floorName: row.floor_name,
      reason: row.reason as Problem["reason"],
      createdAt: row.created_at,
    }));
  },

  async create(problem: Omit<Problem, "id" | "createdAt">): Promise<Problem> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO problems (id, marker_id, element_type_code, floor_name, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, problem.markerId, problem.elementTypeCode, problem.floorName, problem.reason, timestamp]
    );
    
    return {
      ...problem,
      id,
      createdAt: timestamp,
    };
  },

  async resolve(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("UPDATE problems SET resolved_at = ? WHERE id = ?", [now(), id]);
  },
};

export interface ProblemItem {
  markerId: string;
  markerCode: string;
  elementTypeCode: string;
  floorName: string;
  planId: string;
  reason: Problem["reason"];
}

export const dashboardService = {
  async getTodayStats(projectId?: string): Promise<{
    markersCreated: number;
    markersUpdated: number;
    markersCompleted: number;
  }> {
    const db = await getDatabase();
    const today = new Date().toISOString().split("T")[0];
    
    const projectFilter = projectId
      ? "AND m.plan_id IN (SELECT id FROM plans WHERE project_id = ?)"
      : "";
    const params = projectId ? [today, projectId] : [today];
    
    const created = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE DATE(m.created_at) = ? ${projectFilter}`,
      params
    );
    
    const updated = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE DATE(m.updated_at) = ? AND m.created_at != m.updated_at ${projectFilter}`,
      params
    );
    
    const completed = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE DATE(m.updated_at) = ? AND m.status_code = 'completed' ${projectFilter}`,
      params
    );
    
    return {
      markersCreated: created?.count || 0,
      markersUpdated: updated?.count || 0,
      markersCompleted: completed?.count || 0,
    };
  },

  async getWorkSummary(projectId?: string): Promise<{
    inProgress: number;
    needsTesting: number;
    problems: number;
    completed: number;
  }> {
    const db = await getDatabase();
    const projectFilter = projectId
      ? "AND m.plan_id IN (SELECT id FROM plans WHERE project_id = ?)"
      : "";
    const params = projectId ? [projectId] : [];
    
    const inProgress = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE m.status_code NOT IN ('planned', 'completed', 'tested', 'issue') ${projectFilter}`,
      params
    );
    
    const needsTesting = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE m.status_code IN ('installed', 'connected', 'configured', 'mounted', 'powered') ${projectFilter}`,
      params
    );
    
    const problems = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE (m.status_code = 'issue' OR m.deviation_flag = 1) ${projectFilter}`,
      params
    );
    
    const completed = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM markers m WHERE m.status_code = 'completed' ${projectFilter}`,
      params
    );
    
    return {
      inProgress: inProgress?.count || 0,
      needsTesting: needsTesting?.count || 0,
      problems: problems?.count || 0,
      completed: completed?.count || 0,
    };
  },

  async getUnresolvedProblemsCount(projectId?: string): Promise<number> {
    const db = await getDatabase();
    const projectFilter = projectId
      ? "AND marker_id IN (SELECT m.id FROM markers m INNER JOIN plans p ON m.plan_id = p.id WHERE p.project_id = ?)"
      : "";
    const params = projectId ? [projectId] : [];
    
    const result = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM problems WHERE resolved_at IS NULL ${projectFilter}`,
      params
    );
    return result?.count || 0;
  },

  async getRecentProblems(limit: number = 5): Promise<Problem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      marker_id: string;
      element_type_code: string;
      floor_name: string;
      reason: string;
      created_at: string;
    }>("SELECT * FROM problems WHERE resolved_at IS NULL ORDER BY created_at DESC LIMIT ?", [limit]);
    
    return rows.map((row) => ({
      id: row.id,
      markerId: row.marker_id,
      elementTypeCode: row.element_type_code,
      floorName: row.floor_name,
      reason: row.reason as Problem["reason"],
      createdAt: row.created_at,
    }));
  },

  async getMarkersWithProblems(projectId?: string): Promise<ProblemItem[]> {
    const db = await getDatabase();
    const problems: ProblemItem[] = [];
    const projectFilter = projectId ? "AND p.project_id = ?" : "";
    const params = projectId ? [projectId] : [];

    const notCompleted = await db.getAllAsync<{
      id: string;
      code_human: string;
      element_type_code: string;
      plan_id: string;
    }>(
      `SELECT m.id, m.code_human, m.element_type_code, m.plan_id
       FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE m.status_code != 'completed' AND m.status_code != 'issue' ${projectFilter}`,
      params
    );

    for (const row of notCompleted) {
      const plan = await plansService.getById(row.plan_id);
      problems.push({
        markerId: row.id,
        markerCode: row.code_human,
        elementTypeCode: row.element_type_code,
        floorName: plan?.floorName || "",
        planId: row.plan_id,
        reason: "not_completed",
      });
    }

    const withDeviation = await db.getAllAsync<{
      id: string;
      code_human: string;
      element_type_code: string;
      plan_id: string;
    }>(
      `SELECT m.id, m.code_human, m.element_type_code, m.plan_id
       FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE m.deviation_flag = 1 ${projectFilter}`,
      params
    );

    for (const row of withDeviation) {
      if (!problems.find((p) => p.markerId === row.id && p.reason === "deviation")) {
        const plan = await plansService.getById(row.plan_id);
        problems.push({
          markerId: row.id,
          markerCode: row.code_human,
          elementTypeCode: row.element_type_code,
          floorName: plan?.floorName || "",
          planId: row.plan_id,
          reason: "deviation",
        });
      }
    }

    const missingPhoto = await db.getAllAsync<{
      id: string;
      code_human: string;
      element_type_code: string;
      plan_id: string;
    }>(
      `SELECT m.id, m.code_human, m.element_type_code, m.plan_id
       FROM markers m
       INNER JOIN plans p ON m.plan_id = p.id
       WHERE m.status_code = 'completed'
       AND m.id NOT IN (SELECT marker_id FROM marker_photos) ${projectFilter}`,
      params
    );

    for (const row of missingPhoto) {
      if (!problems.find((p) => p.markerId === row.id && p.reason === "missing_photo")) {
        const plan = await plansService.getById(row.plan_id);
        problems.push({
          markerId: row.id,
          markerCode: row.code_human,
          elementTypeCode: row.element_type_code,
          floorName: plan?.floorName || "",
          planId: row.plan_id,
          reason: "missing_photo",
        });
      }
    }

    return problems;
  },

  async getProblemsByFilter(filter: Problem["reason"], projectId?: string): Promise<ProblemItem[]> {
    const allProblems = await this.getMarkersWithProblems(projectId);
    return allProblems.filter((p) => p.reason === filter);
  },
};

// Team Members Types
export interface TeamMember {
  id: string;
  projectId: string;
  email: string;
  name: string;
  role: "OWNER_ADMIN" | "FOREMAN" | "WORKER" | "VIEWER";
  createdAt: string;
  updatedAt: string;
}

export const teamMembersService = {
  async getAll(projectId: string): Promise<TeamMember[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      project_id: string;
      email: string;
      name: string;
      role: string;
      created_at: string;
      updated_at: string;
    }>(
      "SELECT * FROM team_members WHERE project_id = ? ORDER BY created_at ASC",
      [projectId]
    );
    
    return rows.map((row) => ({
      id: row.id,
      projectId: row.project_id,
      email: row.email,
      name: row.name,
      role: row.role as TeamMember["role"],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async getById(id: string): Promise<TeamMember | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      project_id: string;
      email: string;
      name: string;
      role: string;
      created_at: string;
      updated_at: string;
    }>("SELECT * FROM team_members WHERE id = ?", [id]);
    
    if (!row) return null;
    
    return {
      id: row.id,
      projectId: row.project_id,
      email: row.email,
      name: row.name,
      role: row.role as TeamMember["role"],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async getByEmail(projectId: string, email: string): Promise<TeamMember | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      project_id: string;
      email: string;
      name: string;
      role: string;
      created_at: string;
      updated_at: string;
    }>(
      "SELECT * FROM team_members WHERE project_id = ? AND email = ?",
      [projectId, email.toLowerCase()]
    );
    
    if (!row) return null;
    
    return {
      id: row.id,
      projectId: row.project_id,
      email: row.email,
      name: row.name,
      role: row.role as TeamMember["role"],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  },

  async create(data: {
    projectId: string;
    email: string;
    name: string;
    role: TeamMember["role"];
  }): Promise<TeamMember> {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO team_members (id, project_id, email, name, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.projectId, data.email.toLowerCase(), data.name, data.role, timestamp, timestamp]
    );
    
    return {
      id,
      projectId: data.projectId,
      email: data.email.toLowerCase(),
      name: data.name,
      role: data.role,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  },

  async update(id: string, data: {
    name?: string;
    role?: TeamMember["role"];
  }): Promise<void> {
    const db = await getDatabase();
    const updates: string[] = [];
    const values: (string)[] = [];
    
    if (data.name !== undefined) {
      updates.push("name = ?");
      values.push(data.name);
    }
    if (data.role !== undefined) {
      updates.push("role = ?");
      values.push(data.role);
    }
    
    if (updates.length === 0) return;
    
    updates.push("updated_at = ?");
    values.push(now());
    values.push(id);
    
    await db.runAsync(
      `UPDATE team_members SET ${updates.join(", ")} WHERE id = ?`,
      values
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM team_members WHERE id = ?", [id]);
  },

  async deleteByProject(projectId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM team_members WHERE project_id = ?", [projectId]);
  },
};

const addLocalEvent = async (
  entityType: LocalEvent["entityType"],
  entityId: string,
  action: LocalEvent["action"],
  payload: Record<string, unknown>
): Promise<void> => {
  try {
    const db = await getDatabase();
    const id = generateId();
    const timestamp = now();
    
    await db.runAsync(
      `INSERT INTO local_events (id, entity_type, entity_id, action, payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, entityType, entityId, action, JSON.stringify(payload), timestamp]
    );
  } catch (error) {
    console.error("Failed to add local event:", error);
  }
};

export const localEventsService = {
  async getUnsynced(): Promise<LocalEvent[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      entity_type: string;
      entity_id: string;
      action: string;
      payload: string;
      created_at: string;
      synced_at: string | null;
    }>("SELECT * FROM local_events WHERE synced_at IS NULL ORDER BY created_at ASC");
    
    return rows.map((row) => ({
      id: row.id,
      entityType: row.entity_type as LocalEvent["entityType"],
      entityId: row.entity_id,
      action: row.action as LocalEvent["action"],
      payload: row.payload,
      createdAt: row.created_at,
      syncedAt: row.synced_at || undefined,
    }));
  },

  async markSynced(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("UPDATE local_events SET synced_at = ? WHERE id = ?", [now(), id]);
  },

  async clearSynced(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM local_events WHERE synced_at IS NOT NULL");
  },
};
