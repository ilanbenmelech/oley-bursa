"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AttendanceCounts, PublicEvent, ResponseStatus } from "@/lib/types";
import {
  ApiError,
  fetchBootstrap,
  fetchParticipantResponses,
  resolveParticipant,
  upsertResponse,
} from "@/lib/apiClient";
import {
  getStoredActiveParticipantId,
  setStoredActiveParticipantId,
} from "@/lib/activeParticipantStorage";
import { NameSelector, type ParticipantOption } from "@/components/public/NameSelector";
import { ActiveParticipantBanner } from "@/components/public/ActiveParticipantBanner";
import { EventList, type EventResponseState } from "@/components/public/EventList";
import { MonthlyCalendar } from "@/components/public/MonthlyCalendar";
import { PrivacyNotice } from "@/components/public/PrivacyNotice";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

const siteTitle =
  process.env.NEXT_PUBLIC_SITE_TITLE || "רישום הגעה לאירועים";

const DEFAULT_COUNTS: AttendanceCounts = { men: 1, women: 0, children: 0 };
const ZERO_COUNTS: AttendanceCounts = { men: 0, women: 0, children: 0 };

let toastCounter = 0;

export default function PublicRegistrationPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<ParticipantOption[]>([]);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [activeParticipant, setActiveParticipant] =
    useState<ParticipantOption | null>(null);
  const [responsesByEvent, setResponsesByEvent] = useState<
    Map<string, EventResponseState>
  >(new Map());
  const [savingEventId, setSavingEventId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [nameSelectorKey, setNameSelectorKey] = useState(0);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const nameSelectorSectionRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((kind: ToastMessage["kind"], text: string) => {
    toastCounter += 1;
    setToast({ id: toastCounter, kind, text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const handleSelectEventFromCalendar = useCallback((eventId: string) => {
    const el = document.getElementById(`event-${eventId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedEventId(eventId);
    window.setTimeout(() => {
      setHighlightedEventId((current) => (current === eventId ? null : current));
    }, 2200);
  }, []);

  const loadResponsesFor = useCallback(async (participantId: string) => {
    try {
      const items = await fetchParticipantResponses(participantId);
      setResponsesByEvent(
        new Map(
          items.map((r) => [
            r.eventId,
            { status: r.status, counts: { men: r.men, women: r.women, children: r.children } },
          ])
        )
      );
    } catch {
      setResponsesByEvent(new Map());
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await fetchBootstrap();
        if (cancelled) return;
        setParticipants(data.participants);
        setEvents(data.events);

        const storedId = getStoredActiveParticipantId();
        if (storedId) {
          const found = data.participants.find((p) => p.id === storedId);
          if (found) {
            setActiveParticipant(found);
            await loadResponsesFor(found.id);
          } else {
            setStoredActiveParticipantId(null);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : "לא הצלחנו לטעון את הדף. בדקו את החיבור לאינטרנט ונסו שוב."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadResponsesFor]);

  async function handleSelectExisting(participant: ParticipantOption) {
    setActiveParticipant(participant);
    setStoredActiveParticipantId(participant.id);
    await loadResponsesFor(participant.id);
    showToast("success", `הבחירות של ${participant.displayName} נטענו.`);
  }

  async function handleCreateNew(displayName: string) {
    try {
      const result = await resolveParticipant(displayName);
      const participant: ParticipantOption = {
        id: result.id,
        displayName: result.displayName,
      };
      setActiveParticipant(participant);
      setStoredActiveParticipantId(participant.id);

      if (result.created) {
        setParticipants((prev) => [...prev, participant]);
        setResponsesByEvent(new Map());
        showToast(
          "success",
          `ברוכים הבאים, ${result.displayName}. אפשר כעת לבחור אירועים.`
        );
      } else {
        await loadResponsesFor(participant.id);
        showToast("success", `הבחירות של ${result.displayName} נטענו.`);
      }
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "לא הצלחנו לשמור כרגע. בדקו את החיבור לאינטרנט ונסו שוב."
      );
    }
  }

  function handleChangeName() {
    setActiveParticipant(null);
    setStoredActiveParticipantId(null);
    setResponsesByEvent(new Map());
    // מגדיל מונה שמשמש כ-key עבור NameSelector, כדי לאלץ יצירה מחדש של
    // הרכיב ולאפס את שדה הטקסט הפנימי שלו (במקום להשאיר בו את השם הקודם).
    setNameSelectorKey((k) => k + 1);
    nameSelectorSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleSelectStatus(eventId: string, status: ResponseStatus) {
    if (!activeParticipant) return;

    const previous = responsesByEvent.get(eventId) ?? null;
    const nextCounts: AttendanceCounts =
      status === "attending"
        ? previous?.status === "attending"
          ? previous.counts
          : DEFAULT_COUNTS
        : ZERO_COUNTS;

    setSavingEventId(eventId);
    setResponsesByEvent((prev) => {
      const next = new Map(prev);
      next.set(eventId, { status, counts: nextCounts });
      return next;
    });

    try {
      const result = await upsertResponse(activeParticipant.id, eventId, status, nextCounts);
      setResponsesByEvent((prev) => {
        const next = new Map(prev);
        next.set(eventId, {
          status: result.response.status,
          counts: {
            men: result.response.men,
            women: result.response.women,
            children: result.response.children,
          },
        });
        return next;
      });
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? { ...e, summary: result.summary, namesByStatus: result.namesByStatus }
            : e
        )
      );
      showToast("success", "הבחירה נשמרה.");
    } catch (err) {
      setResponsesByEvent((prev) => {
        const next = new Map(prev);
        if (previous) next.set(eventId, previous);
        else next.delete(eventId);
        return next;
      });
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "לא הצלחנו לשמור כרגע. בדקו את החיבור לאינטרנט ונסו שוב."
      );
    } finally {
      setSavingEventId(null);
    }
  }

  async function handleChangeCounts(eventId: string, counts: AttendanceCounts) {
    if (!activeParticipant) return;

    const previous = responsesByEvent.get(eventId) ?? null;

    setResponsesByEvent((prev) => {
      const next = new Map(prev);
      next.set(eventId, { status: "attending", counts });
      return next;
    });
    setSavingEventId(eventId);

    try {
      const result = await upsertResponse(activeParticipant.id, eventId, "attending", counts);
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? { ...e, summary: result.summary, namesByStatus: result.namesByStatus }
            : e
        )
      );
    } catch (err) {
      setResponsesByEvent((prev) => {
        const next = new Map(prev);
        if (previous) next.set(eventId, previous);
        return next;
      });
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "לא הצלחנו לשמור כרגע. בדקו את החיבור לאינטרנט ונסו שוב."
      );
    } finally {
      setSavingEventId(null);
    }
  }

  async function handleSetDefault(eventId: string) {
    if (!activeParticipant) return;
    const current = responsesByEvent.get(eventId);
    if (!current) return;

    setSavingEventId(eventId);
    try {
      const result = await upsertResponse(
        activeParticipant.id,
        eventId,
        current.status,
        current.counts,
        true
      );

      if (result.events) {
        setEvents(result.events);
      } else {
        setEvents((prev) =>
          prev.map((e) =>
            e.id === eventId
              ? { ...e, summary: result.summary, namesByStatus: result.namesByStatus }
              : e
          )
        );
      }

      if (result.participantResponses) {
        setResponsesByEvent(
          new Map(
            result.participantResponses.map((r) => [
              r.eventId,
              { status: r.status, counts: { men: r.men, women: r.women, children: r.children } },
            ])
          )
        );
      }

      showToast(
        "success",
        "ברירת המחדל עודכנה, ותחול אוטומטית גם על אירועים פתוחים אחרים שלא ענית עליהם ישירות."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof ApiError
          ? err.message
          : "לא הצלחנו לשמור כרגע. בדקו את החיבור לאינטרנט ונסו שוב."
      );
    } finally {
      setSavingEventId(null);
    }
  }

  return (
    <main className="min-h-dvh px-4 py-6 sm:py-10">
      <header className="mx-auto mb-6 max-w-content text-center">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {siteTitle}
        </h1>
        <p className="mt-3 text-lg text-slate-700">
          בחרו את שמכם וסמנו ליד כל אירוע אם תגיעו.
          <br />
          אפשר לשנות את הבחירה בכל עת.
          <br />
          ראשי משפחות יכולים לעדכן כמותית גם את יתר בני המשפחה המגיעים.
          <br />
          מתפללים קבועים יכולים לסמן לקבוע כברירת מחדל ואז אין צורך לעדכן כל אירוע
          בנפרד, זכרו לעדכן בעת שינוי לאירוע ספציפי.
        </p>
      </header>

      {isLoading && (
        <p className="mx-auto max-w-content text-center text-lg text-slate-500">
          טוען...
        </p>
      )}

      {!isLoading && loadError && (
        <div className="mx-auto max-w-content rounded-xl border border-notattend-border bg-notattend-bg px-4 py-4 text-center text-notattend">
          <p className="text-lg font-bold">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 rounded-lg border border-notattend-border bg-white px-4 py-2 font-bold"
          >
            ניסיון חוזר
          </button>
        </div>
      )}

      {!isLoading && !loadError && (
        <div className="flex flex-col gap-5">
          <div ref={nameSelectorSectionRef} className="mx-auto w-full max-w-content">
            <NameSelector
              key={nameSelectorKey}
              participants={participants}
              onSelectExisting={handleSelectExisting}
              onCreateNew={handleCreateNew}
            />
          </div>

          {activeParticipant && (
            <ActiveParticipantBanner
              displayName={activeParticipant.displayName}
              onChangeName={handleChangeName}
            />
          )}

          <MonthlyCalendar events={events} onSelectEvent={handleSelectEventFromCalendar} />

          <EventList
            events={events}
            responsesByEvent={responsesByEvent}
            canRespond={activeParticipant !== null}
            savingEventId={savingEventId}
            highlightedEventId={highlightedEventId}
            onSelectStatus={handleSelectStatus}
            onChangeCounts={handleChangeCounts}
            onSetDefault={handleSetDefault}
          />
        </div>
      )}

      <div className="h-20" />
      <PrivacyNotice />
      <p className="mx-auto max-w-content px-4 pb-6 text-center">
        <Link href="/admin" className="text-sm text-slate-400 hover:text-slate-600">
          כניסת מנהלים
        </Link>
      </p>
      <Toast toast={toast} onDismiss={dismissToast} />
    </main>
  );
}
