import React, { useMemo } from 'react';
import type { FoundTrip } from '../types';
import { t, Language } from '../services/i18n';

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

const getNoteClasses = (note: string) => {
    if (note.includes('1')) return 'bg-yellow-600 text-yellow-100';
    if (note.includes('2')) return 'bg-green-600 text-green-100';
    return 'bg-blue-600 text-blue-100';
};

interface NextTripCardProps {
  trip: FoundTrip;
  onOpenLiveStatus: () => void;
  language: Language;
  glowColor?: 'blue' | 'green' | 'red';
}

const NextTripCard: React.FC<NextTripCardProps> = ({ trip, onOpenLiveStatus, language, glowColor = 'blue' }) => {
    const [now, setNow] = React.useState(new Date());
    const cardBaseClasses = `relative bg-[var(--card-bg-color)]/80 backdrop-blur-sm p-4 rounded-lg transition-all duration-300 pt-8`;

    React.useEffect(() => {
        const intervalId = setInterval(() => setNow(new Date()), 10000);
        return () => clearInterval(intervalId);
    }, []);

    const countdownMins = React.useMemo(() => {
        const [depH, depM] = trip.departureTime.split(':').map(Number);
        const depTotalMins = depH * 60 + depM;
        const nowTotalMins = now.getHours() * 60 + now.getMinutes();
        const diff = depTotalMins - nowTotalMins;
        if (diff > 0 && diff <= 120) return diff; // Show up to 2 hours for next trip
        return null;
    }, [trip.departureTime, now]);

    const glowClasses = useMemo(() => {
        if (glowColor === 'red') return 'neon-pulse-red-box border-red-500/50';
        if (glowColor === 'green') return 'neon-glow-green-box border-green-500/50';
        return 'neon-glow-box border-[var(--accent-glow-border)]';
    }, [glowColor]);

    const headerClasses = useMemo(() => {
        if (glowColor === 'red') return 'bg-red-600';
        if (glowColor === 'green') return 'bg-green-600';
        return 'bg-gradient-to-r from-[var(--accent-glow-start)] to-[var(--accent-glow-end)]';
    }, [glowColor]);

    return (
        <div className={`${cardBaseClasses} ${glowClasses}`}>
            <div className="absolute top-[-1px] left-1/2 -translate-x-1/2">
                <h3 className={`text-white font-bold px-4 py-1 rounded-b-lg shadow-lg ${headerClasses}`}>{t('nextTripTitle', language)}</h3>
            </div>
            
            <div className="flex justify-between items-start mt-4">
                <div className="flex items-center gap-3">
                    <SmallTrainIcon />
                    <div className="font-bold text-lg">{trip.trainNumber}</div>
                    <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${getNoteClasses(trip.notes)}`}>{trip.notes}</div>
                    {countdownMins !== null && (
                        <div className="flex items-center gap-1 bg-cyan-600/20 text-cyan-400 px-2 py-0.5 rounded-full text-[10px] font-bold animate-pulse border border-cyan-500/30">
                            {t('startingIn', language)} {countdownMins} {t('mins', language)}
                        </div>
                    )}
                </div>
                <div className="text-right">
                    <div className="text-sm text-gray-400">{t('duration', language)}</div>
                    <div className="font-semibold text-accent-glow-text">{trip.duration}</div>
                </div>
            </div>

            <div className="flex items-center justify-between mt-4 text-center">
                <div>
                    <div className="text-sm text-gray-400">{t('departure', language)}</div>
                    <div className="font-mono text-xl font-bold">{trip.departureTime.replace(/\:/g, '.')}</div>
                </div>
                 <div className="flex-grow flex items-center px-4">
                    <div className="w-full h-px bg-gray-500 relative">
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
            
            <div className="mt-4 pt-3 border-t border-[var(--accent-glow-border)]/30 flex justify-center">
                 <button onClick={onOpenLiveStatus} className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-md transition duration-300">
                    <LiveIcon />
                    <span>{t('liveTrip', language)}</span>
                </button>
            </div>
        </div>
    );
};
export default NextTripCard;