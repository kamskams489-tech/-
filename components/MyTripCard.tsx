
import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import type { FoundTrip, TripUpdateData } from '../types';
import { t, Language } from '../services/i18n';
import { trainLines } from '../services/scheduleData';

const LiveIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M19.428 10.632a1 1 0 00-1.316-1.5l-6.332 2.715A3.5 3.5 0 008.21 9.281L6.924 3.39a1 1 0 00-1.848 0L3.79 9.28a3.5 3.5 0 00-2.57 3.544l2.715 6.332a1 1 0 001.848-.794L6.071 13.5a3.5 3.5 0 003.544-2.57l6.332-2.715a1 1 0 00.276-.399.997.997 0 00-.81-.984z" />
      <path fillRule="evenodd" d="M12.293 8.293a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L13 10.414V13a1 1 0 11-2 0V9a1 1 0 011-1h4a1 1 0 110 2h-1.586l-1.707-1.707z" clipRule="evenodd" />
    </svg>
);

const SmallTrainIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
      <path d="M17.293 4.293A8 8 0 016.707 14.828a8 8 0 01-5.414-5.414A8 8 0 0114.828 2.707a1 1 0 012.485 1.085 1 1 0 01-1.085 2.485zM10 5a5 5 0 100 10 5 5 0 000-10z" clipRule="evenodd" />
      <path d="M12.293 7.293a1 1 0 011.414 0l2 2a1 1 0 01-1.414 1.414L13 9.414V13a1 1 0 11-2 0V9.414l-1.293 1.293a1 1 0 01-1.414-1.414l2-2z" />
    </svg>
);

const GpsIcon = ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${active ? 'animate-pulse text-red-500' : 'text-gray-400'}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
);

const getNoteClasses = (note: string) => {
    if (note.includes('1')) return 'bg-yellow-600 text-yellow-100';
    if (note.includes('2')) return 'bg-green-600 text-green-100';
    return 'bg-blue-600 text-blue-100';
};

interface MyTripCardProps {
  trip: FoundTrip;
  searchDate: string;
  updateData?: TripUpdateData;
  onOpenLiveStatus: () => void;
  language: Language;
  isPassenger?: boolean;
  onReportGpsLocation?: (tripId: string, locationData: { lat: number, lon: number, speed: number, nearestStationName: string }) => void;
}

