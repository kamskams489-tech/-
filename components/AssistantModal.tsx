import React, { useState, useEffect, useRef } from 'react';
import type { AssistantMessage } from '../types';
import { t, Language } from '../services/i18n';
import { GoogleGenAI } from "@google/genai";

interface AssistantModalProps {
    isOpen: boolean;
    onClose: () => void;
    language: Language;
    messages: AssistantMessage[];
    setMessages: React.Dispatch<React.SetStateAction<AssistantMessage[]>>;
}

const AssistantModal: React.FC<AssistantModalProps> = ({ isOpen, onClose, language, messages, setMessages }) => {
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([{ role: 'model', text: t('assistantWelcome', language) }]);
        }
    }, [isOpen, messages.length, setMessages, language]);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;
        const userMessage: AssistantMessage = { role: 'user', text: input };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);

        try {
            if (!process.env.API_KEY) {
              throw new Error("API_KEY environment variable not set");
            }
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const systemInstruction = `You are a helpful AI assistant for the 'Algiers Train' application. Your primary role is to answer user questions about train schedules, stations, lines, and general travel information within the Algiers suburban train network. Be friendly, concise, and always provide information based on the context of Algerian train travel. Your responses must be in ${language === 'ar' ? 'Arabic' : language === 'fr' ? 'French' : 'English'}.`;

            // FIX: Pass the entire conversation history to the model for context.
            const geminiHistory = newMessages.map(msg => ({
                role: msg.role,
                parts: [{ text: msg.text }]
            }));

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: geminiHistory,
                config: {
                    systemInstruction: systemInstruction,
                }
            });

            const modelMessage: AssistantMessage = { role: 'model', text: response.text };
            setMessages(prev => [...prev, modelMessage]);
        } catch (error) {
            console.error("Error calling Gemini API:", error);
            const errorMessage: AssistantMessage = { role: 'model', text: t('aiSummaryError', language) };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-end sm:justify-center" onClick={onClose}>
            <div className="bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md h-[95vh] max-h-[700px] flex flex-col overflow-hidden border border-gray-700" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                           <path fillRule="evenodd" d="M10 20a10 10 0 100-20 10 10 0 000 20zM6 9a2 2 0 100-4 2 2 0 000 4zm8 0a2 2 0 100-4 2 2 0 000 4zm-4 7a4 4 0 003.464-6.004A2 2 0 0113 9h-2a1 1 0 00-1 1v1a1 1 0 102 0v-1h1a.5.5 0 01.5.5 2.5 2.5 0 01-5 0A.5.5 0 017 11h1v-1a1 1 0 10-2 0v1a1 1 0 001 1h2a2 2 0 01-1.936 2.496A4.002 4.002 0 006 13a4 4 0 004 4z" clipRule="evenodd" />
                        </svg>
                        <h2 className="text-lg font-bold text-emerald-400">{t('aiAssistant', language)}</h2>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
                </header>

                <main className="flex-grow overflow-y-auto p-4 space-y-4">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'model' && 
                                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                        <path d="M10 3.5a1.5 1.5 0 011.5 1.5v.033a7.5 7.5 0 015.12 4.193l.317.951-3.13-1.044A1.5 1.5 0 0112.5 10.5v-.017a4.5 4.5 0 00-4.04-4.04 1.5 1.5 0 01-1.46-2.923A1.5 1.5 0 0110 3.5z" />
                                        <path d="M3.143 8.143a7.5 7.5 0 0110.714 0l1.43 1.43a1.5 1.5 0 01-2.122 2.121L12 10.586V13a1.5 1.5 0 11-3 0v-2.414l-1.146 1.147a1.5 1.5 0 01-2.121-2.121l-2.59-2.59z" />
                                    </svg>
                                </div>
                            }
                            <div className={`px-4 py-2 rounded-2xl max-w-[85%] ${msg.role === 'user' ? 'bg-cyan-600 text-white rounded-br-none' : 'bg-gray-700 text-white rounded-bl-none'}`}>
                                <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                            </div>
                        </div>
                    ))}
                     {isLoading && (
                        <div className="flex items-end gap-2 justify-start">
                             <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                             </div>
                             <div className="px-4 py-3 rounded-2xl bg-gray-700 rounded-bl-none">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                                </div>
                             </div>
                        </div>
                     )}
                    <div ref={messagesEndRef} />
                </main>

                <footer className="p-3 flex-shrink-0 bg-gray-900/50 border-t border-gray-700">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                            placeholder={t('askAssistant', language)}
                            className="flex-grow bg-gray-700 border border-gray-600 rounded-full py-2 px-4 focus:ring-emerald-500 focus:border-emerald-500"
                        />
                        <button onClick={handleSend} disabled={isLoading} className="bg-emerald-600 text-white rounded-full p-3 hover:bg-emerald-700 transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-wait">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default AssistantModal;