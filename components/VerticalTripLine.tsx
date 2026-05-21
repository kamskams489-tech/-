import React from 'react';
import type { Station } from '../types';

const TrainIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-cyan-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M11.905 2.014a.75.75 0 01.89 0l4.25 2.5a.75.75 0 01.355.65V15a.75.75 0 01-.75.75h-1.5a.75.75 0 01-.75-.75v-1.5a.75.75 0 00-.75-.75H7.5a.75.75 0 00-.75.75V15a.75.75 0 01-.75-.75H4.5a.75.75 0 01-.75-.75V5.164a.75.75 0 01.356-.65l4.25-2.5a.75.75 0 01.5-.164h3.55a.75.75 0 01.5.164zM10 4.5a.75.75 0 00-.75.75v2a.75.75 0 001.5 0v-2A.75.75 0 0010 4.5zM3.5 17.5a1 1 0 100-2 1 1 0 000 2zM16.5 17.5a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      <path d="M4.5 16a.5.5 0 000 1h11a.5.5 0 000-1H4.5z" />
    </svg>
);


interface VerticalTripLineProps {
    stations: Station[];
    lastStationIndex: number;
}

const VerticalTripLine: React.FC<VerticalTripLineProps> = ({ stations, lastStationIndex }) => {
    const liHeightRem = 4; // Use a fixed height for each list item
    const trainTopPosition = lastStationIndex > -1 && lastStationIndex < stations.length - 1
        ? `calc(${(lastStationIndex + 0.5) * liHeightRem}rem - 1rem)` // Adjust to center the 2rem tall icon
        : '-100%';

    return (
        <div className="relative my-2 mx-auto max-w-xs">
            {/* The absolute positioned train icon */}
            <div className="absolute z-20 transition-all duration-1000 ease-linear" style={{ top: trainTopPosition, left: '0.45rem' }}>
                <TrainIcon />
            </div>

            <ul className="relative">
                {/* Background line */}
                <div className="absolute top-2.5 bottom-2.5 w-1 bg-gray-600 rounded-full" style={{ left: '1.2rem' }}></div>
                
                {/* Progress line */}
                {lastStationIndex >= 0 && (
                    <div
                        className="absolute top-2.5 w-1 bg-cyan-500 rounded-full transition-all duration-1000 ease-linear"
                        style={{
                            left: '1.2rem',
                            height: `${(lastStationIndex) * liHeightRem}rem`
                        }}
                    ></div>
                )}
                
                {stations.map((station, index) => {
                    const isPassed = index <= lastStationIndex;
                    const isCurrent = index === lastStationIndex;
                    const isNext = index === lastStationIndex + 1;
                    
                    return (
                        <li key={station.name} className="flex items-center relative" style={{ height: `${liHeightRem}rem` }}>
                            <div className="z-10 w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center transition-colors duration-500 bg-gray-800 border-2 border-transparent ml-4"
                                style={{ borderColor: isCurrent ? '#a855f7' : isPassed ? 'var(--accent-glow-text)' : '#4b5563' }}
                            >
                               <div className={`w-3 h-3 rounded-full transition-all duration-500 ${isCurrent ? 'bg-purple-400 neon-glow-purple-dot' : isPassed ? 'bg-cyan-500' : 'bg-gray-500'} ${isNext ? 'ring-2 ring-yellow-400' : ''}`}></div>
                            </div>
                            <span className={`font-semibold transition-all duration-300 ml-4 ${isNext ? 'text-lg text-yellow-300' : isCurrent ? 'text-lg text-purple-300 neon-glow-text' : 'text-gray-300'}`}>
                                {station.name}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default VerticalTripLine;