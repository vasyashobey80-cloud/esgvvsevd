import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";
import { imageTileProcessor } from "./image-processor";
import { z } from "zod";
import * as bcrypt from "bcryptjs";
import * as fs from "fs";
import * as path from "path";
import multer from "multer";
import {
  insertProjectSchema,
  insertPlanSheetSchema,
  insertMarkerSchema,
  insertPhotoSchema,
  insertProblemSchema,
} from "@shared/schema";

// ============================================================================
// MIDDLEWARE
// ============================================================================

interface AuthenticatedRequest extends Request {
  userId?: string;
  sessionId?: string;
}

async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const sessionId = req.headers.authorization?.replace("Bearer ", "");

  if (!sessionId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const session = await storage.getSession(sessionId);
  if (!session) {
    return res.status(401).json({ error: "Invalid or expired session" });
  }

  req.userId = session.userId;
  req.sessionId = sessionId;
  next();
}

async function projectAccessMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const projectId = req.params.projectId;
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const isMember = await storage.isProjectMember(projectId, userId);
  if (!isMember) {
    return res.status(403).json({ error: "Access denied to this project" });
  }

  next();
}

function asyncHandler(
  fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  if (Array.isArray(forwarded)) return forwarded[0];
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

// Configure multer for file uploads
const storage_multer = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'uploads', 'temp');
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage_multer,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'));
    }
  }
});

function getUserAgent(req: Request): string | undefined {
  const ua = req.headers["user-agent"];
  if (Array.isArray(ua)) return ua[0];
  return ua;
}

// ============================================================================
// ROUTES
// ============================================================================