const MyTripCard: React.FC<MyTripCardProps> = ({ trip, searchDate, updateData, onOpenLiveStatus, language, isPassenger, onReportGpsLocation }) => {
    const [now, setNow] = useState(new Date());
    const [isGpsTracking, setIsGpsTracking] = useState(false);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const watchIdRef = useRef<number | null>(null);

    useEffect(() => {
        const intervalId = setInterval(() => setNow(new Date()), 5000);
        return () => clearInterval(intervalId);
    }, []);

    const tripId = `${trip.lineName}-${trip.trainNumber}-${trip.departureTime}`;

    const findNearestStation = useCallback((lat: number, lon: number): string => {
        const line = trainLines.find(l => l.name === trip.lineName);
        if (!line) return '';
        const direction = line.directions.find(d => d.name === trip.directionName);
        if (!direction) return '';

        const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const R = 6371; const dLat = (lat2 - lat1) * (Math.PI / 180); const dLon = (lon2 - lon1) * (Math.PI / 180);
          const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
          return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
        };
        let closestStation: { name: string; distance: number } | null = null;
        direction.stations.forEach(st => {
            const distance = getDistance(lat, lon, st.lat, st.lon);
            if (!closestStation || distance < closestStation.distance) {
                closestStation = { name: st.name, distance };
            }
        });
        return closestStation?.name || '';
    }, [trip]);

    useEffect(() => {
        if (isGpsTracking && isPassenger && onReportGpsLocation) {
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
    }, [isGpsTracking, isPassenger, onReportGpsLocation, tripId, language, findNearestStation]);

    const { progress, nextStationName } = useMemo(() => {
        if (updateData?.location) {
            const line = trainLines.find(l => l.name === trip.lineName);
            const direction = line?.directions.find(d => d.name === trip.directionName);
            if (direction) {
                const stations = direction.stations.map(s => s.name);
                const currentStationIndex = stations.indexOf(updateData.location.stationName);
                if (currentStationIndex !== -1 && stations.length > 1) {
                    const progressPercent = (currentStationIndex / (stations.length - 1)) * 100;
                    return { progress: progressPercent, nextStationName: stations[currentStationIndex + 1] || null };
                }
            }
        }
        
        const [depH, depM] = trip.departureTime.split(':').map(Number);
        const [arrH, arrM] = trip.arrivalTime.split(':').map(Number);
        const depDT = new Date(); depDT.setHours(depH, depM, 0, 0);
        const arrDT = new Date(); arrDT.setHours(arrH, arrM, 0, 0);
        if (arrDT < depDT) arrDT.setDate(arrDT.getDate() + 1);

        const totalDuration = arrDT.getTime() - depDT.getTime();
        if(totalDuration <= 0) return { progress: null, nextStationName: null };

        const elapsed = now.getTime() - depDT.getTime();
        let timeProgress = (elapsed / totalDuration) * 100;
        if (elapsed < 0) timeProgress = 0;
        if (elapsed >= totalDuration) timeProgress = 100;

        return { progress: timeProgress, nextStationName: null };
    }, [trip, searchDate, now, updateData]);

    const cardBaseClasses = `relative bg-[var(--card-bg-color)]/80 backdrop-blur-sm p-4 rounded-lg transition-all duration-300 pt-8`;
    const isLive = updateData?.location?.timestamp && (new Date().getTime() - (updateData.location.timestamp?.getTime() ?? 0) < 5 * 60 * 1000);

    return (
        <div className={`${cardBaseClasses} neon-pulse-red-box`}>
            <div className="absolute top-[-1px] left-1/2 -translate-x-1/2">
                <h3 className="text-white font-bold px-4 py-1 bg-red-600 rounded-b-lg shadow-lg">{t('myTripTitle', language)}</h3>
            </div>
            
            <div className="flex justify-between items-start mt-4">
                <div className="flex items-center gap-3">
                    <SmallTrainIcon />
                    <div className="font-bold text-lg">{trip.trainNumber}</div>
                    <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${getNoteClasses(trip.notes)}`}>{trip.notes}</div>
                </div>
                <div className="text-right">
                    <div className="text-sm text-gray-400">{t('duration', language)}</div>
                    <div className="font-semibold text-red-300">{trip.duration}</div>
                </div>
            </div>

            <div className="flex items-center justify-between mt-4 text-center">
                <div>
                    <div className="text-sm text-gray-400">{t('departure', language)}</div>
                    <div className="font-mono text-xl font-bold">{trip.departureTime.replace(/\:/g, '.')}</div>
                </div>
                <div className="flex-grow flex items-center px-4">
                    <div className="w-full h-px bg-gray-500 relative">
                        {progress !== null && (
                            <div className="absolute top-1/2 -translate-y-1/2 w-full h-full">
                                <div className="absolute top-1/2" style={language === 'ar' ? { right: `${progress}%`, transform: 'translate(50%, -50%)' } : { left: `${progress}%`, transform: 'translate(-50%, -50%)' }}>
                                    <div className={`progress-dot ${isLive ? 'neon-pulse-dot' : ''}`} title={`Progress: ${Math.round(progress)}%`}></div>
                                    {nextStationName && <span className="absolute bottom-full mb-1 w-max max-w-xs px-2 py-0.5 bg-gray-900 text-cyan-300 text-[10px] font-semibold rounded-md left-1/2 -translate-x-1/2 whitespace-nowrap">{t('nextStation', language)}: {nextStationName}</span>}
                                </div>
                            </div>
                        )}
                        <div className="w-2 h-2 rounded-full bg-cyan-500 absolute top-1/2 -translate-y-1/2 left-0"></div>
                        <div className="w-2 h-2 rounded-full bg-gray-400 absolute top-1/2 -translate-y-1/2 right-0"></div>
                    </div>
                </div>
                <div>
                    <div className="text-sm text-gray-400">{t('arrival', language)}</div>
                    <div className="font-mono text-xl font-bold">{trip.arrivalTime.replace(/\:/g, '.')}</div>
                </div>
            </div>
            <div className="text-xs text-gray-500 mt-3 text-center truncate">{trip.directionName}</div>
            
            <div className="mt-4 pt-3 border-t border-red-500/30 flex justify-between gap-2">
                 {isPassenger && onReportGpsLocation && (
                    <button onClick={() => setIsGpsTracking(prev => !prev)} className={`flex-1 flex items-center justify-center gap-2 font-bold py-2 px-4 rounded-md transition duration-300 ${isGpsTracking ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-200'}`}>
                        <GpsIcon active={isGpsTracking} />
                        <span>{isGpsTracking ? t('stopSharingLocation', language) : t('shareLiveLocation', language)}</span>
                    </button>
                 )}
                 <button onClick={onOpenLiveStatus} className="flex-1 flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-md transition duration-300">
                    <LiveIcon />
                    <span>{t('liveTrip', language)}</span>
                </button>
            </div>
            {gpsError && <p className="text-xs text-red-400 text-center mt-2">{gpsError}</p>}
        </div>
    );
};
export default MyTripCard;
