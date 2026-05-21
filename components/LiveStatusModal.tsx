
import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import type { FoundTrip, TripUpdateData, Station, Trip, ParticipantData, UserRole, AppSettings, PassengerInfo } from '../types';
import { t, Language } from '../services/i18n';
import { trainLines } from '../services/scheduleData';
import TrainTrackerMap from './TrainTrackerMap';
import VerticalTripLine from './VerticalTripLine';
import RoleToggleSwitch from './RoleToggleSwitch';

interface LiveStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: FoundTrip;
  tripUpdate?: TripUpdateData;
  language: Language;
  participantData?: ParticipantData;
  onSetUserRole: (tripId: string, role: UserRole, details?: { stationName?: string, wagon?: 1 | 2 | 3 }) => void;
  userId: string;
  onReportGpsLocation: (tripId: string, locationData: { lat: number, lon: number, speed: number, nearestStationName: string }) => void;
  onComfortRequest: (tripId: string, requestType: 'ac' | 'heating') => void;
  onReportCleanliness: (tripId: string) => void;
  settings: AppSettings;
  initialGpsState?: boolean;
}

type TripDetails = {
    stations: Station[];
    schedule: Trip;
};

const WagonSelector: React.FC<{onSelect: (wagon: 1|2|3) => void, language: Language}> = ({ onSelect, language }) => (
    <div className="mt-2 p-3 bg-gray-900/50 rounded-lg animate-fade-in">
        <h4 className="text-center font-semibold text-cyan-300 mb-2">{t('selectYourWagon', language)}</h4>
        <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map(num => (
                <button 
                    key={num} 
                    onClick={() => onSelect(num as 1|2|3)}
                    className="py-2 px-3 bg-gray-700 hover:bg-cyan-600 rounded-lg text-white font-bold transition-colors"
                >
                    {t('wagon', language)} {num}
                </button>
            ))}
        </div>
    </div>
);

const ComfortControls: React.FC<{onComfortRequest: (type: 'ac' | 'heating') => void, onReportCleanliness: () => void, language: Language}> = ({ onComfortRequest, onReportCleanliness, language }) => (
     <div className="mt-2 p-3 bg-gray-900/50 rounded-lg">
        <h4 className="text-center font-semibold text-cyan-300 mb-2">{t('comfortRequest', language)}</h4>
        <div className="grid grid-cols-2 gap-2">
            <button onClick={() => onComfortRequest('ac')} className="flex items-center justify-center gap-2 py-2 px-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold transition-colors">
                 ❄️ <span>{t('requestAC', language)}</span>
            </button>
             <button onClick={() => onComfortRequest('heating')} className="flex items-center justify-center gap-2 py-2 px-3 bg-orange-600 hover:bg-orange-700 rounded-lg text-white font-bold transition-colors">
                 🔥 <span>{t('requestHeating', language)}</span>
            </button>
            <button onClick={onReportCleanliness} className="col-span-2 flex items-center justify-center gap-2 py-2 px-3 bg-gray-600 hover:bg-gray-700 rounded-lg text-white font-bold transition-colors">
                 🧹 <span>{t('reportCleanliness', language)}</span>
            </button>
        </div>
    </div>
);