export async function registerRoutes(app: Express): Promise<Server> {
  // ==========================================================================
  // AUTH ROUTES
  // ==========================================================================

  // Register
  app.post(
    "/api/auth/register",
    asyncHandler(async (req, res) => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(8),
        name: z.string().min(2),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const { email, password, name } = parsed.data;

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ error: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await storage.createUser({
        email,
        passwordHash,
        name,
      });

      const session = await storage.createSession(
        user.id,
        req.headers["user-agent"],
        req.ip
      );

      await storage.createAuditLog({
        userId: user.id,
        entityType: "user",
        entityId: user.id,
        action: "register",
        newValues: { email, name },
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.status(201).json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatarUrl,
        },
        token: session.id,
        expiresAt: session.expiresAt,
      });
    })
  );

  // Login
  app.post(
    "/api/auth/login",
    asyncHandler(async (req, res) => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string(),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const { email, password } = parsed.data;

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      if (!user.isActive) {
        return res.status(403).json({ error: "Account is deactivated" });
      }

      const session = await storage.createSession(
        user.id,
        req.headers["user-agent"],
        req.ip
      );

      await storage.updateUser(user.id, { lastLoginAt: new Date() });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatarUrl,
          preferredLanguage: user.preferredLanguage,
        },
        token: session.id,
        expiresAt: session.expiresAt,
      });
    })
  );

  // Logout
  app.post(
    "/api/auth/logout",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (req.sessionId) {
        await storage.deleteSession(req.sessionId);
      }
      res.json({ success: true });
    })
  );

  // Get current user
  app.get(
    "/api/auth/me",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        preferredLanguage: user.preferredLanguage,
      });
    })
  );

  // Update user profile
  app.patch(
    "/api/auth/me",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        name: z.string().min(2).optional(),
        avatarUrl: z.string().url().optional().nullable(),
        preferredLanguage: z.enum(["en", "cs", "uk"]).optional(),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const user = await storage.updateUser(req.userId!, parsed.data);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        preferredLanguage: user.preferredLanguage,
      });
    })
  );

  // ==========================================================================
  // PROJECTS ROUTES
  // ==========================================================================

  // List projects
  app.get(
    "/api/projects",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const projects = await storage.getProjectsForUser(req.userId!);

      const projectsWithStats = await Promise.all(
        projects.map(async (project) => {
          const stats = await storage.getProjectStats(project.id);
          return { ...project, ...stats };
        })
      );

      res.json(projectsWithStats);
    })
  );

  // Get project
  app.get(
    "/api/projects/:projectId",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const project = await storage.getProject(req.params.projectId);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      const stats = await storage.getProjectStats(project.id);
      res.json({ ...project, ...stats });
    })
  );

  // Create project
  app.post(
    "/api/projects",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const parsed = insertProjectSchema.safeParse({
        ...req.body,
        createdById: req.userId,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const project = await storage.createProject(parsed.data);

      await storage.createAuditLog({
        userId: req.userId,
        projectId: project.id,
        entityType: "project",
        entityId: project.id,
        action: "create",
        newValues: parsed.data,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.status(201).json(project);
    })
  );

  // Update project
  app.patch(
    "/api/projects/:projectId",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const oldProject = await storage.getProject(req.params.projectId);
      const project = await storage.updateProject(req.params.projectId, req.body);

      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      await storage.createAuditLog({
        userId: req.userId,
        projectId: project.id,
        entityType: "project",
        entityId: project.id,
        action: "update",
        previousValues: oldProject,
        newValues: req.body,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.json(project);
    })
  );

  // Delete project
  app.delete(
    "/api/projects/:projectId",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN") {
        return res.status(403).json({ error: "Only owners can delete projects" });
      }

      await storage.deleteProject(req.params.projectId);
      res.json({ success: true });
    })
  );

  // ==========================================================================
  // TEAM ROUTES
  // ==========================================================================

  // Get team members
  app.get(
    "/api/projects/:projectId/members",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const members = await storage.getProjectMembers(req.params.projectId);
      res.json(
        members.map((m) => ({
          id: m.id,
          userId: m.userId,
          role: m.role,
          invitedAt: m.invitedAt,
          acceptedAt: m.acceptedAt,
          user: {
            id: m.user.id,
            name: m.user.name,
            email: m.user.email,
            avatarUrl: m.user.avatarUrl,
          },
        }))
      );
    })
  );

  // Invite team member
  app.post(
    "/api/projects/:projectId/invite",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const schema = z.object({
        email: z.string().email(),
        role: z.enum(["FOREMAN", "WORKER", "VIEWER"]),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const invitation = await storage.createInvitation({
        projectId: req.params.projectId,
        email: parsed.data.email,
        role: parsed.data.role,
        invitedById: req.userId!,
        token: "", // Will be generated by storage
        expiresAt: new Date(), // Will be set by storage
      });

      // In production, send email with invitation link
      res.status(201).json({
        success: true,
        invitationToken: invitation.token,
        expiresAt: invitation.expiresAt,
      });
    })
  );

  // Accept invitation
  app.post(
    "/api/invitations/:token/accept",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      try {
        await storage.acceptInvitation(req.params.token, req.userId!);
        res.json({ success: true });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        res.status(400).json({ error: message });
      }
    })
  );

  // Update member role
  app.patch(
    "/api/projects/:projectId/members/:userId",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN") {
        return res.status(403).json({ error: "Only owners can change roles" });
      }

      const schema = z.object({
        role: z.enum(["OWNER_ADMIN", "FOREMAN", "WORKER", "VIEWER"]),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const member = await storage.updateProjectMemberRole(
        req.params.projectId,
        req.params.userId,
        parsed.data.role
      );

      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }

      res.json(member);
    })
  );

  // Remove member
  app.delete(
    "/api/projects/:projectId/members/:userId",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN") {
        return res.status(403).json({ error: "Only owners can remove members" });
      }

      if (req.params.userId === req.userId) {
        return res.status(400).json({ error: "Cannot remove yourself" });
      }

      await storage.removeProjectMember(req.params.projectId, req.params.userId);
      res.json({ success: true });
    })
  );

  // ==========================================================================
  // PLAN SHEETS ROUTES
  // ==========================================================================

  // List plan sheets
  app.get(
    "/api/projects/:projectId/plans",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plans = await storage.getPlanSheetsForProject(req.params.projectId);
      res.json(plans);
    })
  );

  // Get plan sheet
  app.get(
    "/api/plans/:planId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const isMember = await storage.isProjectMember(plan.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(plan);
    })
  );

  // Get tile info for plan
  app.get(
    "/api/plans/:planId/tiles",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const isMember = await storage.isProjectMember(plan.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      try {
        const tileInfo = await imageTileProcessor.getTileInfo(req.params.planId);
        res.json(tileInfo);
      } catch (error) {
        console.error('Failed to get tile info:', error);
        res.status(404).json({ error: "Tiles not found" });
      }
    })
  );

  // Create plan sheet
  app.post(
    "/api/projects/:projectId/plans",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role === "VIEWER") {
        return res.status(403).json({ error: "Viewers cannot create plans" });
      }

      const parsed = insertPlanSheetSchema.safeParse({
        ...req.body,
        projectId: req.params.projectId,
        uploadedById: req.userId,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const plan = await storage.createPlanSheet(parsed.data);

      await storage.createAuditLog({
        userId: req.userId,
        projectId: req.params.projectId,
        entityType: "planSheet",
        entityId: plan.id,
        action: "create",
        newValues: parsed.data,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.status(201).json(plan);
    })
  );

  // Upload plan file with tile processing
  app.post(
    "/api/projects/:projectId/plans/upload",
    authMiddleware,
    projectAccessMiddleware,
    upload.single('planFile'),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role === "VIEWER") {
        return res.status(403).json({ error: "Viewers cannot upload plans" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      try {
        const { name, floorName, revision } = req.body;
        
        if (!name || !floorName) {
          return res.status(400).json({ error: "Name and floor name are required" });
        }

        // Create plan record first
        const planData = {
          projectId: req.params.projectId,
          name: name.trim(),
          floorName: floorName.trim(),
          revision: parseInt(revision || '1', 10),
          pageCount: 1,
          uploadedById: req.userId!,
          imageUri: req.file.mimetype.startsWith('image/') ? req.file.filename : undefined,
          pdfUri: req.file.mimetype === 'application/pdf' ? req.file.filename : undefined,
        };

        const plan = await storage.createPlanSheet(planData);

        // Process image into tiles asynchronously
        if (req.file.mimetype.startsWith('image/')) {
          // For images, process immediately
          setImmediate(async () => {
            try {
              await imageTileProcessor.processImageToTiles(req.file!.path, plan.id);
              console.log(`✓ Generated tiles for plan ${plan.id}`);
            } catch (error) {
              console.error(`Failed to generate tiles for plan ${plan.id}:`, error);
            }
          });
        } else if (req.file.mimetype === 'application/pdf') {
          // For PDFs, we'll need to convert to image first
          console.log(`PDF upload detected for plan ${plan.id}. Tile processing will be added in future update.`);
        }

        await storage.createAuditLog({
          userId: req.userId!,
          projectId: req.params.projectId,
          entityType: "planSheet",
          entityId: plan.id,
          action: "create",
          newValues: planData,
          ipAddress: getClientIp(req),
          userAgent: req.headers["user-agent"],
        });

        res.status(201).json(plan);
      } catch (error) {
        console.error('Plan upload failed:', error);
        // Clean up uploaded file on error
        try {
          if (req.file?.path) {
            await fs.promises.unlink(req.file.path);
          }
        } catch {}
        
        res.status(500).json({ error: "Failed to process uploaded plan" });
      }
    })
  );

  // Update plan sheet
  app.patch(
    "/api/plans/:planId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const updated = await storage.updatePlanSheet(req.params.planId, req.body);
      res.json(updated);
    })
  );

  // Delete plan sheet
  app.delete(
    "/api/plans/:planId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      await storage.deletePlanSheet(req.params.planId);
      res.json({ success: true });
    })
  );

  // ==========================================================================
  // MARKERS ROUTES
  // ==========================================================================

  // Get markers for plan
  app.get(
    "/api/plans/:planId/markers",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const isMember = await storage.isProjectMember(plan.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      const markers = await storage.getMarkersForPlanSheet(req.params.planId);
      res.json(markers);
    })
  );

  // Get markers for project
  app.get(
    "/api/projects/:projectId/markers",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const markers = await storage.getMarkersForProject(req.params.projectId);
      res.json(markers);
    })
  );

  // Get single marker
  app.get(
    "/api/markers/:markerId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const marker = await storage.getMarker(req.params.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const isMember = await storage.isProjectMember(plan.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      const photos = await storage.getPhotosForMarker(marker.id);
      res.json({ ...marker, photos });
    })
  );

  // Create marker
  app.post(
    "/api/plans/:planId/markers",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const plan = await storage.getPlanSheet(req.params.planId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const parsed = insertMarkerSchema.safeParse({
        ...req.body,
        planSheetId: req.params.planId,
        createdById: req.userId,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const marker = await storage.createMarker(parsed.data);

      await storage.createSyncEvent({
        userId: req.userId!,
        projectId: plan.projectId,
        entityType: "marker",
        entityId: marker.id,
        action: "create",
        payload: marker,
        clientTimestamp: new Date(),
      });

      await storage.createAuditLog({
        userId: req.userId,
        projectId: plan.projectId,
        entityType: "marker",
        entityId: marker.id,
        action: "create",
        newValues: parsed.data,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.status(201).json(marker);
    })
  );

  // Update marker
  app.patch(
    "/api/markers/:markerId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const marker = await storage.getMarker(req.params.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const updated = await storage.updateMarker(req.params.markerId, req.body, req.userId);

      await storage.createSyncEvent({
        userId: req.userId!,
        projectId: plan.projectId,
        entityType: "marker",
        entityId: marker.id,
        action: "update",
        payload: { previous: marker, current: updated },
        clientTimestamp: new Date(),
      });

      await storage.createAuditLog({
        userId: req.userId,
        projectId: plan.projectId,
        entityType: "marker",
        entityId: marker.id,
        action: "update",
        previousValues: marker,
        newValues: req.body,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
      });

      res.json(updated);
    })
  );

  // Batch update markers
  app.post(
    "/api/markers/batch-update",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        markerIds: z.array(z.string()).min(1),
        updates: z.object({
          statusCode: z.string().optional(),
          assignedToUserId: z.string().optional().nullable(),
          deviationFlag: z.boolean().optional(),
        }),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const { markerIds, updates } = parsed.data;

      // Verify access to all markers
      for (const markerId of markerIds) {
        const marker = await storage.getMarker(markerId);
        if (!marker) continue;

        const plan = await storage.getPlanSheet(marker.planSheetId);
        if (!plan) continue;

        const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
        if (!role || role === "VIEWER") {
          return res.status(403).json({ error: "Insufficient permissions" });
        }
      }

      const updatedMarkers = await storage.batchUpdateMarkers(markerIds, updates, req.userId);
      res.json(updatedMarkers);
    })
  );

  // Delete marker
  app.delete(
    "/api/markers/:markerId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const marker = await storage.getMarker(req.params.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      await storage.deleteMarker(req.params.markerId);

      await storage.createSyncEvent({
        userId: req.userId!,
        projectId: plan.projectId,
        entityType: "marker",
        entityId: marker.id,
        action: "delete",
        payload: marker,
        clientTimestamp: new Date(),
      });

      res.json({ success: true });
    })
  );

  // ==========================================================================
  // PHOTOS ROUTES
  // ==========================================================================

  // Get photos for marker
  app.get(
    "/api/markers/:markerId/photos",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const marker = await storage.getMarker(req.params.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const isMember = await storage.isProjectMember(plan.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      const photos = await storage.getPhotosForMarker(req.params.markerId);
      res.json(photos);
    })
  );

  // Upload photo
  app.post(
    "/api/markers/:markerId/photos",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const marker = await storage.getMarker(req.params.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const parsed = insertPhotoSchema.safeParse({
        ...req.body,
        markerId: req.params.markerId,
        uploadedById: req.userId,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const photo = await storage.createPhoto(parsed.data);
      res.status(201).json(photo);
    })
  );

  // Delete photo
  app.delete(
    "/api/photos/:photoId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const photo = await storage.getPhoto(req.params.photoId);
      if (!photo) {
        return res.status(404).json({ error: "Photo not found" });
      }

      const marker = await storage.getMarker(photo.markerId);
      if (!marker) {
        return res.status(404).json({ error: "Marker not found" });
      }

      const plan = await storage.getPlanSheet(marker.planSheetId);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      const role = await storage.getProjectMemberRole(plan.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN" && photo.uploadedById !== req.userId) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      await storage.deletePhoto(req.params.photoId);
      res.json({ success: true });
    })
  );

  // ==========================================================================
  // PROBLEMS ROUTES
  // ==========================================================================

  // Get problems for project
  app.get(
    "/api/projects/:projectId/problems",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const problems = await storage.getProblemsForProject(req.params.projectId);
      res.json(problems);
    })
  );

  // Get problem
  app.get(
    "/api/problems/:problemId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const problem = await storage.getProblem(req.params.problemId);
      if (!problem) {
        return res.status(404).json({ error: "Problem not found" });
      }

      const isMember = await storage.isProjectMember(problem.projectId, req.userId!);
      if (!isMember) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(problem);
    })
  );

  // Create problem
  app.post(
    "/api/projects/:projectId/problems",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const parsed = insertProblemSchema.safeParse({
        ...req.body,
        projectId: req.params.projectId,
        createdById: req.userId,
      });

      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input", details: parsed.error.errors });
      }

      const problem = await storage.createProblem(parsed.data);
      res.status(201).json(problem);
    })
  );

  // Update problem
  app.patch(
    "/api/problems/:problemId",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const problem = await storage.getProblem(req.params.problemId);
      if (!problem) {
        return res.status(404).json({ error: "Problem not found" });
      }

      const role = await storage.getProjectMemberRole(problem.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const updates = { ...req.body };
      if (req.body.status === "resolved") {
        updates.resolvedAt = new Date();
        updates.resolvedById = req.userId;
      }

      const updated = await storage.updateProblem(req.params.problemId, updates);
      res.json(updated);
    })
  );

  // ==========================================================================
  // GLOBAL SYNC ROUTES
  // ==========================================================================

  // Global push sync events (batches by project)
  app.post(
    "/api/sync/push",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        events: z.array(
          z.object({
            entityType: z.string(),
            entityId: z.string(),
            action: z.enum(["create", "update", "delete"]),
            payload: z.any(),
            clientTimestamp: z.string(),
          })
        ),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid sync events", details: parsed.error.errors });
      }

      const { events } = parsed.data;
      const results: { success: boolean; eventId?: string; error?: string }[] = [];

      for (const event of events) {
        try {
          // Apply the event to server database
          await applySyncEvent(event, req.userId!);
          results.push({ success: true, eventId: event.entityId });
        } catch (error) {
          console.error("Error applying sync event:", error);
          results.push({ 
            success: false, 
            eventId: event.entityId, 
            error: error instanceof Error ? error.message : "Unknown error" 
          });
        }
      }

      res.json({ 
        results,
        serverTimestamp: new Date().toISOString(),
      });
    })
  );

  // Global pull sync events 
  app.get(
    "/api/sync/pull",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const lastSyncedAt = req.query.last_synced_at as string;
      const since = lastSyncedAt ? new Date(lastSyncedAt) : new Date(0);
      
      const syncEvents = await storage.getSyncEventsForUser(req.userId!, since);
      
      res.json({
        events: syncEvents,
        serverTimestamp: new Date().toISOString(),
      });
    })
  );

  // ==========================================================================
  // PROJECT SYNC ROUTES  
  // ==========================================================================

  // Get sync events for project
  app.get(
    "/api/projects/:projectId/sync",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const since = req.query.since ? new Date(req.query.since as string) : undefined;
      const events = await storage.getSyncEventsForProject(req.params.projectId, since);
      res.json({
        events,
        serverTimestamp: new Date().toISOString(),
      });
    })
  );

  // Push sync events
  app.post(
    "/api/projects/:projectId/sync",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (!role || role === "VIEWER") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const schema = z.object({
        events: z.array(
          z.object({
            entityType: z.string(),
            entityId: z.string(),
            action: z.enum(["create", "update", "delete"]),
            payload: z.any(),
            clientTimestamp: z.string(),
          })
        ),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid input" });
      }

      const results = [];

      for (const event of parsed.data.events) {
        const syncEvent = await storage.createSyncEvent({
          userId: req.userId!,
          projectId: req.params.projectId,
          entityType: event.entityType,
          entityId: event.entityId,
          action: event.action,
          payload: event.payload,
          clientTimestamp: new Date(event.clientTimestamp),
        });

        // Process event based on type
        if (event.action === "create" && event.entityType === "marker") {
          const marker = await storage.createMarker(event.payload);
          results.push({ eventId: syncEvent.id, entityId: marker.id, status: "applied" });
        } else if (event.action === "update" && event.entityType === "marker") {
          await storage.updateMarker(event.entityId, event.payload, req.userId);
          results.push({ eventId: syncEvent.id, entityId: event.entityId, status: "applied" });
        } else if (event.action === "delete" && event.entityType === "marker") {
          await storage.deleteMarker(event.entityId);
          results.push({ eventId: syncEvent.id, entityId: event.entityId, status: "applied" });
        }

        await storage.markSyncEventProcessed(syncEvent.id);
      }

      res.json({
        results,
        serverTimestamp: new Date().toISOString(),
      });
    })
  );

  // ==========================================================================
  // AUDIT ROUTES
  // ==========================================================================

  // Get audit logs
  app.get(
    "/api/projects/:projectId/audit",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const role = await storage.getProjectMemberRole(req.params.projectId, req.userId!);
      if (role !== "OWNER_ADMIN" && role !== "FOREMAN") {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const limit = parseInt(req.query.limit as string) || 100;
      const logs = await storage.getAuditLogsForProject(req.params.projectId, limit);
      res.json(logs);
    })
  );

  // ==========================================================================
  // STATS ROUTES
  // ==========================================================================

  // Get project stats
  app.get(
    "/api/projects/:projectId/stats",
    authMiddleware,
    projectAccessMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const stats = await storage.getProjectStats(req.params.projectId);
      res.json(stats);
    })
  );

  // ==========================================================================
  // HEALTH CHECK
  // ==========================================================================

  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function applySyncEvent(
  event: {
    entityType: string;
    entityId: string;
    action: "create" | "update" | "delete";
    payload: any;
    clientTimestamp: string;
  },
  userId: string
): Promise<void> {
  const { entityType, entityId, action, payload } = event;

  switch (entityType) {
    case "project":
      if (action === "create") {
        await storage.createProject({
          ...payload,
          id: entityId,
          createdById: userId,
        });
      } else if (action === "update") {
        await storage.updateProject(entityId, payload);
      } else if (action === "delete") {
        await storage.deleteProject(entityId);
      }
      break;

    case "plan":
      if (action === "create") {
        await storage.createPlanSheet({
          ...payload,
          id: entityId,
          createdById: userId,
        });
      } else if (action === "update") {
        await storage.updatePlanSheet(entityId, payload);
      } else if (action === "delete") {
        await storage.deletePlanSheet(entityId);
      }
      break;

    case "marker":
      if (action === "create") {
        await storage.createMarker({
          ...payload,
          id: entityId,
          createdById: userId,
        });
      } else if (action === "update") {
        await storage.updateMarker(entityId, payload, userId);
      } else if (action === "delete") {
        await storage.deleteMarker(entityId);
      }
      break;

    case "marker_photo":
      if (action === "create") {
        await storage.createPhoto({
          ...payload,
          id: entityId,
          uploadedById: userId,
        });
      } else if (action === "delete") {
        await storage.deletePhoto(entityId);
      }
      break;

    default:
      throw new Error(`Unknown entity type: ${entityType}`);
  }

  // Create sync event for other clients
  await storage.createSyncEvent({
    userId,
    projectId: payload.projectId || null,
    entityType,
    entityId,
    action,
    payload,
    clientTimestamp: new Date(event.clientTimestamp),
  });
}
