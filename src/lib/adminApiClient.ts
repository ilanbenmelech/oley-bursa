"use client";

import type { AdminEventListItem, AdminParticipantListItem, ResponseStatus } from "@/lib/types";

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // בלי גוף JSON
  }
  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : null) ?? "אירעה שגיאה. נסו שוב.";
    throw new AdminApiError(message, res.status);
  }
  return data as T;
}

// ---- events ----

export interface EventFormInput {
  title: string;
  eventDate?: string | null;
  startTime?: string | null;
  location?: string | null;
  description?: string | null;
  isOpen?: boolean;
}

export function fetchAdminEvents() {
  return request<{ events: AdminEventListItem[] }>("/api/admin/events");
}

export function createAdminEvent(input: EventFormInput) {
  return request<{ id: string }>("/api/admin/events", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminEvent(id: string, input: Partial<EventFormInput>) {
  return request<{ ok: true }>(`/api/admin/events/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteAdminEvent(id: string) {
  return request<{ ok: true }>(`/api/admin/events/${id}`, { method: "DELETE" });
}

// ---- participants ----

export function fetchAdminParticipants(query?: string) {
  const qs = query ? `?query=${encodeURIComponent(query)}` : "";
  return request<{ participants: AdminParticipantListItem[] }>(
    `/api/admin/participants${qs}`
  );
}

export function updateAdminParticipant(id: string, displayName: string) {
  return request<{ ok: true }>(`/api/admin/participants/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ displayName }),
  });
}

export function deleteAdminParticipant(id: string) {
  return request<{ ok: true }>(`/api/admin/participants/${id}`, {
    method: "DELETE",
  });
}

export interface MergeConflict {
  eventId: string;
  eventTitle: string;
  sourceStatus: ResponseStatus;
  targetStatus: ResponseStatus;
}

export function previewMergeParticipants(
  sourceParticipantId: string,
  targetParticipantId: string
) {
  return request<{ conflicts: MergeConflict[] }>(
    "/api/admin/participants/merge",
    {
      method: "POST",
      body: JSON.stringify({ sourceParticipantId, targetParticipantId, dryRun: true }),
    }
  );
}

export function mergeParticipants(
  sourceParticipantId: string,
  targetParticipantId: string,
  conflictResolution: Record<string, "source" | "target">
) {
  return request<{ ok: true }>("/api/admin/participants/merge", {
    method: "POST",
    body: JSON.stringify({
      sourceParticipantId,
      targetParticipantId,
      conflictResolution,
    }),
  });
}

// ---- responses ----

export interface AdminResponseRow {
  responseId: string;
  participantId: string;
  displayName: string;
  men: number;
  women: number;
  children: number;
}

export interface AdminEventResponses {
  attending: AdminResponseRow[];
  notAttending: AdminResponseRow[];
  undecided: AdminResponseRow[];
}

export function fetchAdminEventResponses(eventId: string) {
  return request<AdminEventResponses>(`/api/admin/events/${eventId}/responses`);
}

export function updateAdminResponse(
  responseId: string,
  status: ResponseStatus,
  counts?: { men?: number; women?: number; children?: number }
) {
  return request<{ ok: true }>(`/api/admin/responses/${responseId}`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...counts }),
  });
}

export function deleteAdminResponse(responseId: string) {
  return request<{ ok: true }>(`/api/admin/responses/${responseId}`, {
    method: "DELETE",
  });
}
