
import React, { useMemo } from 'react';
import type { Language } from '../services/i18n';
import { t } from '../services/i18n';
import type { FoundTrip, ParticipantData } from '../types';

const TrainIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-[var(--primary-text)]" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M11.905 2.014a.75.75 0 01.89 0l4.25 2.5a.75.75 0 01.355.65V15a.75.75 0 01-.75.75h-1.5a.75.75 0 01-.75-.75v-1.5a.75.75 0 00-.75-.75H7.5a.75.75 0 00-.75.75V15a.75.75 0 01-.75-.75H4.5a.75.75 0 01-.75-.75V5.164a.75.75 0 01.356-.65l4.25-2.5a.75.75 0 01.5-.164h3.55a.75.75 0 01.5.164zM10 4.5a.75.75 0 00-.75.75v2a.75.75 0 001.5 0v-2A.75.75 0 0010 4.5zM3.5 17.5a1 1 0 100-2 1 1 0 000 2zM16.5 17.5a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      <path d="M4.5 16a.5.5 0 000 1h11a.5.5 0 000-1H4.5z" />
    </svg>
);

const SettingsIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const LiveViewIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 3.5a1.5 1.5 0 011.5 1.5v.033a7.5 7.5 0 015.12 4.193l.317.951-3.13-1.044A1.5 1.5 0 0112.5 10.5v-.017a4.5 4.5 0 00-4.04-4.04 1.5 1.5 0 01-1.46-2.923A1.5 1.5 0 0110 3.5z" />
        <path d="M3.143 8.143a7.5 7.5 0 0110.714 0l1.43 1.43a1.5 1.5 0 01-2.122 2.121L12 10.586V13a1.5 1.5 0 11-3 0v-2.414l-1.146 1.147a1.5 1.5 0 01-2.121-2.121l-2.59-2.59z" />
    </svg>
);

const CrowdIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
        <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a7 7 0 00-14 0c0 .34.024.673.07 1h13.86z" />
    </svg>
);

const UpdatesIcon: React.FC<{ hasUpdates: boolean }> = ({ hasUpdates }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 transition-colors ${hasUpdates ? 'text-yellow-300' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
);

const LostAndFoundIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
);

const MapIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 16.382V5.618a1 1 0 00-1.447-.894L15 7m0 10V7m0 10l-6-3" />
    </svg>
);


interface HeaderProps {
    language: Language;
    onOpenSettings: () => void;
    onOpenLiveView: () => void;
    onOpenParticipantsView: () => void;
    onOpenUpdates: () => void;
    onOpenLostAndFound: () => void;
    onOpenLiveMap: () => void;
    hasUpdates: boolean;
    nextTrip: FoundTrip | null;
    participantData: ParticipantData | null;
    isLiveDisabled: boolean;
}

const Header: React.FC<HeaderProps> = ({ language, onOpenSettings, onOpenLiveView, onOpenParticipantsView, onOpenUpdates, onOpenLostAndFound, onOpenLiveMap, hasUpdates, nextTrip, participantData, isLiveDisabled }) => {
    const totalParticipants = useMemo(() => {
        if (!participantData) return 0;
        const passengers = Object.keys(participantData.passengers || {}).length;
        const waiting = Object.values(participantData.waiting || {})
            .map(uids => (uids as Set<string>).size)
            .reduce((sum, size) => sum + size, 0);
        return passengers + waiting;
    }, [participantData]);

  return (
    <header className="bg-[var(--card-bg-color)] shadow-md sticky top-0 z-20 border-b border-white/10">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
            <TrainIcon />
            <h1 className="text-xl md:text-2xl font-bold tracking-wide">
                {t('appName', language)}
            </h1>
        </div>
        <div className="flex items-center gap-2">
             <button 
                onClick={onOpenLiveMap}
                disabled={isLiveDisabled}
                className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200"
                title={isLiveDisabled ? t('liveFeaturesDisabled', language) : t('liveNetworkMap', language)}
            >
                <MapIcon />
            </button>
            <button 
                onClick={onOpenUpdates}
                disabled={!nextTrip || isLiveDisabled}
                className="relative p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200"
                title={!nextTrip ? t('noActiveTripToTrack', language) : isLiveDisabled ? t('liveFeaturesDisabled', language) : t('updates', language)}
            >
                <UpdatesIcon hasUpdates={hasUpdates} />
                {hasUpdates && !isLiveDisabled && (
                    <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-yellow-400 animate-ping"></span>
                )}
            </button>
            <button 
                onClick={onOpenLiveView}
                disabled={!nextTrip || isLiveDisabled}
                className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200"
                title={!nextTrip ? t('noActiveTripToTrack', language) : isLiveDisabled ? t('liveFeaturesDisabled', language) : t('liveTripView', language)}
            >
                <LiveViewIcon />
            </button>
             <button 
                onClick={onOpenParticipantsView}
                disabled={!nextTrip || isLiveDisabled}
                className="relative p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200"
                title={!nextTrip ? t('noActiveTripToTrack', language) : isLiveDisabled ? t('liveFeaturesDisabled', language) : t('crowdStatus', language)}
            >
                <CrowdIcon />
                {totalParticipants > 0 && !isLiveDisabled && (
                    <span className="absolute top-0 right-0 block h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold ring-2 ring-[var(--card-bg-color)]">
                        {totalParticipants}
                    </span>
                )}
            </button>
             <button 
                onClick={onOpenLostAndFound}
                disabled={isLiveDisabled}
                className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-200"
                title={isLiveDisabled ? t('liveFeaturesDisabled', language) : t('lostAndFound', language)}
            >
                <LostAndFoundIcon />
            </button>
            <button 
                onClick={onOpenSettings}
                className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-200"
                title={t('settings', language)}
            >
                <SettingsIcon />
            </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
