import React from 'react';
import type { InterchangeInfo, FoundTrip, TripUpdateData } from '../types';
import { t, Language } from '../services/i18n';

interface InterchangeTripCardProps {
    trip: InterchangeInfo;
    language: Language;
    glowColor?: 'blue' | 'green' | 'red';
    onOpenLiveStatus: (trip: FoundTrip) => void;
    searchResultGlowEffect: boolean;
    isLiveDisabled: boolean;
    updateData1?: TripUpdateData;
    updateData2?: TripUpdateData;
}

const ChangeIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
);

const LiveIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
      <path d="M19.428 10.632a1 1 0 00-1.316-1.5l-6.332 2.715A3.5 3.5 0 008.21 9.281L6.924 3.39a1 1 0 00-1.848 0L3.79 9.28a3.5 3.5 0 00-2.57 3.544l2.715 6.332a1 1 0 001.848-.794L6.071 13.5a3.5 3.5 0 003.544-2.57l6.332-2.715a1 1 0 00.276-.399.997.997 0 00-.81-.984z" />
      <path fillRule="evenodd" d="M12.293 8.293a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L13 10.414V13a1 1 0 11-2 0V9a1 1 0 011-1h4a1 1 0 110 2h-1.586l-1.707-1.707z" clipRule="evenodd" />
    </svg>
);


