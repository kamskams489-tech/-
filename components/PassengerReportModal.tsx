
import React, { useState, useMemo } from 'react';
import { TrainFront, ArrowRight, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { t, Language } from '../services/i18n';
import { trainLines } from '../services/scheduleData';
import type { FoundTrip, Direction } from '../types';

interface PassengerReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    language: Language;
    onSelectTrip: (trip: FoundTrip) => void;
}

const PassengerReportModal: React.FC<PassengerReportModalProps> = ({ isOpen, onClose, language, onSelectTrip }) => {
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [selectedDirection, setSelectedDirection] = useState<Direction | null>(null);

  const selectedLine = useMemo(() => 
    trainLines.find(l => l.id === selectedLineId), [selectedLineId]
  );

  const activeTrips = useMemo(() => {
    if (!selectedDirection) return [];
    
    // Find trips happening around now
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    return selectedDirection.trips.filter(trip => {
      // Find valid times for today
      // For simplicity, we show trips that started within 60 mins ago or starting in next 30 mins
      const tripTimes = trip.times.filter(time => time !== null) as string[];
      return tripTimes.some(time => {
        const [h, m] = time.split(':').map(Number);
        const tripMinutes = h * 60 + m;
        return currentMinutes >= tripMinutes - 30 && currentMinutes <= tripMinutes + 120;
      });
    }).map(trip => {
        // Convert to FoundTrip format
        const tripTimes = trip.times.filter(t => t !== null) as string[];
        return {
            trainNumber: trip.trainNumber,
            notes: trip.notes,
            departureTime: tripTimes[0],
            arrivalTime: tripTimes[tripTimes.length - 1],
            lineName: selectedLine?.name || '',
            directionName: selectedDirection.name,
            duration: '', // Optional for this view
        } as FoundTrip;
    }).sort((a, b) => {
        const timeA = a.departureTime.split(':').map(Number);
        const timeB = b.departureTime.split(':').map(Number);
        return (timeA[0] * 60 + timeA[1]) - (timeB[0] * 60 + timeB[1]);
    });
  }, [selectedDirection, selectedLine]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden border border-cyan-500/50" 
        onClick={e => e.stopPropagation()}
      >
        <header className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 rounded-lg text-cyan-400">
              <TrainFront size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{t('iAmPassenger', language)}</h2>
              <p className="text-xs text-gray-400">{t('whereIsTheTrain', language)}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <span className="text-3xl">&times;</span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 space-y-4">
          {!selectedLineId ? (
            <div className="space-y-4">
              <button 
                onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition((pos) => {
                       const { latitude, longitude } = pos.coords;
                       let nearestStation = { name: '', dist: Infinity };
                       
                       trainLines.forEach(line => {
                         line.directions.forEach(dir => {
                           dir.stations.forEach(st => {
                             const dist = Math.sqrt(Math.pow(st.lat - latitude, 2) + Math.pow(st.lon - longitude, 2));
                             if (dist < nearestStation.dist) {
                               nearestStation = { name: st.name, dist };
                             }
                           });
                         });
                       });

                       if (nearestStation.name) {
                         alert((language === 'ar' ? 'أنت أقرب إلى محطة: ' : 'You are near station: ') + nearestStation.name);
                         // We could also auto-select the line passing through this station
                         const matchingLine = trainLines.find(l => 
                            l.directions.some(d => d.stations.some(s => s.name === nearestStation.name))
                         );
                         if (matchingLine) setSelectedLineId(matchingLine.id);
                       }
                    });
                  }
                }}
                className="w-full flex items-center justify-center gap-2 p-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl shadow-lg transition-all font-bold"
              >
                <MapPin size={18} />
                {language === 'ar' ? 'استخدم موقعي الحالي' : 'Use Current Location'}
              </button>

              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{t('appearance', language)}</h3>
              <div className="grid grid-cols-1 gap-3">
                {trainLines.map(line => (
                  <button
                    key={line.id}
                    onClick={() => setSelectedLineId(line.id)}
                    style={{ borderColor: line.color }}
                    className="flex items-center justify-between p-4 bg-gray-700/50 hover:bg-gray-700 rounded-xl border-l-4 transition-all group"
                  >
                    <span className="font-bold text-white group-hover:text-cyan-300">{line.name}</span>
                    <ArrowRight size={20} className={language === 'ar' ? 'rotate-180 text-gray-500' : 'text-gray-500'} />
                  </button>
                ))}
              </div>
            </div>
          ) : !selectedDirection ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-4">
                <button 
                  onClick={() => setSelectedLineId(null)}
                  className="text-cyan-400 hover:underline text-sm"
                >
                  {language === 'ar' ? '← العودة' : '← Back'}
                </button>
                <span className="text-white font-bold">{selectedLine?.name}</span>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {selectedLine?.directions.map((dir, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedDirection(dir)}
                    className="flex flex-col p-4 bg-gray-700/50 hover:bg-gray-700 rounded-xl border border-gray-600 hover:border-cyan-500 transition-all text-right"
                  >
                    <span className="font-bold text-white text-lg">{dir.name}</span>
                    <span className="text-xs text-gray-400 mt-1">
                        {dir.stations.length} {t('legend', language)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-4">
                <button 
                  onClick={() => setSelectedDirection(null)}
                  className="text-cyan-400 hover:underline text-sm"
                >
                  {language === 'ar' ? '← العودة' : '← Back'}
                </button>
                <div className="flex flex-col">
                    <span className="text-white font-bold text-xs">{selectedLine?.name}</span>
                    <span className="text-cyan-300 font-bold">{selectedDirection.name}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                {activeTrips.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 italic">
                        {t('noTripsFound', language)}
                    </div>
                ) : (
                    activeTrips.map((trip, idx) => (
                        <button
                            key={idx}
                            onClick={() => onSelectTrip(trip)}
                            className="w-full flex items-center justify-between p-4 bg-gray-700/80 hover:bg-cyan-900/30 rounded-xl border border-gray-600 hover:border-cyan-500 transition-all"
                        >
                            <div className="flex flex-col items-start">
                                <span className="font-bold text-cyan-300">{trip.trainNumber}</span>
                                <span className="text-xs text-gray-300">{trip.notes}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-gray-400 uppercase">{t('departure', language)}</span>
                                    <span className="font-bold text-white">{trip.departureTime}</span>
                                </div>
                                <ArrowRight size={14} className={language === 'ar' ? 'rotate-180 text-gray-500' : 'text-gray-500'} />
                                <div className="flex flex-col items-end">
                                    <span className="text-xs text-gray-400 uppercase">{t('arrival', language)}</span>
                                    <span className="font-bold text-white">{trip.arrivalTime}</span>
                                </div>
                            </div>
                        </button>
                    ))
                )}
              </div>
            </div>
          )}
        </main>

        <footer className="p-4 bg-gray-900/30 text-center border-t border-gray-700">
            <p className="text-[10px] text-gray-500 leading-tight">
                {language === 'ar' 
                  ? "بمشاركتك لموقعك، أنت تساعد المسافرين الآخرين على معرفة موعد وصول القطار بدقة. شكراً لمساهمتك!"
                  : "By sharing your location, you help other travelers know the exact train arrival time. Thank you for your contribution!"}
            </p>
        </footer>
      </motion.div>
    </div>
  );
};

export default PassengerReportModal;
