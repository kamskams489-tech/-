import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { FoundTrip, TripUpdateData, InterchangeInfo, Journey, isInterchangeInfo } from '../types';

import StationIcon from './StationIcon';
import InterchangeTripCard from './InterchangeTripCard';
import MyTripCard from './MyTripCard';
import NextTripCard from './NextTripCard';
import SkeletonTripCard from './SkeletonTripCard';
import { t, Language } from '../services/i18n';
import TripCard from './TripCard';
import Legend from './Legend';

interface SearchResultsProps {
  trips: (FoundTrip | InterchangeInfo)[];
  isSearching: boolean;
  searchDate: string;
  departureStation: string;
  arrivalStation: string;
  tripUpdates: Record<string, TripUpdateData>;
  onUpdateStatus: (tripId: string, note: string, trip: FoundTrip) => void;
  onReportLocation: (tripId: string, stationName: string, trip: FoundTrip) => void;
  onClearAllStatus: (tripId: string) => void;
  favoritedTrips: Set<string>;
  onToggleFavorite: (tripId: string) => void;
  onOpenLiveStatus: (trip: FoundTrip) => void;
  language: Language;
  isLiveDisabled: boolean;
  activeTrips: Journey[];
  upcomingTrips: Journey[];
  passengerTripId?: string | null;
  now: Date;
}

const timeToMinutes = (time: string): number => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};

const getTripId = (trip: FoundTrip) => `${trip.lineName}-${trip.trainNumber}-${trip.departureTime}`;

