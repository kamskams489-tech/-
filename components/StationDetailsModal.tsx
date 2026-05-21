
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Car, Coffee, Ticket, Wifi, Accessibility, Info } from 'lucide-react';
import { Station, StationAmenity } from '../types';
import { t, Language } from '../services/i18n';

interface StationDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  station: Station | null;
  language: Language;
}

const amenityIcons: Record<StationAmenity, React.ReactNode> = {
  [StationAmenity.PARKING]: <Car size={18} />,
  [StationAmenity.CAFE]: <Coffee size={18} />,
  [StationAmenity.TICKET_OFFICE]: <Ticket size={18} />,
  [StationAmenity.WIFI]: <Wifi size={18} />,
  [StationAmenity.ACCESSIBILITY]: <Accessibility size={18} />,
  [StationAmenity.RESTROOMS]: <Info size={18} />,
};

const StationDetailsModal: React.FC<StationDetailsModalProps> = ({ isOpen, onClose, station, language }) => {
  if (!station) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-md bg-gray-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className={`p-4 flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-cyan-600/20 to-blue-600/20`}>
              <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                <MapPin className="text-cyan-400" />
                {station.name}
              </h2>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            <div className="p-6">
               <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    {t('amenities', language) || 'المرافق'}
                  </h3>
                  {station.amenities && station.amenities.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                        {station.amenities.map(amenity => (
                            <div key={amenity} className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-xl border border-white/5 hover:border-cyan-500/30 transition-colors">
                                <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400">
                                    {amenityIcons[amenity]}
                                </div>
                                <span className="text-sm font-medium text-gray-200">
                                    {t(`amenity_${amenity}`, language) || amenity}
                                </span>
                            </div>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">
                        {t('noAmenitiesInfo', language) || 'لا توجد معلومات عن المرافق المتاحة حالياً.'}
                    </p>
                  )}
               </div>

               <div className="bg-cyan-500/5 rounded-xl p-4 border border-cyan-500/10">
                  <h4 className="flex items-center gap-2 text-cyan-400 font-bold mb-2">
                    <Info size={18} />
                    {t('stationInfo', language) || 'معلومات المحطة'}
                  </h4>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    {t('stationDescGeneral', language) || `محطة ${station.name} تخدم المسافرين على خطوط السكك الحديدية الجزائرية.`}
                  </p>
               </div>
            </div>

            <div className="p-4 bg-gray-800/30 flex justify-end">
                <button
                    onClick={onClose}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
                >
                    {t('close', language)}
                </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default StationDetailsModal;
