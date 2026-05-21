import React, { useState } from 'react';
import type { LostAndFoundMessage } from '../types';
import { t, Language } from '../services/i18n';

interface LostAndFoundModalProps {
    isOpen: boolean;
    onClose: () => void;
    messages: LostAndFoundMessage[];
    onPostMessage: (text: string, contactInfo: string) => void;
    onDeleteMessage: (messageId: string, senderId: string) => void;
    userId: string;
    language: Language;
}

const formatTimestamp = (timestamp: Date | undefined, language: Language): string => {
    if (!timestamp) return '';
    const messageDate = new Date(timestamp);
    if (isNaN(messageDate.getTime())) return '';
    
    return messageDate.toLocaleString(language === 'ar' ? 'ar-DZ' : language, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const LostAndFoundModal: React.FC<LostAndFoundModalProps> = ({ isOpen, onClose, messages, onPostMessage, onDeleteMessage, userId, language }) => {
    const [newMessage, setNewMessage] = useState('');
    const [contactInfo, setContactInfo] = useState('');

    if (!isOpen) return null;

    const handlePost = () => {
        if (newMessage.trim()) {
            onPostMessage(newMessage.trim(), contactInfo.trim());
            setNewMessage('');
            setContactInfo('');
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-end sm:justify-center" onClick={onClose}>
            <div className="bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md h-[95vh] max-h-[700px] flex flex-col overflow-hidden border border-gray-700" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                        <h2 className="text-lg font-bold text-cyan-400">{t('lostAndFound', language)}</h2>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                </header>
                
                <main className="flex-grow overflow-y-auto p-4 flex flex-col-reverse">
                    {messages.length === 0 ? (
                        <div className="text-center text-gray-500 m-auto">
                            <p>{t('postLostAndFound', language)}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {messages.map(msg => (
                                <div key={msg.id} className="bg-gray-700/50 p-3 rounded-lg relative">
                                    <div className="flex justify-between items-start text-xs mb-1">
                                        <p className="font-bold text-purple-300">{msg.senderNickname}</p>
                                        <p className="text-gray-400">{formatTimestamp(msg.timestamp, language)}</p>
                                    </div>
                                    <p className="text-sm text-white whitespace-pre-wrap break-words">{msg.text}</p>
                                    {msg.contactInfo && (
                                        <div className="mt-2 pt-2 border-t border-gray-600/50">
                                            <p className="text-xs text-cyan-300 font-semibold">{t('contactInfo', language)}: <span className="text-white font-mono">{msg.contactInfo}</span></p>
                                        </div>
                                    )}
                                    {msg.senderId === userId && (
                                        <button 
                                            onClick={() => onDeleteMessage(msg.id, msg.senderId)} 
                                            className="absolute top-2 right-2 text-gray-500 hover:text-red-400 p-1"
                                            aria-label="Delete message"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </main>

                <footer className="p-3 flex-shrink-0 bg-gray-900/50 border-t border-gray-700">
                     <div className="space-y-2">
                         <textarea
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={t('describeItem', language)}
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2 px-4 focus:ring-cyan-500 focus:border-cyan-500 resize-none"
                            rows={3}
                        />
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={contactInfo}
                                onChange={(e) => setContactInfo(e.target.value)}
                                placeholder={t('contactInfoPlaceholder', language)}
                                className="flex-grow bg-gray-700 border border-gray-600 rounded-full py-2 px-4 focus:ring-cyan-500 focus:border-cyan-500"
                            />
                            <button onClick={handlePost} className="bg-cyan-600 text-white font-bold py-2 px-4 rounded-full hover:bg-cyan-700 transition-colors flex-shrink-0">
                                {t('post', language)}
                            </button>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default LostAndFoundModal;
