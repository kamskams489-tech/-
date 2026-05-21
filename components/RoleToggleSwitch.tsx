import React from 'react';
import type { UserRole, Station } from '../types';
import { t, Language } from '../services/i18n';

interface RoleToggleSwitchProps {
    role: UserRole;
    onSetRole: (role: UserRole, stationName?: string) => void;
    language: Language;
    stations: Station[];
    waitingAtStation: string | null;
}

const RoleToggleSwitch: React.FC<RoleToggleSwitchProps> = ({ role, onSetRole, language, stations, waitingAtStation }) => {

    const handleWaitingStationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const stationName = e.target.value;
        if (stationName) {
            onSetRole('waiting', stationName);
        }
    };

    return (
        <div>
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => onSetRole('passenger')}
                    className={`w-full font-bold py-3 px-2 rounded-lg transition-all duration-300 text-sm
                        ${role === 'passenger' 
                            ? 'bg-cyan-500 text-white shadow-lg ring-2 ring-cyan-300' 
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`
                    }
                >
                    {t('iAmPassenger', language)}
                </button>
                <button
                    onClick={() => { if (role !== 'waiting') onSetRole('waiting', stations[0]?.name || ''); }}
                    className={`w-full font-bold py-3 px-2 rounded-lg transition-all duration-300 text-sm
                        ${role === 'waiting' 
                            ? 'bg-cyan-500 text-white shadow-lg ring-2 ring-cyan-300' 
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`
                    }
                >
                    {t('iAmWaiting', language)}
                </button>
            </div>
            
            {role === 'waiting' && (
                <select value={waitingAtStation || ''} onChange={handleWaitingStationChange} className="mt-2 w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-cyan-500 focus:border-cyan-500">
                    <option value="" disabled>{t('select', language)}</option>
                    {stations.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                </select>
            )}

            {role && (
                <button
                    onClick={() => onSetRole(null)}
                    className="w-full text-center text-xs text-gray-400 hover:text-red-400 hover:underline mt-3"
                >
                    {t('removeStatus', language)}
                </button>
            )}
        </div>
    );
};

export default RoleToggleSwitch;
