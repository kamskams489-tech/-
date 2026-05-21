
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { TrainFront, Microscope } from 'lucide-react';
import Header from './components/Header';
import SearchResults from './components/ScheduleTable';
import LiveStatusModal from './components/LiveStatusModal';
import ChatHubModal from './components/ChatHubModal';
import FloatingChatButton from './components/FloatingChatButton';
import SettingsModal from './components/SettingsModal';
import StationIcon from './components/StationIcon';
import ErrorToast from './components/ErrorToast';
import ParticipantsModal from './components/ParticipantsModal';
import UpdatesModal from './components/UpdatesModal';
import LostAndFoundModal from './components/LostAndFoundModal';
import LiveNetworkMapModal from './components/LiveNetworkMapModal';
import AssistantModal from './components/AssistantModal';
import FloatingAssistantButton from './components/FloatingAssistantButton';
import FloatingPassengerButton from './components/FloatingPassengerButton';
import PassengerReportModal from './components/PassengerReportModal';
import StationDashboardModal from './components/StationDashboardModal';
import StationDetailsModal from './components/StationDetailsModal';
import { trainLines } from './services/scheduleData';
import { FoundTrip, InterchangeInfo, ParticipantData, UserRole, TripUpdateData, ChatMessage, AppSettings, Station, TickerData, PassengerInfo, WeatherInfo, LostAndFoundMessage, AssistantMessage, Journey, isInterchangeInfo, RecentSearch } from './types';
import { t, Language } from './services/i18n';
import { db, auth, handleFirestoreError, OperationType } from './services/firebase'; // Import db directly, check for null
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, onSnapshot, setDoc, updateDoc, arrayUnion, arrayRemove, deleteField, collection, addDoc, serverTimestamp, query, orderBy, runTransaction, DocumentData, deleteDoc } from 'firebase/firestore';
import { GoogleGenAI, Type } from "@google/genai";

const getTripId = (trip: FoundTrip) => `${trip.lineName}-${trip.trainNumber}-${trip.departureTime}`;

const adjectives: Record<Language, string[]> = {
  ar: ['السريع', 'الهادئ', 'الذكي', 'الشجاع', 'الغامض', 'الرشيق', 'الحكيم'],
  en: ['Swift', 'Quiet', 'Clever', 'Brave', 'Mystic', 'Agile', 'Wise'],
  fr: ['Rapide', 'Calme', 'Malin', 'Brave', 'Mystique', 'Agile', 'Sage']
};
const nouns: Record<Language, string[]> = {
  ar: ['الصقر', 'النمر', 'الذئب', 'النهر', 'الجبل', 'النسر', 'الكوكب'],
  en: ['Falcon', 'Tiger', 'Wolf', 'River', 'Mountain', 'Eagle', 'Planet'],
  fr: ['Faucon', 'Tigre', 'Loup', 'Rivière', 'Montagne', 'Aigle', 'Planète']
};

const generateRandomNickname = (lang: Language): string => {
  const adj = adjectives[lang][Math.floor(Math.random() * adjectives[lang].length)];
  const noun = nouns[lang][Math.floor(Math.random() * nouns[lang].length)];
  return `${adj} ${noun}`;
};

const defaultSettings: AppSettings = {
    theme: 'dark',
    accentColor: 'blue',
    fontSize: 'base',
    showChatButton: true,
    spokenAnnouncements: false,
    notificationMode: 'sound',
    language: 'ar',
    buttonGlowEffect: true,
    searchResultGlowEffect: true,
    tickerSettings: {
        showWeather: true,
        showRemainingStations: true,
        showPassengerCount: true,
        showWaitingCount: true,
        showCrowding: true,
    },
    companionReminders: true,
};


interface SpeechRecognitionEvent extends Event {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  start: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}

