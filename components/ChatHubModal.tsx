import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { FoundTrip, ChatMessage, ParticipantData, Station } from '../types';
import { t, Language } from '../services/i18n';
import { trainLines } from '../services/scheduleData';

const getTripId = (trip: FoundTrip) => `${trip.lineName}-${trip.trainNumber}-${trip.departureTime}`;

const formatTimestamp = (timestamp: Date | undefined, language: Language): string => {
    if (!timestamp) return '';
    const messageDate = timestamp instanceof Date ? timestamp : new Date(timestamp);
    if (isNaN(messageDate.getTime())) return '';
    const now = new Date();

    const timeString = messageDate.toLocaleTimeString(language === 'ar' ? 'ar-DZ' : language, { hour: '2-digit', minute: '2-digit' });

    const isSameDay = messageDate.getFullYear() === now.getFullYear() &&
                      messageDate.getMonth() === now.getMonth() &&
                      messageDate.getDate() === now.getDate();
    if (isSameDay) {
        return timeString;
    }

    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);

    if (messageDate >= startOfYesterday && messageDate <= endOfYesterday) {
        return `${t('yesterday', language)}, ${timeString}`;
    }

    const dateString = messageDate.toLocaleDateString(language === 'ar' ? 'ar-DZ' : language, { month: 'short', day: 'numeric' });
    return `${dateString}, ${timeString}`;
};

interface ChatHubModalProps {
    isOpen: boolean;
    onClose: () => void;
    nextTrip: FoundTrip | null;
    searchDate: string;
    language: Language;
    userId: string;
    userNickname: string;
    messages: Record<string, ChatMessage[]>;
    onSendMessage: (chatId: string, text: string, isSystem?: boolean) => void;
    onReportLocation: (tripId: string, stationName: string, trip: FoundTrip) => void;
    onReportStatus: (tripId: string, status: string, trip: FoundTrip, note?: string) => void;
    participantData: Record<string, ParticipantData>;
}

