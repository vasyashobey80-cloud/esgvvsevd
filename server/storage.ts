import {
  users,
  sessions,
  projects,
  projectMembers,
  planSheets,
  markers,
  photos,
  problems,
  syncEvents,
  auditLogs,
  invitations,
  type User,
  type InsertUser,
  type Project,
  type InsertProject,
  type ProjectMember,
  type PlanSheet,
  type InsertPlanSheet,
  type Marker,
  type InsertMarker,
  type Photo,
  type InsertPhoto,
  type Problem,
  type InsertProblem,
  type SyncEvent,
  type InsertSyncEvent,
  type AuditLog,
  type InsertAuditLog,
  type Invitation,
  type InsertInvitation,
  type Session,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, gt, lt, or, sql, inArray, isNull } from "drizzle-orm";
import { randomBytes } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;

  // Sessions
  createSession(userId: string, userAgent?: string, ipAddress?: string): Promise<Session>;
  getSession(id: string): Promise<Session | undefined>;
  deleteSession(id: string): Promise<void>;
  deleteExpiredSessions(): Promise<void>;

  // Projects
  getProject(id: string): Promise<Project | undefined>;
  getProjectsForUser(userId: string): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<void>;

  // Project Members
  getProjectMembers(projectId: string): Promise<(ProjectMember & { user: User })[]>;
  addProjectMember(projectId: string, userId: string, role: string, invitedById?: string): Promise<ProjectMember>;
  updateProjectMemberRole(projectId: string, userId: string, role: string): Promise<ProjectMember | undefined>;
  removeProjectMember(projectId: string, userId: string): Promise<void>;
  isProjectMember(projectId: string, userId: string): Promise<boolean>;
  getProjectMemberRole(projectId: string, userId: string): Promise<string | undefined>;

  // Plan Sheets
  getPlanSheet(id: string): Promise<PlanSheet | undefined>;
  getPlanSheetsForProject(projectId: string): Promise<PlanSheet[]>;
  createPlanSheet(planSheet: InsertPlanSheet): Promise<PlanSheet>;
  updatePlanSheet(id: string, updates: Partial<PlanSheet>): Promise<PlanSheet | undefined>;
  deletePlanSheet(id: string): Promise<void>;

  // Markers
  getMarker(id: string): Promise<Marker | undefined>;
  getMarkersForPlanSheet(planSheetId: string): Promise<Marker[]>;
  getMarkersForProject(projectId: string): Promise<Marker[]>;
  createMarker(marker: InsertMarker): Promise<Marker>;
  updateMarker(id: string, updates: Partial<Marker>, modifiedById?: string): Promise<Marker | undefined>;
  deleteMarker(id: string): Promise<void>;
  batchUpdateMarkers(ids: string[], updates: Partial<Marker>, modifiedById?: string): Promise<Marker[]>;

  // Photos
  getPhoto(id: string): Promise<Photo | undefined>;
  getPhotosForMarker(markerId: string): Promise<Photo[]>;
  createPhoto(photo: InsertPhoto): Promise<Photo>;
  deletePhoto(id: string): Promise<void>;

  // Problems
  getProblem(id: string): Promise<Problem | undefined>;
  getProblemsForProject(projectId: string): Promise<Problem[]>;
  getProblemsForMarker(markerId: string): Promise<Problem[]>;
  createProblem(problem: InsertProblem): Promise<Problem>;
  updateProblem(id: string, updates: Partial<Problem>): Promise<Problem | undefined>;
  deleteProblem(id: string): Promise<void>;

  // Sync Events
  createSyncEvent(event: InsertSyncEvent): Promise<SyncEvent>;
  getSyncEventsForUser(userId: string, since?: Date): Promise<SyncEvent[]>;
  getSyncEventsForProject(projectId: string, since?: Date): Promise<SyncEvent[]>;
  markSyncEventProcessed(id: string): Promise<void>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogsForProject(projectId: string, limit?: number): Promise<AuditLog[]>;

  // Invitations
  createInvitation(invitation: InsertInvitation): Promise<Invitation>;
  getInvitationByToken(token: string): Promise<Invitation | undefined>;
  acceptInvitation(token: string, userId: string): Promise<void>;
  deleteExpiredInvitations(): Promise<void>;

  // Stats
  getProjectStats(projectId: string): Promise<{
    totalMarkers: number;
    completedMarkers: number;
    problemsCount: number;
    plansCount: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // =========================================================================
  // USERS
  // =========================================================================

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        email: insertUser.email.toLowerCase(),
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // =========================================================================
  // SESSIONS
  // =========================================================================

  async createSession(userId: string, userAgent?: string, ipAddress?: string): Promise<Session> {
    const sessionId = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    const [session] = await db
      .insert(sessions)
      .values({
        id: sessionId,
        userId,
        expiresAt,
        userAgent,
        ipAddress,
      })
      .returning();

    return session;
  }

  async getSession(id: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())));
    return session || undefined;
  }

  async deleteSession(id: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.id, id));
  }

  async deleteExpiredSessions(): Promise<void> {
    await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }

  // =========================================================================
  // PROJECTS
  // =========================================================================

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project || undefined;
  }

  async getProjectsForUser(userId: string): Promise<Project[]> {
    const memberProjects = await db
      .select({ project: projects })
      .from(projectMembers)
      .innerJoin(projects, eq(projectMembers.projectId, projects.id))
      .where(eq(projectMembers.userId, userId))
      .orderBy(desc(projects.updatedAt));

    return memberProjects.map((mp) => mp.project);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const [project] = await db
      .insert(projects)
      .values(insertProject)
      .returning();

    // Add creator as OWNER_ADMIN
    if (insertProject.createdById) {
      await this.addProjectMember(project.id, insertProject.createdById, "OWNER_ADMIN");
    }

    return project;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    const [project] = await db
      .update(projects)
      .set({
        ...updates,
        version: sql`${projects.version} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();
    return project || undefined;
  }

  async deleteProject(id: string): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // =========================================================================
  // PROJECT MEMBERS
  // =========================================================================

  async getProjectMembers(projectId: string): Promise<(ProjectMember & { user: User })[]> {
    const members = await db
      .select({
        member: projectMembers,
        user: users,
      })
      .from(projectMembers)
      .innerJoin(users, eq(projectMembers.userId, users.id))
      .where(eq(projectMembers.projectId, projectId));

    return members.map((m) => ({ ...m.member, user: m.user }));
  }

  async addProjectMember(
    projectId: string,
    userId: string,
    role: string,
    invitedById?: string
  ): Promise<ProjectMember> {
    const [member] = await db
      .insert(projectMembers)
      .values({
        projectId,
        userId,
        role,
        invitedById,
        acceptedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [projectMembers.projectId, projectMembers.userId],
        set: { role, acceptedAt: new Date() },
      })
      .returning();

    return member;
  }

  async updateProjectMemberRole(
    projectId: string,
    userId: string,
    role: string
  ): Promise<ProjectMember | undefined> {
    const [member] = await db
      .update(projectMembers)
      .set({ role })
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      )
      .returning();
    return member || undefined;
  }

  async removeProjectMember(projectId: string, userId: string): Promise<void> {
    await db
      .delete(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
  }

  async isProjectMember(projectId: string, userId: string): Promise<boolean> {
    const [member] = await db
      .select({ id: projectMembers.id })
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
    return !!member;
  }

  async getProjectMemberRole(projectId: string, userId: string): Promise<string | undefined> {
    const [member] = await db
      .select({ role: projectMembers.role })
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
    return member?.role;
  }

  // =========================================================================
  // PLAN SHEETS
  // =========================================================================

  async getPlanSheet(id: string): Promise<PlanSheet | undefined> {
    const [planSheet] = await db.select().from(planSheets).where(eq(planSheets.id, id));
    return planSheet || undefined;
  }

  async getPlanSheetsForProject(projectId: string): Promise<PlanSheet[]> {
    return db
      .select()
      .from(planSheets)
      .where(and(eq(planSheets.projectId, projectId), eq(planSheets.isArchived, false)))
      .orderBy(asc(planSheets.floorName), asc(planSheets.name));
  }

  async createPlanSheet(insertPlanSheet: InsertPlanSheet): Promise<PlanSheet> {
    const [planSheet] = await db
      .insert(planSheets)
      .values(insertPlanSheet)
      .returning();
    return planSheet;
  }

  async updatePlanSheet(id: string, updates: Partial<PlanSheet>): Promise<PlanSheet | undefined> {
    const [planSheet] = await db
      .update(planSheets)
      .set({
        ...updates,
        version: sql`${planSheets.version} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(planSheets.id, id))
      .returning();
    return planSheet || undefined;
  }

  async deletePlanSheet(id: string): Promise<void> {
    await db.delete(planSheets).where(eq(planSheets.id, id));
  }

  // =========================================================================
  // MARKERS
  // =========================================================================

  async getMarker(id: string): Promise<Marker | undefined> {
    const [marker] = await db.select().from(markers).where(eq(markers.id, id));
    return marker || undefined;
  }

  async getMarkersForPlanSheet(planSheetId: string): Promise<Marker[]> {
    return db
      .select()
      .from(markers)
      .where(eq(markers.planSheetId, planSheetId))
      .orderBy(asc(markers.createdAt));
  }

  async getMarkersForProject(projectId: string): Promise<Marker[]> {
    return db
      .select({ marker: markers })
      .from(markers)
      .innerJoin(planSheets, eq(markers.planSheetId, planSheets.id))
      .where(eq(planSheets.projectId, projectId))
      .orderBy(asc(markers.createdAt))
      .then((rows) => rows.map((r) => r.marker));
  }

  async createMarker(insertMarker: InsertMarker): Promise<Marker> {
    const [marker] = await db.insert(markers).values(insertMarker).returning();
    return marker;
  }

  async updateMarker(
    id: string,
    updates: Partial<Marker>,
    modifiedById?: string
  ): Promise<Marker | undefined> {
    const [marker] = await db
      .update(markers)
      .set({
        ...updates,
        lastModifiedById: modifiedById,
        version: sql`${markers.version} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(markers.id, id))
      .returning();
    return marker || undefined;
  }

  async deleteMarker(id: string): Promise<void> {
    await db.delete(markers).where(eq(markers.id, id));
  }

  async batchUpdateMarkers(
    ids: string[],
    updates: Partial<Marker>,
    modifiedById?: string
  ): Promise<Marker[]> {
    if (ids.length === 0) return [];

    const updatedMarkers = await db
      .update(markers)
      .set({
        ...updates,
        lastModifiedById: modifiedById,
        version: sql`${markers.version} + 1`,
        updatedAt: new Date(),
      })
      .where(inArray(markers.id, ids))
      .returning();

    return updatedMarkers;
  }

  // =========================================================================
  // PHOTOS
  // =========================================================================

  async getPhoto(id: string): Promise<Photo | undefined> {
    const [photo] = await db.select().from(photos).where(eq(photos.id, id));
    return photo || undefined;
  }

  async getPhotosForMarker(markerId: string): Promise<Photo[]> {
    return db
      .select()
      .from(photos)
      .where(eq(photos.markerId, markerId))
      .orderBy(desc(photos.createdAt));
  }

  async createPhoto(insertPhoto: InsertPhoto): Promise<Photo> {
    const [photo] = await db.insert(photos).values(insertPhoto).returning();
    return photo;
  }

  async deletePhoto(id: string): Promise<void> {
    await db.delete(photos).where(eq(photos.id, id));
  }

  // =========================================================================
  // PROBLEMS
  // =========================================================================

  async getProblem(id: string): Promise<Problem | undefined> {
    const [problem] = await db.select().from(problems).where(eq(problems.id, id));
    return problem || undefined;
  }

  async getProblemsForProject(projectId: string): Promise<Problem[]> {
    return db
      .select()
      .from(problems)
      .where(eq(problems.projectId, projectId))
      .orderBy(desc(problems.createdAt));
  }

  async getProblemsForMarker(markerId: string): Promise<Problem[]> {
    return db
      .select()
      .from(problems)
      .where(eq(problems.markerId, markerId))
      .orderBy(desc(problems.createdAt));
  }

  async createProblem(insertProblem: InsertProblem): Promise<Problem> {
    const [problem] = await db.insert(problems).values(insertProblem).returning();
    return problem;
  }

  async updateProblem(id: string, updates: Partial<Problem>): Promise<Problem | undefined> {
    const [problem] = await db
      .update(problems)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(problems.id, id))
      .returning();
    return problem || undefined;
  }

  async deleteProblem(id: string): Promise<void> {
    await db.delete(problems).where(eq(problems.id, id));
  }

  // =========================================================================
  // SYNC EVENTS
  // =========================================================================

  async createSyncEvent(insertEvent: InsertSyncEvent): Promise<SyncEvent> {
    const [event] = await db.insert(syncEvents).values(insertEvent).returning();
    return event;
  }

  async getSyncEventsForUser(userId: string, since?: Date): Promise<SyncEvent[]> {
    const conditions = [eq(syncEvents.userId, userId)];
    if (since) {
      conditions.push(gt(syncEvents.serverTimestamp, since));
    }

    return db
      .select()
      .from(syncEvents)
      .where(and(...conditions))
      .orderBy(asc(syncEvents.serverTimestamp));
  }

  async getSyncEventsForProject(projectId: string, since?: Date): Promise<SyncEvent[]> {
    const conditions = [eq(syncEvents.projectId, projectId)];
    if (since) {
      conditions.push(gt(syncEvents.serverTimestamp, since));
    }

    return db
      .select()
      .from(syncEvents)
      .where(and(...conditions))
      .orderBy(asc(syncEvents.serverTimestamp));
  }

  async markSyncEventProcessed(id: string): Promise<void> {
    await db
      .update(syncEvents)
      .set({ isProcessed: true })
      .where(eq(syncEvents.id, id));
  }

  // =========================================================================
  // AUDIT LOGS
  // =========================================================================

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(insertLog).returning();
    return log;
  }

  async getAuditLogsForProject(projectId: string, limit: number = 100): Promise<AuditLog[]> {
    return db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.projectId, projectId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  // =========================================================================
  // INVITATIONS
  // =========================================================================

  async createInvitation(insertInvitation: InsertInvitation): Promise<Invitation> {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const [invitation] = await db
      .insert(invitations)
      .values({
        ...insertInvitation,
        token,
        expiresAt,
      })
      .returning();

    return invitation;
  }

  async getInvitationByToken(token: string): Promise<Invitation | undefined> {
    const [invitation] = await db
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.token, token),
          gt(invitations.expiresAt, new Date()),
          isNull(invitations.acceptedAt)
        )
      );
    return invitation || undefined;
  }

  async acceptInvitation(token: string, userId: string): Promise<void> {
    const invitation = await this.getInvitationByToken(token);
    if (!invitation) {
      throw new Error("Invalid or expired invitation");
    }

    await this.addProjectMember(
      invitation.projectId,
      userId,
      invitation.role,
      invitation.invitedById
    );

    await db
      .update(invitations)
      .set({ acceptedAt: new Date() })
      .where(eq(invitations.token, token));
  }

  async deleteExpiredInvitations(): Promise<void> {
    await db.delete(invitations).where(lt(invitations.expiresAt, new Date()));
  }

  // =========================================================================
  // STATS
  // =========================================================================

  async getProjectStats(projectId: string): Promise<{
    totalMarkers: number;
    completedMarkers: number;
    problemsCount: number;
    plansCount: number;
  }> {
    const [markerStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`sum(case when ${markers.statusCode} = 'completed' then 1 else 0 end)::int`,
      })
      .from(markers)
      .innerJoin(planSheets, eq(markers.planSheetId, planSheets.id))
      .where(eq(planSheets.projectId, projectId));

    const [problemStats] = await db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(problems)
      .where(
        and(
          eq(problems.projectId, projectId),
          or(eq(problems.status, "open"), eq(problems.status, "in_progress"))
        )
      );

    const [planStats] = await db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(planSheets)
      .where(and(eq(planSheets.projectId, projectId), eq(planSheets.isArchived, false)));

    return {
      totalMarkers: markerStats?.total || 0,
      completedMarkers: markerStats?.completed || 0,
      problemsCount: problemStats?.count || 0,
      plansCount: planStats?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
