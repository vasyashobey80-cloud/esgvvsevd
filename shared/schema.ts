import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  real,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// USERS & AUTHENTICATION
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    avatarUrl: text("avatar_url"),
    preferredLanguage: varchar("preferred_language", { length: 5 }).default("en"),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    userAgent: text("user_agent"),
    ipAddress: varchar("ip_address", { length: 45 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ]
);

// ============================================================================
// PROJECTS
// ============================================================================

export const projects = pgTable(
  "projects",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    address: text("address"),
    description: text("description"),
    clientName: text("client_name"),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    status: varchar("status", { length: 20 }).default("active").notNull(),
    createdById: varchar("created_by_id", { length: 36 })
      .references(() => users.id),
    version: integer("version").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("projects_status_idx").on(table.status),
    index("projects_created_by_idx").on(table.createdById),
  ]
);

// ============================================================================
// TEAM MEMBERS (Project Access)
// ============================================================================

export const projectMembers = pgTable(
  "project_members",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 })
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 20 }).notNull().default("WORKER"),
    invitedById: varchar("invited_by_id", { length: 36 })
      .references(() => users.id),
    invitedAt: timestamp("invited_at").defaultNow().notNull(),
    acceptedAt: timestamp("accepted_at"),
  },
  (table) => [
    index("project_members_project_idx").on(table.projectId),
    index("project_members_user_idx").on(table.userId),
    uniqueIndex("project_members_unique").on(table.projectId, table.userId),
  ]
);

// ============================================================================
// PLAN SHEETS
// ============================================================================

export const planSheets = pgTable(
  "plan_sheets",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 })
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    floorName: text("floor_name").notNull(),
    revision: integer("revision").default(1).notNull(),
    pageCount: integer("page_count").default(1).notNull(),
    fileUrl: text("file_url"),
    thumbnailUrl: text("thumbnail_url"),
    fileSize: integer("file_size"),
    mimeType: varchar("mime_type", { length: 100 }),
    width: integer("width"),
    height: integer("height"),
    version: integer("version").default(1).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    uploadedById: varchar("uploaded_by_id", { length: 36 })
      .references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("plan_sheets_project_idx").on(table.projectId),
    index("plan_sheets_floor_idx").on(table.floorName),
  ]
);

// ============================================================================
// MARKERS
// ============================================================================

export const markers = pgTable(
  "markers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    planSheetId: varchar("plan_sheet_id", { length: 36 })
      .notNull()
      .references(() => planSheets.id, { onDelete: "cascade" }),
    elementTypeCode: varchar("element_type_code", { length: 50 }).notNull(),
    x: real("x").notNull(),
    y: real("y").notNull(),
    plannedX: real("planned_x"),
    plannedY: real("planned_y"),
    pageIndex: integer("page_index").default(0).notNull(),
    statusCode: varchar("status_code", { length: 50 }).notNull().default("planned"),
    codeHuman: varchar("code_human", { length: 50 }).notNull(),
    assignedToUserId: varchar("assigned_to_user_id", { length: 36 })
      .references(() => users.id),
    deviationFlag: boolean("deviation_flag").default(false).notNull(),
    deviationNote: text("deviation_note"),
    notes: text("notes"),
    version: integer("version").default(1).notNull(),
    createdById: varchar("created_by_id", { length: 36 })
      .references(() => users.id),
    lastModifiedById: varchar("last_modified_by_id", { length: 36 })
      .references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("markers_plan_sheet_idx").on(table.planSheetId),
    index("markers_status_idx").on(table.statusCode),
    index("markers_element_type_idx").on(table.elementTypeCode),
    index("markers_assigned_idx").on(table.assignedToUserId),
    index("markers_page_idx").on(table.planSheetId, table.pageIndex),
  ]
);

// ============================================================================
// PHOTOS
// ============================================================================

export const photos = pgTable(
  "photos",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    markerId: varchar("marker_id", { length: 36 })
      .notNull()
      .references(() => markers.id, { onDelete: "cascade" }),
    fileUrl: text("file_url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    blurhash: varchar("blurhash", { length: 100 }),
    caption: text("caption"),
    fileSize: integer("file_size"),
    width: integer("width"),
    height: integer("height"),
    mimeType: varchar("mime_type", { length: 100 }),
    takenAt: timestamp("taken_at"),
    latitude: real("latitude"),
    longitude: real("longitude"),
    uploadedById: varchar("uploaded_by_id", { length: 36 })
      .references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("photos_marker_idx").on(table.markerId),
  ]
);