// --- MAIN COMPONENT ---
const LiveStatusModal: React.FC<LiveStatusModalProps> = ({ isOpen, onClose, trip, tripUpdate, language, participantData, onSetUserRole, userId, onReportGpsLocation, onComfortRequest, onReportCleanliness, settings, initialGpsState = false }) => {
    const tripId = `${trip.lineName}-${trip.trainNumber}-${trip.departureTime}`;
    const [isSelectingWagon, setIsSelectingWagon] = useState(false);
    const [isGpsTracking, setIsGpsTracking] = useState(initialGpsState);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const watchIdRef = useRef<number | null>(null);
    
    const tripDetails: TripDetails | null = useMemo(() => {
        const line = trainLines.find(l => l.name === trip.lineName);
        if (!line) return null;
        const direction = line.directions.find(d => d.name === trip.directionName);
        if (!direction) return null;
        const schedule = direction.trips.find(t => t.trainNumber === trip.trainNumber && t.times.includes(trip.departureTime));
        if (!schedule) return null;
        return { stations: direction.stations, schedule };
    }, [trip]);

    const liveStatus = useMemo(() => {
        const location = tripUpdate?.location;
        if (!location?.timestamp || !tripDetails) {
            return {
                text: tripUpdate?.status ? t(`status${tripUpdate.status.charAt(0) + tripUpdate.status.slice(1).toLowerCase()}` as "statusOnTime", language) : t('trainIsOnTime', language),
                lastStationIndex: -1
            };
        }
        
        const time = location.timestamp.toLocaleTimeString(language === 'ar' ? 'ar-DZ' : language, { hour: '2-digit', minute: '2-digit' });
        const speed = location.speed != null ? `${location.speed}` : 'N/A';
        const text = t('trainLastSeenAt', language, { stationName: location.stationName, time: time, speed: speed });
        
        const lastStationIndex = tripDetails.stations.findIndex(s => s.name === location.stationName);

        return { text, lastStationIndex };
    }, [tripUpdate, tripDetails, language]);

    const findNearestStation = useCallback((lat: number, lon: number): string => {
        if (!tripDetails) return '';
        const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const R = 6371; const dLat = (lat2 - lat1) * (Math.PI / 180); const dLon = (lon2 - lon1) * (Math.PI / 180);
          const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
          return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
        };
        let closestStation: { name: string; distance: number } | null = null;
        tripDetails.stations.forEach(st => {
            const distance = getDistance(lat, lon, st.lat, st.lon);
            if (!closestStation || distance < closestStation.distance) {
                closestStation = { name: st.name, distance };
            }
        });
        return closestStation?.name || '';
    }, [tripDetails]);

    useEffect(() => {
        if (isGpsTracking) {
            if (!navigator.geolocation) {
                setGpsError(t('geolocationNotSupported', language));
                setIsGpsTracking(false);
                return;
            }
            watchIdRef.current = navigator.geolocation.watchPosition(
                (position) => {
                    const { latitude, longitude, speed } = position.coords;
                    const speedKmph = speed ? Math.round(speed * 3.6) : 0;
                    const nearestStationName = findNearestStation(latitude, longitude);
                    onReportGpsLocation(tripId, { lat: latitude, lon: longitude, speed: speedKmph, nearestStationName });
                    setGpsError(null);
                },
                (error) => {
                    if (error.code === error.PERMISSION_DENIED) {
                        setGpsError(t('gpsPermissionDenied', language));
                    } else {
                        setGpsError(t('gpsError', language));
                    }
                    setIsGpsTracking(false);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        } else {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
        }

        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
        };
    }, [isGpsTracking, onReportGpsLocation, tripId, language, findNearestStation]);
    
    const userRole: UserRole = useMemo(() => {
        if (!participantData || !userId) return null;
        if (participantData.passengers && userId in participantData.passengers) return 'passenger';
        if (participantData.waiting) {
            for (const station in participantData.waiting) {
                if (participantData.waiting[station].has(userId)) return 'waiting';
            }
        }
        return null;
    }, [participantData, userId]);
    
    const waitingAtStation = useMemo(() => {
        if (userRole !== 'waiting' || !participantData || !participantData.waiting) return null;
        for (const station in participantData.waiting) {
            if (participantData.waiting[station].has(userId)) return station;
        }
        return null;
    }, [userRole, participantData, userId]);
    
    const handleSetRole = (role: UserRole, stationName?: string) => {
        if (role === 'passenger') {
            setIsSelectingWagon(true);
        } else {
            setIsSelectingWagon(false);
            onSetUserRole(tripId, role, { stationName });
        }
    };
    
    const handleSelectWagon = (wagon: 1 | 2 | 3) => {
        onSetUserRole(tripId, 'passenger', { wagon });
        setIsSelectingWagon(false);
    };

    if (!isOpen || !tripDetails) return null;

    const passengerInfo = (participantData?.passengers?.[userId] as PassengerInfo);
    const isPassenger = userRole === 'passenger';
    
    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden border border-cyan-500/50" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-cyan-400">{t('liveStatus', language)}</h2>
                        <p className="text-xs text-gray-400">{trip.trainNumber} - {trip.directionName}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                </header>
                
                <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
                    <section className="p-4 bg-gray-900/50 rounded-lg text-center">
                        <p className="font-semibold text-white">{liveStatus.text || t('noLocationData', language)}</p>
                        {tripUpdate?.location?.source === 'gps' && <p className="text-xs text-green-400 mt-1">{t('gpsTrackingActive', language)}</p>}
                    </section>
                    
                    <section>
                        <TrainTrackerMap stations={tripDetails.stations} location={tripUpdate?.location} accentColor={settings.accentColor === 'green' ? '#22c55e' : settings.accentColor === 'purple' ? '#a855f7' : '#3b82f6'} />
                    </section>
                    
                    <section>
                        <h3 className="font-semibold mb-3 text-gray-400 uppercase text-sm tracking-wider">{t('tripStations', language)}</h3>
                        <VerticalTripLine stations={tripDetails.stations} lastStationIndex={liveStatus.lastStationIndex} />
                    </section>

                    <section>
                        <h3 className="font-semibold mb-3 text-gray-400 uppercase text-sm tracking-wider">{t('myStatus', language)}</h3>
                        <div className="p-4 bg-gray-900/50 rounded-lg">
                           <RoleToggleSwitch 
                                role={userRole}
                                onSetRole={handleSetRole}
                                language={language}
                                stations={tripDetails.stations}
                                waitingAtStation={waitingAtStation}
                           />
                           {isSelectingWagon && <WagonSelector onSelect={handleSelectWagon} language={language} />}
                           {isPassenger && !isSelectingWagon && passengerInfo?.wagon && <p className="text-center text-sm text-gray-300 mt-2">{t('wagon', language)}: {passengerInfo.wagon}</p>}
                        </div>
                    </section>

                    {isPassenger && (
                         <section>
                            <h3 className="font-semibold mb-3 text-gray-400 uppercase text-sm tracking-wider">{t('myTrip', language)}</h3>
                            <div className="p-4 bg-gray-900/50 rounded-lg">
                                <ComfortControls 
                                    onComfortRequest={(type) => onComfortRequest(tripId, type)} 
                                    onReportCleanliness={() => onReportCleanliness(tripId)}
                                    language={language} 
                                />
                                <div className="mt-4">
                                    <button onClick={() => setIsGpsTracking(p => !p)} className={`w-full font-bold py-3 px-2 rounded-lg transition-colors text-white text-sm ${isGpsTracking ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
                                        {isGpsTracking ? t('stopSharingLocation', language) : t('shareLiveLocation', language)}
                                    </button>
                                    {isGpsTracking && !gpsError && <p className="text-xs text-green-400 text-center mt-2 animate-pulse">{t('gpsTrackingActive', language)}...</p>}
                                    {gpsError && <p className="text-xs text-red-400 text-center mt-2">{gpsError}</p>}
                                </div>
                            </div>
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
};
// Fix: Add default export to LiveStatusModal component
export default LiveStatusModal;