const SearchResults: React.FC<SearchResultsProps> = ({ trips, isSearching, searchDate, departureStation, arrivalStation, tripUpdates, onUpdateStatus, onReportLocation, onClearAllStatus, favoritedTrips, onToggleFavorite, onOpenLiveStatus, language, isLiveDisabled, activeTrips, upcomingTrips, passengerTripId, now }) => {

    const getTripScore = (trip: Journey) => {
        const depTime = isInterchangeInfo(trip) ? trip.leg1.departureTime : trip.departureTime;
        const arrTime = isInterchangeInfo(trip) ? trip.leg2.arrivalTime : trip.arrivalTime;
        const depMins = timeToMinutes(depTime);
        let arrMins = timeToMinutes(arrTime);
        if (arrMins < depMins) arrMins += 1440;

        const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();

        // 1. Check if current (active)
        if (currentTimeInMinutes >= depMins && currentTimeInMinutes < arrMins) return 0;
        
        // 2. Check if next
        if (depMins >= currentTimeInMinutes) return 1;

        // 3. Past trip
        return 2;
    };

    const displayTrips = useMemo(() => {
        return [...trips].sort((a, b) => {
            const scoreA = getTripScore(a);
            const scoreB = getTripScore(b);
            
            if (scoreA !== scoreB) return scoreA - scoreB;

            const depTimeA = isInterchangeInfo(a) ? a.leg1.departureTime : a.departureTime;
            const depTimeB = isInterchangeInfo(b) ? b.leg1.departureTime : b.departureTime;
            return timeToMinutes(depTimeA) - timeToMinutes(depTimeB);
        });
    }, [trips, activeTrips, upcomingTrips, now]);


  if (isSearching) {
      return (
          <>
            <div className="flex items-center gap-4 border-b-2 border-cyan-500/30 pb-2 mb-4">
                <div className="w-5 h-5 bg-gray-200 dark:bg-gray-600 rounded-full shimmer"></div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                <div className="w-5 h-5 bg-gray-200 dark:bg-gray-600 rounded-full shimmer"></div>
                <div className="h-6 w-32 bg-gray-200 dark:bg-gray-600 rounded-md shimmer"></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => <SkeletonTripCard key={i} />)}
            </div>
          </>
      );
  }

  if (trips.length === 0) {
    return (
      <div className="text-center py-10">
        <h3 className="text-lg font-semibold text-gray-500 dark:text-gray-400">{t('noTripsFound', language)}</h3>
        <p className="text-gray-600 dark:text-gray-500">{t('noTripsFoundDesc', language)}</p>
      </div>
    );
  }

  return (
    <div>
        <div className="flex items-center gap-4 border-b-2 border-cyan-500/30 pb-2 mb-4">
            <StationIcon stationName={departureStation} />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
            <StationIcon stationName={arrivalStation} />
            <h2 className="text-xl font-bold text-[var(--primary-text)]">{t('searchResults', language)}</h2>
        </div>
        
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {displayTrips.map((trip, idx) => {
            const motionProps = {
                initial: { opacity: 0, y: 10 },
                animate: { opacity: 1, y: 0 },
                transition: { delay: idx * 0.05 }
            };

            const score = getTripScore(trip);
            const badgeContent = score === 0 ? t('activeTrip', language) : score === 1 && idx === displayTrips.findIndex(t => getTripScore(t) === 1) ? t('closestTrip', language) : null;

            const isPassengerTrip = isInterchangeInfo(trip) 
                ? (getTripId(trip.leg1) === passengerTripId || getTripId(trip.leg2) === passengerTripId)
                : (getTripId(trip) === passengerTripId);

            const isRedGlow = score === 0 || isPassengerTrip;
            const badgeColor = isRedGlow ? 'bg-red-600 border-red-400' : 'bg-green-600 border-green-400';
            const glowColor = isRedGlow ? 'red' : 'green';

            if (isInterchangeInfo(trip)) {
              const tripId1 = `${trip.leg1.lineName}-${trip.leg1.trainNumber}-${trip.leg1.departureTime}`;
              const tripId2 = `${trip.leg2.lineName}-${trip.leg2.trainNumber}-${trip.leg2.departureTime}`;
              const datedTripId1 = `${searchDate}-${tripId1}`;
              const datedTripId2 = `${searchDate}-${tripId2}`;
              
              return (
                <motion.div key={`${tripId1}-${tripId2}`} {...motionProps} className="relative">
                    {badgeContent && (
                        <div className={`absolute -top-2 left-4 z-10 ${badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg border`}>
                            {badgeContent}
                        </div>
                    )}
                    <InterchangeTripCard 
                        trip={trip} 
                        language={language} 
                        onOpenLiveStatus={onOpenLiveStatus} 
                        searchResultGlowEffect={true} 
                        glowColor={glowColor}
                        isLiveDisabled={isLiveDisabled}
                        updateData1={tripUpdates[datedTripId1]}
                        updateData2={tripUpdates[datedTripId2]}
                    />
                </motion.div>
              );
            } else {
              const tripId = getTripId(trip);
              const datedTripId = `${searchDate}-${tripId}`;
              
              // Special visualization for current and next trips
              const isActive = activeTrips.some(t => {
                  if (isInterchangeInfo(t)) return false; // Interchange handled separately for now
                  return getTripId(t) === tripId;
              });
              const isUpcoming = upcomingTrips.some(t => {
                  if (isInterchangeInfo(t)) return false;
                  return getTripId(t) === tripId;
              });

              if (isActive) {
                return (
                    <motion.div key={tripId} {...motionProps} className="lg:col-span-2 relative">
                        {badgeContent && (
                            <div className={`absolute -top-2 left-4 z-10 ${badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg border`}>
                                {badgeContent}
                            </div>
                        )}
                        <MyTripCard 
                            trip={trip}
                            searchDate={searchDate}
                            updateData={tripUpdates[datedTripId]}
                            onOpenLiveStatus={() => onOpenLiveStatus(trip)}
                            language={language}
                        />
                    </motion.div>
                );
              }

              if (isUpcoming) {
                return (
                    <motion.div key={tripId} {...motionProps} className="lg:col-span-2 relative">
                        {badgeContent && (
                            <div className={`absolute -top-2 left-4 z-10 ${badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg border`}>
                                {badgeContent}
                            </div>
                        )}
                        <NextTripCard 
                            trip={trip}
                            onOpenLiveStatus={() => onOpenLiveStatus(trip)}
                            language={language}
                            glowColor="green"
                        />
                    </motion.div>
                );
              }

              return (
                <motion.div key={tripId} {...motionProps} className="relative">
                    {badgeContent && (
                        <div className={`absolute -top-2 left-4 z-10 ${badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg border`}>
                            {badgeContent}
                        </div>
                    )}
                        <TripCard trip={trip} searchDate={searchDate} updateData={tripUpdates[datedTripId]} isFavorited={favoritedTrips.has(tripId)} onUpdateStatus={(status) => onUpdateStatus(tripId, status, trip)} onReportLocation={(st) => onReportLocation(tripId, st, trip)} onClearAllStatus={() => onClearAllStatus(tripId)} onToggleFavorite={() => onToggleFavorite(tripId)} onOpenLiveStatus={() => onOpenLiveStatus(trip)} language={language} searchResultGlowEffect={true} glowColor={glowColor} isLiveDisabled={isLiveDisabled} />
                </motion.div>
              );
            }
        })}
      </div>
      <Legend language={language} />
    </div>
  );
};

export default SearchResults;