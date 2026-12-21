export type ResponseStatus = "attending" | "not_attending" | "undecided";

export interface Participant {
  id: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceCounts {
  men: number;
  women: number;
  children: number;
}

export interface EventSummaryCounts {
  attendingMen: number;
  attendingWomen: number;
  attendingChildren: number;
  notAttending: number;
  undecided: number;
}

export interface AttendingNameEntry {
  name: string;
  men: number;
  women: number;
  children: number;
}

export interface EventResponseNames {
  attending: AttendingNameEntry[];
  notAttending: string[];
  undecided: string[];
}

export interface PublicEvent {
  id: string;
  title: string;
  eventDate: string | null; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  location: string | null;
  description: string | null;
  isOpen: boolean;
  displayOrder: number;
  summary: EventSummaryCounts;
  namesByStatus: EventResponseNames;
}

export interface PublicBootstrapResponse {
  participants: Pick<Participant, "id" | "displayName">[];
  events: PublicEvent[];
}

export interface ParticipantResponseItem {
  eventId: string;
  status: ResponseStatus;
  men: number;
  women: number;
  children: number;
}

export interface AdminEventListItem {
  id: string;
  title: string;
  eventDate: string | null;
  startTime: string | null;
  location: string | null;
  description: string | null;
  isOpen: boolean;
  displayOrder: number;
  attendingMen: number;
  attendingWomen: number;
  attendingChildren: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminParticipantListItem {
  id: string;
  displayName: string;
  createdAt: string;
  responseCount: number;
}