const App: React.FC = () => {
  const [departureStation, setDepartureStation] = useState<string>('');
  const [arrivalStation, setArrivalStation] = useState<string>('');
  const [searchDate, setSearchDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [foundTrips, setFoundTrips] = useState<Journey[]>([]);
  const [isSearched, setIsSearched] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  
  const [userId, setUserId] = useState<string>('');
  const [userNickname, setUserNickname] = useState<string>('');
  const [firebaseReady, setFirebaseReady] = useState<boolean>(false);
  const authAttempted = useRef(false);
  
  const [isLiveStatusOpen, setIsLiveStatusOpen] = useState<boolean>(false);
  const [selectedTripForStatus, setSelectedTripForStatus] = useState<FoundTrip | null>(null);
  const [isChatHubOpen, setIsChatHubOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState<boolean>(false);
  const [isUpdatesModalOpen, setIsUpdatesModalOpen] = useState<boolean>(false);
  const [isLostAndFoundModalOpen, setIsLostAndFoundModalOpen] = useState<boolean>(false);
  const [isLiveMapOpen, setIsLiveMapOpen] = useState<boolean>(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState<boolean>(false);
  const [isPassengerReportOpen, setIsPassengerReportOpen] = useState<boolean>(false);
  const [isStationDashboardOpen, setIsStationDashboardOpen] = useState<boolean>(false);
  const [selectedStationNickname, setSelectedStationNickname] = useState<string>('');
  const [passengerTripId, setPassengerTripId] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [selectedStationForDetails, setSelectedStationForDetails] = useState<Station | null>(null);
  const [isStationDetailsOpen, setIsStationDetailsOpen] = useState<boolean>(false);
  const [isSearchInterfaceHidden, setIsSearchInterfaceHidden] = useState<boolean>(false);
  const [autoStartGps, setAutoStartGps] = useState<boolean>(false);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);

  
  const [liveTripData, setLiveTripData] = useState<Record<string, DocumentData>>({});
  const [allChatMessages, setAllChatMessages] = useState<Record<string, ChatMessage[]>>({});
  const [lostAndFoundMessages, setLostAndFoundMessages] = useState<LostAndFoundMessage[]>([]);


  
  const [favoritedTrips, setFavoritedTrips] = useState<Set<string>>(new Set());
  const [sentNotifications, setSentNotifications] = useState<Set<string>>(new Set());

  const [locationError, setLocationError] = useState<string | null>(null);
  const [isFindingLocation, setIsFindingLocation] = useState<boolean>(false);
  const [isVoiceSearching, setIsVoiceSearching] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const language = settings.language;
  
  // Offline Mode Check: If db is null, we are offline.
  const isOfflineMode = !db; 
  
  const [tickerData, setTickerData] = useState<TickerData | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(intervalId);
  }, []);
  
  const [remindersSent] = useState({
    morning: '',
    evening: '',
    travel: new Set<string>(),
    smile: new Set<string>(),
  });

  const handleOpenStationDetails = useCallback((stationName: string) => {
    // Find station object by name
    let foundStation: Station | null = null;
    for (const line of trainLines) {
      for (const direction of line.directions) {
        const s = direction.stations.find(st => st.name === stationName);
        if (s) {
          foundStation = s;
          break;
        }
      }
      if (foundStation) break;
    }
    
    if (foundStation) {
      setSelectedStationForDetails(foundStation);
      setIsStationDetailsOpen(true);
    }
  }, []);

  const handleRecentSearchSelect = useCallback((search: {departure: string, arrival: string}) => {
    setDepartureStation(search.departure);
    setArrivalStation(search.arrival);
    setIsSearchInterfaceHidden(false);
  }, []);

  // Log reminders to avoid unused variable warning if they are just for tracking
  useEffect(() => {
    if (remindersSent.morning) console.log('Morning reminder active');
  }, [remindersSent]);
  
  // Real Firestore error handling from service


  // --- Settings and App Initialization ---
  useEffect(() => {
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
        setSettings(() => ({...defaultSettings, ...JSON.parse(savedSettings)}));
    } else {
        const browserLang = navigator.language.split('-')[0];
        if (browserLang === 'fr' || browserLang === 'en') {
            setSettings(prevSettings => ({ ...prevSettings, language: browserLang as Language }));
        }
    }
    
    const savedFavorites = localStorage.getItem('favoritedTrips');
    if (savedFavorites) setFavoritedTrips(new Set(JSON.parse(savedFavorites)));
    
    const savedRecentSearches = localStorage.getItem('recentSearches');
    if (savedRecentSearches) setRecentSearches(JSON.parse(savedRecentSearches));
    
    try {
      const lastDeparture = localStorage.getItem('lastDepartureStation');
      if (lastDeparture) setDepartureStation(lastDeparture);
      const lastArrival = localStorage.getItem('lastArrivalStation');
      if (lastArrival) setArrivalStation(lastArrival);
      const lastDate = localStorage.getItem('lastSearchDate');
      const today = new Date().toISOString().split('T')[0];
      if (lastDate && lastDate >= today) setSearchDate(lastDate);
    } catch (error) {
      console.error("Failed to parse search data from localStorage", error);
    }

    if ("Notification" in window && Notification.permission !== "granted") Notification.requestPermission();
  }, []);

  const handleUpdateSettings = useCallback((newSettings: Partial<AppSettings>) => {
      setSettings(prev => {
          const updated = { ...prev, ...newSettings };
          localStorage.setItem('appSettings', JSON.stringify(updated));
          return updated;
      });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
        root.classList.add('light');
        root.classList.remove('dark');
    } else {
        root.classList.add('dark');
        root.classList.remove('light');
    }

    const colorMap: Record<string, Record<string, string>> = {
      blue: { start: '#2563eb', end: '#3b82f6', border: '#60a5fa', text: '#60a5fa' },
      purple: { start: '#7c3aed', end: '#9333ea', border: '#a855f7', text: '#c084fc' },
      green: { start: '#16a34a', end: '#22c55e', border: '#4ade80', text: '#86efac' },
    };
    const colors = colorMap[settings.accentColor] || colorMap.blue;
    root.style.setProperty('--accent-glow-start', colors.start);
    root.style.setProperty('--accent-glow-end', colors.end);
    root.style.setProperty('--accent-glow-border', colors.border);
    root.style.setProperty('--accent-glow-text', colors.text);
    
    if(settings.backgroundColor) root.style.setProperty('--bg-color', settings.backgroundColor);
    else root.style.removeProperty('--bg-color');

    root.lang = settings.language;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';

  }, [settings]);
  
  // --- Auth & User Profile ---
  useEffect(() => {
    if (authAttempted.current) return;
    authAttempted.current = true;
    
    // If we are offline (no db/auth), mimic a user login
    if (isOfflineMode || !auth) {
        setUserId('guest-offline');
        setUserNickname(t('user', language));
        setFirebaseReady(false);
        return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
            setUserId(user.uid);
            setFirebaseReady(true);
        } else {
            signInAnonymously(auth).catch(error => {
                // If anonymous sign in fails, we just fall back to guest mode without DB features
                console.warn("Anonymous auth failed, features disabled", error);
                setFirebaseReady(false);
            });
        }
    });
    return () => unsubscribe();
  }, [isOfflineMode, language]);

  useEffect(() => {
    if (!userId || !firebaseReady || isOfflineMode || !db) return;
    const userDocRef = doc(db, 'users', userId);
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists() && docSnap.data().nickname) {
            setUserNickname(docSnap.data().nickname);
        } else {
            const newNickname = generateRandomNickname(language);
            setDoc(userDocRef, { nickname: newNickname, language }, { merge: true })
                .then(() => setUserNickname(newNickname))
                .catch((e) => handleFirestoreError(e, OperationType.WRITE, `users/${userId}`));
        }
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}`));
    return () => unsubscribe();
  }, [userId, language, firebaseReady, isOfflineMode]);


  // --- Data Subscriptions (Firestore) ---
  useEffect(() => {
    if (!firebaseReady || isOfflineMode || !db) return;
    
    const directTrips = foundTrips.filter(j => !isInterchangeInfo(j)) as FoundTrip[];
    const selectedDirectTrip = selectedTripForStatus;
    
    const allTripsToTrack = [...directTrips];
    if (selectedDirectTrip && !allTripsToTrack.some(t => getTripId(t) === getTripId(selectedDirectTrip))) {
        allTripsToTrack.push(selectedDirectTrip);
    }

    if (allTripsToTrack.length === 0) {
      setLiveTripData({});
      return;
    };

    const datedTripIds = allTripsToTrack.map(trip => `${searchDate}-${getTripId(trip)}`);
    const uniqueDatedTripIds = [...new Set(datedTripIds)];

    const unsubscribes = uniqueDatedTripIds.map(datedTripId => {
        const tripDocRef = doc(db, 'trips', datedTripId);
        return onSnapshot(tripDocRef, (docSnap) => {
            setLiveTripData(prev => ({ ...prev, [datedTripId]: docSnap.data() || {} }));
        }, (error) => handleFirestoreError(error, OperationType.GET, `trips/${datedTripId}`));
    });

    return () => unsubscribes.forEach(unsub => unsub());
  }, [foundTrips, searchDate, handleFirestoreError, firebaseReady, isOfflineMode]);

  useEffect(() => {
    if (!firebaseReady || isOfflineMode || !db) return;
    const directTrips = foundTrips.filter(j => !isInterchangeInfo(j)) as FoundTrip[];
    const chatIds = directTrips.map(trip => getTripId(trip));
    const allChatIds = ['general', ...new Set(chatIds)];
    
    const unsubscribes = allChatIds.map(chatId => {
        const messagesQuery = query(collection(db, 'chats', chatId, 'messages'), orderBy('timestamp', 'asc'));
        return onSnapshot(messagesQuery, (querySnapshot) => {
            const messages = querySnapshot.docs.map(doc => {
                const data = doc.data();
                return { ...data, id: doc.id, timestamp: data.timestamp?.toDate() } as ChatMessage;
            });
            setAllChatMessages(prev => ({ ...prev, [chatId]: messages }));
        }, (error) => handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`));
    });
    return () => unsubscribes.forEach(unsub => unsub());
  }, [foundTrips, handleFirestoreError, firebaseReady, isOfflineMode]);

    useEffect(() => {
        if (!firebaseReady || isOfflineMode || !db) return;
        const messagesQuery = query(collection(db, 'lostAndFound'), orderBy('timestamp', 'desc'));
        const unsubscribe = onSnapshot(messagesQuery, (querySnapshot) => {
            const messages = querySnapshot.docs.map(doc => {
                const data = doc.data();
                return { ...data, id: doc.id, timestamp: data.timestamp?.toDate() } as LostAndFoundMessage;
            });
            setLostAndFoundMessages(messages);
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'lostAndFound'));

        return () => unsubscribe();
    }, [firebaseReady, isOfflineMode]);
  
  // --- Derived State & Notifications ---
  const { tripUpdates, participantData } = useMemo(() => {
      const updates: Record<string, TripUpdateData> = {};
      const participants: Record<string, ParticipantData> = {};
      Object.entries(liveTripData).forEach(([datedTripId, data]) => {
          const firestoreData = data as TripUpdateData & { passengers?: Record<string, { wagon?: 1 | 2 | 3 }>; waiting?: Record<string, string[]> };
          updates[datedTripId] = {
              status: firestoreData.status,
              location: firestoreData.location ? { ...firestoreData.location, timestamp: (firestoreData.location.timestamp as unknown as Timestamp)?.toDate(), speed: firestoreData.location.speed } : undefined,
              problemNote: firestoreData.problemNote,
          };
          participants[datedTripId] = {
              passengers: firestoreData.passengers || {},
              waiting: Object.entries(firestoreData.waiting || {}).reduce((acc, [station, uids]) => {
                  acc[station] = new Set(uids as string[]); return acc;
              }, {} as Record<string, Set<string>>),
          };
      });
      return { tripUpdates: updates, participantData: participants };
  }, [liveTripData]);

    const triggerNotification = (title: string, body: string) => {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification(title, { body, icon: '/train-icon.png' });
            
            if (settings.notificationMode === 'sound') {
                const audio = document.getElementById('train-arrival-sound') as HTMLAudioElement;
                if (audio) audio.play().catch(e => console.error("Audio play failed", e));
            } else if (settings.notificationMode === 'vibrate' && 'vibrate' in navigator) {
                navigator.vibrate([500, 100, 500]);
            }
        }
    };

    // Notification Logic (Only works if DB is connected)
    useEffect(() => {
        if (!userId || settings.notificationMode === 'silent' || !firebaseReady || isOfflineMode) return;

        Object.keys(participantData).forEach((datedTripId) => {
            const data = participantData[datedTripId];
            if (!data) return;

            const update = tripUpdates[datedTripId];
            if (!update?.location) return;

            const tripInfo = trainLines.flatMap(l => l.directions).find(d => datedTripId.includes(d.name));
            if (!tripInfo) return;

            const currentStationIndex = tripInfo.stations.findIndex(s => s.name === update.location.stationName);
            if (currentStationIndex === -1) return;

            // 1. Alert for waiting users
            if (data.waiting) {
                Object.keys(data.waiting).forEach((stationName) => {
                    const userIds = data.waiting[stationName];
                    if (userIds.has(userId)) { 
                        const userStationIndex = tripInfo.stations.findIndex(s => s.name === stationName);
                        if (userStationIndex === currentStationIndex + 1) {
                            const notificationId = `waiting-${datedTripId}-${stationName}`;
                            if (!sentNotifications.has(notificationId)) {
                                 triggerNotification(t('trainApproaching', language), t('trainArrivingSoon', language, { stationName }));
                                 setSentNotifications(prev => new Set(prev).add(notificationId));
                            }
                        }
                    }
                });
            }
            
            // 2. Alert for passengers
            if (userId in data.passengers) {
                 // Logic omitted for brevity
            }
        });
    }, [tripUpdates, participantData, userId, sentNotifications, language, settings.notificationMode, arrivalStation, foundTrips, searchDate, firebaseReady, isOfflineMode]);

  const handleUpdateNickname = useCallback((newNickname: string) => {
    if (!userId || !newNickname.trim() || isOfflineMode || !db) return;
    setDoc(doc(db, 'users', userId), { nickname: newNickname.trim() }, { merge: true })
        .catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${userId}`));
  }, [userId, isOfflineMode]);

  const handleOpenLiveStatus = (trip: FoundTrip) => {
    setSelectedTripForStatus(trip);
    setIsLiveStatusOpen(true);
  };
  
  const handleSetUserRole = async (tripId: string, role: UserRole, details?: { stationName?: string; wagon?: 1 | 2 | 3 }) => {
    if (!userId || isOfflineMode || !db) return;
    const datedTripId = `${searchDate}-${tripId}`;
    const tripDocRef = doc(db, 'trips', datedTripId);
    try {
        await runTransaction(db, async (transaction) => {
            const tripDoc = await transaction.get(tripDocRef);
            const currentData = tripDoc.data() || {};
            const updates: DocumentData = {};
            
            if (currentData.passengers && currentData.passengers[userId]) {
                updates[`passengers.${userId}`] = deleteField();
            }
            if (currentData.waiting) {
                for (const station in currentData.waiting) {
                    if (currentData.waiting[station].includes(userId)) {
                        updates[`waiting.${station}`] = arrayRemove(userId);
                    }
                }
            }
            
            if (role === 'passenger') {
                updates[`passengers.${userId}`] = { wagon: details?.wagon };
                setPassengerTripId(tripId);
            } else if (role === 'waiting' && details?.stationName) {
                updates[`waiting.${details.stationName}`] = arrayUnion(userId);
                setPassengerTripId(null);
            } else {
                setPassengerTripId(null);
            }
            
            if (tripDoc.exists()) {
                transaction.update(tripDocRef, updates);
            } else {
                 const initialData: DocumentData = {};
                 if (role === 'passenger') {
                     initialData.passengers = { [userId]: { wagon: details?.wagon } };
                 } else if (role === 'waiting' && details?.stationName) {
                     initialData.waiting = { [details.stationName]: [userId] };
                 }
                 transaction.set(tripDocRef, initialData);
            }
        });
    } catch (error) {
        handleFirestoreError(error instanceof Error ? error : new Error(String(error)), OperationType.WRITE, `trips/${datedTripId}`);
    }
  };

  const updateTripStatus = (tripId: string, status: string, tripDetails: FoundTrip, note?: string) => {
    if (isOfflineMode || !db) return;
    const datedTripId = `${searchDate}-${tripId}`;
    const tripDocRef = doc(db, 'trips', datedTripId);
    const updatePayload: DocumentData = { status: status.trim() };
    if (status === 'PROBLEM' && note) updatePayload.problemNote = note;
    else updatePayload.problemNote = deleteField();
    setDoc(tripDocRef, updatePayload, { merge: true }).catch(e => handleFirestoreError(e, OperationType.WRITE, `trips/${datedTripId}`));
  };
    
  const handleReportLocation = async (tripId: string, stationName: string) => {
      if (isOfflineMode || !db) return;
      try {
        const datedTripId = `${searchDate}-${tripId}`;
        const tripDocRef = doc(db, 'trips', datedTripId);
        
        const speed = null;
        // Transaction omitted for offline mode safety
        const newLocation = { 
            stationName, 
            lat: 0, // Omitted lookup
            lon: 0, 
            timestamp: serverTimestamp(), 
            speed,
            source: 'manual' as const
        };
        await setDoc(tripDocRef, { location: newLocation }, { merge: true });
      } catch (error) {
          handleFirestoreError(error instanceof Error ? error : new Error(String(error)), OperationType.WRITE, `trips/${searchDate}-${tripId}`);
      }
  };
    
    const handleReportGpsLocation = async (tripId: string, locationData: { lat: number, lon: number, speed: number, nearestStationName: string }) => {
        if (isOfflineMode || !db) return;
        const datedTripId = `${searchDate}-${tripId}`;
        const tripDocRef = doc(db, 'trips', datedTripId);
        const newLocation = {
            lat: locationData.lat,
            lon: locationData.lon,
            speed: locationData.speed,
            stationName: locationData.nearestStationName,
            timestamp: serverTimestamp(),
            source: 'gps' as const
        };
        try {
            await setDoc(tripDocRef, { location: newLocation }, { merge: true });
        } catch (error) {
            handleFirestoreError(error instanceof Error ? error : new Error(String(error)), OperationType.WRITE, `trips/${datedTripId}`);
        }
    };

  const handleClearAllStatus = (tripId: string) => {
    if (isOfflineMode || !db) return;
    const datedTripId = `${searchDate}-${tripId}`;
    updateDoc(doc(db, 'trips', datedTripId), { status: deleteField(), location: deleteField(), problemNote: deleteField() })
        .catch(e => handleFirestoreError(e, OperationType.WRITE, `trips/${datedTripId}`));
  };

  const handleToggleFavorite = useCallback((tripId: string) => {
    const newFavorites = new Set(favoritedTrips);
    if (newFavorites.has(tripId)) newFavorites.delete(tripId); else newFavorites.add(tripId);
    setFavoritedTrips(newFavorites);
    localStorage.setItem('favoritedTrips', JSON.stringify(Array.from(newFavorites)));
  }, [favoritedTrips]);

  const handleSendMessage = useCallback((chatId: string, text: string, isSystem = false) => {
      if (!text.trim()) return;
      if (isOfflineMode || !db) return;
      if (!isSystem && (!userId || !userNickname)) return;
      const newMessage = { text: text.trim(), senderId: isSystem ? 'system' : userId, senderNickname: isSystem ? t('system', language) : userNickname, timestamp: serverTimestamp(), isSystemMessage: isSystem };
      addDoc(collection(db, 'chats', chatId, 'messages'), newMessage).catch(e => handleFirestoreError(e, OperationType.CREATE, `chats/${chatId}/messages`));
  }, [userId, userNickname, language, isOfflineMode]);

    const handlePostLostAndFoundMessage = useCallback((text: string, contactInfo: string) => {
        if (!text.trim() || !userId || !userNickname || isOfflineMode || !db) return;
        const newMessage = {
            text: text.trim(),
            senderId: userId,
            senderNickname: userNickname,
            timestamp: serverTimestamp(),
            contactInfo: contactInfo.trim() || undefined
        };
        addDoc(collection(db, 'lostAndFound'), newMessage).catch(e => handleFirestoreError(e, OperationType.CREATE, 'lostAndFound'));
    }, [userId, userNickname, isOfflineMode]);

    const handleDeleteLostAndFoundMessage = useCallback(async (messageId: string, senderId: string) => {
        if (userId !== senderId || isOfflineMode || !db) return;
        const messageDocRef = doc(db, 'lostAndFound', messageId);
        try {
            await deleteDoc(messageDocRef);
        } catch (error) {
            handleFirestoreError(error instanceof Error ? error : new Error(String(error)), OperationType.DELETE, `lostAndFound/${messageId}`);
        }
    }, [userId, isOfflineMode]);

   const handleComfortRequest = (tripId: string, requestType: 'ac' | 'heating') => {
        const message = requestType === 'ac' ? t('acRequested', language) : t('heatingRequested', language);
        handleSendMessage(tripId, message, true);
    };

    const handleReportCleanliness = (tripId: string) => {
        const message = t('cleanlinessReported', language);
        handleSendMessage(tripId, message, true);
    };

  const stationGroups = useMemo(() => {
    const allStations = new Map<string, Station>();
    trainLines.forEach(line => 
      line.directions.forEach(dir => 
        dir.stations.forEach(st => {
          if (!allStations.has(st.name)) {
            allStations.set(st.name, st);
          }
        })
      )
    );
    return Array.from(allStations.values()).sort((a, b) => a.name.localeCompare(b.name, language === 'ar' ? 'ar' : 'en'));
  }, [language]);


  const timeToMinutes = (time: string): number => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number); return h * 60 + m;
  };

  const calculateDuration = useCallback((start: string, end: string): string => {
    const diff = timeToMinutes(end) - timeToMinutes(start);
    const minutes = diff < 0 ? diff + 1440 : diff;
    const h = Math.floor(minutes / 60); const m = minutes % 60;
    if (language === 'ar') return `${h > 0 ? `${h}سا ` : ''}${m}د`; return `${h > 0 ? `${h}h ` : ''}${m}min`;
  }, [language]);
  
  const upcomingTrips = useMemo(() => {
    if (searchDate !== new Date().toISOString().split('T')[0] || foundTrips.length === 0) return [];

    const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
    
    const candidates = foundTrips.filter(trip => {
        const depTime = isInterchangeInfo(trip) ? trip.leg1.departureTime : trip.departureTime;
        return timeToMinutes(depTime) >= currentTimeInMinutes;
    });

    // Sort by departure time and take the first few
    return candidates.sort((a, b) => {
        const depA = isInterchangeInfo(a) ? a.leg1.departureTime : a.departureTime;
        const depB = isInterchangeInfo(b) ? b.leg1.departureTime : b.departureTime;
        return timeToMinutes(depA) - timeToMinutes(depB);
    }).slice(0, 2); // Show up to 2 "upcoming" expanded cards
  }, [foundTrips, searchDate, now]);

  const activeTrips = useMemo(() => {
    if (searchDate !== new Date().toISOString().split('T')[0] || foundTrips.length === 0) {
      return [];
    }

    const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
    const active: Journey[] = [];

    for (const trip of foundTrips) {
        const depTime = isInterchangeInfo(trip) ? trip.leg1.departureTime : trip.departureTime;
        const arrTime = isInterchangeInfo(trip) ? trip.leg2.arrivalTime : trip.arrivalTime;
        
        const depTimeMins = timeToMinutes(depTime);
        let arrTimeMins = timeToMinutes(arrTime);
        if (arrTimeMins < depTimeMins) arrTimeMins += 1440; 

        if (currentTimeInMinutes >= depTimeMins && currentTimeInMinutes < arrTimeMins) {
            // Check cancellation
            if (isInterchangeInfo(trip)) {
                const datedId1 = `${searchDate}-${getTripId(trip.leg1)}`;
                const datedId2 = `${searchDate}-${getTripId(trip.leg2)}`;
                if (tripUpdates[datedId1]?.status !== 'CANCELLED' && tripUpdates[datedId2]?.status !== 'CANCELLED') {
                    active.push(trip);
                }
            } else {
                const datedTripId = `${searchDate}-${getTripId(trip)}`;
                if (tripUpdates[datedTripId]?.status !== 'CANCELLED') {
                    active.push(trip);
                }
            }
        }
    }
    
    return active;
  }, [foundTrips, searchDate, tripUpdates, now]);

    useEffect(() => {
        if (!userId || isOfflineMode || !participantData) return;
        // Search through all loaded trip data for this user in passengers
        for (const [datedId, data] of Object.entries(participantData)) {
            if (data.passengers && userId in data.passengers) {
                const tripId = datedId.split('-').slice(1).join('-');
                setPassengerTripId(tripId);
                // Also hide search interface if user is on a trip
                setIsSearchInterfaceHidden(true);
                return;
            }
        }
    }, [userId, participantData, isOfflineMode]);

  const userIsPassengerOnCurrentTrip = useMemo(() => {
      if (!userId || isOfflineMode) return false;
      return Object.values(participantData).some(data => {
          return data.passengers && (userId in data.passengers);
      });
  }, [userId, participantData, isOfflineMode]);

  const nextTrip = upcomingTrips[0] || null;

  const searchedTripIds = useMemo(() => {
    return foundTrips.flatMap(trip => {
      if (isInterchangeInfo(trip)) {
        return [getTripId(trip.leg1), getTripId(trip.leg2)];
      }
      return [getTripId(trip)];
    });
  }, [foundTrips]);

  const nextTripParticipantData = useMemo(() => {
      if (!nextTrip || isOfflineMode) return null;
      const tripId = isInterchangeInfo(nextTrip) ? getTripId(nextTrip.leg1) : getTripId(nextTrip);
      const datedTripId = `${searchDate}-${tripId}`;
      return participantData[datedTripId] || null;
  }, [nextTrip, participantData, searchDate, isOfflineMode]);

  const nextTripStations = useMemo(() => {
    if (!nextTrip) return [];
    const targetTrip = isInterchangeInfo(nextTrip) ? nextTrip.leg1 : nextTrip;
    const line = trainLines.find(l => l.name === targetTrip.lineName);
    const direction = line?.directions.find(d => d.name === targetTrip.directionName);
    return direction?.stations || [];
  }, [nextTrip]);

    const arrivalStationData = useMemo(() => {
        if (!arrivalStation) return null;
        for (const line of trainLines) {
            for (const direction of line.directions) {
                const station = direction.stations.find(s => s.name === arrivalStation);
                if (station) return station;
            }
        }
        return null;
    }, [arrivalStation]);

    // Fetch Weather Data
    useEffect(() => {
        if (!arrivalStationData || !settings.tickerSettings.showWeather) {
            setWeather(null);
            return;
        };
        const fetchWeather = async () => {
            if (!process.env.API_KEY) {
                // Fail silently in offline mode
                return;
            }
            try {
                const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: `Provide a detailed weather forecast for ${arrivalStationData.name} located at latitude ${arrivalStationData.lat} and longitude ${arrivalStationData.lon}. The condition description must be in ${language === 'ar' ? 'Arabic' : language === 'fr' ? 'French' : 'English'}.`,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                temperature: { type: Type.NUMBER, description: "Temperature in Celsius." },
                                condition: { type: Type.STRING, description: "A brief weather condition description in one or two words (e.g., 'Clear', 'Light Rain', 'Snowy', 'Windy'). It MUST be translated to the requested language." },
                                windSpeed: { type: Type.NUMBER, description: "Wind speed in km/h." },
                                icon: { type: Type.STRING, description: "A single emoji representing the weather (e.g., '☀️', '🌧️', '💨', '❄️', '☁️')." }
                            },
                            required: ["temperature", "condition", "windSpeed", "icon"]
                        },
                    }
                });
                
                const weatherData = JSON.parse(response.text);
                setWeather(weatherData);

            } catch {
                setWeather(null);
            }
        };
        fetchWeather();
    }, [arrivalStationData, settings.tickerSettings.showWeather, language]);


    // Ticker Data Calculation
    useEffect(() => {
        if (!nextTrip) {
            setTickerData(null);
            return;
        }
        const datedTripId = `${searchDate}-${getTripId(nextTrip)}`;
        const pData = participantData[datedTripId];
        const tUpdate = tripUpdates[datedTripId];
        
        const status = tUpdate?.status ? t(`status${tUpdate.status.charAt(0) + tUpdate.status.slice(1).toLowerCase()}` as "statusOnTime", language) : t('statusOnTime', language);

        const currentStationIndex = tUpdate?.location ? nextTripStations.findIndex(s => s.name === tUpdate.location.stationName) : -1;
        const remainingStations = currentStationIndex !== -1 ? nextTripStations.length - 1 - currentStationIndex : nextTripStations.length;
        
        const passengerCount = pData ? Object.keys(pData.passengers).length : 0;
        const waitingCount = pData ? Object.values(pData.waiting).reduce((sum: number, uids) => sum + ((uids as Set<string>)?.size || 0), 0) : 0;
        
        let crowdingAnalysis = t('noCrowdingData', language);
        const wagonCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
        if (pData && passengerCount > 0) {
            Object.values(pData.passengers).forEach(info => {
                const passengerInfo = info as PassengerInfo;
                if (passengerInfo.wagon) wagonCounts[passengerInfo.wagon]++;
            });
            
            const reportedWagons = Object.keys(wagonCounts).filter(w => wagonCounts[Number(w)] > 0);
            if(reportedWagons.length > 0) {
                 const leastCrowdedWagon = reportedWagons.reduce((a, b) => wagonCounts[Number(a)] < wagonCounts[Number(b)] ? a : b);
                 crowdingAnalysis = t('leastCrowdedWagon', language, { wagon: leastCrowdedWagon });
            }
        }

        setTickerData({
            status,
            weather,
            remainingStations,
            passengerCount,
            waitingCount,
            crowding: {
                analysis: crowdingAnalysis,
                counts: wagonCounts,
            },
        });

    }, [nextTrip, tripUpdates, participantData, nextTripStations, weather, language, searchDate]);

     const userIsPassengerOnNextTrip = useMemo(() => {
        if (!userId || !nextTrip || isOfflineMode) return false;
        const datedTripId = `${searchDate}-${getTripId(nextTrip)}`;
        const pData = participantData[datedTripId];
        if (!pData || !pData.passengers) return false;
        return userId in pData.passengers;
    }, [userId, nextTrip, participantData, searchDate, isOfflineMode]);
  
    // Companion Reminders Effect (Disabled in offline mode for chat)
    useEffect(() => {
        if (!settings.companionReminders || !nextTrip || isOfflineMode) return;
        // Reminder logic omitted if offline
    }, [settings.companionReminders, userIsPassengerOnNextTrip, nextTrip, searchDate, language, handleSendMessage, remindersSent, isOfflineMode]);

    const handleOpenLiveStatusForNextTrip = useCallback(() => {
      if (nextTrip) {
          handleOpenLiveStatus(nextTrip);
      }
  }, [nextTrip]);

  const handleOpenParticipantsModal = () => {
      if (nextTrip) {
          setIsParticipantsModalOpen(true);
      }
  };


  const handleSwapStations = () => { setDepartureStation(arrivalStation); setArrivalStation(departureStation); };
  
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
      const R = 6371; const dLat = (lat2 - lat1) * (Math.PI / 180); const dLon = (lon2 - lon1) * (Math.PI / 180);
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  const handleFindNearestStation = () => {
    if (!navigator.geolocation) { setLocationError(t('geolocationNotSupported', language)); return; }
    setIsFindingLocation(true); setLocationError(null);
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            let closestStation: { name: string; distance: number } | null = null;
            const allStations = new Map<string, { lat: number, lon: number }>();
            trainLines.forEach(line => line.directions.forEach(dir => dir.stations.forEach(st => !allStations.has(st.name) && allStations.set(st.name, { lat: st.lat, lon: st.lon }))));
            allStations.forEach((coords, name) => {
                const distance = getDistance(latitude, longitude, coords.lat, coords.lon);
                if (!closestStation || distance < closestStation.distance) closestStation = { name, distance };
            });
            if (closestStation) setDepartureStation(closestStation.name);
            setIsFindingLocation(false);
        },
        (error) => {
            switch (error.code) {
                case error.PERMISSION_DENIED: setLocationError(t('geolocationPermissionDenied', language)); break;
                case error.POSITION_UNAVAILABLE: setLocationError(t('geolocationPositionUnavailable', language)); break;
                case error.TIMEOUT: setLocationError(t('geolocationTimeout', language)); break;
                default: setLocationError(t('geolocationUnknownError', language)); break;
            }
            setIsFindingLocation(false);
        }
    );
  };

  const handleVoiceSearch = () => {
    const WinWithRecognition = window as unknown as Window & {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionConstructor = WinWithRecognition.SpeechRecognition || WinWithRecognition.webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) {
        alert("Sorry, your browser doesn't support voice search.");
        return;
    }
    const recognition = new SpeechRecognitionConstructor();
    recognition.lang = language;
    recognition.start();
    setIsVoiceSearching(true);
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        const separator = language === 'ar' ? ' إلى ' : (language === 'fr' ? ' à ' : ' to ');
        const parts = transcript.split(separator);
        if (parts.length === 2) {
            const allStationsFlat = stationGroups.map(s => s.name);
            const dep = allStationsFlat.find(s => s.toLowerCase().includes(parts[0].trim()));
            const arr = allStationsFlat.find(s => s.toLowerCase().includes(parts[1].trim()));
            if (dep) setDepartureStation(dep);
            if (arr) setArrivalStation(arr);
        }
        setIsVoiceSearching(false);
    };
    recognition.onerror = (event) => {
        console.error("Voice recognition error", event.error);
        setIsVoiceSearching(false);
    };
  };

    const handleSearch = useCallback(() => {
        setIsSearching(true);
        setFoundTrips([]);
        localStorage.setItem('lastDepartureStation', departureStation);
        localStorage.setItem('lastArrivalStation', arrivalStation);
        localStorage.setItem('lastSearchDate', searchDate);

        if (departureStation && arrivalStation && departureStation !== arrivalStation) {
            setRecentSearches(prev => {
                const newSearch: RecentSearch = { 
                    departure: departureStation, 
                    arrival: arrivalStation, 
                    timestamp: Date.now() 
                };
                const filtered = prev.filter(s => !(s.departure === departureStation && s.arrival === arrivalStation));
                const updated = [newSearch, ...filtered].slice(0, 5);
                localStorage.setItem('recentSearches', JSON.stringify(updated));
                return updated;
            });
        }

        if (!departureStation || !arrivalStation || departureStation === arrivalStation) {
            setFoundTrips([]);
            setIsSearched(true);
            setIsSearching(false);
            return;
        }

        const findDirectTrips = (start: string, end: string): FoundTrip[] => {
            const trips: FoundTrip[] = [];
            trainLines.forEach(line => {
                line.directions.forEach(direction => {
                    const stationNames = direction.stations.map(s => s.name);
                    const depIdx = stationNames.indexOf(start);
                    const arrIdx = stationNames.indexOf(end);
                    if (depIdx !== -1 && arrIdx !== -1 && depIdx < arrIdx) {
                        direction.trips.forEach(trip => {
                            const depTime = trip.times[depIdx];
                            const arrTime = trip.times[arrIdx];
                            if (depTime && arrTime) {
                                trips.push({
                                    trainNumber: trip.trainNumber,
                                    notes: trip.notes,
                                    departureTime: depTime,
                                    arrivalTime: arrTime,
                                    duration: calculateDuration(depTime, arrTime),
                                    lineName: line.name,
                                    directionName: direction.name
                                });
                            }
                        });
                    }
                });
            });
            return trips;
        };

        const directJourneys = findDirectTrips(departureStation, arrivalStation);
        if (directJourneys.length > 0) {
            setFoundTrips(directJourneys);
            setIsSearched(true);
            setIsSearching(false);
            return;
        }

        // Interchange logic
        const getLineId = (stName: string): string | null => {
            for (const line of trainLines) {
                for (const dir of line.directions) {
                    if (dir.stations.some(s => s.name === stName)) return line.id;
                }
            }
            return null;
        };

        const depLineId = getLineId(departureStation);
        const arrLineId = getLineId(arrivalStation);

        if (!depLineId || !arrLineId) {
            setFoundTrips([]);
            setIsSearched(true);
            setIsSearching(false);
            return;
        }

        const zeraldaLines = ['agha-zeralda'];
        const elAffrounLines = ['alger-elaffroun'];
        const easternLines = ['alger-thenia', 'agha-ouedaissi', 'agha-airport'];

        let interchangeStations: string[] = [];
        if ((zeraldaLines.includes(depLineId) && elAffrounLines.includes(arrLineId)) || (elAffrounLines.includes(depLineId) && zeraldaLines.includes(arrLineId))) {
            interchangeStations.push('بئر توتة');
        }
        if (((zeraldaLines.includes(depLineId) || elAffrounLines.includes(depLineId)) && easternLines.includes(arrLineId)) || (easternLines.includes(depLineId) && (zeraldaLines.includes(arrLineId) || elAffrounLines.includes(arrLineId)))) {
            interchangeStations.push('الحراش');
        }
        
        if (interchangeStations.length === 0) {
           interchangeStations = ['الحراش', 'بئر توتة', 'جسر قسنينة'];
        } else {
           interchangeStations = [...new Set(interchangeStations)];
        }


        const interchangeJourneys: InterchangeInfo[] = [];
        interchangeStations.forEach(station => {
            if (station === departureStation || station === arrivalStation) return;

            const leg1Trips = findDirectTrips(departureStation, station);
            const leg2Trips = findDirectTrips(station, arrivalStation);

            if (leg1Trips.length === 0 || leg2Trips.length === 0) return;

            leg1Trips.forEach(leg1 => {
                const connections = leg2Trips.map(leg2 => {
                    let wait = timeToMinutes(leg2.departureTime) - timeToMinutes(leg1.arrivalTime);
                    if (wait < 0) wait += 1440; // Next day
                    let total = timeToMinutes(leg2.arrivalTime) - timeToMinutes(leg1.departureTime);
                    if (total < 0) total += 1440; // Next day
                    return { trip: leg2, waitTime: wait, totalDuration: total };
                })
                .filter(c => c.waitTime >= 10 && c.waitTime <= 240) // 10 min to 4 hours wait time
                .sort((a, b) => a.totalDuration - b.totalDuration);

                const best = connections[0];
                if (best) {
                    const formatMins = (mins: number) => {
                        const h = Math.floor(mins/60);
                        const m = mins % 60;
                        if (language==='ar') return `${h>0?`${h}سا `:''}${m}د`;
                        return `${h>0?`${h}h `:''}${m}min`;
                    };
                    interchangeJourneys.push({
                        interchangeAt: station,
                        leg1: leg1,
                        leg2: best.trip,
                        totalDuration: formatMins(best.totalDuration),
                        waitTime: formatMins(best.waitTime),
                        totalDurationMinutes: best.totalDuration
                    });
                }
            });
        });
        
        setFoundTrips(interchangeJourneys);
        setIsSearched(true);
        setIsSearching(false);
    }, [departureStation, arrivalStation, searchDate, calculateDuration, language]);

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 text-${settings.fontSize} relative z-10`}>
      <Header 
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        language={language}
        onOpenLiveView={handleOpenLiveStatusForNextTrip}
        onOpenParticipantsView={handleOpenParticipantsModal}
        onOpenUpdates={() => setIsUpdatesModalOpen(true)}
        onOpenLostAndFound={() => setIsLostAndFoundModalOpen(true)}
        onOpenLiveMap={() => setIsLiveMapOpen(true)}
        hasUpdates={!!nextTrip}
        nextTrip={nextTrip}
        participantData={nextTripParticipantData}
        isLiveDisabled={isOfflineMode}
      />
      <main className="flex-grow container mx-auto p-4 md:p-6">
        {!isSearchInterfaceHidden ? (
            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[var(--card-bg-color)]/80 backdrop-blur-sm rounded-xl shadow-lg p-4 md:p-6 border border-white/10"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                 <div className="md:col-span-3">
                    <div className="flex items-end gap-2">
                        <div className="flex-grow">
                             <div className="flex justify-between items-center mb-2">
                                 <label htmlFor="departure" className="flex items-center gap-2 text-sm font-medium text-[var(--primary-text)]">
                                    <StationIcon stationName={departureStation} onClick={() => handleOpenStationDetails(departureStation)} />
                                    <span>{t('departureStation', language)}</span>
                                 </label>
                                 <div className="flex gap-2">
                                     <button 
                                         onClick={() => {
                                             if (departureStation) {
                                                 setSelectedStationNickname(departureStation);
                                                 setIsStationDashboardOpen(true);
                                             }
                                         }} 
                                         disabled={!departureStation}
                                         className="flex items-center gap-1.5 text-xs bg-cyan-600/20 hover:bg-cyan-600/40 disabled:opacity-30 text-cyan-400 px-2 py-1 rounded-md transition-colors border border-cyan-500/30"
                                     >
                                         <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="16" y1="2" x2="16" y2="4"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                         <span>{t('liveBoard', language) || 'لوحة مباشرة'}</span>
                                     </button>
                                     <button onClick={handleFindNearestStation} disabled={isFindingLocation} className="flex items-center gap-1.5 text-xs bg-gray-600 hover:bg-gray-500 disabled:bg-gray-700 disabled:cursor-wait text-cyan-300 px-2 py-1 rounded-md transition-colors">
                                         {isFindingLocation ? (
                                             <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg><span>{t('findingLocation', language)}</span></>
                                         ) : (
                                             <><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg><span>{t('findNearestStation', language)}</span></>
                                         )}
                                     </button>
                                 </div>
                             </div>
                            <select id="departure" value={departureStation} onChange={e => setDepartureStation(e.target.value)} className={`w-full bg-gray-700/80 dark:bg-gray-700/80 border border-gray-600 rounded-md p-2 focus:ring-cyan-500 focus:border-cyan-500 transition-shadow duration-300 ${!departureStation ? 'neon-glow-yellow-box' : ''}`}>
                               <option value="">{t('select', language)}</option>
                               {stationGroups.map(station => <option key={station.name} value={station.name}>{station.name}</option>)}
                            </select>
                             {locationError && <p className="text-red-400 text-xs mt-2">{locationError}</p>}
                        </div>
                        <div className="flex flex-col gap-2">
                             <button onClick={handleSwapStations} className="p-2 bg-gray-700/80 hover:bg-gray-600 rounded-md transition-colors duration-200" title={t('swapStations', language)}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                            </button>
                            <button onClick={handleVoiceSearch} disabled={isVoiceSearching} className="p-2 bg-gray-700/80 hover:bg-gray-600 rounded-md transition-colors duration-200 disabled:opacity-50" title={t('voiceSearch', language)}>
                                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isVoiceSearching ? 'text-red-400 animate-pulse' : ''}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8h-1a6 6 0 11-12 0H3a7.001 7.001 0 006 6.93V17H7a1 1 0 100 2h6a1 1 0 100-2h-2v-2.07z" clipRule="evenodd" /></svg>
                            </button>
                        </div>
                        <div className="flex-grow">
                            <div className="flex justify-between items-center mb-2">
                                <label htmlFor="arrival" className="flex items-center gap-2 text-sm font-medium text-[var(--primary-text)]">
                                    <StationIcon stationName={arrivalStation} onClick={() => handleOpenStationDetails(arrivalStation)} />
                                    <span>{t('arrivalStation', language)}</span>
                                </label>
                                <button 
                                    onClick={() => {
                                        if (arrivalStation) {
                                            setSelectedStationNickname(arrivalStation);
                                            setIsStationDashboardOpen(true);
                                        }
                                    }} 
                                    disabled={!arrivalStation}
                                    className="flex items-center gap-1.5 text-xs bg-cyan-600/20 hover:bg-cyan-600/40 disabled:opacity-30 text-cyan-400 px-2 py-1 rounded-md transition-colors border border-cyan-500/30"
                                >
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="16" y1="2" x2="16" y2="4"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                    <span>{t('liveBoard', language) || 'لوحة مباشرة'}</span>
                                </button>
                            </div>
                            <select id="arrival" value={arrivalStation} onChange={e => setArrivalStation(e.target.value)} className={`w-full bg-gray-700/80 dark:bg-gray-700/80 border border-gray-600 rounded-md p-2 focus:ring-cyan-500 focus:border-cyan-500 transition-shadow duration-300 ${!arrivalStation ? 'neon-glow-yellow-box' : ''}`}>
                                <option value="">{t('select', language)}</option>
                                 {stationGroups.map(station => <option key={station.name} value={station.name}>{station.name}</option>)}
                            </select>
                        </div>
                    </div>
                 </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                 <div className="sm:col-span-3">
                    <label htmlFor="date" className="block text-sm font-medium text-[var(--primary-text)] mb-2">{t('tripDate', language)}</label>
                    <input type="date" id="date" value={searchDate} onChange={e => setSearchDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="w-full bg-gray-700/80 border border-gray-600 rounded-md p-2 focus:ring-cyan-500 focus:border-cyan-500" />
                 </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => {
                        handleSearch();
                    }} 
                    className="flex-grow bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-3 px-4 rounded-md transition duration-300 shadow-lg flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                    </svg>
                    {t('searchTrips', language)}
                  </button>
                  <button 
                    onClick={() => setIsPassengerReportOpen(true)}
                    className="sm:w-1/3 bg-gray-700 hover:bg-gray-600 border border-cyan-500/30 text-white font-bold py-3 px-4 rounded-md transition duration-300 shadow-lg flex items-center justify-center gap-2"
                  >
                    <TrainFront size={20} className="text-cyan-400" />
                    {t('iAmPassenger', language)}
                  </button>
              </div>

              {recentSearches.length > 0 && !isSearched && (
                  <div className="mt-8 pt-6 border-t border-white/5">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {t('lastSearchResults', language)}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                          {recentSearches.map((search, i) => (
                              <button
                                  key={i}
                                  onClick={() => handleRecentSearchSelect(search)}
                                  className="flex items-center gap-2 px-3 py-2 bg-gray-800/40 hover:bg-gray-700/60 border border-white/5 rounded-full text-sm transition-all text-gray-300 hover:text-white"
                              >
                                  <span className="truncate max-w-[80px] sm:max-w-none">{search.departure}</span>
                                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 18 19 12 13 6"/></svg>
                                  <span className="truncate max-w-[80px] sm:max-w-none">{search.arrival}</span>
                              </button>
                          ))}
                      </div>
                  </div>
              )}
            </motion.div>
        ) : (
            <div className="flex justify-center mb-4">
                <motion.button
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsSearchInterfaceHidden(false)}
                    className="p-4 bg-gray-800 border border-cyan-500/50 rounded-full shadow-lg text-cyan-400 flex items-center gap-2 hover:bg-gray-700 transition-all font-bold group"
                >
                    <Microscope className="h-6 w-6 group-hover:rotate-12 transition-transform" />
                    <span className="hidden sm:inline">{t('searchAgain', language)}</span>
                </motion.button>
            </div>
        )}

        {(isSearched || isSearching) && (
          <div className="mt-6 bg-[var(--card-bg-color)]/80 backdrop-blur-sm rounded-xl shadow-lg p-4 md:p-6 border border-white/10">
            <SearchResults 
              trips={foundTrips} 
              isSearching={isSearching}
              searchDate={searchDate}
              departureStation={departureStation}
              arrivalStation={arrivalStation}
              tripUpdates={tripUpdates}
              onUpdateStatus={updateTripStatus}
              onReportLocation={handleReportLocation}
              onClearAllStatus={handleClearAllStatus}
              favoritedTrips={favoritedTrips}
              onToggleFavorite={handleToggleFavorite}
              onOpenLiveStatus={handleOpenLiveStatus}
              language={language}
              searchResultGlowEffect={settings.searchResultGlowEffect}
              isLiveDisabled={isOfflineMode}
              activeTrips={activeTrips}
              upcomingTrips={upcomingTrips}
              passengerTripId={passengerTripId}
              now={now}
            />
          </div>
        )}
      </main>
      
      {settings.showChatButton && !isOfflineMode && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-4 items-end">
            <FloatingAssistantButton 
                onClick={() => setIsAssistantOpen(true)}
                glowEffect={settings.buttonGlowEffect}
            />
            <FloatingChatButton 
                onClick={() => setIsChatHubOpen(true)}
                glowEffect={settings.buttonGlowEffect}
            />
            <FloatingPassengerButton 
                onClick={() => setIsPassengerReportOpen(true)} 
                language={language} 
                isSharing={userIsPassengerOnCurrentTrip} 
            />
        </div>
       )}

      <UpdatesModal
        isOpen={isUpdatesModalOpen}
        onClose={() => setIsUpdatesModalOpen(false)}
        data={tickerData}
        language={language}
        destination={arrivalStation}
      />

      <ChatHubModal
        isOpen={isChatHubOpen}
        onClose={() => setIsChatHubOpen(false)}
        nextTrip={nextTrip}
        searchDate={searchDate}
        language={language}
        userId={userId}
        userNickname={userNickname}
        messages={allChatMessages}
        onSendMessage={handleSendMessage}
        onReportLocation={handleReportLocation}
        onReportStatus={updateTripStatus}
        participantData={participantData}
      />
      
      {selectedTripForStatus && (
          <LiveStatusModal
            isOpen={isLiveStatusOpen}
            onClose={() => {
                setIsLiveStatusOpen(false);
                setAutoStartGps(false);
            }}
            trip={selectedTripForStatus}
            searchDate={searchDate}
            tripUpdate={tripUpdates[`${searchDate}-${getTripId(selectedTripForStatus)}`]}
            language={language}
            participantData={participantData[`${searchDate}-${getTripId(selectedTripForStatus)}`]}
            onSetUserRole={handleSetUserRole}
            userId={userId}
            onReportLocation={handleReportLocation}
            onReportGpsLocation={handleReportGpsLocation}
            onComfortRequest={handleComfortRequest}
            onReportCleanliness={handleReportCleanliness}
            settings={settings}
            initialGpsState={autoStartGps}
          />
      )}

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        currentNickname={userNickname}
        onUpdateNickname={handleUpdateNickname}
        allStations={stationGroups}
      />

      <ParticipantsModal
        isOpen={isParticipantsModalOpen}
        onClose={() => setIsParticipantsModalOpen(false)}
        participantData={nextTripParticipantData}
        stations={nextTripStations}
        language={language}
      />

      <LostAndFoundModal
        isOpen={isLostAndFoundModalOpen}
        onClose={() => setIsLostAndFoundModalOpen(false)}
        messages={lostAndFoundMessages}
        onPostMessage={handlePostLostAndFoundMessage}
        onDeleteMessage={handleDeleteLostAndFoundMessage}
        userId={userId}
        language={language}
      />
      
      <LiveNetworkMapModal
        isOpen={isLiveMapOpen}
        onClose={() => setIsLiveMapOpen(false)}
        language={language}
        targetTripIds={searchedTripIds}
        participantData={participantData}
        userId={userId}
        onOpenStationBoard={(name) => {
            setSelectedStationNickname(name);
            setIsStationDashboardOpen(true);
        }}
      />

      <StationDashboardModal 
        isOpen={isStationDashboardOpen}
        onClose={() => setIsStationDashboardOpen(false)}
        stationName={selectedStationNickname}
        language={language}
        tripUpdates={tripUpdates}
        participantData={participantData}
      />

      <AssistantModal
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        language={language}
        messages={assistantMessages}
        setMessages={setAssistantMessages}
      />

      <PassengerReportModal 
          isOpen={isPassengerReportOpen} 
          onClose={() => setIsPassengerReportOpen(false)} 
          language={language}
          onSelectTrip={(trip) => {
              setIsPassengerReportOpen(false);
              setAutoStartGps(true);
              setIsSearchInterfaceHidden(true);
              // Set role as passenger automatically
              handleSetUserRole(getTripId(trip), 'passenger', { wagon: 1 });
              // Open live status to activate GPS sharing
              handleOpenLiveStatus(trip);
          }}
      />

      <StationDetailsModal 
        isOpen={isStationDetailsOpen}
        onClose={() => setIsStationDetailsOpen(false)}
        station={selectedStationForDetails}
        language={language}
      />

      {locationError && <ErrorToast message={locationError} onClose={() => setLocationError(null)} />}
    </div>
  );
};

export default App;
