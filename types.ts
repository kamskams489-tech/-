// Fix: Define and export schedule data structures to be used across the app.
export enum StationAmenity {
  PARKING = 'parking',
  CAFE = 'cafe',
  TICKET_OFFICE = 'ticket_office',
  WIFI = 'wifi',
  ACCESSIBILITY = 'accessibility',
  RESTROOMS = 'restrooms',
}

export interface Station {
  name: string;
  lat: number;
  lon: number;
  amenities?: StationAmenity[];
}

export interface Trip {
  trainNumber: string;
  notes: string;
  times: (string | null)[];
}

export interface Direction {
  name: string;
  stations: Station[];
  trips: Trip[];
}

export interface Line {
  id: string;
  name: string;
  color: string;
  directions: Direction[];
}

export interface FoundTrip {
  trainNumber: string;
  notes: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  lineName: string;
  directionName:string;
}

export interface InterchangeInfo {
  interchangeAt: string;
  leg1: FoundTrip;
  leg2: FoundTrip;
  totalDuration: string;
  waitTime: string;
  totalDurationMinutes: number;
}

export type Journey = FoundTrip | InterchangeInfo;

export const isInterchangeInfo = (journey: Journey): journey is InterchangeInfo => {
    return 'interchangeAt' in journey;
};

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderNickname: string;
  timestamp: Date;
  isSystemMessage?: boolean;
}

export interface LostAndFoundMessage {
  id: string;
  text: string;
  senderId: string;
  senderNickname: string;
  timestamp: Date;
  contactInfo?: string;
}

// Fix: Export the AssistantMessage type to resolve an import error in AssistantModal.tsx.
export interface AssistantMessage {
  role: 'user' | 'model';
  text: string;
}

export interface TripLocation {
  lat: number;
  lon: number;
  stationName: string;
  timestamp: Date;
  speed?: number;
  source?: 'gps' | 'manual';
}

export interface TripUpdateData {
  status?: 'ON_TIME' | 'DELAYED' | 'CANCELLED' | 'PROBLEM';
  location?: TripLocation;
  problemNote?: string;
  passengers?: Record<string, PassengerInfo>;
  waiting?: Record<string, string[]>;
}

export interface RecentSearch {
  departure: string;
  arrival: string;
  timestamp: number;
}

export type UserRole = 'passenger' | 'waiting' | null;

export interface PassengerInfo {
  wagon?: 1 | 2 | 3;
}

export interface ParticipantData {
  passengers: Record<string, PassengerInfo>; // userId -> PassengerInfo
  waiting: Record<string, Set<string>>; // stationName -> Set<userId>
}

export interface TickerSettings {
    showWeather: boolean;
    showRemainingStations: boolean;
    showPassengerCount: boolean;
    showWaitingCount: boolean;
    showCrowding: boolean;
}

export interface WeatherInfo {
  temperature: number;
  condition: string;
  windSpeed: number;
  icon: string;
}

export interface TickerData {
    status: string;
    weather: WeatherInfo | null;
    remainingStations: number;
    passengerCount: number;

    waitingCount: number;
    crowding: {
        analysis: string;
        counts: Record<number, number>;
    };
}

export interface AppSettings {
    theme: 'light' | 'dark';
    accentColor: 'blue' | 'purple' | 'green';
    backgroundColor?: string;
    fontSize: 'sm' | 'base' | 'lg';
    showChatButton: boolean;
    spokenAnnouncements: boolean;
    notificationMode: 'sound' | 'vibrate' | 'silent';
    language: 'ar' | 'en' | 'fr';
    buttonGlowEffect: boolean;
    searchResultGlowEffect: boolean;
    tickerSettings: TickerSettings;
    companionReminders: boolean;
    homeStation?: string;
    workStation?: string;
}