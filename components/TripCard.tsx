import React, { useMemo, useState, useEffect, useRef } from 'react';
import type { FoundTrip, TripUpdateData } from '../types';
import { t, Language } from '../services/i18n';
import { trainLines } from '../services/scheduleData';

interface TripCardProps {
    trip: FoundTrip;
    glowColor?: 'blue' | 'green' | 'red';
    searchDate: string;
    updateData?: TripUpdateData;
    onUpdateStatus: (status: string) => void;
    onReportLocation: (stationName: string) => void;
    onClearAllStatus: () => void;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onOpenLiveStatus: () => void;
    language: Language;
    searchResultGlowEffect: boolean;
    isLiveDisabled: boolean;
}

const getNoteClasses = (note: string) => {
    if (note.includes('1')) return 'bg-yellow-600 text-yellow-100';
    if (note.includes('2')) return 'bg-green-600 text-green-100';
    return 'bg-blue-600 text-blue-100';
};

const CheckCircleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
);
const ClockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
    </svg>
);
const XCircleIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
    </svg>
);
const StarIcon = ({ isFilled }: { isFilled: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill={isFilled ? 'currentColor' : 'none'} stroke="currentColor">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
    </svg>
);

const LocationPinIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
    </svg>
);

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

const LeafIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M4.083 9h1.946c.089-1.546.183-2.86.307-3.5H4.113c.124.64.218 1.954.307 3.5zm0-2H2.113l.447-2.236A2 2 0 014.512 3h10.976a2 2 0 011.952 1.427l.447 2.236h-2c.089 1.546.183 2.86.307 3.5h1.946c.089 1.546.183 2.86.307 3.5h-1.946c-.089 1.546-.183 2.86-.307 3.5h2.113l-.447 2.236A2 2 0 0115.488 17H4.512a2 2 0 01-1.952-1.427L2.113 13h2.113c-.124-.64-.218-1.954-.307-3.5H2.113h1.97h11.834h2c-.089-1.546-.183-2.86-.307-3.5h-1.946c-.089-1.546-.183-2.86-.307-3.5h1.946c-.089-1.546-.183-2.86-.307-3.5h-1.946z" clipRule="evenodd" />
    </svg>
);

const BellIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
    </svg>
);


const getStatusDetails = (status: TripUpdateData['status'], lang: Language) => {
    if (!status) return null;
    if (status === 'ON_TIME') return { badgeClass: 'bg-green-500 text-white', icon: <CheckCircleIcon />, cardClass: '', text: t('statusOnTime', lang) };
    if (status === 'DELAYED') return { badgeClass: 'bg-yellow-500 text-black', icon: <ClockIcon />, cardClass: '', text: t('statusDelayed', lang) };
    if (status === 'CANCELLED') return { badgeClass: 'bg-red-600 text-white', icon: <XCircleIcon />, cardClass: 'opacity-60', text: t('statusCancelled', lang) };
    return null;
};

