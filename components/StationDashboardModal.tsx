import React, { useMemo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { trainLines } from '../services/scheduleData';
import { t, Language } from '../services/i18n';
import type { TripUpdateData, ParticipantData } from '../types';

interface StationDashboardModalProps {
    isOpen: boolean;
    onClose: () => void;
    stationName: string;
    language: Language;
    tripUpdates: Record<string, TripUpdateData>;
    participantData: Record<string, ParticipantData>;
}

interface UpcomingTrain {
    id: string;
    trainNumber: string;
    lineName: string;
    directionName: string;
    scheduledTime: string;
    timeMins: number;
    status: string;
    passengers: number;
    waiting: number;
    color: string;
    isArrival: boolean;
    isDeparture: boolean;
}

const StationDashboardModal: React.FC<StationDashboardModalProps> = ({ isOpen, onClose, stationName, language, tripUpdates, participantData }) => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => setCurrentTime(new Date()), 30000);
        return () => clearInterval(interval);
    }, []);

    const timeToMinutes = (time: string): number => {
        if (!time) return Infinity;
        const [h, m] = time.split(':').map(Number);
        return h * 60 + m;
    };

    const upcomingTrains = useMemo(() => {
        if (!stationName) return [];
        const today = new Date().toISOString().split('T')[0];
        const nowMins = currentTime.getHours() * 60 + currentTime.getMinutes();
        const trains: UpcomingTrain[] = [];

        trainLines.forEach(line => {
            line.directions.forEach(dir => {
                const stationIdx = dir.stations.findIndex(s => s.name === stationName);
                if (stationIdx !== -1) {
                    dir.trips.forEach(trip => {
                        const timeStr = trip.times[stationIdx];
                        if (timeStr) {
                            const timeMins = timeToMinutes(timeStr);
                            // Show trains from 10 mins ago to 180 mins from now
                            if (timeMins >= nowMins - 10 && timeMins <= nowMins + 180) {
                                const datedId = `${today}-${line.name}-${trip.trainNumber}-${trip.departureTime}`;
                                const update = tripUpdates[datedId];
                                const pData = participantData[datedId];
                                
                                trains.push({
                                    id: datedId,
                                    trainNumber: trip.trainNumber,
                                    lineName: line.name,
                                    directionName: dir.name,
                                    scheduledTime: timeStr,
                                    timeMins,
                                    status: update?.status || 'ON_TIME',
                                    passengers: pData?.passengers ? Object.keys(pData.passengers).length : 0,
                                    waiting: pData?.waiting?.[stationName]?.size || 0,
                                    color: line.color,
                                    isArrival: stationIdx === dir.stations.length - 1,
                                    isDeparture: stationIdx === 0
                                });
                            }
                        }
                    });
                }
            });
        });

        return trains.sort((a, b) => a.timeMins - b.timeMins);
    }, [stationName, currentTime, tripUpdates, participantData]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md" onClick={onClose}>
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="bg-gray-900 border border-cyan-500/50 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-[0_0_30px_rgba(6,182,212,0.2)]"
                    onClick={e => e.stopPropagation()}
                >
                    <header className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                                    <line x1="4" y1="22" x2="4" y2="15"/>
                                </svg>
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">{stationName}</h2>
                                <p className="text-cyan-400/70 text-sm font-mono uppercase tracking-wider">{t('liveStationBoard', language) || 'لوحة المحطة المباشرة'}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-mono text-cyan-400 font-bold">
                                {currentTime.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                            </div>
                            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors text-sm mt-1">{t('close', language)}</button>
                        </div>
                    </header>

                    <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
                        <div className="space-y-3">
                            {upcomingTrains.length > 0 ? (
                                upcomingTrains.map((train) => {
                                    const minutesLeft = train.timeMins - (currentTime.getHours() * 60 + currentTime.getMinutes());
                                    const isNow = minutesLeft <= 0;
                                    
                                    return (
                                        <motion.div 
                                            key={train.id}
                                            initial={{ x: -20, opacity: 0 }}
                                            animate={{ x: 0, opacity: 1 }}
                                            className="bg-gray-800/40 border border-gray-700/50 rounded-xl p-4 flex items-center gap-4 hover:border-cyan-500/30 transition-all group"
                                        >
                                            <div className="flex flex-col items-center justify-center min-w-[70px] border-r border-gray-700 pr-4">
                                                <span className={`text-xl font-mono font-bold ${isNow ? 'text-green-400 animate-pulse' : 'text-white'}`}>
                                                    {train.scheduledTime}
                                                </span>
                                                <span className="text-[10px] text-gray-500 uppercase font-bold tracking-tighter">
                                                    {isNow ? (t('arriving', language) || 'يصل الآن') : `${minutesLeft} min`}
                                                </span>
                                            </div>

                                            <div className="flex-grow">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: train.color }}></span>
                                                    <span className="text-sm font-bold text-gray-300">#{train.trainNumber}</span>
                                                    <span className="text-xs text-cyan-400/80 line-clamp-1">{train.directionName}</span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                                                        train.status === 'DELAYED' ? 'bg-red-500/20 text-red-400' : 
                                                        train.status === 'PROBLEM' ? 'bg-yellow-500/20 text-yellow-400' : 
                                                        'bg-green-500/20 text-green-400'
                                                    }`}>
                                                        {t(`status${train.status.charAt(0).toUpperCase() + train.status.slice(1).toLowerCase()}`, language)}
                                                    </div>
                                                    <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                                        <span className="flex items-center gap-1">👥 {train.passengers}</span>
                                                        <span className="flex items-center gap-1">📍 {train.waiting} {t('waiting', language)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <path d="M5 12h14M12 5l7 7-7 7"/>
                                                    </svg>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })
                            ) : (
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-600">
                                        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="10"/>
                                            <line x1="12" y1="8" x2="12" y2="12"/>
                                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                                        </svg>
                                    </div>
                                    <p className="text-gray-500">{t('noUpcomingTrips', language) || 'لا توجد رحلات قادمة حالياً'}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <footer className="p-4 bg-gray-900 border-t border-gray-800">
                         <div className="flex items-center justify-center gap-6 text-[10px] text-gray-500 uppercase font-bold tracking-widest">
                            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-500"></span> {t('statusOnTime', language)}</span>
                            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-500"></span> {t('statusDelayed', language)}</span>
                            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> {t('statusProblem', language)}</span>
                         </div>
                    </footer>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default StationDashboardModal;