const InterchangeTripCard: React.FC<InterchangeTripCardProps> = ({ trip, language, glowColor, onOpenLiveStatus, searchResultGlowEffect, isLiveDisabled, updateData1, updateData2 }) => {
  const [now, setNow] = React.useState(new Date());
  const departureStation = trip.leg1.directionName.split(' → ')[0];
  const arrivalStation = trip.leg2.directionName.split(' → ')[1];

  React.useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(intervalId);
  }, []);

  const countdownMins = React.useMemo(() => {
    const [depH, depM] = trip.leg1.departureTime.split(':').map(Number);
    const depTotalMins = depH * 60 + depM;
    const nowTotalMins = now.getHours() * 60 + now.getMinutes();
    const diff = depTotalMins - nowTotalMins;
    if (diff > 0 && diff <= 60) return diff;
    return null;
  }, [trip.leg1.departureTime, now]);

  const cardClasses = `bg-[var(--card-bg-color)]/80 backdrop-blur-sm p-5 rounded-xl shadow-lg border relative overflow-hidden transition-all duration-300 ${
    glowColor === 'blue' && searchResultGlowEffect 
      ? 'border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]' 
      : glowColor === 'green' && searchResultGlowEffect 
        ? 'neon-glow-green-box border-green-500/50' 
        : glowColor === 'red'
          ? 'neon-pulse-red-box'
          : 'border-purple-500/50'
  }`;

  return (
    <div className={cardClasses}>
      {/* Header with summary */}
      <div className="flex justify-between items-center mb-6 border-b border-gray-700/50 pb-4">
        <div>
          <h3 className="text-sm font-bold text-purple-400 uppercase tracking-wider">{t('interchangeTrip', language)}</h3>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-gray-400 text-xs">{departureStation}</span>
             <ChangeIcon />
             <span className="text-gray-400 text-xs">{arrivalStation}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-gray-500 uppercase font-bold">{t('totalDuration', language)}</div>
          <div className="text-lg font-bold text-white leading-none">{trip.totalDuration}</div>
        </div>
      </div>

      <div className="relative pl-6 space-y-8">
        {/* Connection Line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-0.5 border-l-2 border-dashed border-gray-600"></div>

        {/* LEG 1 */}
        <div className="relative">
          <div className="absolute -left-[30px] top-1.5 w-4 h-4 rounded-full bg-cyan-500 border-4 border-gray-900 z-10"></div>
          <div className={`bg-gray-800/40 p-4 rounded-xl border group hover:border-cyan-500/50 transition-colors ${updateData1?.status === 'DELAYED' ? 'border-red-500/50' : 'border-gray-700'}`}>
            <div className="flex justify-between items-start mb-2">
                <div>
                   <span className="text-[10px] font-bold text-cyan-400 uppercase">{t('leg1', language)}</span>
                   <h4 className="text-lg font-bold text-white">{trip.leg1.lineName}</h4>
                </div>
                <div className="flex flex-col items-end gap-1">
                    <div className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded text-xs font-mono font-bold">
                        #{trip.leg1.trainNumber}
                    </div>
                    {countdownMins !== null && (
                        <div className="flex items-center gap-1 bg-red-600/20 text-red-400 px-2 py-0.5 rounded-full text-[10px] font-bold animate-pulse border border-red-500/30">
                            {t('startingIn', language)} {countdownMins} {t('mins', language)}
                        </div>
                    )}
                    {updateData1?.status === 'DELAYED' && (
                        <span className="text-[10px] text-red-400 font-bold animate-pulse">{t('statusDelayed', language)}</span>
                    )}
                </div>
            </div>
            
            <div className="flex justify-between items-end">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">{t('departure', language)}</span>
                        <span className="font-mono font-bold text-cyan-300">{trip.leg1.departureTime.replace(':', '.')}</span>
                    </div>
                    <div className="font-medium text-sm text-gray-300">{departureStation}</div>
                </div>
                <div className="text-right space-y-1">
                    <div className="flex items-center gap-2 justify-end">
                        <span className="text-xs text-gray-500">{t('arrival', language)}</span>
                        <span className="font-mono font-bold text-gray-300">{trip.leg1.arrivalTime.replace(':', '.')}</span>
                    </div>
                    <div className="font-medium text-sm text-gray-400">{trip.interchangeAt}</div>
                </div>
            </div>
            
            <button
                onClick={() => onOpenLiveStatus(trip.leg1)}
                disabled={isLiveDisabled}
                className="w-full mt-3 flex items-center justify-center gap-2 bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 py-1.5 rounded-lg border border-cyan-500/20 transition-all text-xs font-bold"
            >
                <LiveIcon /> {t('liveStatus', language)}
            </button>
          </div>
        </div>

        {/* THE TRANSFER POINT */}
        <div className="relative">
          <div className="absolute -left-[30px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-purple-500 border-4 border-gray-900 z-10 flex items-center justify-center">
             <div className="w-1 h-1 rounded-full bg-white"></div>
          </div>
          <div className="flex items-center justify-between py-2 px-4 bg-purple-500/5 rounded-lg border border-purple-500/20">
             <div className="flex items-center gap-3">
                <ChangeIcon />
                <div>
                   <div className="text-[10px] uppercase font-bold text-purple-400">{t('changeAt', language)}</div>
                   <div className="text-sm font-bold text-white">{trip.interchangeAt}</div>
                </div>
             </div>
             <div className="text-right">
                <div className="text-[10px] uppercase font-bold text-gray-500">{t('waitTime', language)}</div>
                <div className="text-sm font-bold text-purple-300">{trip.waitTime}</div>
             </div>
          </div>
        </div>

        {/* LEG 2 */}
        <div className="relative">
          <div className="absolute -left-[30px] top-1.5 w-4 h-4 rounded-full bg-green-500 border-4 border-gray-900 z-10"></div>
          <div className={`bg-gray-800/40 p-4 rounded-xl border group hover:border-green-500/50 transition-colors ${updateData2?.status === 'DELAYED' ? 'border-red-500/50' : 'border-gray-700'}`}>
            <div className="flex justify-between items-start mb-2">
                <div>
                   <span className="text-[10px] font-bold text-green-400 uppercase">{t('leg2', language)}</span>
                   <h4 className="text-lg font-bold text-white">{trip.leg2.lineName}</h4>
                </div>
                <div className="flex flex-col items-end gap-1">
                    <div className="bg-green-500/10 text-green-400 border border-green-500/30 px-2 py-0.5 rounded text-xs font-mono font-bold">
                        #{trip.leg2.trainNumber}
                    </div>
                    {updateData2?.status === 'DELAYED' && (
                        <span className="text-[10px] text-red-400 font-bold animate-pulse">{t('statusDelayed', language)}</span>
                    )}
                </div>
            </div>
            
            <div className="flex justify-between items-end">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">{t('departure', language)}</span>
                        <span className="font-mono font-bold text-green-300">{trip.leg2.departureTime.replace(':', '.')}</span>
                    </div>
                    <div className="font-medium text-sm text-gray-400">{trip.interchangeAt}</div>
                </div>
                <div className="text-right space-y-1">
                    <div className="flex items-center gap-2 justify-end">
                        <span className="text-xs text-gray-500">{t('arrival', language)}</span>
                        <span className="font-mono font-bold text-white">{trip.leg2.arrivalTime.replace(':', '.')}</span>
                    </div>
                    <div className="font-medium text-sm text-gray-300">{arrivalStation}</div>
                </div>
            </div>

            <button
                onClick={() => onOpenLiveStatus(trip.leg2)}
                disabled={isLiveDisabled}
                className="w-full mt-3 flex items-center justify-center gap-2 bg-green-600/20 hover:bg-green-600/40 text-green-300 py-1.5 rounded-lg border border-green-500/20 transition-all text-xs font-bold"
            >
                <LiveIcon /> {t('liveStatus', language)}
            </button>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-6 flex items-start gap-3 bg-gray-900/50 p-3 rounded-lg border border-gray-700/50">
         <div className="p-2 bg-gray-800 rounded-full text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
         </div>
         <p className="text-[10px] text-gray-500 leading-tight">
            {language === 'ar' 
                ? `يرجى الانتباه: يجب النزول في محطة ${trip.interchangeAt} والتبديل إلى القطار التالي رقم ${trip.leg2.trainNumber} المتجه نحو ${arrivalStation}.`
                : `Note: You must get off at ${trip.interchangeAt} and switch to train #${trip.leg2.trainNumber} heading to ${arrivalStation}.`}
         </p>
      </div>
    </div>
  );
};

// Fix: Add default export to resolve import error in ScheduleTable.tsx and complete component JSX.
export default InterchangeTripCard;