// ============================================================================
// PROBLEMS / ISSUES
// ============================================================================

export const problems = pgTable(
  "problems",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 })
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    markerId: varchar("marker_id", { length: 36 })
      .references(() => markers.id, { onDelete: "set null" }),
    planSheetId: varchar("plan_sheet_id", { length: 36 })
      .references(() => planSheets.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    reason: varchar("reason", { length: 50 }).notNull(),
    priority: varchar("priority", { length: 20 }).default("medium").notNull(),
    status: varchar("status", { length: 20 }).default("open").notNull(),
    assignedToUserId: varchar("assigned_to_user_id", { length: 36 })
      .references(() => users.id),
    dueDate: timestamp("due_date"),
    resolvedAt: timestamp("resolved_at"),
    resolvedById: varchar("resolved_by_id", { length: 36 })
      .references(() => users.id),
    createdById: varchar("created_by_id", { length: 36 })
      .references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("problems_project_idx").on(table.projectId),
    index("problems_marker_idx").on(table.markerId),
    index("problems_status_idx").on(table.status),
    index("problems_assigned_idx").on(table.assignedToUserId),
  ]
);

// ============================================================================
// SYNC EVENTS (Offline Queue)
// ============================================================================

export const syncEvents = pgTable(
  "sync_events",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: varchar("project_id", { length: 36 })
      .references(() => projects.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: varchar("entity_id", { length: 36 }).notNull(),
    action: varchar("action", { length: 20 }).notNull(),
    payload: jsonb("payload"),
    clientTimestamp: timestamp("client_timestamp").notNull(),
    serverTimestamp: timestamp("server_timestamp").defaultNow().notNull(),
    isProcessed: boolean("is_processed").default(false).notNull(),
    conflictResolution: varchar("conflict_resolution", { length: 50 }),
  },
  (table) => [
    index("sync_events_user_idx").on(table.userId),
    index("sync_events_project_idx").on(table.projectId),
    index("sync_events_entity_idx").on(table.entityType, table.entityId),
    index("sync_events_processed_idx").on(table.isProcessed),
  ]
);

// ============================================================================
// AUDIT LOG
// ============================================================================

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id", { length: 36 })
      .references(() => users.id),
    projectId: varchar("project_id", { length: 36 })
      .references(() => projects.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: varchar("entity_id", { length: 36 }),
    action: varchar("action", { length: 50 }).notNull(),
    previousValues: jsonb("previous_values"),
    newValues: jsonb("new_values"),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_user_idx").on(table.userId),
    index("audit_logs_project_idx").on(table.projectId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_idx").on(table.createdAt),
  ]
);

// ============================================================================
// INVITATIONS (Pending Team Invites)
// ============================================================================

export const invitations = pgTable(
  "invitations",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    projectId: varchar("project_id", { length: 36 })
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: varchar("role", { length: 20 }).notNull().default("WORKER"),
    token: varchar("token", { length: 64 }).notNull().unique(),
    invitedById: varchar("invited_by_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("invitations_project_idx").on(table.projectId),
    index("invitations_email_idx").on(table.email),
    uniqueIndex("invitations_token_idx").on(table.token),
  ]
);

// ============================================================================
// RELATIONS
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  projectMembers: many(projectMembers),
  createdProjects: many(projects),
  assignedMarkers: many(markers),
  uploadedPhotos: many(photos),
  problems: many(problems),
  syncEvents: many(syncEvents),
  auditLogs: many(auditLogs),
  sentInvitations: many(invitations),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [projects.createdById],
    references: [users.id],
  }),
  members: many(projectMembers),
  planSheets: many(planSheets),
  problems: many(problems),
  syncEvents: many(syncEvents),
  auditLogs: many(auditLogs),
  invitations: many(invitations),
}));

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id],
  }),
  invitedBy: one(users, {
    fields: [projectMembers.invitedById],
    references: [users.id],
  }),
}));

export const planSheetsRelations = relations(planSheets, ({ one, many }) => ({
  project: one(projects, {
    fields: [planSheets.projectId],
    references: [projects.id],
  }),
  uploadedBy: one(users, {
    fields: [planSheets.uploadedById],
    references: [users.id],
  }),
  markers: many(markers),
  problems: many(problems),
}));

