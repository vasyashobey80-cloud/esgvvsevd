import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { projectsService } from "@/lib/db-service";
import type { Project } from "@/lib/data";

interface ProjectContextType {
  activeProjectId: string | null;
  activeProject: Project | null;
  isLoading: boolean;
  setActiveProject: (projectId: string) => Promise<void>;
  clearActiveProject: () => Promise<void>;
  refreshActiveProject: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadActiveProject = useCallback(async () => {
    try {
      const storedId = await projectsService.getActiveProjectId();
      if (storedId) {
        const project = await projectsService.getById(storedId);
        if (project) {
          setActiveProjectId(storedId);
          setActiveProject(project);
        } else {
          await projectsService.clearActiveProjectId();
          setActiveProjectId(null);
          setActiveProject(null);
        }
      }
    } catch (error) {
      console.error("Failed to load active project:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActiveProject();
  }, [loadActiveProject]);

  const setActiveProjectFn = useCallback(async (projectId: string) => {
    const project = await projectsService.getById(projectId);
    if (project) {
      await projectsService.setActiveProjectId(projectId);
      setActiveProjectId(projectId);
      setActiveProject(project);
    }
  }, []);

  const clearActiveProject = useCallback(async () => {
    await projectsService.clearActiveProjectId();
    setActiveProjectId(null);
    setActiveProject(null);
  }, []);

  const refreshActiveProject = useCallback(async () => {
    if (activeProjectId) {
      const project = await projectsService.getById(activeProjectId);
      if (project) {
        setActiveProject(project);
      }
    }
  }, [activeProjectId]);

  return (
    <ProjectContext.Provider
      value={{
        activeProjectId,
        activeProject,
        isLoading,
        setActiveProject: setActiveProjectFn,
        clearActiveProject,
        refreshActiveProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error("useProject must be used within a ProjectProvider");
  }
  return context;
}
