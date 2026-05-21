import React, { useMemo } from 'react';
import type { ParticipantData, Station } from '../types';
import { t, Language } from '../services/i18n';

interface ParticipantsModalProps {
    isOpen: boolean;
    onClose: () => void;
    participantData: ParticipantData | null;
    stations: Station[];
    language: Language;
}

const ParticipantsModal: React.FC<ParticipantsModalProps> = ({ isOpen, onClose, participantData, stations, language }) => {
    const { passengerCount, waitingCounts } = useMemo(() => {
        if (!participantData) return { passengerCount: 0, waitingCounts: {} };
        const pCount = Object.keys(participantData.passengers || {}).length;
        const wCounts: Record<string, number> = {};
        Object.entries(participantData.waiting || {}).forEach(([stationName, uids]) => {
            wCounts[stationName] = (uids as Set<string>).size;
        });
        return { passengerCount: pCount, waitingCounts: wCounts };
    }, [participantData]);

    if (!isOpen) return null;

    const sortedWaitingStations = stations
        .map(station => ({ name: station.name, count: waitingCounts[station.name] || 0 }))
        .filter(station => station.count > 0)
        .sort((a, b) => b.count - a.count);

    return (
        <div className="fixed inset-0 z-[60] bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-800 rounded-xl shadow-lg w-full max-w-sm flex flex-col border border-gray-700" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-cyan-400">{t('liveCrowdStatusTitle', language)}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                </header>

                <main className="p-4 space-y-4">
                    <div className="p-4 bg-gray-700/50 rounded-lg text-center">
                        <p className="text-sm text-cyan-400 font-semibold">{t('passengersOnBoard', language)}</p>
                        <p className="text-4xl font-bold neon-glow-text text-white">{passengerCount}</p>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-2 text-yellow-400">{t('peopleWaitingAtStations', language)}</h4>
                        <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                            {sortedWaitingStations.length > 0 ? (
                                sortedWaitingStations.map(station => (
                                    <div key={station.name} className="flex justify-between items-center p-2 rounded-md bg-gray-700/50">
                                        <span className="text-gray-200">{station.name}</span>
                                        <span className="font-bold text-yellow-300 bg-gray-900/50 px-2.5 py-1 rounded-md text-sm">{station.count}</span>
                                    </div>
                                ))
                            ) : (
                                <p className="text-gray-500 text-sm text-center py-4">{t('noStatusUpdate', language)}</p>
                            )}
                        </div>
                    </div>
                </main>
                
                <footer className="p-2 border-t border-gray-700">
                    <button onClick={onClose} className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors">{t('close', language)}</button>
                </footer>
            </div>
        </div>
    );
};

export default ParticipantsModal;