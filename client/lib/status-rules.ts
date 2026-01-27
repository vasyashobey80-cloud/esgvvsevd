import { getElementType, getStatusFlow, ELEMENT_TYPES } from "./data";
import type { Marker, ElementType } from "./data";

export interface StatusValidation {
  canTransition: boolean;
  reason?: string;
  requiresPhoto: boolean;
  requiredFields: string[];
}

export function validateStatusTransition(
  marker: Marker,
  newStatus: string,
  hasPhoto: boolean = false
): StatusValidation {
  const elementType = getElementType(marker.elementTypeCode);
  if (!elementType) {
    return {
      canTransition: false,
      reason: "Unknown element type",
      requiresPhoto: false,
      requiredFields: [],
    };
  }

  const statusFlow = getStatusFlow(elementType.statusFlow);
  if (!statusFlow) {
    return {
      canTransition: false,
      reason: "Unknown status flow",
      requiresPhoto: false,
      requiredFields: [],
    };
  }

  const currentIndex = statusFlow.steps.indexOf(marker.statusCode);
  const newIndex = statusFlow.steps.indexOf(newStatus);

  if (newIndex === -1) {
    return {
      canTransition: false,
      reason: "Invalid status",
      requiresPhoto: false,
      requiredFields: [],
    };
  }

  if (newStatus === "issue") {
    return {
      canTransition: true,
      requiresPhoto: false,
      requiredFields: [],
    };
  }

  if (newStatus === "completed") {
    const rules = elementType.rules;
    const completeRequires = rules.completeRequires || [];
    
    const missingRequirements = completeRequires.filter(
      (req) => statusFlow.steps.indexOf(req) > currentIndex
    );

    if (missingRequirements.length > 0) {
      return {
        canTransition: false,
        reason: `Complete requires: ${missingRequirements.join(", ")}`,
        requiresPhoto: false,
        requiredFields: [],
      };
    }

    const requiresPhotoForComplete = rules.statusRequiresPhoto?.["completed"] ?? true;
    if (requiresPhotoForComplete && !hasPhoto) {
      return {
        canTransition: false,
        reason: "Photo required to complete",
        requiresPhoto: true,
        requiredFields: [],
      };
    }
  }

  if (newIndex < currentIndex && newStatus !== "issue" && newStatus !== "planned") {
    return {
      canTransition: true,
      reason: "Reverting status",
      requiresPhoto: false,
      requiredFields: [],
    };
  }

  return {
    canTransition: true,
    requiresPhoto: false,
    requiredFields: [],
  };
}

export function getNextStatus(marker: Marker): string | null {
  const elementType = getElementType(marker.elementTypeCode);
  if (!elementType) return null;

  const statusFlow = getStatusFlow(elementType.statusFlow);
  if (!statusFlow) return null;

  const currentIndex = statusFlow.steps.indexOf(marker.statusCode);
  if (currentIndex === -1 || currentIndex >= statusFlow.steps.length - 1) {
    return null;
  }

  const nextStatus = statusFlow.steps[currentIndex + 1];
  if (nextStatus === "issue") {
    return currentIndex + 2 < statusFlow.steps.length
      ? statusFlow.steps[currentIndex + 2]
      : null;
  }

  return nextStatus;
}

export function getPreviousStatus(marker: Marker): string | null {
  const elementType = getElementType(marker.elementTypeCode);
  if (!elementType) return null;

  const statusFlow = getStatusFlow(elementType.statusFlow);
  if (!statusFlow) return null;

  const currentIndex = statusFlow.steps.indexOf(marker.statusCode);
  if (currentIndex <= 0) {
    return null;
  }

  return statusFlow.steps[currentIndex - 1];
}

export function getAvailableStatuses(marker: Marker): string[] {
  const elementType = getElementType(marker.elementTypeCode);
  if (!elementType) return [];

  const statusFlow = getStatusFlow(elementType.statusFlow);
  if (!statusFlow) return [];

  return statusFlow.steps;
}

export function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    planned: "#6B7280",
    cable_done: "#3B82F6",
    mounted: "#8B5CF6",
    installed: "#6366F1",
    connected: "#10B981",
    terminated: "#14B8A6",
    powered: "#F59E0B",
    configured: "#EC4899",
    tested: "#22C55E",
    labeled: "#06B6D4",
    image_ok: "#22C55E",
    recording: "#10B981",
    wired: "#3B82F6",
    zone_assigned: "#8B5CF6",
    signal_tested: "#22C55E",
    completed: "#059669",
    issue: "#EF4444",
  };

  return statusColors[status] || "#6B7280";
}

export function isStatusComplete(marker: Marker): boolean {
  return marker.statusCode === "completed";
}

export function hasIssue(marker: Marker): boolean {
  return marker.statusCode === "issue";
}
