
import React from 'react';
import { TrainFront } from 'lucide-react';
import { motion } from 'motion/react';
import { t, Language } from '../services/i18n';

interface FloatingPassengerButtonProps {
    onClick: () => void;
    language: Language;
    isSharing?: boolean;
}

const FloatingPassengerButton: React.FC<FloatingPassengerButtonProps> = ({ onClick, language, isSharing }) => {
  return (
    <motion.button
      id="floating-passenger-button"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.15 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className={`flex items-center justify-center p-4 rounded-full border-2 bg-gray-900 text-white shadow-lg transition-all neon-pulse-multi ${isSharing ? 'border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.6)]' : 'border-cyan-400'}`}
      aria-label={t('shareLiveLocation', language)}
    >
      <div className="flex flex-col items-center">
        <TrainFront size={28} className={isSharing ? 'text-green-400' : 'text-cyan-400'} />
        <span className="text-[8px] font-bold mt-0.5 uppercase tracking-tighter">
            {isSharing ? 'LIVE' : t('iAmPassenger', language)}
        </span>
      </div>
    </motion.button>
  );
};

export default FloatingPassengerButton;
