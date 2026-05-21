import React from 'react';

interface StationIconProps {
  stationName: string;
  onClick?: () => void;
}

const StationIcon: React.FC<StationIconProps> = ({ stationName, onClick }) => {
  if (!stationName) return null;

  return (
    <div 
      className={`w-5 h-5 flex-shrink-0 ${onClick ? 'cursor-help transition-transform hover:scale-125' : ''}`} 
      title={stationName}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" strokeWidth="1.5" className="text-cyan-400">
        <path d="M4 21V11.8126C4 11.235 4.47145 10.7635 5.0489 10.7635H18.9511C19.5285 10.7635 20 11.235 20 11.8126V21" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4 11.7635L12 3L20 11.7635" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M14 21V17C14 15.8954 13.1046 15 12 15C10.8954 15 10 15.8954 10 17V21" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M8 7H16" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3 21H21" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  );
};

export default StationIcon;