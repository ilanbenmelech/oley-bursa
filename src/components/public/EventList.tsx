"use client";

import type {
  AttendanceCounts,
  ParticipantResponseItem,
  PublicEvent,
  ResponseStatus,
} from "@/lib/types";
import { EventCard } from "./EventCard";

export interface EventResponseState {
  status: ResponseStatus;
  counts: AttendanceCounts;
}

const DEFAULT_COUNTS: AttendanceCounts = { men: 1, women: 0, children: 0 };

interface EventListProps {
  events: PublicEvent[];
  responsesByEvent: Map<string, EventResponseState>;
  canRespond: boolean;
  savingEventId: string | null;
  highlightedEventId?: string | null;
  onSelectStatus: (eventId: string, status: ResponseStatus) => void;
  onChangeCounts: (eventId: string, counts: AttendanceCounts) => void;
  onSetDefault: (eventId: string) => void;
}

export function EventList({
  events,
  responsesByEvent,
  canRespond,
  savingEventId,
  highlightedEventId = null,
  onSelectStatus,
  onChangeCounts,
  onSetDefault,
}: EventListProps) {
  if (events.length === 0) {
    return (
      <p className="mx-auto max-w-content rounded-xl border border-slate-200 bg-white px-4 py-6 text-center text-lg text-slate-600">
        כרגע אין אירועים פתוחים להרשמה.
      </p>
    );
  }

  return (
    <div className="mx-auto flex max-w-content flex-col gap-4">
      {events.map((event) => {
        const response = responsesByEvent.get(event.id);
        return (
          <EventCard
            key={event.id}
            event={event}
            currentStatus={response?.status ?? null}
            currentCounts={response?.counts ?? DEFAULT_COUNTS}
            canRespond={canRespond}
            savingStatus={savingEventId === event.id ? (response?.status ?? null) : null}
            isHighlighted={highlightedEventId === event.id}
            onSelectStatus={onSelectStatus}
            onChangeCounts={onChangeCounts}
            onSetDefault={onSetDefault}
          />
        );
      })}
    </div>
  );
}

export type { ParticipantResponseItem };
