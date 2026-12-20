"use client";

import type {
  AttendanceCounts,
  ParticipantResponseItem,
  PublicBootstrapResponse,
  PublicEvent,
  ResponseStatus,
  EventSummaryCounts,
  EventResponseNames,
} from "@/lib/types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // תגובה ללא גוף JSON תקין
  }
  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : null) ?? "לא הצלחנו לשמור כרגע. בדקו את החיבור לאינטרנט ונסו שוב.";
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export async function fetchBootstrap(): Promise<PublicBootstrapResponse> {
  const res = await fetch("/api/public/bootstrap", { cache: "no-store" });
  return parseJsonOrThrow<PublicBootstrapResponse>(res);
}

export async function resolveParticipant(
  displayName: string
): Promise<{ id: string; displayName: string; created: boolean }> {
  const res = await fetch("/api/public/participants/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ displayName }),
  });
  return parseJsonOrThrow(res);
}

export async function fetchParticipantResponses(
  participantId: string
): Promise<ParticipantResponseItem[]> {
  const res = await fetch(`/api/public/participants/${participantId}/responses`, {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<{ responses: ParticipantResponseItem[] }>(res);
  return data.responses;
}

export async function upsertResponse(
  participantId: string,
  eventId: string,
  status: ResponseStatus,
  counts?: Partial<AttendanceCounts>,
  setAsDefault?: boolean
): Promise<{
  response: { id: string; status: ResponseStatus; eventId: string; participantId: string } & AttendanceCounts;
  summary: EventSummaryCounts;
  namesByStatus: EventResponseNames;
  /** מוחזר רק כאשר setAsDefault === true: רשימת כל האירועים אחרי ההחלה המיידית של ברירת המחדל. */
  events?: PublicEvent[];
  /** מוחזר רק כאשר setAsDefault === true: כל תגובות המשתתף אחרי ההחלה. */
  participantResponses?: ParticipantResponseItem[];
}> {
  const res = await fetch("/api/public/responses", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      participantId,
      eventId,
      status,
      men: counts?.men,
      women: counts?.women,
      children: counts?.children,
      setAsDefault,
    }),
  });
  return parseJsonOrThrow(res);
}