const ChatHubModal: React.FC<ChatHubModalProps> = (props) => {
    const { isOpen, onClose, nextTrip, searchDate, language, userId, messages, onSendMessage, onReportLocation, onReportStatus, participantData } = props;
    const [activeTab, setActiveTab] = useState<'general' | 'trip'>('general');

    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [isStationSelectorOpen, setStationSelectorOpen] = useState(false);
    const [isActionMenuOpen, setActionMenuOpen] = useState(false);
    
    // Switch to trip tab automatically if a trip becomes available
    useEffect(() => {
        if (nextTrip) setActiveTab('trip');
        else setActiveTab('general');
    }, [nextTrip]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, activeTab]);

    const tripForChat = activeTab === 'trip' ? nextTrip : null;
    const isGeneralChat = activeTab === 'general';

    let chatId: string | null = null;
    let datedTripId: string | null = null;

    if (isGeneralChat) {
        chatId = 'general';
        datedTripId = 'general';
    } else if (tripForChat) {
        chatId = getTripId(tripForChat);
        datedTripId = `${searchDate}-${chatId}`;
    }
    
    const currentMessages = chatId ? (messages[chatId] || []) : [];
    const currentParticipantData = datedTripId ? participantData[datedTripId] : undefined;

    const tripDetails = useMemo(() => {
        if (!tripForChat) return null;
        const line = trainLines.find(l => l.name === tripForChat.lineName);
        const direction = line?.directions.find(d => d.name === tripForChat.directionName);
        return direction ? { stations: direction.stations } : null;
    }, [tripForChat]);
    
    const participantCount = useMemo(() => {
        if (!currentParticipantData || isGeneralChat) return 0;
        const passengers = Object.keys(currentParticipantData.passengers || {}).length;
        const waiting = Object.values(currentParticipantData.waiting || {})
            .map(set => (set as Set<string>).size)
            .reduce((acc, size) => acc + size, 0);
        return passengers + waiting;
    }, [currentParticipantData, isGeneralChat]);

    const handleSend = () => { if (newMessage.trim() && chatId) { onSendMessage(chatId, newMessage.trim()); setNewMessage(''); } };
    const handleReportLoc = (stationName: string) => { if (tripForChat && chatId) { onReportLocation(chatId, stationName, tripForChat); onSendMessage(chatId, `📍 ${t('trainNear', language, { stationName })}`, true); } setStationSelectorOpen(false); };
    const handleReportDelay = () => { if (tripForChat && chatId) { onReportStatus(chatId, 'DELAYED', tripForChat); onSendMessage(chatId, `⏱️ ${t('statusDelayed', language)}`, true); } setActionMenuOpen(false); };
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-end sm:justify-center" onClick={onClose}>
            {isStationSelectorOpen && tripDetails && (
                 <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setStationSelectorOpen(false)}>
                    <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-lg w-full max-w-xs flex flex-col" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-semibold text-cyan-400 p-4 border-b border-gray-700">{t('selectTrainStation', language)}</h3>
                        <div className="max-h-80 overflow-y-auto p-2">{tripDetails.stations.map((station: Station) => <button key={station.name} onClick={() => handleReportLoc(station.name)} className="w-full text-left p-3 rounded-md hover:bg-cyan-600/50 transition-colors duration-200">{station.name}</button>)}</div>
                    </div>
                </div>
            )}
            <div className="bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md h-[95vh] max-h-[700px] flex flex-col overflow-hidden border border-gray-700" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex-shrink-0">
                   <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-400" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2zM7 8H5v2h2V8zm2 0h2v2H9V8zm6 0h-2v2h2V8z" clipRule="evenodd" />
                            </svg>
                            <h2 className="text-lg font-bold text-cyan-400">{t('chatHub', language)}</h2>
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                   </div>
                    <div className="flex items-stretch gap-2 bg-gray-900 p-1 rounded-lg">
                        <button 
                            onClick={() => setActiveTab('general')}
                            className={`flex-1 py-1.5 text-sm font-bold rounded-md transition-colors ${activeTab === 'general' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-300'}`}
                        >
                            {t('generalChat', language)}
                        </button>
                        <button 
                            onClick={() => setActiveTab('trip')}
                            disabled={!nextTrip}
                            className={`flex-1 py-1.5 text-sm font-bold rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${activeTab === 'trip' ? 'bg-cyan-600 text-white shadow-lg' : 'text-gray-300'}`}
                        >
                            {t('myTrip', language)}
                        </button>
                    </div>
                </header>

                <main className="flex-grow overflow-y-auto p-4 space-y-1">
                    {isGeneralChat ? (
                        <div className="text-center p-4">
                            <h3 className="font-bold text-lg text-purple-300">{t('generalChat', language)}</h3>
                            <p className="text-sm text-gray-400">{t('generalChatDesc', language)}</p>
                        </div>
                    ) : tripForChat ? (
                        <>
                           <div className="text-center p-2 rounded-lg bg-gray-900/50 mb-3">
                             <h3 className="font-bold text-lg text-cyan-300">{`${t('takeTrain', language)} ${tripForChat?.trainNumber}`}</h3>
                             <p className="text-xs text-gray-400 truncate">{tripForChat?.directionName}</p>
                             {participantCount > 0 && <p className="text-xs font-semibold text-cyan-300 mt-1">{participantCount} {t('activeUsers', language)}</p>}
                           </div>
                        </>
                    ) : (
                         <div className="text-center p-4">
                            <h3 className="font-bold text-lg text-gray-400">{t('myTrip', language)}</h3>
                            <p className="text-sm text-gray-500">{t('noActiveTrip', language)}</p>
                        </div>
                    )}

                    {currentMessages.map((msg) => {
                        const isMe = msg.senderId === userId;
                        if (msg.isSystemMessage) return <div key={msg.id} className="text-center my-3"><span className="text-xs font-medium px-3 py-1 rounded-full bg-gray-700 text-gray-400">{msg.text}</span></div>;
                        return <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                            <div className={`px-4 py-2 rounded-2xl max-w-[85%] ${isMe ? 'bg-cyan-600 rounded-br-md text-white' : 'bg-gray-600 rounded-bl-md text-white'}`}>
                                {!isMe && <p className="text-xs font-bold text-purple-300 mb-1">{msg.senderNickname}</p>}
                                <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                                <p className={`text-[10px] mt-1.5 ${isMe ? 'text-cyan-200' : 'text-gray-400'} text-right`}>{formatTimestamp(msg.timestamp, language)}</p>
                            </div>
                        </div>
                    })}
                    <div ref={messagesEndRef} />
                </main>

                <footer className="p-3 flex-shrink-0 bg-gray-900/50 border-t border-gray-700">
                    <div className="relative">
                        {isActionMenuOpen && !isGeneralChat && tripForChat && (
                            <div className="absolute bottom-full left-0 mb-2 w-full bg-gray-700 rounded-lg p-2 shadow-lg border border-gray-600 space-y-1">
                                <button onClick={() => { setActionMenuOpen(false); setStationSelectorOpen(true); }} className="w-full flex items-center gap-3 p-2 text-left rounded-md hover:bg-gray-600 transition-colors text-white">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                    <span>{t('reportLocation', language)}</span>
                                </button>
                                <button onClick={handleReportDelay} className="w-full flex items-center gap-3 p-2 text-left rounded-md hover:bg-gray-600 transition-colors text-white">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" /></svg>
                                    <span>{t('statusDelayed', language)}</span>
                                </button>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            {!isGeneralChat && <button onClick={() => setActionMenuOpen(p => !p)} disabled={!tripForChat} className="bg-gray-700 text-white rounded-full p-3 hover:bg-gray-600 transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg></button>}
                            <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSend()} placeholder={t('typeYourMessage', language)} disabled={!chatId} className="flex-grow bg-gray-700 border border-gray-600 rounded-full py-2 px-4 focus:ring-cyan-500 focus:border-cyan-500 disabled:opacity-50" />
                            <button onClick={handleSend} disabled={!chatId} className="bg-cyan-600 text-white rounded-full p-3 hover:bg-cyan-700 transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg></button>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default ChatHubModal;