export const markersRelations = relations(markers, ({ one, many }) => ({
  planSheet: one(planSheets, {
    fields: [markers.planSheetId],
    references: [planSheets.id],
  }),
  assignedTo: one(users, {
    fields: [markers.assignedToUserId],
    references: [users.id],
  }),
  createdBy: one(users, {
    fields: [markers.createdById],
    references: [users.id],
  }),
  lastModifiedBy: one(users, {
    fields: [markers.lastModifiedById],
    references: [users.id],
  }),
  photos: many(photos),
  problems: many(problems),
}));

export const photosRelations = relations(photos, ({ one }) => ({
  marker: one(markers, {
    fields: [photos.markerId],
    references: [markers.id],
  }),
  uploadedBy: one(users, {
    fields: [photos.uploadedById],
    references: [users.id],
  }),
}));

export const problemsRelations = relations(problems, ({ one }) => ({
  project: one(projects, {
    fields: [problems.projectId],
    references: [projects.id],
  }),
  marker: one(markers, {
    fields: [problems.markerId],
    references: [markers.id],
  }),
  planSheet: one(planSheets, {
    fields: [problems.planSheetId],
    references: [planSheets.id],
  }),
  assignedTo: one(users, {
    fields: [problems.assignedToUserId],
    references: [users.id],
  }),
  resolvedBy: one(users, {
    fields: [problems.resolvedById],
    references: [users.id],
  }),
  createdBy: one(users, {
    fields: [problems.createdById],
    references: [users.id],
  }),
}));

export const syncEventsRelations = relations(syncEvents, ({ one }) => ({
  user: one(users, {
    fields: [syncEvents.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [syncEvents.projectId],
    references: [projects.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [auditLogs.projectId],
    references: [projects.id],
  }),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  project: one(projects, {
    fields: [invitations.projectId],
    references: [projects.id],
  }),
  invitedBy: one(users, {
    fields: [invitations.invitedById],
    references: [users.id],
  }),
}));

// ============================================================================
// ZOD SCHEMAS
// ============================================================================

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
});

export const selectUserSchema = createSelectSchema(users);

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
});

export const selectProjectSchema = createSelectSchema(projects);

export const insertPlanSheetSchema = createInsertSchema(planSheets).omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
});

export const selectPlanSheetSchema = createSelectSchema(planSheets);

export const insertMarkerSchema = createInsertSchema(markers).omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
});

export const selectMarkerSchema = createSelectSchema(markers);

export const insertPhotoSchema = createInsertSchema(photos).omit({
  id: true,
  createdAt: true,
});

export const selectPhotoSchema = createSelectSchema(photos);

export const insertProblemSchema = createInsertSchema(problems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectProblemSchema = createSelectSchema(problems);

export const insertSyncEventSchema = createInsertSchema(syncEvents).omit({
  id: true,
  serverTimestamp: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertInvitationSchema = createInsertSchema(invitations).omit({
  id: true,
  createdAt: true,
  acceptedAt: true,
});

// ============================================================================
// TYPES
// ============================================================================

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type ProjectMember = typeof projectMembers.$inferSelect;
export type PlanSheet = typeof planSheets.$inferSelect;
export type InsertPlanSheet = z.infer<typeof insertPlanSheetSchema>;
export type Marker = typeof markers.$inferSelect;
export type InsertMarker = z.infer<typeof insertMarkerSchema>;
export type Photo = typeof photos.$inferSelect;
export type InsertPhoto = z.infer<typeof insertPhotoSchema>;
export type Problem = typeof problems.$inferSelect;
export type InsertProblem = z.infer<typeof insertProblemSchema>;
export type SyncEvent = typeof syncEvents.$inferSelect;
export type InsertSyncEvent = z.infer<typeof insertSyncEventSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = z.infer<typeof insertInvitationSchema>;
export type Session = typeof sessions.$inferSelect;

// Role types
export type TeamRole = "OWNER_ADMIN" | "FOREMAN" | "WORKER" | "VIEWER";
export type ProjectStatus = "active" | "completed" | "archived";
export type ProblemStatus = "open" | "in_progress" | "resolved" | "closed";
export type ProblemPriority = "low" | "medium" | "high" | "critical";
