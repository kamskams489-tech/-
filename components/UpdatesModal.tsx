import React from 'react';
import { Cloud, Wind, Thermometer, CloudSun, CloudRain, Sun, CloudLightning } from 'lucide-react';
import type { TickerData } from '../types';
import { t, Language } from '../services/i18n';

interface UpdatesModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: TickerData | null;
    language: Language;
    destination: string | null;
}

const WeatherIconMap: Record<string, React.ReactNode> = {
    'Sunny': <Sun className="text-yellow-400" size={32} />,
    'Partly Cloudy': <CloudSun className="text-gray-300" size={32} />,
    'Cloudy': <Cloud className="text-gray-400" size={32} />,
    'Rainy': <CloudRain className="text-blue-400" size={32} />,
    'Stormy': <CloudLightning className="text-purple-400" size={32} />,
};

const UpdatesModal: React.FC<UpdatesModalProps> = ({ isOpen, onClose, data, language, destination }) => {
    if (!isOpen || !data) return null;

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm flex flex-col max-h-[90vh] overflow-hidden border border-cyan-500/50" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                    <h2 className="text-lg font-bold text-cyan-400">{t('updates', language)}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                </header>
                <main className="p-6 space-y-6 overflow-y-auto">
                    {/* Status Section */}
                    <section>
                        <h3 className="font-semibold mb-2 text-gray-400 uppercase text-sm tracking-wider">{t('liveStatus', language)}</h3>
                        <p className="text-xl font-bold text-white">{data.status}</p>
                    </section>

                    {/* Live Data Section */}
                    <section>
                         <h3 className="font-semibold mb-2 text-gray-400 uppercase text-sm tracking-wider">{t('liveTrip', language)}</h3>
                         <div className="grid grid-cols-2 gap-4 text-center">
                            <div className="bg-gray-700/50 p-3 rounded-lg border border-white/5 shadow-inner">
                                <p className="text-xs text-gray-400 uppercase font-medium">{t('passengersOnBoard', language)}</p>
                                <p className="text-2xl font-bold text-cyan-300">{data.passengerCount}</p>
                            </div>
                            <div className="bg-gray-700/50 p-3 rounded-lg border border-white/5 shadow-inner">
                                <p className="text-xs text-gray-400 uppercase font-medium">{t('totalPeopleWaiting', language)}</p>
                                <p className="text-2xl font-bold text-yellow-300">{data.waitingCount}</p>
                            </div>
                             <div className="bg-gray-700/50 p-3 rounded-lg col-span-2 border border-white/5 shadow-inner">
                                <p className="text-xs text-gray-400 uppercase font-medium">{t('remainingStations', language, { count: '' }).replace(/ \d+$/, '')}</p>
                                <p className="text-2xl font-bold text-white">{data.remainingStations}</p>
                            </div>
                         </div>
                    </section>
                    
                    {/* Wagon Analysis Section */}
                    <section>
                        <h3 className="font-semibold mb-2 text-gray-400 uppercase text-sm tracking-wider">{t('wagonAnalysis', language)}</h3>
                        <div className="bg-gray-700/50 p-3 rounded-xl border border-white/5">
                             <div className="bg-green-500/10 p-2 rounded-lg mb-3">
                                <p className="text-center font-bold text-green-400 text-sm">{data.crowding.analysis}</p>
                             </div>
                             <div className="grid grid-cols-3 gap-2">
                                {Object.entries(data.crowding.counts).map(([wagon, count]) => (
                                    <div key={wagon} className="text-center p-2 bg-gray-800/50 rounded-lg">
                                        <p className="text-[10px] text-gray-500 uppercase font-bold">{t('wagon', language)} {wagon}</p>
                                        <div className="flex items-center justify-center gap-1">
                                            <span className={`w-1.5 h-1.5 rounded-full ${Number(count) > 20 ? 'bg-red-500' : Number(count) > 10 ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                                            <p className="font-bold text-lg text-white">{count}</p>
                                        </div>
                                    </div>
                                ))}
                             </div>
                        </div>
                    </section>
                    
                    {/* Weather Section */}
                    {data.weather && (
                         <section>
                            <h3 className="font-semibold mb-2 text-gray-400 uppercase text-sm tracking-wider">{t('destinationWeather', language, { destination: destination || '' }).replace(/: $/, '')}</h3>
                            <div className="bg-gradient-to-br from-gray-700 to-gray-800 p-5 rounded-2xl border border-white/10 shadow-xl overflow-hidden relative group">
                                <div className="absolute -right-4 -top-4 text-white/5 group-hover:text-white/10 transition-colors">
                                    {WeatherIconMap[data.weather.condition] || <Cloud size={80} />}
                                </div>
                                
                                <div className="flex items-center gap-6 relative z-10">
                                    <div className="p-3 bg-white/5 rounded-2xl backdrop-blur-md">
                                        {WeatherIconMap[data.weather.condition] || <Cloud className="text-gray-300" size={32} />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-4xl font-black text-white">{Math.round(data.weather.temperature)}</span>
                                            <span className="text-xl text-cyan-400 font-bold">°C</span>
                                        </div>
                                        <p className="text-gray-300 font-medium">{data.weather.condition}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-white/5 relative z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400">
                                            <Wind size={18} />
                                        </div>
                                        <div>
                                            <p className="text-white font-bold text-sm">{Math.round(data.weather.windSpeed)} km/h</p>
                                            <p className="text-[10px] text-gray-500 uppercase font-bold">{t('wind', language)}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400">
                                            <Thermometer size={18} />
                                        </div>
                                        <div>
                                            <p className="text-white font-bold text-sm">{Math.round(data.weather.temperature + 2)}°C</p>
                                            <p className="text-[10px] text-gray-400 uppercase font-bold">Feels like</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
};

export default UpdatesModal;