const TripCard: React.FC<TripCardProps> = ({ trip, glowColor, searchDate, updateData, onUpdateStatus, onReportLocation, onClearAllStatus, isFavorited, onToggleFavorite, onOpenLiveStatus, language, searchResultGlowEffect, isLiveDisabled }) => {
    const [now, setNow] = useState(new Date());
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
    const [isStationSelectorOpen, setIsStationSelectorOpen] = useState(false);
    const statusMenuRef = useRef<HTMLDivElement>(null);

    const tripStations = useMemo(() => {
        const line = trainLines.find(l => l.name === trip.lineName);
        const direction = line?.directions.find(d => d.name === trip.directionName);
        return direction?.stations || [];
    }, [trip.lineName, trip.directionName]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) setIsStatusMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [statusMenuRef]);

    useEffect(() => {
        const intervalId = setInterval(() => setNow(new Date()), 5000);
        return () => clearInterval(intervalId);
    }, []);

    const { progress, nextStationName, estimatedDelayMins } = useMemo(() => {
        let currentDelay = 0;
        if (updateData?.status === 'DELAYED') currentDelay = 5; // Default 5 min if marked as delayed

        if (updateData?.location) {
            const line = trainLines.find(l => l.name === trip.lineName);
            const direction = line?.directions.find(d => d.name === trip.directionName);
            if (direction) {
                const stations = direction.stations.map(s => s.name);
                const currentStationIndex = stations.indexOf(updateData.location.stationName);
                if (currentStationIndex !== -1 && stations.length > 1) {
                    const progressPercent = (currentStationIndex / (stations.length - 1)) * 100;
                    
                    // Delay calculation: compare current time with scheduled time at this station
                    const scheduledTimeStr = direction.trips.find(t => t.trainNumber === trip.trainNumber)?.times[currentStationIndex];
                    if (scheduledTimeStr && updateData.location.timestamp) {
                        const [schH, schM] = scheduledTimeStr.split(':').map(Number);
                        const scheduledMinutes = schH * 60 + schM;
                        const reportTime = updateData.location.timestamp;
                        const reportMinutes = reportTime.getHours() * 60 + reportTime.getMinutes();
                        const delayMins = Math.max(0, reportMinutes - scheduledMinutes);
                        return { progress: progressPercent, nextStationName: stations[currentStationIndex + 1] || null, estimatedDelayMins: delayMins };
                    }

                    return { progress: progressPercent, nextStationName: stations[currentStationIndex + 1] || null, estimatedDelayMins: currentDelay };
                }
            }
        }
        
        if (searchDate !== new Date().toISOString().split('T')[0]) return { progress: null, nextStationName: null, estimatedDelayMins: 0 };

        const [depH, depM] = trip.departureTime.split(':').map(Number);
        const [arrH, arrM] = trip.arrivalTime.split(':').map(Number);
        const depDT = new Date(); depDT.setHours(depH, depM, 0, 0);
        const arrDT = new Date(); arrDT.setHours(arrH, arrM, 0, 0);
        if (arrDT < depDT) arrDT.setDate(arrDT.getDate() + 1);

        const totalDuration = arrDT.getTime() - depDT.getTime();
        if(totalDuration <= 0) return { progress: null, nextStationName: null, estimatedDelayMins: 0 };

        const elapsed = now.getTime() - depDT.getTime();
        let timeProgress = (elapsed / totalDuration) * 100;
        if (elapsed < 0) timeProgress = 0;
        if (elapsed >= totalDuration) timeProgress = 100;

        return { progress: timeProgress, nextStationName: null, estimatedDelayMins: currentDelay };
    }, [trip, searchDate, now, updateData]);

    const etaTime = useMemo(() => {
        if (!estimatedDelayMins) return null;
        const [h, m] = trip.arrivalTime.split(':').map(Number);
        const totalMins = h * 60 + m + estimatedDelayMins;
        const newH = Math.floor(totalMins / 60) % 24;
        const newM = totalMins % 60;
        return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
    }, [trip.arrivalTime, estimatedDelayMins]);

    const displayDate = new Date(searchDate).toLocaleDateString(language === 'ar' ? 'ar-DZ' : language, { day: '2-digit', month: '2-digit', year: 'numeric' });
    const statusDetails = getStatusDetails(updateData?.status, language);
    const cardBaseClasses = `relative bg-[var(--card-bg-color)]/80 backdrop-blur-sm p-4 rounded-lg border border-white/10 transition-all duration-300 pt-8`;
    const isCancelled = updateData?.status === 'CANCELLED';
    const isLive = updateData?.location?.timestamp && (new Date().getTime() - (updateData.location.timestamp?.getTime() ?? 0) < 5 * 60 * 1000);

    const ecoSavings = useMemo(() => {
        const [h, m] = trip.duration.split(':').map(Number);
        const hours = h + m / 60;
        const distanceKm = hours * 60; // Estimated 60km/h
        const savingKg = (distanceKm * 0.09).toFixed(1); // 90g saved per km
        return savingKg;
    }, [trip.duration]);

    const passengersCount = useMemo(() => {
        if (!updateData?.passengers) return 0;
        return Object.keys(updateData.passengers).length;
    }, [updateData?.passengers]);

    const occupancyLevel = useMemo(() => {
        if (passengersCount > 5) return { label: t('busy', language) || 'مزدحم', color: 'text-red-400' };
        if (passengersCount > 2) return { label: t('medium', language) || 'متوسط', color: 'text-yellow-400' };
        return { label: t('empty', language) || 'هادئ', color: 'text-green-400' };
    }, [passengersCount, language]);

    const handleNotifyMe = () => {
        if (!("Notification" in window)) return;
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                alert(t('notificationEnabled', language) || 'تم تفعيل التنبيه لهذه الرحلة!');
            }
        });
    };

    const countdownMins = useMemo(() => {
        if (searchDate !== new Date().toISOString().split('T')[0]) return null;
        const [depH, depM] = trip.departureTime.split(':').map(Number);
        const depTotalMins = depH * 60 + depM;
        const nowTotalMins = now.getHours() * 60 + now.getMinutes();
        const diff = depTotalMins - nowTotalMins;
        if (diff > 0 && diff <= 60) return diff;
        return null;
    }, [trip.departureTime, searchDate, now]);

    return (
        <div className={`${cardBaseClasses} ${glowColor === 'blue' && searchResultGlowEffect ? 'neon-glow-box' : ''} ${glowColor === 'green' && searchResultGlowEffect ? 'neon-glow-green-box' : ''} ${glowColor === 'red' ? 'neon-pulse-red-box' : ''} ${statusDetails?.cardClass || ''}`}>
             {isStationSelectorOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-30 p-4" onClick={() => setIsStationSelectorOpen(false)}>
                    <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-lg w-full max-w-xs flex flex-col" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-semibold text-cyan-400 p-4 border-b border-gray-700">{t('selectTrainStation', language)}</h3>
                        <div className="max-h-80 overflow-y-auto p-2">
                            {tripStations.map((station) => <button key={station.name} onClick={() => {onReportLocation(station.name); setIsStationSelectorOpen(false);}} className="w-full text-left p-3 rounded-md hover:bg-cyan-600/50 transition-colors duration-200">{station.name}</button>)}
                        </div>
                        <div className="p-2 border-t border-gray-700">
                            <button onClick={() => setIsStationSelectorOpen(false)} className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors">{t('cancel', language)}</button>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-2">
                <span className="text-gray-400 dark:text-gray-300 text-xs font-semibold px-3 py-0.5 rounded-full bg-black/10 dark:bg-gray-900/50 border border-black/10 dark:border-gray-600">{displayDate}</span>
                <span className="flex items-center gap-1 text-[10px] bg-green-900/30 text-green-400 px-2 py-0.5 rounded-full border border-green-500/20" title={t('ecoImpactInfo', language) || 'توفير انبعاثات الكربون باختيار القطار'}>
                    <LeafIcon />
                    {ecoSavings}kg
                </span>
            </div>
             <button onClick={onToggleFavorite} className={`absolute top-2 right-3 p-1 rounded-full transition-colors duration-200 ${isFavorited ? 'text-yellow-400 hover:text-yellow-300' : 'text-gray-500 hover:text-yellow-400'}`} aria-label={t(isFavorited ? 'removeFromFavorites' : 'addToFavorites', language)} title={t(isFavorited ? 'removeFromFavorites' : 'addToFavorites', language)}><StarIcon isFilled={isFavorited} /></button>
            <div className="absolute top-0 left-3 bg-gray-600/80 text-gray-300 text-[11px] font-bold px-3 py-1 rounded-b-lg tracking-wide">{trip.lineName}</div>
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                    <SmallTrainIcon />
                    <div className="font-bold text-lg">{trip.trainNumber}</div>
                    <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${getNoteClasses(trip.notes)}`}>{trip.notes}</div>
                    {countdownMins !== null && (
                        <div className="flex items-center gap-1 bg-red-600/20 text-red-400 px-2 py-0.5 rounded-full text-[10px] font-bold animate-pulse border border-red-500/30">
                            <ClockIcon />
                            {t('startingIn', language)} {countdownMins} {t('mins', language)}
                        </div>
                    )}
                </div>
                <div className="text-right">
                    <div className="text-sm text-gray-500 dark:text-gray-400">{t('duration', language)}</div>
                    <div className="font-semibold text-accent-glow-text">{trip.duration}</div>
                </div>
            </div>
            <div className="flex items-center justify-between mt-4 text-center">
                <div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{t('departure', language)}</div>
                    <div className={`font-mono text-xl font-bold ${isCancelled ? 'line-through' : ''}`}>{trip.departureTime.replace(/\:/g, '.')}</div>
                </div>
                <div className="flex-grow flex items-center px-4">
                    <div className="w-full h-px bg-gray-400 dark:bg-gray-500 relative">
                        {progress !== null && <div className="absolute top-1/2 -translate-y-1/2 w-full h-full"><div className="absolute top-1/2" style={language === 'ar' ? { right: `${progress}%`, transform: 'translate(50%, -50%)' } : { left: `${progress}%`, transform: 'translate(-50%, -50%)' }}><div className={`progress-dot ${isLive ? 'neon-pulse-dot' : ''}`} title={`Progress: ${Math.round(progress)}%`}></div>{nextStationName && <span className="absolute bottom-full mb-1 w-max max-w-xs px-2 py-0.5 bg-gray-900 text-cyan-300 text-[10px] font-semibold rounded-md left-1/2 -translate-x-1/2 whitespace-nowrap">{t('nextStation', language)}: {nextStationName}</span>}</div></div>}
                        <div className="w-2 h-2 rounded-full bg-cyan-500 absolute top-1/2 -translate-y-1/2 left-0"></div><div className="w-2 h-2 rounded-full bg-gray-500 dark:bg-gray-400 absolute top-1/2 -translate-y-1/2 right-0"></div>
                    </div>
                </div>
                <div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{t('arrival', language)}</div>
                    <div className={`font-mono text-xl font-bold ${isCancelled ? 'line-through' : ''}`}>{trip.arrivalTime.replace(/\:/g, '.')}</div>
                    {etaTime && etaTime !== trip.arrivalTime && (
                        <div className="text-[10px] text-red-400 font-bold animate-pulse">
                            ETA: {etaTime.replace(/\:/g, '.')} (+{estimatedDelayMins}m)
                        </div>
                    )}
                </div>
            </div>
            <div className="text-xs text-gray-500 mt-3 text-center truncate">{trip.directionName}</div>
            <div className="mt-4 pt-3 border-t border-black/10 dark:border-gray-600/50">
                <div className={`flex justify-between items-center min-h-[36px] ${language !== 'ar' ? 'flex-row-reverse' : ''}`}>
                    <div className="flex gap-2">
                        <button onClick={handleNotifyMe} className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-700/50 rounded-md transition-all" title={t('notifyMeArrival', language) || 'نبهني عند الوصول'}>
                            <BellIcon />
                        </button>
                        <div className="flex items-center gap-2">
                            <div className="relative" ref={statusMenuRef}>
                                <button disabled={isLiveDisabled} onClick={() => setIsStatusMenuOpen(p => !p)} className="flex items-center gap-1.5 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 text-xs font-semibold py-1.5 px-2.5 rounded-md transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed" title={isLiveDisabled ? t('liveFeaturesDisabled', language) : t('updateTripStatus', language)}><EditIcon /></button>
                                {isStatusMenuOpen && <div className={`absolute bottom-full right-0 mb-2 w-48 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-md shadow-lg z-10 p-1 origin-bottom-right`}>
                                    <button onClick={() => {onUpdateStatus('ON_TIME'); setIsStatusMenuOpen(false);}} className="w-full text-left px-3 py-1.5 text-sm text-green-500 dark:text-green-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center gap-2 rounded-md"><CheckCircleIcon/> {t('statusOnTime', language)}</button>
                                    <button onClick={() => {onUpdateStatus('DELAYED'); setIsStatusMenuOpen(false);}} className="w-full text-left px-3 py-1.5 text-sm text-yellow-500 dark:text-yellow-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center gap-2 rounded-md"><ClockIcon/> {t('statusDelayed', language)}</button>
                                    <button onClick={() => {onUpdateStatus('CANCELLED'); setIsStatusMenuOpen(false);}} className="w-full text-left px-3 py-1.5 text-sm text-red-500 dark:text-red-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center gap-2 rounded-md"><XCircleIcon/> {t('statusCancelled', language)}</button>
                                    <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                                    <button onClick={() => { setIsStatusMenuOpen(false); setIsStationSelectorOpen(true); }} className="w-full text-left px-3 py-1.5 text-sm text-cyan-500 dark:text-cyan-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center gap-2 rounded-md"><LocationPinIcon/> {t('reportLocation', language)}</button>
                                    <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                                    <button onClick={() => {onClearAllStatus(); setIsStatusMenuOpen(false);}} className="w-full text-left px-3 py-1.5 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md">{t('clearAllStatus', language)}</button>
                                </div>}
                            </div>
                            <button onClick={onOpenLiveStatus} disabled={isLiveDisabled} className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-1.5 px-3 rounded-md transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed" title={isLiveDisabled ? t('liveFeaturesDisabled', language) : t('liveTrip', language)}><LiveIcon /></button>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {statusDetails && <div className={`flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full ${statusDetails.badgeClass}`}>{statusDetails.icon}<span>{statusDetails.text}</span></div>}
                        <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md bg-black/20 ${occupancyLevel.color}`}>
                            <span>👥</span>
                            <span>{occupancyLevel.label}</span>
                        </div>
                        {updateData?.location?.stationName && <div className="flex items-center gap-1.5 text-sm text-cyan-500 dark:text-cyan-300"><LocationPinIcon /><span className="font-medium">{t('trainNear', language, { stationName: updateData.location.stationName })}</span></div>}
                        {!statusDetails && !updateData?.location && <p className="text-sm text-gray-500 italic">{t('noStatusUpdate', language)}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TripCard;